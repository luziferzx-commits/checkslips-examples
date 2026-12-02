import json
import os
import sys
import time
import requests

API_BASE = os.getenv("CHECKSLIPS_API_BASE", "https://api.checkslips.com/v1")
API_KEY = os.getenv("CHECKSLIPS_API_KEY")


def main() -> int:
    if not API_KEY:
        print("Missing CHECKSLIPS_API_KEY environment variable.", file=sys.stderr)
        return 1
    if len(sys.argv) < 2:
        print("Usage: python python/verify.py <path-to-slip-image> [expected-amount]", file=sys.stderr)
        return 1

    slip_path = sys.argv[1]
    expected_amount = sys.argv[2] if len(sys.argv) > 2 else None
    headers = {"X-API-Key": API_KEY}
    data = {"expected_amount": expected_amount} if expected_amount else {}

    with open(slip_path, "rb") as fh:
        res = requests.post(
            f"{API_BASE}/verify",
            headers=headers,
            files={"file": fh},
            data=data,
            timeout=20,
        )

    if not res.ok:
        print(f"Submit failed ({res.status_code}): {res.text}", file=sys.stderr)
        return 1

    payload = res.json()
    verification_id = payload.get("verification_id") or payload.get("id")
    print(f"Submitted verification: {verification_id}")

    for attempt in range(1, 16):
        time.sleep(1.5)
        poll = requests.get(
            f"{API_BASE}/verifications/{verification_id}",
            headers=headers,
            timeout=15,
        )
        result = poll.json()
        status = result.get("status")
        print(f"Attempt {attempt}: {status}")
        if status not in ("processing", "pending"):
            print(json.dumps(result, ensure_ascii=False, indent=2))
            return 0 if status == "verified" else 2

    print("Still processing — handle final result via Webhook.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
