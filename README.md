# CheckSlips API Starter Examples (Node.js, Python, PHP)

ตัวอย่างโค้ดสำหรับเชื่อมต่อ **CheckSlips by SlipVerify** — ระบบตรวจสลิปโอนเงินธนาคารไทยและพร้อมเพย์อัตโนมัติผ่าน REST API และ Webhook

Starter examples for integrating [CheckSlips](https://checkslips.com) Thai Bank Slip & PromptPay Verification API (`POST /v1/verify`, status polling, and HMAC-SHA256 webhook signature verification) in Node.js, Python, and PHP.

## Quick Links

- Website & Free Starter Plan (100 slips/month): https://checkslips.com
- Slip Verification API Overview: https://checkslips.com/api-slip-verification
- Node.js / Python / PHP Guide (Thai): https://checkslips.com/slip-api-nodejs-python
- WooCommerce / Shopify / E-Commerce Checkout Guide: https://checkslips.com/woocommerce-shopify-slip-api
- Pricing & Cost Calculator: https://checkslips.com/pricing
- OpenAPI Docs: https://api.checkslips.com/docs

## How the API Works

1. Send the slip image (`multipart/form-data`) to `POST https://api.checkslips.com/v1/verify` with header `X-API-Key` and optional `expected_amount`.
2. Receive `202 Accepted` immediately with a `verification_id`.
3. Receive the final result (`verified`, `flagged`, or `duplicate`) via **Webhook** (signed with `X-SlipVerify-Signature` HMAC-SHA256) or by polling `GET /v1/verifications/{verification_id}`.

## Setup

1. Create a free account at [checkslips.com](https://checkslips.com) and generate an API key in your merchant dashboard.
2. Copy `.env.example` to `.env` and fill in your credentials (never commit real keys):

```bash
cp .env.example .env
```

## Examples Included

| Folder / File | Language / Runtime | What it demonstrates |
| --- | --- | --- |
| `node/verify.mjs` | Node.js 18+ (zero dependencies) | Upload slip to `POST /v1/verify` + poll until terminal status |
| `node/webhook.mjs` | Node.js 18+ (built-in `http` + `crypto`) | Verify `X-SlipVerify-Signature` HMAC-SHA256 webhook safely |
| `python/verify.py` | Python 3.9+ (`requests`) | Upload slip + poll verification status |
| `php/verify.php` | PHP 8.0+ (`cURL`) | Upload slip + poll verification status (great for WooCommerce / Laravel) |

### Run Node.js example

```bash
export CHECKSLIPS_API_KEY="sk_live_replace_me"
node node/verify.mjs ./path/to/slip.jpg 799.00
```

### Run Node.js Webhook receiver

```bash
export CHECKSLIPS_WEBHOOK_SECRET="whsec_replace_me"
node node/webhook.mjs
```

### Run Python example

```bash
pip install requests
export CHECKSLIPS_API_KEY="sk_live_replace_me"
python python/verify.py ./path/to/slip.jpg 799.00
```

### Run PHP example

```bash
export CHECKSLIPS_API_KEY="sk_live_replace_me"
php php/verify.php ./path/to/slip.jpg 799.00
```

## Production Best Practices

- Always call `POST /v1/verify` from your backend server — never expose `X-API-Key` in browser/client code.
- Always pass `expected_amount` and configure your merchant receiver accounts (Bank / PromptPay / TrueMoney / e-Wallet ID) in the [CheckSlips dashboard](https://checkslips.com).
- Store `verification_id` and enforce a unique constraint on `trans_ref` to prevent double-crediting orders.
- Only auto-approve an order when `status === "verified"`. Treat `flagged` and `duplicate` conservatively for admin review.
- For Bangkok Bank (BBL) slips, note the ~5-minute settlement sync window explained at [checkslips.com/bbl-slip-pending](https://checkslips.com/bbl-slip-pending).

## License

MIT
