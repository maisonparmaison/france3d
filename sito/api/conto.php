<?php
// Conta do site (js/conto.js). POST JSON {a: ação, ...}. Sessão por cookie httpOnly (icpc_s).
//   codice {email}           manda o código de 6 dígitos por e-mail (vale 15 min)
//   entra {email, codice}    confere o código, cria a conta se for nova e abre a sessão
//   io                       dados da conta (confere sozinho se o @ já foi confirmado)
//   premio                   prêmio do dia: 2 💰 (+20 no 7º dia seguido, +100 no 30º); precisa de @ confirmado com casa
//   collega {conta}          pede o código CASA-1234 para ligar o @ (comentar num post; o robô confere)
//   scollega                 desiste do @ pendente
//   ricarica {pacco}         link de pagamento do pacote (só com crediti.json ricarica_aperta e dentro do limite mensal)
//   esci                     fecha a sessão
//   esci_tutti               fecha TODAS as sessões da conta (também pelo link GET ?esci_tutti=<token> do e-mail de acesso novo)
// Segurança: e-mail a cada acesso novo (conta já existente), recibo por e-mail a cada recarga/reembolso (_conti.php).
declare(strict_types=1);
require __DIR__ . '/_conti.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
function resposta(array $d, int $c = 200): void { http_response_code($c); echo json_encode(['ok' => true] + $d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function erro(string $msg, int $c = 400, array $extra = []): void { http_response_code($c); echo json_encode(['ok' => false, 'erro' => $msg] + $extra, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
// responde já e só depois faz o trabalho lento (e-mail), para a pessoa não esperar o SMTP
function resposta_e_poi(array $d, callable $dopo): void {
    ignore_user_abort(true);
    echo json_encode(['ok' => true] + $d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if (function_exists('litespeed_finish_request')) litespeed_finish_request();
    elseif (function_exists('fastcgi_finish_request')) fastcgi_finish_request();
    else flush();
    $dopo();
    exit;
}

// link do e-mail «Non sei stato tu?»: sai de todos os dispositivos (GET, página simples)
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['esci_tutti'])) {
    header('Content-Type: text/html; charset=utf-8');
    $tok = (string)$_GET['esci_tutti'];
    $id = substr($tok, 0, 16);
    $u = preg_match('/^[0-9a-f]{16}\.[0-9a-f]{24}$/', $tok) ? conti_leggi($id) : null;
    $ok = $u && hash_equals(conti_token_revoca($id, (int)($u['gen'] ?? 0)), $tok);
    if ($ok) conti_revoca_tutti($id);
    $msg = $ok ? '✅ C’est fait : ton compte est déconnecté de tous les appareils.<br>Pour revenir, il faut un nouveau code, qui arrive uniquement sur ton e-mail.'
               : 'Ce lien a déjà été utilisé ou n’est plus valable : si tu l’as déjà touché, les appareils sont déjà déconnectés.';
    echo '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Compte · France Maison par Maison</title>'
        . '<body style="margin:0;background:#8EBFD2;font-family:system-ui,sans-serif;color:#152033"><main style="max-width:480px;margin:40px auto;background:#fff;border:4px solid #152033;border-radius:24px;padding:24px;font-weight:700;line-height:1.5">'
        . "<h1 style=\"font-size:22px\">🔒 Sécurité du compte</h1><p>$msg</p><p><a href=\"/#conto\" style=\"color:#152033\">Retour à la carte</a></p></main>";
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !str_contains((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'json')) erro('Méthode non valide.', 405);

$ip = (string)($_SERVER['REMOTE_ADDR'] ?? '');
if (!conti_limite("ip|$ip", 240, 3600)) erro('Trop de demandes. Réessaie un peu plus tard.', 429);
$d = json_decode((string)file_get_contents('php://input', false, null, 0, 4000), true);
if (!is_array($d)) erro('Demande non valide.');
$acao = (string)($d['a'] ?? '');
$cfg = conti_cfg();
conti_pass_scadenze();   // pass vencido: a casa volta ao normal no mapa

// o que o navegador vê da conta
function profilo(array $u): array {
    $cfg = conti_cfg(); $oggi = conti_oggi();
    $serie = $u['serie'] ?? ['n' => 0, 'ultimo' => null];
    $viva = in_array($serie['ultimo'] ?? '', [$oggi, conti_ieri($oggi)], true) ? (int)$serie['n'] : 0;
    return [
        'email' => conti_maschera((string)$u['email']),
        'conta' => $u['conta'] ?? null,
        'attesa' => isset($u['attesa']) ? ['conta' => $u['attesa']['conta'], 'codice' => $u['attesa']['codice']] : null,
        'saldo' => (int)($u['saldo'] ?? 0),
        'serie' => $viva,
        'premio_oggi' => ($serie['ultimo'] ?? '') === $oggi,
        'ultimi' => array_slice((array)($u['ultimi'] ?? []), 0, 10),
        'pg' => $u['pg'] ?? null,
        'oggetti' => conti_oggetti($u),
        'pass' => ['attivo' => conti_pass_attivo($u), 'fino' => conti_pass_fino($u) ? gmdate('c', conti_pass_fino($u)) : null, 'conta' => $u['pass_conta'] ?? null],
        'ricarica' => (bool)($cfg['ricarica_aperta'] ?? false),
        'prima_ricarica' => !empty($cfg['ricarica_aperta']) && empty($u['proprietario']) && conti_prima_ricarica(conti_id((string)$u['email'])),
        'proprietario' => !empty($u['proprietario']),
        'deco_prova' => !empty($u['proprietario']) ? (object)($u['deco_prova'] ?? []) : null,
        'tesori' => (($u['tesori']['giorno'] ?? '') === $oggi) ? array_values((array)$u['tesori']['presi']) : [],
    ];
}
// @ pendente já confirmado pelo robô? liga na conta
function conferma_attesa(string $id): ?array {
    $u = conti_leggi($id);
    if (!$u) return null;
    $at = $u['attesa'] ?? null;
    if ($at && conti_vincolato((string)$at['conta'], $id)) {
        conti_assegna_conta((string)$at['conta'], $id);
        $u = conti_modifica($id, function (array &$u) use ($at) { $u['conta'] = $at['conta']; unset($u['attesa']); return $u; });
    }
    return $u;
}

// ---------- sem sessão ----------
// contador do funil da recarga: apre (abriu a recarga; da = de onde) · pacco (tocou num pacote) · annulla (desistiu no aviso)
if ($acao === 'traccia') {
    if (!conti_limite("traccia|$ip", 120, 3600)) resposta(['ok' => true]);
    $ev = (string)($d['ev'] ?? '');
    if (in_array($ev, ['apre', 'pacco', 'annulla', 'senza', 'pass_apre', 'pass_scelta', 'pass_senza'], true)) conti_traccia($ev, (string)($d['pacco'] ?? ''), (string)($d['da'] ?? ''), conti_sessione_id() ?? '');
    resposta(['ok' => true]);
}
if ($acao === 'codice') {
    $email = strtolower(trim((string)($d['email'] ?? '')));
    if (!conti_email_ok($email)) erro('Écris un e-mail valide.');
    if (conti_e_proprietario($email)) resposta(['inviato' => true]);   // dono: código fixo, nenhum e-mail (não gasta o limite do dia)
    // 21/11: nos picos dos reels o e-mail atrasa; a pessoa pedia de novo e o código novo ANULAVA o anterior.
    // Agora: até 3 códigos valem juntos por 30 min; pedir de novo em menos de 60 s não manda outro e-mail.
    $id = conti_id($email);
    $arq = conti_dir('codici') . "/$id.json";
    $c = json_decode((string)@file_get_contents($arq), true) ?: [];
    $lista = array_values(array_filter((array)($c['codici'] ?? []), fn($x) => (int)($x['scade'] ?? 0) > time()));
    if (isset($c['h']) && (int)($c['scade'] ?? 0) > time()) $lista[] = ['h' => $c['h'], 'scade' => (int)$c['scade']];   // formato antigo
    if ($lista && time() - (int)($c['ultimo'] ?? 0) < 60) resposta(['inviato' => true, 'gia' => true]);
    // limites por pessoa e por conexão (no celular muita gente divide o mesmo IP); o do dia só segura abuso grande
    if (!conti_limite("email|$email", 6, 3600) || !conti_limite("cod-ip|$ip", 60, 3600)) erro('Tu as demandé trop de codes. Réessaie dans une heure.', 429);
    if (!conti_limite('email-giorno', (int)($cfg['email_giorno_max'] ?? 3000), 86400)) erro('Trop de demandes en ce moment. Réessaie dans quelques heures.', 503);
    $cod = (string)random_int(100000, 999999);
    $lista[] = ['h' => hash('sha256', $cod . '|' . $id . '|' . APP_SECRET), 'scade' => time() + 1800];
    $novo = ['codici' => array_slice($lista, -3), 'ultimo' => time(), 'tent' => (int)($c['tent'] ?? 0)];
    file_put_contents($arq, json_encode($novo), LOCK_EX);
    $corpo = "Bonjour !\n\nTon code pour te connecter à France Maison par Maison :\n\n    $cod\n\nIl est valable 30 minutes. Si tu ne l’as pas demandé, ignore cet e-mail : personne ne peut entrer sans le code.\n\nFrance Maison par Maison\nhttps://maisonparmaison.com";
    // no PC (localhost): nunca manda e-mail, devolve o código na resposta para testar
    if (conti_locale()) resposta(['inviato' => true, 'dev_codice' => $cod]);
    [$ok, $info] = conti_smtp($email, "Ton code : $cod", $corpo);
    if (!$ok) {
        error_log("conto codice: $info");
        $novo['codici'] = array_slice($novo['codici'], 0, -1); $novo['ultimo'] = 0;   // não ficou valendo: pode pedir de novo já
        file_put_contents($arq, json_encode($novo), LOCK_EX);
        erro('Impossible d’envoyer l’e-mail pour le moment. Réessaie dans une minute.', 503);
    }
    resposta(['inviato' => true]);
}

if ($acao === 'entra') {
    $email = strtolower(trim((string)($d['email'] ?? '')));
    $cod = preg_replace('/\D/', '', (string)($d['codice'] ?? ''));
    if (!conti_email_ok($email) || strlen($cod) !== 6) erro('Code non valide.');
    $id = conti_id($email);
    if (conti_e_proprietario($email)) {
        if (!conti_limite("prop-ip|$ip", 10, 3600) || !conti_limite('prop', 40, 3600)) erro('Trop de tentatives. Réessaie dans une heure.', 429);
        if (!password_verify($cod, conti_proprietario()['hash'])) erro('Code incorrect. Vérifie l’e-mail et réessaie.');
        $gen = conti_modifica($id, function (array &$u) {
            $u['proprietario'] = true; $u['ultimo_accesso'] = gmdate('c');
            if ((int)($u['saldo'] ?? 0) < 500000) conti_movimento($u, 1000000 - (int)($u['saldo'] ?? 0), 'regalo', 'crédits de test du propriétaire');
            return (int)($u['gen'] ?? 0);
        }, $email);
        conti_sessione_crea($id, $gen);
        resposta(['nuovo' => false, 'profilo' => profilo(conti_leggi($id))]);
    }
    $arq = conti_dir('codici') . "/$id.json";
    $c = json_decode((string)@file_get_contents($arq), true);
    $lista = is_array($c) ? array_values(array_filter((array)($c['codici'] ?? []), fn($x) => (int)($x['scade'] ?? 0) > time())) : [];
    if (is_array($c) && isset($c['h']) && (int)($c['scade'] ?? 0) > time()) $lista[] = ['h' => $c['h'], 'scade' => (int)$c['scade']];
    if (!$lista) { @unlink($arq); erro('Le code a expiré. Demande-en un nouveau.'); }
    $hc = hash('sha256', $cod . '|' . $id . '|' . APP_SECRET);
    $certo = false; foreach ($lista as $x) if (hash_equals((string)$x['h'], $hc)) $certo = true;   // vale qualquer um dos últimos códigos
    if (!$certo) {
        $c['tent'] = (int)($c['tent'] ?? 0) + 1;
        if ($c['tent'] >= 8) { @unlink($arq); erro('Trop de tentatives. Demande un nouveau code.'); }
        file_put_contents($arq, json_encode($c), LOCK_EX);
        erro('Code incorrect. Utilise le code du dernier e-mail et réessaie.');
    }
    @unlink($arq);
    $nuovo = !conti_leggi($id);
    $gen = conti_modifica($id, function (array &$u) { $u['ultimo_accesso'] = gmdate('c'); return (int)($u['gen'] ?? 0); }, $email);
    conti_sessione_crea($id, $gen);
    $uu = conferma_attesa($id);
    $prof = profilo($uu);
    if ($nuovo) resposta(['nuovo' => true, 'profilo' => $prof]);
    // aviso de acesso novo só para contas com algo a proteger (compras ou crediti): nos picos, metade dos e-mails era este
    if (empty($uu['oggetti']) && (int)($uu['saldo'] ?? 0) < 100) resposta(['nuovo' => false, 'profilo' => $prof]);
    // conta que já existia: avisa por e-mail do acesso novo, com o link para sair de todos os dispositivos
    resposta_e_poi(['nuovo' => false, 'profilo' => $prof], function () use ($email, $id, $gen) {
        $link = 'https://maisonparmaison.com/api/conto.php?esci_tutti=' . conti_token_revoca($id, $gen);
        $corpo = "Bonjour !\n\nUne nouvelle connexion a eu lieu sur ton compte France Maison par Maison :\n\n"
            . "• Quand : " . conti_ora_roma() . " (heure de Paris)\n• Appareil : " . conti_dispositivo() . "\n\n"
            . "Si c’est toi, tu n’as rien à faire.\n\n"
            . "Tu ne reconnais pas cette connexion ? Touche ici pour te déconnecter de tous les appareils :\n$link\n\n"
            . "Sans le code qui arrive sur cet e-mail, personne ne peut entrer dans ton compte.\n\nFrance Maison par Maison\nhttps://maisonparmaison.com";
        conti_smtp($email, 'Nouvelle connexion à ton compte', $corpo);
    });
}

// ---------- com sessão ----------
$id = conti_sessione_id();
if ($acao === 'io' && !$id) resposta(['profilo' => null]);
if (!$id) erro('Connecte-toi à ton compte pour continuer.', 401, ['uscito' => true]);
$u = conferma_attesa($id);
if (!$u) { conti_sessione_chiudi(); erro('Compte introuvable. Reconnecte-toi.', 401, ['uscito' => true]); }

if ($acao === 'io') resposta(['profilo' => profilo($u)]);

if ($acao === 'esci') { conti_sessione_chiudi(); resposta([]); }

if ($acao === 'esci_tutti') { conti_revoca_tutti($id); conti_sessione_chiudi(); resposta([]); }

if ($acao === 'collega') {
    $conta = strtolower(ltrim(trim((string)($d['conta'] ?? '')), '@'));
    if (!preg_match('/^[a-z0-9._]{1,30}$/', $conta)) erro('Écris ton nom Instagram, sans espaces.');
    if (!conti_tem_casa($conta)) erro("@$conta n’a pas encore de maison sur la carte. Commente ta ville sous un de nos posts pour en avoir une, puis reviens ici.");
    if (($u['conta'] ?? null) === $conta) resposta(['profilo' => profilo($u)]);
    // dono: usa qualquer casa para testar, na hora, SEM tirar o @ do jogador (não mexe em conte.json)
    if (!empty($u['proprietario'])) resposta(['profilo' => profilo(conti_modifica($id, function (array &$u) use ($conta) { $u['conta'] = $conta; unset($u['attesa']); return $u; }))]);
    $cod = conti_codice_collega($conta, $id);
    $u = conti_modifica($id, function (array &$u) use ($conta, $cod) { $u['attesa'] = ['conta' => $conta, 'codice' => $cod, 'em' => gmdate('c')]; return $u; });
    resposta(['profilo' => profilo(conferma_attesa($id) ?? $u)]);
}

// personagem da passeggiata (opções grátis iguais às de js/personaggio.js OPZ; itens pagos virão da loja, fase 3)
if ($acao === 'personaggio') {
    $p = is_array($d['pg'] ?? null) ? $d['pg'] : [];
    $c = (string)($p['c'] ?? '');
    // 25/11: cabelos para os dois (13), rosto (6), sapatos (6), mais cores
    $CAP = ['corti', 'ciuffo', 'spettinati', 'ricci', 'afro', 'rasati', 'calvo', 'lunghi', 'coda', 'codini', 'trecce', 'caschetto', 'chignon'];
    if (!in_array($c, ['uomo', 'donna'], true)) erro('Choisis Homme ou Femme.');
    $n = fn($k, $max) => (is_int($p[$k] ?? null) && $p[$k] >= 0 && $p[$k] < $max) ? $p[$k] : 0;
    $pg = ['c' => $c, 'pelle' => $n('pelle', 5), 'capelli' => in_array($p['capelli'] ?? '', $CAP, true) ? $p['capelli'] : ($c === 'uomo' ? 'corti' : 'lunghi'),
        'colCap' => $n('colCap', 10), 'maglia' => $n('maglia', 12), 'pant' => $n('pant', 10), 'gonna' => $c === 'donna' && !empty($p['gonna']),
        'faccia' => $n('faccia', 6), 'scarpe' => $n('scarpe', 6)];
    // itens vestidos (03/12: todos grátis): só os do catálogo; 1 por espaço ("slot" em crediti.json);
    // "completo" ocupa também sopra e sotto; o vestito di Natale ainda a testa
    $slotDi = [];
    foreach ((array)(conti_cfg()['personaggio'] ?? []) as $x) $slotDi[(string)$x['id']] = (string)($x['slot'] ?? $x['id']);
    $acc = array_values(array_filter(array_unique(array_map('strval', (array)($p['acc'] ?? []))), fn($a) => isset($slotDi[$a])));
    $ocupa = fn($a) => $a === 'natale' ? ['completo', 'sopra', 'sotto', 'testa'] : (($slotDi[$a] ?? $a) === 'completo' ? ['completo', 'sopra', 'sotto'] : [$slotDi[$a] ?? $a]);
    $usati = []; $ok = [];
    foreach (array_reverse($acc) as $a) { if (array_intersect($ocupa($a), $usati)) continue; $usati = array_merge($usati, $ocupa($a)); $ok[] = $a; }   // o último vestido ganha
    $acc = array_reverse($ok);
    if ($acc) $pg['acc'] = array_slice($acc, 0, 12);
    if (in_array('tifoso', $acc, true)) $pg['squadra'] = $n('squadra', 9);
    $u = conti_modifica($id, function (array &$u) use ($pg) { $u['pg'] = $pg; return $u; });
    resposta(['profilo' => profilo($u)]);
}

// villa / castello (grátis com o pass ativo)
if ($acao === 'compra') {
    [$nuovo, $e] = conti_compra($id, (string)($d['item'] ?? ''));
    if ($e) erro($e);
    resposta(['profilo' => profilo($nuovo)]);
}

// decoração de fora da própria casa (com o pass), sem pontos
if ($acao === 'decora') {
    if (!conti_limite("decora|$id", 40, 3600)) erro('Trop de modifications. Réessaie un peu plus tard.', 429);
    [$nuovo, $e] = conti_decora($id, strtolower(ltrim(trim((string)($d['conta'] ?? '')), '@')), (string)($d['squadra'] ?? ''), (array)($d['extra'] ?? []));
    if ($e) erro($e);
    resposta(['profilo' => profilo($nuovo)]);
}

if ($acao === 'scollega') {
    $u = conti_modifica($id, function (array &$u) { unset($u['attesa']); return $u; });
    resposta(['profilo' => profilo($u)]);
}

// 03/12: os crediti saíram (prêmio do dia, tesouros e recargas)
if (in_array($acao, ['premio', 'tesoro', 'ricarica'], true)) erro('Les crédits n’existent plus : le jeu est maintenant gratuit, et pour la maison et les véhicules, il y a le pass.');

// pass: link de pagamento da oferta escolhida (30/90 dias). conta = @ da casa (opcional): ligado no pagamento,
// se ninguém confirmou esse @ com o código MAISON. Consenso à execução imediata (art. L221-28, 13°, Code de la consommation): quadradinho.
if ($acao === 'pass') {
    $P = (array)($cfg['pass'] ?? []);
    if (empty($P['aperto'])) erro('Le pass arrive bientôt !');
    $o = null;
    foreach ((array)($P['offerte'] ?? []) as $x) if (($x['id'] ?? '') === ($d['offerta'] ?? '') && !empty($x['checkout'])) $o = $x;
    if (!$o) erro('Offre non disponible.');
    if (!empty($u['proprietario'])) erro('Compte du propriétaire : le pass est déjà actif pour les tests.');
    if (empty($d['subito'])) erro('Coche la case pour avoir le pass tout de suite.');
    $conta = strtolower(ltrim(trim((string)($d['conta'] ?? '')), '@'));
    if ($conta !== '' && !preg_match('/^[a-z0-9._]{1,30}$/', $conta)) erro('Écris ton nom Instagram, sans espaces.');
    if ($conta !== '' && empty($u['conta']) && !conti_tem_casa($conta)) erro("@$conta n’a pas encore de maison sur la carte. Commente ta ville sous un de nos posts pour en avoir une.");
    $consenso = 'checkbox ' . gmdate('c');
    @file_put_contents(conti_dir() . '/consensi.log', $consenso . ' pass_' . (string)$o['id'] . ' ' . $id . "\n", FILE_APPEND | LOCK_EX);
    conti_modifica($id, function (array &$u) use ($conta, $o, $consenso) {
        if ($conta !== '' && empty($u['conta'])) $u['pass_conta'] = $conta;
        $u['consenso'] = $consenso . ' pass_' . (string)$o['id'];
        return $u;
    });
    conti_traccia('checkout', 'pass' . substr((string)$o['id'], 1), (string)($d['da'] ?? ''), $id);
    $url = $o['checkout'] . (str_contains($o['checkout'], '?') ? '&' : '?') . 'client_reference_id=c' . $id . '&prefilled_email=' . rawurlencode((string)$u['email']);
    resposta(['url' => $url]);
}

erro('Action inconnue.');
