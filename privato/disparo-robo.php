<?php
// Acorda o robô do GitHub (workflow "aggiorna.yml") a cada 10 min, chamado pelo CRON da Hostinger.
// Motivo (29/11/2026): o agendamento do próprio GitHub ("*/10") atrasa demais em repositório grátis
// (Itália e UK: média de 1 rodada a cada ~4h40). O cron da Hostinger é pontual.
// Cron no hPanel (Avançado → Cron Jobs), a cada 10 minutos:
//   /usr/bin/php /home/u383763408/domains/maisonparmaison.com/public_html/privato/disparo-robo.php
// Token: GITHUB_DISPARO_TOKEN no config.php = token fine-grained SÓ do repo maisonparmaison/france3d, permissão
// "Actions: Read and write" (nada de Contents/Secrets). Só roda pela linha de comando (cron), nunca pela internet.
declare(strict_types=1);
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require __DIR__ . '/config.php';
const REPO = 'maisonparmaison/france3d';
$log = (defined('CARTELLA') ? CARTELLA : __DIR__ . '/dati') . '/disparo-robo.log';
function registra(string $log, string $msg): void {
    @mkdir(dirname($log), 0750, true);
    $linhas = is_file($log) ? array_slice(file($log, FILE_IGNORE_NEW_LINES) ?: [], -200) : [];   // guarda só as últimas 200
    $linhas[] = gmdate('c') . ' ' . $msg;
    file_put_contents($log, implode("\n", $linhas) . "\n", LOCK_EX);
}
function gh(string $metodo, string $rota, ?array $corpo = null): array {
    $ch = curl_init('https://api.github.com/repos/' . REPO . $rota);
    curl_setopt_array($ch, [
        CURLOPT_CUSTOMREQUEST => $metodo, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20,
        CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . GITHUB_DISPARO_TOKEN, 'Accept: application/vnd.github+json', 'X-GitHub-Api-Version: 2022-11-28', 'User-Agent: maisonparmaison-cron', 'Content-Type: application/json'],
        CURLOPT_POSTFIELDS => $corpo === null ? null : json_encode($corpo),
    ]);
    $txt = (string)curl_exec($ch); $st = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch);
    return [$st, $st === 0 ? $err : $txt];
}
if (!defined('GITHUB_DISPARO_TOKEN') || GITHUB_DISPARO_TOKEN === '' || str_starts_with(GITHUB_DISPARO_TOKEN, 'COLE_')) { registra($log, 'sem GITHUB_DISPARO_TOKEN'); exit(1); }
// já tem rodada na fila ou rodando? não empilha outra (o workflow também tem "concurrency")
foreach (['in_progress', 'queued'] as $s) {
    [$st, $txt] = gh('GET', "/actions/runs?status=$s&per_page=1");
    if ($st === 200 && (json_decode($txt, true)['total_count'] ?? 0) > 0) { registra($log, "pulado: já existe rodada $s"); exit(0); }
}
[$st, $txt] = gh('POST', '/actions/workflows/aggiorna.yml/dispatches', ['ref' => 'main']);
registra($log, $st === 204 ? 'disparado' : "ERRO $st " . substr(preg_replace('/\s+/', ' ', $txt), 0, 200));
exit($st === 204 ? 0 : 1);
