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

  return `# Orange Burkina Faso — Partner API Expose Guide

- **Campaign:** ${campaignName} (ID: \`${campaign?.id}\`)
- **Partner / Vendor:** ${vendorName} (ID: \`${vendorId || vendor?.id}\`)
- **Mode:** \`ORANGE_BF\` (\`API_EXPOSE\`)

Vendor conversion is the verify response. HTTP 200 with \`success: true\` means this vendor was shown success for that MSISDN. Payout % may hide some live OTP successes; those verifies return OTP mismatch and are not fired to the vendor. There is no operator billing callback in this flow.

---

## Call sequence

1. Optional: \`POST ${urls.checkUrl}\` with \`phone\` to see if the MSISDN is already active.
2. \`POST ${urls.sendUrl}\` with \`phone\`. If the user is already subscribed, this returns \`status: ACTIVE\` and does not send OTP.
3. \`POST ${urls.verifyUrl}\` with \`phone\` and \`otp\`. Success here is the conversion.
4. Optional: \`POST ${urls.unsubUrl}\` with \`phone\`.

Pass \`click_id\` on send so the visit can be attributed. Reuse the returned \`visitId\` on verify.

---

## 1. Check subscription

\`\`\`bash
curl -s -X POST '${urls.checkUrl}' \\
  -H 'Content-Type: application/json' \\
  -d '{ "phone": "22670000000", "click_id": "your-click-id" }'
\`\`\`

**Success:** HTTP 200 and \`success: true\`. \`outcome\` is \`ACTIVE\` or \`INACTIVE\` / \`SUCCESS\` depending on the operator payload.

---

## 2. Send OTP

\`\`\`bash
curl -s -X POST '${urls.sendUrl}' \\
  -H 'Content-Type: application/json' \\
  -d '{ "phone": "22670000000", "language": "_E", "click_id": "your-click-id" }'
\`\`\`

**Success:** HTTP 200 and \`success: true\`.
- \`status: "OTP_SENT"\` — SMS OTP was generated.
- \`status: "ACTIVE"\` — already subscribed; do not ask for OTP.

---

## 3. Verify OTP

\`\`\`bash
curl -s -X POST '${urls.verifyUrl}' \\
  -H 'Content-Type: application/json' \\
  -d '{ "phone": "22670000000", "otp": "1234", "visitId": 101 }'
\`\`\`

**Success:** HTTP 200, \`success: true\`, \`status: "SUCCESS"\`. Count this as conversion for the same \`phone\` you verified. If this vendor's payout % holds the conversion, the API returns HTTP 400 with OTP mismatch and no vendor postback is fired.

---

## 4. Unsubscribe

\`\`\`bash
curl -s -X POST '${urls.unsubUrl}' \\
  -H 'Content-Type: application/json' \\
  -d '{ "phone": "22670000000" }'
\`\`\`

**Success:** HTTP 200 and \`success: true\`.
`
}
