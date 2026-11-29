<?php
// Webhook da Stripe: confere a assinatura e passa o pagamento para _pagamenti.php (recargas, lojas, decoração, Noël).
// No painel da Stripe: Développeurs > Webhooks > Ajouter un endpoint
//   URL https://maisonparmaison.com/api/stripe.php
//   eventos: checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed,
//            checkout.session.expired, charge.refunded, charge.dispute.created
//   copie o "Signing secret" (whsec_...) para STRIPE_WEBHOOK_SECRET no privato/config.php.
// Os Payment Links levam metadata "prodotto"/"offerta" (strumenti/stripe-links.mjs cria tudo) e o site acrescenta
// ?client_reference_id=<código> ao link: é assim que o pagamento acha a conta, o pedido ou a loja.
declare(strict_types=1);
require_once is_file(__DIR__ . '/../../privato/config.php') ? __DIR__ . '/../../privato/config.php' : __DIR__ . '/../privato/config.php';
require_once __DIR__ . '/_pagamenti.php';

$corpo = (string)file_get_contents('php://input');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !defined('STRIPE_WEBHOOK_SECRET') || !STRIPE_WEBHOOK_SECRET || !stripe_assinatura_ok($corpo, (string)($_SERVER['HTTP_STRIPE_SIGNATURE'] ?? ''), STRIPE_WEBHOOK_SECRET)) {
    http_response_code(400); echo 'assinatura inválida'; exit;
}
$ev = json_decode($corpo, true) ?: [];
$tipo = (string)($ev['type'] ?? '');
$o = $ev['data']['object'] ?? [];

// pagamento → dados do link (para achar de novo em reembolso/contestação, que só trazem o payment_intent)
$idx = CARTELLA . '/stripe-pagamenti.json';
$sessao = function (array $s) use ($idx): array {
    $r = ['ref' => (string)($s['client_reference_id'] ?? ''), 'prodotto' => (string)($s['metadata']['prodotto'] ?? ''), 'offerta' => (string)($s['metadata']['offerta'] ?? ''),
        'email' => (string)($s['customer_details']['email'] ?? $s['customer_email'] ?? ''), 'valore' => round(((int)($s['amount_total'] ?? 0)) / 100, 2),
        'valuta' => strtoupper((string)($s['currency'] ?? 'eur')), 'transazione' => (string)($s['payment_intent'] ?? $s['id'] ?? '')];
    if (!empty($s['payment_intent'])) {
        $fh = fopen($idx, 'c+'); flock($fh, LOCK_EX);
        $I = json_decode((string)stream_get_contents($fh), true) ?: [];
        $I[$s['payment_intent']] = $r + ['em' => gmdate('c')];
        ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($I, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)); flock($fh, LOCK_UN); fclose($fh);
    }
    return $r;
};
$doPI = function (string $pi) use ($idx): ?array { $I = json_decode((string)@file_get_contents($idx), true) ?: []; return $I[$pi] ?? null; };

// isolamento: se a conta Stripe também atende o UK, os eventos dele chegam aqui. Só vale sessão com metadata
// progetto=fr (stripe-links.mjs põe em todos os links); reembolso/contestação só acham o que está no índice francês.
if (str_starts_with($tipo, 'checkout.session.') && ($o['metadata']['progetto'] ?? '') !== 'fr') {
    file_put_contents(CARTELLA . '/stripe.log', gmdate('c') . " $tipo " . ($ev['id'] ?? '') . " ignorado (não é da França)\n", FILE_APPEND | LOCK_EX);
    http_response_code(200); echo 'ok'; exit;
}

$r = null; $evento = '';
switch ($tipo) {
    case 'checkout.session.completed':
        $r = $sessao($o);
        // cartão: já vem pago; SEPA e outros meios lentos: "unpaid" agora, confirma depois (async_payment_succeeded)
        $evento = ($o['payment_status'] ?? '') === 'paid' ? 'pagato' : 'in_attesa';
        break;
    case 'checkout.session.async_payment_succeeded': $r = $sessao($o); $evento = 'pagato'; break;
    case 'checkout.session.async_payment_failed': $r = $sessao($o); $evento = 'annullato'; break;
    case 'checkout.session.expired': $r = $sessao($o); $evento = 'abbandonato'; break;
    case 'charge.refunded':
        // só reembolso total desfaz a compra; parcial fica só no registro
        $r = $doPI((string)($o['payment_intent'] ?? ''));
        $evento = (int)($o['amount_refunded'] ?? 0) >= (int)($o['amount'] ?? 1) ? 'rimborsato' : 'rimborso_parziale';
        break;
    case 'charge.dispute.created': $r = $doPI((string)($o['payment_intent'] ?? '')); $evento = 'rimborsato'; break;
}
$log = CARTELLA . '/stripe.log';
file_put_contents($log, gmdate('c') . " $tipo " . ($ev['id'] ?? '') . " $evento " . ($r['ref'] ?? '-') . ' ' . ($r['prodotto'] ?? '-') . "\n", FILE_APPEND | LOCK_EX);
if ($r && in_array($evento, ['pagato', 'rimborsato', 'annullato', 'abbandonato'], true)) pagamento_processa(['evento' => $evento] + $r);
http_response_code(200);
echo 'ok';

// cabeçalho "Stripe-Signature: t=...,v1=...": HMAC-SHA256 de "t.corpo" com o segredo; aceita até 5 min de diferença
function stripe_assinatura_ok(string $corpo, string $cab, string $segredo): bool {
    $t = null; $v1 = [];
    foreach (explode(',', $cab) as $parte) {
        [$k, $v] = array_pad(explode('=', trim($parte), 2), 2, '');
        if ($k === 't') $t = $v; elseif ($k === 'v1') $v1[] = $v;
    }
    if (!$t || !ctype_digit($t) || !$v1 || abs(time() - (int)$t) > 300) return false;
    $esperado = hash_hmac('sha256', "$t.$corpo", $segredo);
    foreach ($v1 as $v) if (hash_equals($esperado, $v)) return true;
    return false;
}
