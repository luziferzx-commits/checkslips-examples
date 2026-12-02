import crypto from "node:crypto";
import http from "node:http";

const PORT = Number(process.env.PORT || 3001);
const WEBHOOK_SECRET = process.env.CHECKSLIPS_WEBHOOK_SECRET;

if (!WEBHOOK_SECRET) {
  console.error("Missing CHECKSLIPS_WEBHOOK_SECRET environment variable.");
  process.exit(1);
}

function verifySignature(rawBody, signatureHeader) {
  if (!signatureHeader) return false;
  const provided = signatureHeader.replace(/^sha256=/i, "").trim();
  const expected = crypto
    .createHmac("sha256", WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const server = http.createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/webhooks/checkslips") {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  const chunks = [];
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
    const rawBody = Buffer.concat(chunks);
    const sig = req.headers["x-slipverify-signature"];

    if (!verifySignature(rawBody, Array.isArray(sig) ? sig[0] : sig)) {
      res.writeHead(401, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Invalid signature" }));
      return;
    }

    const event = JSON.parse(rawBody.toString("utf8"));
    console.log("Verified CheckSlips webhook:", {
      verification_id: event.verification_id || event.id,
      status: event.status,
      amount: event.amount,
      trans_ref: event.trans_ref,
    });

    // TODO: Match verification_id to your order and approve ONLY when event.status === "verified"
    // with a unique index on trans_ref to prevent double-crediting.

    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ received: true }));
  });
});

server.listen(PORT, () => {
  console.log(`Listening for CheckSlips webhooks on http://localhost:${PORT}/webhooks/checkslips`);
});
