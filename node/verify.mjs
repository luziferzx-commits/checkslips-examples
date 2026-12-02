import fs from "node:fs";
import path from "node:path";

const API_BASE = process.env.CHECKSLIPS_API_BASE || "https://api.checkslips.com/v1";
const API_KEY = process.env.CHECKSLIPS_API_KEY;

const slipPath = process.argv[2];
const expectedAmount = process.argv[3];

if (!API_KEY) {
  console.error("Missing CHECKSLIPS_API_KEY environment variable.");
  process.exit(1);
}
if (!slipPath) {
  console.error("Usage: node node/verify.mjs <path-to-slip-image> [expected-amount]");
  process.exit(1);
}

const form = new FormData();
const bytes = fs.readFileSync(slipPath);
const ext = path.extname(slipPath).toLowerCase();
const mimeType = ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
form.append("file", new Blob([bytes], { type: mimeType }), path.basename(slipPath));

if (expectedAmount) {
  form.append("expected_amount", expectedAmount);
}

const submitRes = await fetch(`${API_BASE}/verify`, {
  method: "POST",
  headers: { "X-API-Key": API_KEY },
  body: form,
});

const submitBody = await submitRes.json();
if (!submitRes.ok) {
  console.error("Submit failed:", submitRes.status, submitBody);
  process.exit(1);
}

const verificationId = submitBody.verification_id || submitBody.id;
console.log("Submitted verification:", verificationId);

// Poll GET /v1/verifications/{id} until terminal status (or use Webhooks in production)
for (let attempt = 1; attempt <= 15; attempt++) {
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const statusRes = await fetch(`${API_BASE}/verifications/${verificationId}`, {
    headers: { "X-API-Key": API_KEY },
  });
  const result = await statusRes.json();
  console.log(`Attempt ${attempt}:`, result.status);

  if (result.status !== "processing" && result.status !== "pending") {
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.status === "verified" ? 0 : 2);
  }
}

console.log("Still processing — handle final result via Webhook.");
