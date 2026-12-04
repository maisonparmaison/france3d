<?php
// Efeito de cada pagamento no jogo (recargas, lojas, sur mesure, decoração, Noël). Chamado por api/stripe.php.
// Não é chamado direto pelo navegador. Recebe o pagamento já "traduzido" do formato da Stripe:
//   evento      'pagato' | 'rimborsato' | 'annullato' | 'abbandonato'
//   ref         client_reference_id do link: c<id da conta> (recarga), <id pedido loja/decoração>, <id loja>[-DD] (Noël)
//   transazione id do pagamento (payment_intent da Stripe)
//   valore      em euros · valuta · email do comprador
//   prodotto    metadata "prodotto" do Payment Link: pass | crediti | negozio | negozio_misura | cartellone | decora | natale
//   offerta     metadata "offerta": p30/p90 no pass; id do pacote (p5, p10…) nas recargas; negozio/avvento/sponsor no Noël
declare(strict_types=1);

function pagamento_processa(array $r): void {
    $pasta = CARTELLA . '/negozi';
    if (!is_dir($pasta)) mkdir($pasta, 0750, true);
    $evento = (string)$r['evento']; $ref = (string)$r['ref']; $prod = (string)$r['prodotto'];
    $registro = ['em' => gmdate('c'), 'evento' => $evento, 'ref' => $ref, 'transazione' => (string)$r['transazione'],
        'valore' => $r['valore'], 'valuta' => (string)$r['valuta'], 'prodotto' => $prod, 'offerta' => (string)$r['offerta']];
    file_put_contents("$pasta/pagamenti.jsonl", json_encode($registro, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
    $email = (string)$r['email'];

    // PASS (04/12, igual Itália 03/12): ref = c<id da conta>, senão pelo e-mail; offerta = p30/p90 (crediti.json pass.offerte)
    if ($prod === 'pass') {
        require_once __DIR__ . '/_conti.php';
        $st = in_array($evento, ['pagato', 'rimborsato'], true) ? $evento : '';
        $esito = ($st !== '' && $registro['transazione'] !== '')
            ? conti_pass_pagamento($email, $ref, $registro['offerta'], $registro['transazione'], $st, $registro['valore'])
            : (string)$registro['valore'];   // carrinho abandonado etc.: só registra (funil)
        file_put_contents(conti_dir() . '/pass.log', gmdate('c') . " $evento {$registro['transazione']} {$registro['offerta']} $esito\n", FILE_APPEND | LOCK_EX);
        if ($st !== '' && defined('EMAIL_AVVISI') && EMAIL_AVVISI) @mail(EMAIL_AVVISI, ($st === 'pagato' ? 'PAGO Pass' : 'REEMBOLSO Pass') . ": {$registro['valore']} {$registro['valuta']}", "Pass France: $evento {$registro['offerta']}\nResultado: $esito", 'From: ' . EMAIL_AVVISI);
        return;
    }

    // recarga de créditos 💰 (ref = c<id da conta>; sem ref, acha a conta pelo e-mail do comprador). 04/12: recargas fechadas
    // (ricarica_aperta=false, links desativados na Stripe); fica para reembolso de recarga antiga
    if ($prod === 'crediti') {
        require_once __DIR__ . '/_conti.php';
        if (in_array($evento, ['pagato', 'rimborsato'], true) && $registro['transazione'] !== '') {
            $esito = conti_ricarica($email, $ref, '', $prod, $registro['transazione'], $evento, $registro['valore'], $registro['offerta']);
            file_put_contents(conti_dir() . '/ricariche.log', gmdate('c') . " $evento {$registro['transazione']} $esito\n", FILE_APPEND | LOCK_EX);
        } else {   // carrinho abandonado etc.: só registra (funil da recarga)
            file_put_contents(conti_dir() . '/ricariche.log', gmdate('c') . " $evento {$registro['transazione']} {$registro['valore']}\n", FILE_APPEND | LOCK_EX);
        }
        return;
    }

    // ---------- Noël sur la carte: registra, ATIVA SOZINHO em data/natale.json e avisa por e-mail ----------
    // ref = <id da loja>[-DD p/ Avvento] (node strumenti/natale.mjs link <id> [DD]); reembolso desativa só o que aquela compra ligou.
    if ($prod === 'natale') {
        $offNat = in_array($registro['offerta'], ['negozio', 'avvento', 'sponsor'], true) ? $registro['offerta'] : null;
        $logNat = CARTELLA . '/natale-pagamenti.jsonl';
        $esito = in_array($evento, ['pagato', 'rimborsato'], true) ? $evento : '';
        if ($esito === '') return;
        preg_match('/^(\d{6}-[0-9a-f]{8})(?:-(\d{2}))?$/', $ref, $m);
        $neg = $m[1] ?? ''; $dia = isset($m[2]) ? date('Y') . "-12-{$m[2]}" : '';
        $ped = $neg !== '' && is_file("$pasta/$neg.json") ? (json_decode((string)file_get_contents("$pasta/$neg.json"), true) ?: []) : [];
        $com = array_values(array_filter(json_decode((string)@file_get_contents(CARTELLA . '/../config-gioco/commerci.json'), true) ?: [], fn($c) => ($c['id'] ?? '') === $neg));
        $nome = (string)($com[0]['nome'] ?? $ped['nome'] ?? $neg);
        // o mesmo aviso pode chegar 2×: não reativa o que foi reembolsado nem repete o e-mail
        $antes = []; $ligou = '';
        foreach (array_filter(explode("\n", (string)@file_get_contents($logNat))) as $l) {
            $x = json_decode($l, true); if (($x['transazione'] ?? '') !== $registro['transazione']) continue;
            $antes[] = $x['esito'] ?? ''; if (($x['esito'] ?? '') === 'pagato' && $ligou === '') $ligou = (string)($x['mapa'] ?? '');
        }
        $offEf = $esito === 'rimborsato' && str_contains($ligou, 'Ganhou o Negozio') ? 'negozio' : $offNat;
        if ($esito === 'pagato' && in_array('rimborsato', $antes, true)) $ativ = 'IGNORADO: compra já reembolsada';
        elseif ($esito === 'pagato' && in_array('pagato', $antes, true)) $ativ = 'REPETIDO: já processado';
        elseif ($esito === 'rimborsato' && in_array('rimborsato', $antes, true)) $ativ = 'REPETIDO: reembolso já processado';
        elseif (!$offNat) $ativ = "ERRO: oferta desconhecida ('{$registro['offerta']}')";
        elseif ($neg === '' || (!$com && !$ped)) $ativ = "ERRO: loja não encontrada (ref '$ref')";
        else $ativ = natale_aplica((string)$offEf, $neg, $dia, $esito === 'pagato');
        file_put_contents($logNat, json_encode(['em' => gmdate('c'), 'esito' => $esito, 'offerta' => $offNat, 'negozio' => $neg, 'nome' => $nome, 'giorno' => $dia,
            'transazione' => $registro['transazione'], 'valore' => $registro['valore'], 'email' => $email, 'mapa' => $ativ], JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
        if (defined('EMAIL_AVVISI') && EMAIL_AVVISI && !str_starts_with($ativ, 'REPETIDO')) {
            $falhou = !str_starts_with($ativ, 'ATIVADO') && !str_starts_with($ativ, 'DESATIVADO');
            @mail(EMAIL_AVVISI, ($falhou ? '⚠️ ' : '') . ($esito === 'pagato' ? 'PAGO Noël' : 'REEMBOLSO Noël') . ": $nome ($offNat" . ($dia ? " $dia" : '') . ')',
                "Noël France: $offNat · loja $neg · {$registro['valore']} {$registro['valuta']}\nMapa: $ativ\n(ver tudo: node strumenti/natale.mjs lista)", 'From: ' . EMAIL_AVVISI);
        }
        return;
    }

    // carrinho abandonado (o link de pagamento expirou sem pagar): marca o pedido da loja
    if ($evento === 'abbandonato') {
        $alvo = null;
        if (preg_match('/^\d{6}-[0-9a-f]{8}$/', $ref) && is_file("$pasta/$ref.json")) $alvo = "$pasta/$ref.json";
        elseif (($em = strtolower(trim($email))) !== '') {
            $arqs = glob("$pasta/[0-9][0-9][0-9][0-9][0-9][0-9]-*.json") ?: [];
            rsort($arqs);   // o mais recente primeiro (o id começa pela data)
            foreach ($arqs as $a) {
                $p = json_decode((string)file_get_contents($a), true) ?: [];
                if (strtolower((string)($p['email'] ?? '')) === $em && ($p['pagamento'] ?? '') !== 'pagato') { $alvo = $a; break; }
            }
        }
        if ($alvo) {
            $p = json_decode((string)file_get_contents($alvo), true) ?: [];
            if (($p['pagamento'] ?? '') !== 'pagato') {
                $p['checkout'] = 'abbandonato';
                $p['checkout_em'] = $registro['em'];
                file_put_contents($alvo, json_encode($p, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
            }
        }
        return;
    }

    $novo = in_array($evento, ['pagato', 'rimborsato', 'annullato'], true) ? $evento : null;
    if (!$novo || !preg_match('/^\d{6}-[0-9a-f]{8}$/', $ref)) return;

    // casa decorada (api/decora.php): pago liga por N dias (data/negozio.json decora.giorni), somados ao fim da decoração
    // ainda ativa da mesma casa (botão "Renouveler"); reembolso desliga na hora
    $pastaDec = CARTELLA . '/decori';
    if (is_file("$pastaDec/$ref.json")) {
        $p = json_decode((string)file_get_contents("$pastaDec/$ref.json"), true) ?: [];
        if ($novo === 'pagato' && empty($p['scade'])) {
            $cfg = json_decode((string)@file_get_contents(__DIR__ . '/../data/negozio.json'), true) ?: [];
            $giorni = max(1, (int)($cfg['decora']['giorni'] ?? 30));
            $base = time();
            foreach (glob("$pastaDec/[0-9][0-9][0-9][0-9][0-9][0-9]-*.json") ?: [] as $a) {
                $q = json_decode((string)file_get_contents($a), true) ?: [];
                if (($q['id'] ?? '') === $ref || ($q['conta'] ?? '') !== ($p['conta'] ?? '') || !in_array($q['pagamento'] ?? '', ['pagato', 'omaggio'], true) || ($q['stato'] ?? '') === 'rimosso') continue;
                $base = max($base, (int)strtotime((string)($q['scade'] ?? '')));
            }
            $p['attivo_da'] = gmdate('c');
            $p['scade'] = gmdate('c', $base + $giorni * 86400);
            if ($base > time()) $p['rinnovo'] = true;
        }
        // aviso repetido não desfaz um reembolso
        if (!($novo === 'pagato' && ($p['pagamento'] ?? '') === 'rimborsato')) $p['pagamento'] = $novo;
        $p['transazione'] = $registro['transazione'];
        $p['valore'] = $registro['valore'];
        $p['pagamento_em'] = $registro['em'];
        file_put_contents("$pastaDec/$ref.json", json_encode($p, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
        rigeneraDecori($pastaDec, __DIR__ . '/../data/decori.json');
        return;
    }

    // pedido de loja / outdoor; "negozio_misura" = loja + boutique sur mesure no mesmo pagamento
    if (is_file("$pasta/$ref.json")) {
        $p = json_decode((string)file_get_contents("$pasta/$ref.json"), true) ?: [];
        $campos = $prod === 'negozio_misura' ? ['pagamento', 'pagamento_su_misura'] : ['pagamento'];
        foreach ($campos as $campo) {
            if ($novo === 'pagato' && ($p[$campo] ?? '') === 'rimborsato') continue;
            $p[$campo] = $novo;
            $p[$campo === 'pagamento' ? 'transazione' : 'transazione_su_misura'] = $registro['transazione'];
            $p[$campo . '_em'] = $registro['em'];
        }
        file_put_contents("$pasta/$ref.json", json_encode($p, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);
    }
}

// liga/desliga uma compra do Noël em data/natale.json (com trava: dois pagamentos ao mesmo tempo não se apagam)
// Avent num dia já vendido ou Sponsor já vendido: não toma o lugar de ninguém, liga só a boutique de Noël e avisa
function natale_aplica(string $off, string $neg, string $dia, bool $liga): string {
    $arq = __DIR__ . '/../data/natale.json';
    $fh = @fopen($arq, 'c+'); if (!$fh) return 'ERRO: não abriu data/natale.json';
    flock($fh, LOCK_EX);
    $nat = json_decode((string)stream_get_contents($fh), true) ?: [];
    $nat += ['sponsor' => null, 'negozi' => [], 'avvento' => [], 'bonus' => 2];
    $nat['avvento'] = (array)$nat['avvento'];
    $addNeg = function () use (&$nat, $neg) { if (!in_array($neg, $nat['negozi'], true)) $nat['negozi'][] = $neg; };
    if ($liga) {
        if ($off === 'avvento') {
            $dono = (string)($nat['avvento'][$dia] ?? '');
            if (!preg_match('/^\d{4}-12-(0[1-9]|1\d|2[0-4])$/', $dia)) { $addNeg(); $r = "NÃO ATIVOU o Avent: sem dia válido no link ('$dia'). Ganhou o Negozio di Natale; ative o dia com natale.mjs avvento"; }
            elseif ($dono !== '' && $dono !== $neg) { $addNeg(); $r = "NÃO ATIVOU o Avent: $dia já é de outra loja ($dono). Ganhou o Negozio di Natale; combine outro dia ou reembolse a diferença"; }
            else { $nat['avvento'][$dia] = $neg; ksort($nat['avvento']); $r = "ATIVADO: Avent $dia"; }
        } elseif ($off === 'sponsor') {
            $sp = (string)($nat['sponsor']['id'] ?? '');
            if ($sp !== '' && $sp !== $neg) { $addNeg(); $r = "NÃO ATIVOU o sponsor: já é de outra loja ($sp). Ganhou o Negozio di Natale; reembolse a diferença"; }
            else { $nat['sponsor'] = ['id' => $neg]; $r = 'ATIVADO: sponsor officiel'; }
        } else { $addNeg(); $r = 'ATIVADO: boutique de Noël'; }
    } else {
        if ($off === 'avvento') { if ($dia !== '' && ($nat['avvento'][$dia] ?? '') === $neg) unset($nat['avvento'][$dia]); }
        elseif ($off === 'sponsor') { if (($nat['sponsor']['id'] ?? '') === $neg) $nat['sponsor'] = null; }
        else $nat['negozi'] = array_values(array_filter($nat['negozi'], fn($x) => $x !== $neg));
        $r = 'DESATIVADO (reembolso/contestação)';
    }
    if ($nat['avvento'] === []) $nat['avvento'] = new stdClass();   // continua {} no JSON
    ftruncate($fh, 0); rewind($fh);
    fwrite($fh, json_encode($nat, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . "\n");
    fflush($fh); flock($fh, LOCK_UN); fclose($fh);
    return $r;
}

// lista pública das decorações ativas (o site lê data/decori.json): a compra mais recente de cada conta vale
// (amministra.mjs "decori rimuovi" refaz a mesma lista no PC)
function rigeneraDecori(string $pasta, string $destino): void {
    $agora = time(); $por = [];
    foreach (glob("$pasta/[0-9][0-9][0-9][0-9][0-9][0-9]-*.json") ?: [] as $a) {
        $p = json_decode((string)file_get_contents($a), true) ?: [];
        if (!in_array($p['pagamento'] ?? '', ['pagato', 'omaggio'], true) || ($p['stato'] ?? '') === 'rimosso' || strtotime((string)($p['scade'] ?? '')) <= $agora) continue;
        $c = (string)$p['conta'];
        if (!isset($por[$c]) || strcmp((string)$p['attivo_da'], (string)$por[$c]['attivo_da']) > 0) $por[$c] = $p;
    }
    $lista = array_values(array_map(fn($p) => ['id' => $p['id'], 'conta' => $p['conta'], 'da' => $p['da'] ?? '', 'squadra' => $p['squadra'] ?? '', 'extra' => $p['extra'] ?? [], 'attivo_da' => $p['attivo_da'] ?? '', 'scade' => $p['scade']] + (!empty($p['sp']) ? ['sp' => true] : []), $por));
    $tmp = "$destino.tmp";
    file_put_contents($tmp, json_encode(['agg' => gmdate('c'), 'decori' => $lista], JSON_UNESCAPED_UNICODE), LOCK_EX);
    rename($tmp, $destino);
}
