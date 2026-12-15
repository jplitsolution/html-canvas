export const FUNNEL_PARTS = [
  {
    id: 'tc-subscribe-btn',
    label: 'Subscribe button',
    category: 'funnel',
    content: `<button type="button" class="flow-btn" data-action="SUBSCRIBE" style="width:100%;min-height:46px;border:none;border-radius:12px;background:#2563eb;color:#fff;font-weight:600;font-size:15px;">Subscribe Now</button>`,
  },
  {
    id: 'tc-pack-selector',
    label: 'Pack buttons (Daily / Weekly / Monthly)',
    category: 'funnel',
    content: `
      <div class="pack-grid" style="display:grid;gap:10px;margin:14px 0;">
        <div class="pack-option is-selected" data-pack="daily" style="border:1px solid #2563eb;background:#eff6ff;border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;">
          <span><strong>Daily Pass</strong></span><strong>$0.50 / day</strong>
        </div>
        <div class="pack-option" data-pack="weekly" style="border:1px solid #e5e7eb;background:#fff;border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;">
          <span><strong>Weekly Pass</strong></span><strong>$2.50 / week</strong>
        </div>
        <div class="pack-option" data-pack="monthly" style="border:1px solid #e5e7eb;background:#fff;border-radius:12px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;">
          <span><strong>Monthly Pass</strong></span><strong>$7.99 / month</strong>
        </div>
      </div>
    `,
  },
  {
    id: 'tc-confirm-btn',
    label: 'Confirm button',
    category: 'funnel',
    content: `<button type="button" class="flow-btn" data-action="CONFIRM" style="width:100%;min-height:46px;border:none;border-radius:12px;background:#059669;color:#fff;font-weight:600;font-size:15px;">Confirm &amp; Activate</button>`,
  },
  {
    id: 'tc-otp-phone',
    label: 'OTP Phone Input',
    category: 'funnel',
    content: `<div data-otp-step="1" style="padding:12px 0;"><input type="tel" class="flow-input" data-otp-field="phone" placeholder="Enter mobile number" style="width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:12px;margin-bottom:10px;" /><button type="button" class="flow-btn" data-otp-action="send" style="width:100%;min-height:46px;border:none;border-radius:12px;background:#2563eb;color:#fff;font-weight:600;">Get OTP</button></div>`,
  },
  {
    id: 'tc-otp-verify',
    label: 'OTP Verify PIN',
    category: 'funnel',
    content: `<div data-otp-step="2" style="padding:12px 0;"><input type="text" class="flow-input" data-otp-field="otp" placeholder="Enter 4-digit PIN" maxlength="6" style="width:100%;padding:12px;border:1px solid #cbd5e1;border-radius:12px;margin-bottom:10px;" /><button type="button" class="flow-btn" data-otp-action="verify" style="width:100%;min-height:46px;border:none;border-radius:12px;background:#2563eb;color:#fff;font-weight:600;">Verify &amp; Continue</button></div>`,
  },
];

export const ELEMENT_SECTIONS = [
  {
    id: 'sec-navbar',
    label: 'Navbar',
    content: `<header style="display:flex;align-items:center;justify-content:space-between;padding:14px 20px;background:#fff;border-bottom:1px solid #e5e7eb;"><strong style="font-size:15px;">Brand</strong><span style="font-size:12px;color:#6b7280;">Service</span></header>`,
  },
  {
    id: 'sec-banner',
    label: 'Image Banner',
    content: `<div data-tc-type="image-banner" style="position:relative;overflow:hidden;"><img src="/templates/moov-sante/hero-home.jpg" alt="Banner" style="width:100%;display:block;" /></div>`,
  },
  {
    id: 'sec-hero',
    label: 'Hero Section',
    content: `<section style="padding:32px 20px;text-align:center;background:#f9fafb;"><h1 style="font-size:24px;font-weight:700;margin:0 0 8px;">Headline Here</h1><p style="font-size:14px;color:#6b7280;margin:0 0 16px;">Short value proposition for your mobile service.</p><button type="button" class="flow-btn" data-action="SUBSCRIBE" style="padding:12px 24px;border:none;border-radius:10px;background:#2563eb;color:#fff;font-weight:600;">Subscribe</button></section>`,
  },
  {
    id: 'sec-features',
    label: 'Feature Grid',
    content: `<section style="padding:20px;display:grid;gap:10px;"><div style="padding:12px;border-radius:10px;background:#f3f4f6;font-size:13px;">✓ Unlimited HD Content</div><div style="padding:12px;border-radius:10px;background:#f3f4f6;font-size:13px;">✓ Cancel Anytime</div></section>`,
  },
  {
    id: 'sec-pricing',
    label: 'Pricing Section',
    content: `<section style="padding:20px;text-align:center;border:1px solid #e5e7eb;border-radius:14px;margin:12px;"><div style="font-size:12px;color:#6b7280;">DAILY PASS</div><div style="font-size:28px;font-weight:800;margin:6px 0;">$0.50 <small style="font-size:13px;font-weight:500;">/day</small></div></section>`,
  },
  {
    id: 'sec-cta',
    label: 'CTA Section',
    content: `<section style="padding:24px 20px;background:#2563eb;color:#fff;text-align:center;border-radius:12px;margin:12px;"><h2 style="margin:0 0 10px;font-size:18px;">Ready to Start?</h2><button type="button" class="flow-btn" data-action="SUBSCRIBE" style="background:#fff;color:#2563eb;border:none;padding:10px 20px;border-radius:8px;font-weight:700;">Activate Now</button></section>`,
  },
  {
    id: 'sec-faq',
    label: 'FAQ',
    content: `<section style="padding:16px 20px;font-size:13px;"><strong>How do I cancel?</strong><p style="color:#6b7280;margin:4px 0 0;">Send STOP anytime to unsubscribe.</p></section>`,
  },
  {
    id: 'sec-footer',
    label: 'Footer',
    content: `<footer style="padding:16px;text-align:center;font-size:11px;color:#9ca3af;">Terms &amp; Conditions apply. Standard operator billing.</footer>`,
  },
];

export const TEXT_AND_BUTTONS = [
  { id: 'el-text', label: 'Text', content: `<p style="font-size:14px;color:#111827;margin:8px 0;">Editable text block</p>` },
  { id: 'el-btn', label: 'Button', content: `<button type="button" class="flow-btn" style="padding:10px 20px;border:none;border-radius:10px;background:#2563eb;color:#fff;font-weight:600;">Click Here</button>` },
  { id: 'el-img', label: 'Image', content: { type: 'image', attributes: { src: '/templates/wellness360.jpg', alt: 'Image' }, style: { width: '100%', 'border-radius': '10px' } } },
  { id: 'el-card', label: 'Card', content: `<div style="padding:16px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;"><p style="margin:0;font-size:13px;">Card container</p></div>` },
  { id: 'el-div', label: 'Divider', content: `<hr style="border:none;border-top:1px solid #e5e7eb;margin:12px 0;" />` },
];

export function registerEditorBlocks(editor) {
  const bm = editor.BlockManager;
  [...FUNNEL_PARTS, ...ELEMENT_SECTIONS, ...TEXT_AND_BUTTONS].forEach((b) => {
    bm.add(b.id, {
      label: b.label,
      category: b.category || 'Elements',
      content: b.content,
    });
  });
}
