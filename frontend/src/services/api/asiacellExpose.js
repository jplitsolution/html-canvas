const cleanOrigin = (origin) => String(origin || '').replace(/\/+$/, '')

export function buildAsiacellExposeUrls(origin, campaignId, vendorId) {
  const base = `${cleanOrigin(origin)}/api/flow/asiacell/${campaignId}/${vendorId}`
  return {
    jsUrl: `${base}/js`,
    sendPinUrl: `${base}/send-pin`,
    verifyPinUrl: `${base}/verify-pin`,
    checksubUrl: `${base}/checksub`,
    infoUrl: `${base}/info`,
  }
}

export function buildAsiacellExposeMarkdownGuide({
  origin,
  campaign,
  vendor,
  vendorId,
} = {}) {
  const urls = buildAsiacellExposeUrls(origin, campaign?.id, vendorId)
  const vendorName = vendor?.name || `Vendor #${vendorId}`
  const campaignName = campaign?.name || `Campaign #${campaign?.id}`

  return `# Asiacell Iraq / Wellness360 (Beecell) — Partner API Expose Guide

- **Campaign:** ${campaignName} (ID: \`${campaign?.id}\`)
- **Partner / Vendor:** ${vendorName} (ID: \`${vendorId}\`)
- **Mode:** \`ASIACELL_BEECELL\` (\`API_EXPOSE\`)

---

## Flow Overview (How Anti-Fraud JS + OTP works)

1. **On Page Open (Immediately):** Call \`GET ${urls.jsUrl}\` from your frontend (or backend proxy forwarding the real user IP in \`X-Forwarded-For\`).
2. **Execute Provider Script in Browser:** Inject and execute the returned \`script\` string in the user's browser DOM. Keep \`trackerRequestId\` and the **exact raw** \`antiFrauduniqId\` (do **not** trim leading/trailing spaces).
3. **Send PIN:** When the user submits their MSISDN (\`96477...\`), call \`POST ${urls.sendPinUrl}\` with \`msisdn\`, \`trackerRequestId\`, exact raw \`antiFrauduniqId\`, and your \`click_id\`.
   - If \`script\` is also returned in \`send-pin\`, execute it in the browser.
4. **Verify PIN:** When the user enters the SMS PIN, call \`POST ${urls.verifyPinUrl}\` with \`msisdn\`, \`pin\`, \`pinRequestId\`, and \`visitId\`.
5. **Checksub:** Call \`GET ${urls.checksubUrl}?msisdn=9647700000000\` to ask the operator if this MSISDN is already subscribed. There is no separate subscription API — only send PIN, verify PIN, and checksub.

---

## 1. Get Anti-Fraud JS (Call immediately on page load)

\`\`\`bash
curl -s -X GET '${urls.jsUrl}' \\
  -H 'Accept: application/json' \\
  -H 'X-Forwarded-For: <USER_REAL_IP>'
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "trackerCode": "A00000000001",
  "trackerRequestId": "11111111-1111-4111-8111-111111111111",
  "antiFrauduniqId": " ssk0123456789abcdef0123456789abcdef",
  "script": "/* Execute this JS in the browser */"
}
\`\`\`

**Browser JS execution snippet:**
\`\`\`js
if (res.script) {
  const el = document.createElement('script');
  el.type = 'text/javascript';
  el.text = res.script;
  document.head.appendChild(el);
}
\`\`\`

---

## 2. Send PIN

\`\`\`bash
curl -s -X POST '${urls.sendPinUrl}' \\
  -H 'Accept: application/json' \\
  -H 'Content-Type: application/json' \\
  -H 'X-Forwarded-For: <USER_REAL_IP>' \\
  -d '{
    "msisdn": "9647700000000",
    "trackerRequestId": "11111111-1111-4111-8111-111111111111",
    "antiFrauduniqId": " ssk0123456789abcdef0123456789abcdef",
    "click_id": "your-click-id"
  }'
\`\`\`

> **Important:** Pass \`antiFrauduniqId\` **unchanged** (preserve leading/trailing spaces).

**Response:**
\`\`\`json
{
  "success": true,
  "message": "OTP sent successfully",
  "pinRequestId": "22222222-2222-4222-8222-222222222222",
  "script": null,
  "visitId": 101
}
\`\`\`

---

## 3. Verify PIN

\`\`\`bash
curl -s -X POST '${urls.verifyPinUrl}' \\
  -H 'Accept: application/json' \\
  -H 'Content-Type: application/json' \\
  -H 'X-Forwarded-For: <USER_REAL_IP>' \\
  -d '{
    "msisdn": "9647700000000",
    "pin": "1234",
    "pinRequestId": "22222222-2222-4222-8222-222222222222",
    "visitId": 101
  }'
\`\`\`

**Response:**
\`\`\`json
{
  "success": true,
  "message": "OTP verified successfully",
  "visitId": 101
}
\`\`\`

---

## 4. Checksub

Asks the operator whether the MSISDN is already active. This flow has no subscribe API.

\`\`\`bash
curl -s -X GET '${urls.checksubUrl}?msisdn=9647700000000' \\
  -H 'Accept: application/json'
\`\`\`

**Response:**
\`\`\`json
{
  "msisdn": "9647700000000",
  "status": "Active",
  "isActive": true
}
\`\`\`
`
}
