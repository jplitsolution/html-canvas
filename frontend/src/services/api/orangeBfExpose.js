const cleanOrigin = (origin) => String(origin || '').replace(/\/+$/, '')

export function buildOrangeBfExposeUrls(origin, campaignId, vendorId) {
  const host = cleanOrigin(origin) || 'https://your-domain.com'
  const cid = campaignId || '{campaignId}'
  const vid = vendorId || '{vendorId}'
  const base = `${host}/api/flow/orange-bf/${cid}/${vid}`
  return {
    base,
    checkUrl: `${base}/check`,
    sendUrl: `${base}/otp/send`,
    verifyUrl: `${base}/otp/verify`,
    unsubUrl: `${base}/unsub`,
  }
}

export function buildOrangeBfExposeMarkdownGuide({
  origin,
  campaign,
  vendor,
  vendorId,
} = {}) {
  const urls = buildOrangeBfExposeUrls(origin, campaign?.id, vendorId || vendor?.id)
  const vendorName = vendor?.name || vendor?.code || `Vendor #${vendorId}`
  const campaignName = campaign?.name || `Campaign #${campaign?.id}`
  const cid = campaign?.id || '{campaignId}'
  const vid = vendorId || vendor?.id || '{vendorId}'

  return `# Orange Burkina Faso — Partner API Expose Guide

> **Campaign:** ${campaignName} (ID: \`${cid}\`)  
> **Vendor:** ${vendorName} (ID: \`${vid}\`)  
> **Base URL:** \`${urls.base}\`  
> **Format:** JSON body or query parameters  
> **Call sequence:** \`Check (optional)\` → \`Send OTP\` → \`Verify OTP\` → \`Unsub (optional)\`

Vendor conversion is the **verify** response. HTTP \`200\` with \`success: true\` and \`status: "SUCCESS"\` means this vendor was shown success for that MSISDN. There is no operator billing callback in this flow.

\`click_id\` is optional. If you omit it, we mint one and return it as \`clickId\` with \`visitId\`. Reuse the returned \`visitId\` or \`clickId\` on verify. If you send your own \`click_id\`, that value is kept.

---

## Endpoints

| Method | Endpoint | Summary |
|---|---|---|
| \`POST\` / \`GET\` | \`${urls.checkUrl}\` | Check if the MSISDN is already subscribed |
| \`POST\` / \`GET\` | \`${urls.sendUrl}\` | Send SMS OTP, or return already-active |
| \`POST\` / \`GET\` | \`${urls.verifyUrl}\` | Verify OTP. Success here is the conversion |
| \`POST\` / \`GET\` | \`${urls.unsubUrl}\` | Unsubscribe the MSISDN |

Common request fields:

| Parameter | Type | Required | Example | Description |
|---|---|---|---|---|
| \`phone\` / \`msisdn\` | string | Yes | \`22670000000\` | Subscriber number |
| \`otp\` / \`pin\` | string | Verify only | \`1234\` | SMS OTP entered by the user |
| \`click_id\` / \`clickId\` | string | No | \`VENDOR_CLICK_12345\` | Your click ID. If omitted, we generate one |
| \`visitId\` | number | No | \`101\` | Visit returned by check/send. Must match the same vendor and phone |
| \`language\` | string | No | \`_E\` | OTP language on send. Default \`_E\` |

---

## 1. Check subscription

\`POST ${urls.checkUrl}\`

Checks whether the number is already active. Optional before send.

### Request

\`\`\`bash
curl -s -X POST '${urls.checkUrl}' \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json' \\
  -d '{ "phone": "22670000000" }'
\`\`\`

### Responses

#### 200 OK — Inactive, proceed to Send OTP

\`\`\`json
{
  "success": true,
  "outcome": "INACTIVE",
  "responseCode": "0",
  "responseMessage": "Success",
  "transactionId": "chk-22670000000",
  "data": {
    "msisdn": "22670000000",
    "subscriptionStatus": "new",
    "currentStatus": "new",
    "status": "new"
  },
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 200 OK — Already active

Do not send OTP.

\`\`\`json
{
  "success": true,
  "outcome": "ACTIVE",
  "responseCode": "0",
  "responseMessage": "Success",
  "transactionId": "chk-22670000000",
  "data": {
    "msisdn": "22670000000",
    "subscriptionStatus": "active",
    "currentStatus": "active",
    "status": "active"
  },
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 400 Bad Request — Missing phone

\`\`\`json
{
  "success": false,
  "error": "Phone / MSISDN is required"
}
\`\`\`

---

## 2. Send OTP

\`POST ${urls.sendUrl}\`

Checks subscription first. If the user is already active, OTP is not sent.

### Request

\`\`\`bash
curl -s -X POST '${urls.sendUrl}' \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json' \\
  -d '{ "phone": "22670000000", "language": "_E" }'
\`\`\`

### Responses

#### 200 OK — OTP sent

\`\`\`json
{
  "success": true,
  "status": "OTP_SENT",
  "responseCode": "0",
  "transactionId": "otp-22670000000-1798708263763",
  "message": "OTP generated and sent successfully",
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 200 OK — Already subscribed

\`\`\`json
{
  "success": true,
  "status": "ACTIVE",
  "isSubscribed": true,
  "transactionId": "chk-22670000000",
  "message": "Subscriber is already active. Redirecting to service...",
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 400 Bad Request — Missing phone

\`\`\`json
{
  "success": false,
  "error": "Phone / MSISDN is required"
}
\`\`\`

#### 400 Bad Request — Operator send failed

\`\`\`json
{
  "success": false,
  "status": "FAILED",
  "responseCode": "500",
  "error": "Failed to send OTP",
  "transactionId": null,
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 429 Too Many Requests — OTP cooldown

Wait 60 seconds before requesting another OTP for the same number. A number can receive at most 2 OTPs in 24 hours.

\`\`\`json
{
  "statusCode": 429,
  "error": "Error",
  "message": "Please wait 60 seconds before requesting another OTP."
}
\`\`\`

---

## 3. Verify OTP

\`POST ${urls.verifyUrl}\`

This is the conversion step. Count a conversion only when this call returns HTTP \`200\` with \`success: true\`.

### Request

\`\`\`bash
curl -s -X POST '${urls.verifyUrl}' \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json' \\
  -d '{ "phone": "22670000000", "otp": "1234", "visitId": 101 }'
\`\`\`

### Responses

#### 200 OK — Verified, conversion shown to vendor

\`\`\`json
{
  "success": true,
  "status": "SUCCESS",
  "responseCode": "0",
  "transactionId": "otp-22670000000",
  "message": "OTP validated successfully",
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 400 Bad Request — Wrong OTP

\`\`\`json
{
  "success": false,
  "status": "OTP_MISMATCH",
  "responseCode": "1002",
  "error": "OTP value does not match",
  "transactionId": "otp-22670000000",
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 400 Bad Request — OTP expired / invalid

\`\`\`json
{
  "success": false,
  "status": "OTP_EXPIRED",
  "responseCode": "1001",
  "error": "OTP is invalid or expired",
  "transactionId": "otp-22670000000",
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 400 Bad Request — Missing phone or OTP

\`\`\`json
{
  "success": false,
  "error": "Phone and OTP are required"
}
\`\`\`

#### 400 Bad Request — Conversion not shown to vendor

If this vendor's payout % holds the conversion, verify returns OTP mismatch. Do not count this as a conversion.

\`\`\`json
{
  "success": false,
  "status": "OTP_MISMATCH",
  "error": "OTP mismatch. Please check the code and try again.",
  "message": "OTP mismatch. Please check the code and try again.",
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

---

## 4. Unsubscribe

\`POST ${urls.unsubUrl}\`

### Request

\`\`\`bash
curl -s -X POST '${urls.unsubUrl}' \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json' \\
  -d '{ "phone": "22670000000" }'
\`\`\`

### Responses

#### 200 OK — Unsubscribed

\`\`\`json
{
  "success": true,
  "outcome": "SUCCESS",
  "responseCode": "0",
  "responseMessage": "Unsubscribed",
  "transactionId": "unsub-22670000000",
  "visitId": 101,
  "clickId": "blVpHz44PbSKufmCiNDvSADE"
}
\`\`\`

#### 400 Bad Request — Missing phone

\`\`\`json
{
  "success": false,
  "error": "Phone / MSISDN is required"
}
\`\`\`

---

## Common errors

These can be returned by any endpoint.

#### 400 Bad Request — visitId / click_id does not match this phone or vendor

\`\`\`json
{
  "statusCode": 400,
  "error": "Error",
  "message": "visitId does not belong to this MSISDN"
}
\`\`\`

Other binding messages:
- \`visitId does not belong to this vendor\`
- \`click_id is already bound to a different MSISDN\`

#### 400 Bad Request — Campaign is not Orange BF API expose

\`\`\`json
{
  "statusCode": 400,
  "error": "Error",
  "message": "This campaign does not expose Orange Burkina Faso APIs. Set Orange Burkina Faso → API expose in Subscription flow."
}
\`\`\`

#### 403 Forbidden — Offer stopped by capping

\`\`\`json
{
  "statusCode": 403,
  "error": "Error",
  "message": "Offer is stopped due to capping limit"
}
\`\`\`

#### 403 Forbidden — Vendor not assigned

\`\`\`json
{
  "statusCode": 403,
  "error": "Error",
  "message": "Vendor is not assigned to this campaign"
}
\`\`\`

#### 404 Not Found — Campaign or vendor

\`\`\`json
{
  "statusCode": 404,
  "error": "Error",
  "message": "Vendor not found"
}
\`\`\`

#### 429 Too Many Requests — Public rate limit

\`\`\`json
{
  "statusCode": 429,
  "error": "Too Many Requests",
  "message": "Too many requests. Please try again later."
}
\`\`\`
`
}
