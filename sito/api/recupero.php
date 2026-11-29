<?php
// Recuperação de carrinho: e-mail em francês (1 vez por pedido) para quem foi ao pagamento da Stripe e não pagou.
// Chamado pelo robô do GitHub (strumenti/ci.mjs) a cada execução, com a CHIAVE_DOWNLOAD.
// ?prova=1 só lista quem receberia, sem enviar. Envia só das 08 às 21 de Roma, 1 h a 72 h depois do abandono/clique,
// e só para pedidos com cara de negócio real (pula e-mail falso, de criança, de escola e nomes de brincadeira).
// Quem já recebeu (este e-mail ou um lembrete manual) fica em negozi/lembretes-inviati.txt.
declare(strict_types=1);
require is_file(__DIR__ . '/../../privato/config.php') ? __DIR__ . '/../../privato/config.php' : __DIR__ . '/../privato/config.php';
header('Content-Type: application/json; charset=utf-8');
if (!hash_equals(CHIAVE_DOWNLOAD, (string)($_GET['chiave'] ?? ''))) { http_response_code(403); exit; }
$prova = !empty($_GET['prova']);

$pasta = CARTELLA . '/negozi';
$arqLembretes = "$pasta/lembretes-inviati.txt";
$cfg = json_decode((string)@file_get_contents(__DIR__ . '/../data/negozio.json'), true) ?: [];
$comuni = json_decode((string)@file_get_contents(__DIR__ . '/../data/comuni.json'), true)['dados'] ?? [];
$nomeComune = [];
foreach ($comuni as $c) $nomeComune[$c[0]] = $c[1];

$agora = time();
$roma = (int)(new DateTimeImmutable('now', new DateTimeZone('Europe/Paris')))->format('G');
$horaOk = $roma >= 8 && $roma < 21;

$pedidos = [];
foreach (glob("$pasta/[0-9][0-9][0-9][0-9][0-9][0-9]-*.json") ?: [] as $a) {
    $p = json_decode((string)file_get_contents($a), true) ?: [];
    if (!empty($p['id'])) $pedidos[$a] = $p;
}
$jaAvisados = array_flip(array_filter(array_map('trim', @file($arqLembretes) ?: [])));
$emailPago = $emailAvisado = $ocupados = [];
foreach ($pedidos as $p) {
    $e = strtolower((string)($p['email'] ?? ''));
    if (($p['pagamento'] ?? '') === 'pagato') $emailPago[$e] = true;
    if (isset($jaAvisados[$p['id']]) || !empty($p['recupero_em'])) $emailAvisado[$e] = true;
    if (($p['stato'] ?? '') === 'approvato') { $k = ($p['istat'] ?? '') . '|' . ($p['prodotto'] ?? ''); $ocupados[$k] = ($ocupados[$k] ?? 0) + 1; }
}

// pedido com cara de negócio real (o mesmo filtro dos lembretes manuais)
function sembraReale(array $p): bool {
    $email = strtolower((string)($p['email'] ?? ''));
    $nome = trim((string)($p['nome'] ?? ''));
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return false;
    [$local, $dominio] = explode('@', $email, 2);
    if (preg_match('/(exemple|example|test|essai|mailinator|yopmail|jetable)/', $dominio)) return false;
    if (preg_match('/^(com|net|org|fr|co|eu)\./', $dominio)) return false;     // "coiffeur@com.fr": domínio inventado
    if (preg_match('/(ecole|college|lycee|ac-[a-z]+\.fr|\.edu|monlycee|ent\.)/', $dominio)) return false;
    // só o primeiro nome (pierre@gmail.com): o endereço quase sempre é de outra pessoa
    if (preg_match('/^(nom|test|essai|foot|exemple|example|asd|aaa|salut|bonjour|jean|pierre|michel|philippe|alain|nicolas|christophe|patrick|daniel|thomas|julien|david|eric|frederic|laurent|olivier|sebastien|stephane|pascal|francois|nicolas|lucas|hugo|louis|gabriel|arthur|jules|leo|maxime|antoine|alexandre|marie|nathalie|isabelle|sylvie|catherine|sophie|julie|camille|emma|lea|chloe|manon|ines|sarah|laura|claire|anne|celine|aurelie)\d*$/', $local)) return false;
    if (preg_match('/(200[5-9]|201\d|0909|1010|1111|1212)/', $local) || preg_match('/\D(0[89]|1[0-6])$/', $local)) return false;   // ano/idade de criança
    if (mb_strlen($nome) < 3 || preg_match('/(.)\1{2,}/iu', $nome)) return false;   // "Us", "Bhoooo", "Ghhhjkjf"
    if (!preg_match('/[aeiouàèéìòù]/iu', $nome)) return false;
    if (preg_match('/(merd|putain|pute|connard|conne|salop|encul|bite|couill|chier|nique|batard)/iu', $nome . ' ' . $local)) return false;
    if (preg_match('/(burger king|mc ?donald|amazon|carrefour|leclerc|auchan|lidl|intermarch|ikea|coca[- ]?cola|total ?energies|kronenbourg|nike|adidas|decathlon|fnac)/iu', $nome)) return false;
    $wa = preg_replace('/\D/', '', (string)($p['whatsapp'] ?? ''));
    if ($wa !== '' && (preg_match('/(\d)\1{5,}/', $wa) || preg_match('/(67){3,}|1234567/', $wa))) return false;
    // precisa de um sinal positivo de negócio: domínio próprio ou palavra de atividade no nome/e-mail
    $gratis = '/^(gmail|googlemail|hotmail|outlook|live|msn|libero|icloud|me|yahoo|virgilio|tiscali|alice|tim|tin|email|fastwebnet|inwind|aruba|pec)\./';
    if (!preg_match($gratis, $dominio)) return true;
    return (bool)preg_match('/(srls?|snc|sas|s\.r\.l|pizzeri|ristorant|trattori|osteri|bar\b|caff[eè]|pasticceri|panific|forno|macelleri|salumeri|alimentar|gelateri|aziend|agricol|agrituris|hotel|b&b|bnb|affittacamer|parrucch|barber|estetic|cartoleri|cartolibreri|librer|tabacch|farmaci|ottic|officin|carrozzeri|ferrament|fiorist|studio|bottega|enoteca|birrifici|boutique|abbigliament|edizioni|tipografi|lavanderi|panific|rosticceri|friggitori|kebab|sushi|pub\b|vineria|cantina|negozio|computer|informatic|telefon|smartphone|cellular|elettronic|elettric|idraulic|edil|costruzion|impres|trattor|agrari|vivai|giardin|falegnam|arred|mobil|ceramic|piastrell|colorifici|vernic|tessil|sartori|calzatur|gioielleri|orologeri|profumeri|erboristeri|parafarmaci|veterinari|toelett|autosalon|concessionari|gomm|moto|bici|cicli|noleggi|lavaggio|autolavaggio|agenzi|immobiliar|assicuraz|commercialist|avvocat|dentist|fisioterap|osteopat|psicolog|nutrizionist|palestr|fitness|gym|scuola|autoscuola|tattoo|tatuaggi|fotograf|tipografi|stamperia|market|supermercat|minimarket|frutta|ortofrutt|pescheri|caseifici|forneri|bottiglieri|tabaccheri|edicola|cartoleri|giocattol|ottica|hotel|albergo|ostello|campeggio|lido|stabiliment|ristor|panin|piadin|pizz|shop|boxe|boxing|sport|birr)/iu', $nome . ' ' . $local);
}

$euro = fn(int $c) => '€' . number_format($c / 100, 2, ',', '.');
$risultato = [];
$inviati = 0;
foreach ($pedidos as $arq => $p) {
    if (($p['stato'] ?? '') !== 'nuovo' || !empty($p['pagamento']) || !empty($p['recupero_em']) || isset($jaAvisados[$p['id']])) continue;
    $quando = strtotime((string)($p['checkout_em'] ?? $p['clic_pagamento'] ?? '')) ?: 0;
    if (!$quando || $agora - $quando < 3600 || $agora - $quando > 72 * 3600) continue;
    $email = strtolower((string)$p['email']);
    if (isset($emailPago[$email]) || isset($emailAvisado[$email])) continue;
    if (!sembraReale($p)) { $risultato[] = ['id' => $p['id'], 'nome' => $p['nome'], 'saltato' => 'non sembra reale']; continue; }

    $piano = (string)($p['piano'] ?? ''); $prod = (string)($p['prodotto'] ?? 'negozio');
    $mis = !empty($p['su_misura']);
    // sur mesure: link próprio (loja + boutique sur mesure num pagamento só)
    $link = $cfg['checkout'][$piano][$mis ? "{$prod}_misura" : $prod] ?? '';
    if ($link === '') continue;
    $link .= (str_contains($link, '?') ? '&' : '?') . http_build_query(['client_reference_id' => $p['id'], 'prefilled_email' => $p['email']]);
    $citta = $nomeComune[$p['istat'] ?? ''] ?? '';
    $posti = 0;
    foreach ($cfg['piani'] ?? [] as $pi) if ($pi['id'] === $piano) $posti = (int)($pi['posti'][$prod] ?? 0);
    $restano = max(1, $posti - ($ocupados[($p['istat'] ?? '') . '|' . $prod] ?? 0));

    $assunto = "Ton commerce à $citta est presque sur la carte 📍";
    $corpo = "Bonjour !\n\nTu as commencé à mettre « {$p['nome']} » sur la carte 3D de France Maison par Maison, à $citta, mais le paiement n’a pas été finalisé.\n\n"
        . 'Les places à ' . $citta . ' sont limitées : ' . ($restano === 1 ? 'il en reste 1' : "il en reste $restano") . ". Termine ici en 1 minute :\n$link\n\n"
        . ($mis ? "🎨 La boutique sur mesure est déjà incluse dans ce lien.\n\n" : '')
        . "• Tu paies par carte bancaire, Apple Pay ou Google Pay (paiement sécurisé par Stripe).\n"
        . "• Besoin d’une facture au nom de ton entreprise ? Réponds à cet e-mail.\n"
        . "• Nous vérifions chaque commerce avant de le publier ; si nous ne l’approuvons pas, nous te remboursons.\n\n"
        . "Si tu as eu un problème avec le paiement, réponds à cet e-mail et on t’aide.\n\n"
        . "France Maison par Maison\nhttps://maisonparmaison.com";

    if ($prova || !$horaOk || $inviati >= 15) { $risultato[] = ['id' => $p['id'], 'nome' => $p['nome'], 'citta' => $citta, 'email' => $p['email'], 'invio' => $prova ? 'prova' : 'dopo']; continue; }
    [$ok, $info] = smtp('contact@maisonparmaison.com', $p['email'], $assunto, $corpo);
    $risultato[] = ['id' => $p['id'], 'nome' => $p['nome'], 'citta' => $citta, 'ok' => $ok, 'info' => substr($info, 0, 120)];
    if ($ok) {
        $inviati++;
        $p['recupero_em'] = gmdate('c');
        file_put_contents($arq, json_encode($p, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
        file_put_contents($arqLembretes, $p['id'] . "\n", FILE_APPEND | LOCK_EX);
        $emailAvisado[$email] = true;
    }
}
echo json_encode(['ora_roma' => $roma, 'inviati' => $inviati, 'pedidos' => $risultato], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

function smtp(string $de, string $para, string $assunto, string $corpo): array {
    if (!defined('SMTP_PASSWORD') || SMTP_PASSWORD === '') return [false, 'sem SMTP_PASSWORD'];
    $s = @stream_socket_client('ssl://smtp.hostinger.com:465', $en, $es, 20);
    if (!$s) return [false, "conexão: $es"];
    stream_set_timeout($s, 20);
    $ler = function () use ($s) { $r = ''; while (($l = fgets($s, 1024)) !== false) { $r .= $l; if (strlen($l) < 4 || $l[3] === ' ') break; } return $r; };
    $cmd = function (string $c, string $espera) use ($s, $ler) { fwrite($s, "$c\r\n"); $r = $ler(); if (strpos($r, $espera) !== 0) throw new RuntimeException(trim($r)); return $r; };
    try {
        $r = $ler(); if (strpos($r, '220') !== 0) throw new RuntimeException(trim($r));
        $cmd('EHLO maisonparmaison.com', '250');
        $cmd('AUTH LOGIN', '334');
        $cmd(base64_encode($de), '334');
        $cmd(base64_encode(SMTP_PASSWORD), '235');
        $cmd("MAIL FROM:<$de>", '250');
        $cmd("RCPT TO:<$para>", '25');
        $cmd('DATA', '354');
        $cab = implode("\r\n", [
            "From: France Maison par Maison <$de>", "To: <$para>", "Reply-To: $de", 'Subject: =?UTF-8?B?' . base64_encode($assunto) . '?=',
            'Date: ' . date('r'), 'Message-ID: <' . bin2hex(random_bytes(12)) . '@maisonparmaison.com>',
            'MIME-Version: 1.0', 'Content-Type: text/plain; charset=UTF-8', 'Content-Transfer-Encoding: base64',
        ]);
        $corpo = str_replace(["\r\n", "\n"], ["\n", "\r\n"], $corpo);
        $r = $cmd($cab . "\r\n\r\n" . rtrim(chunk_split(base64_encode($corpo), 76, "\r\n")) . "\r\n.", '250');
        fwrite($s, "QUIT\r\n");
        return [true, trim($r)];
    } catch (RuntimeException $e) {
        return [false, $e->getMessage()];
    } finally { fclose($s); }
}
