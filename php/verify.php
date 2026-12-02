<?php
declare(strict_types=1);

$apiBase = getenv('CHECKSLIPS_API_BASE') ?: 'https://api.checkslips.com/v1';
$apiKey = getenv('CHECKSLIPS_API_KEY');

if (!$apiKey) {
    fwrite(STDERR, "Missing CHECKSLIPS_API_KEY environment variable.\n");
    exit(1);
}

$slipPath = $argv[1] ?? null;
$expectedAmount = $argv[2] ?? null;

if (!$slipPath || !is_file($slipPath)) {
    fwrite(STDERR, "Usage: php php/verify.php <path-to-slip-image> [expected-amount]\n");
    exit(1);
}

$postFields = [
    'file' => new CURLFile($slipPath),
];
if ($expectedAmount !== null) {
    $postFields['expected_amount'] = $expectedAmount;
}

$ch = curl_init("{$apiBase}/verify");
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => ["X-API-Key: {$apiKey}"],
    CURLOPT_POSTFIELDS => $postFields,
    CURLOPT_TIMEOUT => 20,
]);

$body = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($httpCode < 200 || $httpCode >= 300 || !$body) {
    fwrite(STDERR, "Submit failed ({$httpCode}): {$body}\n");
    exit(1);
}

$submit = json_decode($body, true);
$verificationId = $submit['verification_id'] ?? $submit['id'] ?? null;
echo "Submitted verification: {$verificationId}\n";

for ($attempt = 1; $attempt <= 15; $attempt++) {
    usleep(1500000);
    $pollCh = curl_init("{$apiBase}/verifications/{$verificationId}");
    curl_setopt_array($pollCh, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HTTPHEADER => ["X-API-Key: {$apiKey}"],
        CURLOPT_TIMEOUT => 15,
    ]);
    $pollBody = curl_exec($pollCh);
    curl_close($pollCh);

    $result = json_decode((string)$pollBody, true);
    $status = $result['status'] ?? 'unknown';
    echo "Attempt {$attempt}: {$status}\n";

    if ($status !== 'processing' && $status !== 'pending') {
        echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\n";
        exit($status === 'verified' ? 0 : 2);
    }
}

echo "Still processing — handle final result via Webhook.\n";
