<?php
// Copie para config.php e preencha. Esta pasta fica FORA da pasta pública do site (public_html).
// Enviar para a hospedagem: node strumenti/pubblica.mjs --privato   (config.php nunca vai para o GitHub)
// Tudo aqui é SÓ da França: nunca copie valores do config.php da Itália ou do UK.
define('APP_SECRET', 'chave secreta do app da Meta da França (Paramètres > Général > Clé secrète)');
define('VERIFY_TOKEN', 'uma senha que você inventa e repete no painel de webhooks da Meta');
define('CHIAVE_DOWNLOAD', 'outra senha longa, usada pelo atualizador para baixar as stories');
define('CARTELLA', __DIR__ . '/dati');
// e-mail: senha da caixa contact@maisonparmaison.com (Hostinger > E-mails)
define('SMTP_PASSWORD', '');
define('BREVO_API_KEY', '');   // opcional (só se usar Brevo para e-mails)
// pagamentos: "Signing secret" (whsec_...) do endpoint https://maisonparmaison.com/api/stripe.php
// A chave secreta da Stripe (sk_...) NÃO fica aqui: só no PC, em config/stripe.json (strumenti/stripe-links.mjs).
define('STRIPE_WEBHOOK_SECRET', '');
// e-mail que recebe aviso de pagamento / pedido novo (pode ser o seu pessoal)
define('EMAIL_AVVISI', '');
// robô a cada 10 min (privato/disparo-robo.php, cron da Hostinger): token fine-grained SÓ do repo france3d, "Actions: Read and write"
define('GITHUB_DISPARO_TOKEN', '');
