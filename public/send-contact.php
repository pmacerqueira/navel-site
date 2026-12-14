<?php
/**
 * Envio de formulário de contacto — Navel
 * Recebe POST e envia email para comercial@navel.pt
 * Assunto: [Orçamento] Nome <email@cliente>
 * Sem consentimento (consent=1) não envia e-mail.
 * Requer PHP no servidor (cPanel).
 *
 * Segurança: sanitização de inputs, rate limit por IP, sem expor erros ao utilizador.
 */
header('Content-Type: text/html; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store');

/** URL canónica do site (sem www), alinhada com .htaccess e meta tags */
$siteOrigin = 'https://navel.pt';
$allowedOrigins = ['https://navel.pt', 'https://www.navel.pt'];

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  header('Location: ' . $siteOrigin . '/contacto?error=method');
  exit;
}

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$referer = $_SERVER['HTTP_REFERER'] ?? '';
$originOk = in_array($origin, $allowedOrigins, true);
$refererOk = false;
foreach ($allowedOrigins as $allowed) {
  if (str_starts_with($referer, $allowed . '/')) {
    $refererOk = true;
    break;
  }
}
if (!$originOk && !$refererOk) {
  http_response_code(403);
  exit;
}

// Honeypot: bots preenchem; pessoas não vêem o campo.
// `navel_hp` não parece um site — `company_website` era preenchido pelo
// autofill do Chrome e o pedido real saía com ?sent=1 sem e-mail.
// O nome antigo continua recusado (bots e HTML em cache). Sem agradecimento.
$honeypotFilled = trim((string)($_POST['navel_hp'] ?? '')) !== ''
  || trim((string)($_POST['company_website'] ?? '')) !== '';
if ($honeypotFilled) {
  header('Location: ' . $siteOrigin . '/contacto?error=send');
  exit;
}

// ——— Rate limit: máx. 5 envios por 15 minutos por IP ———
$ip = $_SERVER['REMOTE_ADDR'] ?? '';
$rateDir = sys_get_temp_dir() . '/navel_contact_rate';
if (!is_dir($rateDir)) {
  @mkdir($rateDir, 0755, true);
}
$rateFile = $rateDir . '/' . md5($ip) . '.txt';
$now = time();
$window = 15 * 60; // 15 min
$maxRequests = 5;
$attempts = [];
if (file_exists($rateFile)) {
  $content = file_get_contents($rateFile);
  $attempts = array_filter(array_map('intval', explode("\n", trim($content))), function ($t) use ($now, $window) {
    return ($now - $t) < $window;
  });
}
if (count($attempts) >= $maxRequests) {
  header('Location: ' . $siteOrigin . '/contacto?error=limit');
  exit;
}
$attempts[] = $now;
file_put_contents($rateFile, implode("\n", array_slice($attempts, -$maxRequests)));

// ——— Sanitização e limites de tamanho ———
$maxName = 200;
$maxSubject = 300;
$maxMessage = 10000;
$maxPhone = 40;

$name    = trim($_POST['name'] ?? '');
$email   = trim($_POST['email'] ?? '');
$subject = trim($_POST['subject'] ?? '');
$message = trim($_POST['message'] ?? '');
$phone   = trim((string)($_POST['phone'] ?? $_POST['telefone'] ?? ''));

$name    = mb_substr(strip_tags($name), 0, $maxName);
$email   = filter_var($email, FILTER_SANITIZE_EMAIL);
$subject = mb_substr(strip_tags($subject), 0, $maxSubject);
$message = mb_substr(strip_tags($message), 0, $maxMessage);
$phone   = mb_substr(strip_tags($phone), 0, $maxPhone);

$consent = $_POST['consent'] ?? null;
$consentGiven = is_string($consent) && trim($consent) === '1';

if (empty($name) || empty($email) || empty($subject) || empty($message) || !$consentGiven) {
  header('Location: ' . $siteOrigin . '/contacto?error=missing');
  exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
  header('Location: ' . $siteOrigin . '/contacto?error=invalid');
  exit;
}

// Prevenir header injection: remover caracteres de control em headers de email
$email = str_replace(["\r", "\n", "\0"], '', $email);
$name = str_replace(["\r", "\n", "\0"], '', $name);
$subject = str_replace(["\r", "\n", "\0"], '', $subject);
$phone = str_replace(["\r", "\n", "\0"], '', $phone);

$to = 'comercial@navel.pt';
// Assunto identifica quem escreveu. O From fica no domínio para SPF/DKIM.
$subjectName = trim(str_replace(['<', '>', '"'], '', $name));
if (mb_strlen($subjectName) > 80) {
  $subjectName = mb_substr($subjectName, 0, 79) . '…';
}
$subjectRaw = '[Orçamento] ' . $subjectName . ' <' . $email . '>';
$subjectLine = '=?UTF-8?B?' . base64_encode($subjectRaw) . '?=';
$phoneLine = $phone !== '' ? $phone : 'não indicado';
$body = "Nome: " . $name . "\n"
  . "Email: " . $email . "\n"
  . "Telefone: " . $phoneLine . "\n"
  . "Assunto: " . $subject . "\n"
  . "\n"
  . "Mensagem:\n"
  . $message . "\n";

// From fixo no domínio: o e-mail do visitante vai só em Reply-To.
// Evita injecção de cabeçalhos e que o servidor envie em nome de terceiros.
$headers = "From: Navel Site <comercial@navel.pt>\r\n";
$headers .= "Reply-To: " . $email . "\r\n";
$headers .= "Content-Type: text/plain; charset=UTF-8\r\n";

$sent = false;
try {
  $sent = @mail($to, $subjectLine, $body, $headers);
} catch (Throwable $e) {
  // Não expor detalhes ao utilizador; opcional: log em ficheiro
  $sent = false;
}

if ($sent) {
  header('Location: ' . $siteOrigin . '/contacto?sent=1');
} else {
  header('Location: ' . $siteOrigin . '/contacto?error=send');
}
exit;
