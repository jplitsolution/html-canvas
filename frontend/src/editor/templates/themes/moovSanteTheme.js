export const moovSanteCss = `
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: Inter, system-ui, -apple-system, sans-serif; background: #eef3f8; color: #1e293b; }
.ms-page { width: 100%; max-width: 390px; margin: 0 auto; min-height: 100vh; background: #f4f7fb; }
.ms-top { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: #fff; }
.ms-brand { display: flex; align-items: center; gap: 8px; }
.ms-logo { width: 28px; height: 28px; border-radius: 8px; background: #0b4a8b; color: #fff; font-weight: 800; font-size: 14px; display: flex; align-items: center; justify-content: center; }
.ms-brand-name { font-size: 12px; font-weight: 800; color: #0f172a; line-height: 1.15; }
.ms-brand-sub { font-size: 9px; letter-spacing: 0.06em; color: #64748b; font-weight: 700; }
.ms-pill { background: #fff4ec; color: #ea580c; border-radius: 999px; padding: 5px 10px; font-size: 10px; font-weight: 800; }
.ms-hero { position: relative; height: 188px; background: #0f2744; overflow: hidden; }
.ms-step-hero { position: relative; height: 126px; background: #0f2744; overflow: hidden; }
.ms-hero-img { width: 100%; height: 100%; object-fit: cover; object-position: center; display: block; }
.ms-hero-scrim { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(15,23,42,0.12) 0%, rgba(15,23,42,0.72) 100%); pointer-events: none; }
.ms-hero-copy { position: absolute; left: 16px; right: 16px; bottom: 26px; color: #fff; font-size: 21px; font-weight: 800; line-height: 1.18; text-shadow: 0 2px 10px rgba(0,0,0,0.45); }
.ms-hero-back { position: absolute; top: 10px; left: 12px; z-index: 2; background: rgba(15,23,42,0.62); color: #fff; border: none; border-radius: 999px; padding: 5px 11px; font-size: 11px; font-weight: 700; cursor: pointer; }
.ms-hero-step { position: absolute; top: 10px; right: 12px; z-index: 2; background: rgba(255,255,255,0.92); color: #0f172a; border-radius: 999px; padding: 5px 10px; font-size: 10px; font-weight: 800; }
.ms-hero-progress { position: absolute; left: 0; right: 0; bottom: 0; height: 5px; background: rgba(255,255,255,0.28); z-index: 2; }
.ms-hero-progress > div { height: 100%; background: #f97316; }
.ms-hero-chip { position: absolute; left: 50%; bottom: 10px; transform: translateX(-50%); z-index: 2; background: #16a34a; color: #fff; border-radius: 999px; padding: 5px 14px; font-size: 10px; font-weight: 800; letter-spacing: 0.04em; white-space: nowrap; box-shadow: 0 4px 12px rgba(22,163,74,0.35); }
.ms-sheet { margin-top: -16px; background: #fff; border-radius: 20px 20px 0 0; padding: 18px 16px 28px; position: relative; z-index: 1; }
.ms-kicker { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; color: #64748b; }
.ms-price-row { display: flex; align-items: flex-end; justify-content: space-between; margin: 6px 0 8px; }
.ms-price { font-size: 34px; font-weight: 800; color: #f97316; line-height: 1; }
.ms-price span { font-size: 16px; color: #334155; font-weight: 700; }
.ms-badge { background: #fff7ed; color: #c2410c; border-radius: 999px; padding: 6px 10px; font-size: 11px; font-weight: 700; }
.ms-note { font-size: 12px; color: #64748b; margin-bottom: 14px; }
.ms-feature { display: flex; gap: 10px; align-items: flex-start; background: #f8fafc; border-radius: 12px; padding: 10px 12px; margin-bottom: 8px; font-size: 13px; font-weight: 650; color: #0f172a; }
.ms-dot { width: 22px; height: 22px; border-radius: 999px; background: #ffedd5; color: #ea580c; display: flex; align-items: center; justify-content: center; font-size: 12px; flex: none; }
.ms-btn { display: flex; align-items: center; justify-content: center; width: 100%; height: 52px; margin-top: 14px; border: none; border-radius: 14px; background: #f97316; color: #fff; font-size: 16px; font-weight: 800; cursor: pointer; text-decoration: none; }
.ms-btn:active { transform: scale(0.99); }
.ms-legal { margin-top: 10px; font-size: 11px; line-height: 1.45; color: #94a3b8; text-align: center; }
.ms-back { background: none; border: none; color: #ea580c; font-size: 13px; font-weight: 700; cursor: pointer; padding: 0; }
.ms-progress { height: 6px; background: #e2e8f0; border-radius: 99px; margin: 8px 16px 0; overflow: hidden; }
.ms-progress > div { height: 100%; background: #f97316; }
.ms-step { font-size: 11px; font-weight: 700; color: #64748b; text-align: right; padding: 6px 16px 0; }
.ms-card { margin: 14px 16px 16px; background: #fff; border-radius: 18px; padding: 18px 16px 20px; box-shadow: 0 8px 24px rgba(15,23,42,0.06); }
.ms-plan { display: flex; justify-content: space-between; align-items: center; background: #fff7ed; border-radius: 12px; padding: 10px 12px; margin-bottom: 14px; font-size: 12px; font-weight: 700; color: #0f172a; gap: 8px; }
.ms-plan-badge { background: #e0f2fe; color: #0369a1; border-radius: 999px; padding: 4px 8px; font-size: 10px; font-weight: 800; white-space: nowrap; }
.ms-field-label { font-size: 11px; font-weight: 700; color: #475569; margin-bottom: 6px; }
.ms-title { font-size: 21px; font-weight: 800; color: #0f172a; margin-bottom: 6px; }
.ms-sub { font-size: 13px; color: #64748b; line-height: 1.45; margin-bottom: 14px; }
.ms-phone { display: flex; align-items: center; gap: 8px; border: 1.5px solid #cbd5e1; background: #fff; border-radius: 14px; height: 54px; padding: 0 12px; }
.ms-flag { font-size: 18px; }
.ms-cc { font-weight: 800; color: #0f172a; }
.ms-phone input { flex: 1; border: none; outline: none; font-size: 18px; font-weight: 700; letter-spacing: 0.08em; background: transparent; width: 100%; }
.ms-lock-badge { width: 44px; height: 44px; border-radius: 14px; background: #eff6ff; color: #1d4ed8; display: flex; align-items: center; justify-content: center; font-size: 20px; margin: 0 auto 10px; }
.ms-otp { width: 100%; height: 60px; border: 1.5px solid #cbd5e1; background: #fff; outline: none; padding: 0 12px; border-radius: 14px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 0.4em; color: #0f172a; }
.ms-link { display: block; width: 100%; margin-top: 10px; background: none; border: none; color: #64748b; font-size: 13px; font-weight: 700; cursor: pointer; text-align: center; }
.ms-error { min-height: 16px; color: #dc2626; font-size: 12px; font-weight: 700; text-align: center; margin-top: 8px; }
.ms-status { min-height: 16px; color: #16a34a; font-size: 12px; font-weight: 700; text-align: center; margin-top: 4px; }
.ms-heart-badge { width: 48px; height: 48px; border-radius: 14px; background: linear-gradient(135deg, #0b4a8b 0%, #2563eb 100%); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 22px; margin: 0 auto 12px; box-shadow: 0 8px 18px rgba(37,99,235,0.28); }
.ms-tip { background: linear-gradient(135deg, #0b4a8b 0%, #0284c7 100%); border-radius: 14px; padding: 14px; font-size: 12.5px; color: #fff; line-height: 1.5; margin-top: 12px; text-align: left; }
`

export const moovHomeHtml = `
<div class="ms-page">
  <div class="ms-top">
    <div class="ms-brand">
      <div class="ms-logo">M</div>
      <div>
        <div class="ms-brand-name">Moov Africa</div>
        <div class="ms-brand-sub">BURKINA FASO</div>
      </div>
    </div>
    <div class="ms-pill">Moov Santé+</div>
  </div>
  <div class="ms-hero">
    <img class="ms-hero-img" src="/templates/moov-sante/hero-home.jpg" alt="Moov Santé+" />
    <div class="ms-hero-scrim"></div>
    <div data-tc-absolute="1" class="ms-hero-copy">Votre coach santé &amp; bien-être au quotidien</div>
  </div>
  <div class="ms-sheet">
    <div class="ms-kicker">ABONNEMENT QUOTIDIEN</div>
    <div class="ms-price-row">
      <div class="ms-price">53 FCFA <span>/ jour</span></div>
      <div class="ms-badge">TTC · Sans engagement</div>
    </div>
    <p class="ms-note">TTC · Débité sur votre crédit Moov Africa · Résiliable à tout moment.</p>
    <div class="ms-feature"><div class="ms-dot">☺</div><div>Séances de yoga &amp; conseils santé</div></div>
    <div class="ms-feature"><div class="ms-dot">＋</div><div>Nutrition équilibrée &amp; activité</div></div>
    <div class="ms-feature"><div class="ms-dot">!</div><div>Rappels bien-être quotidiens</div></div>
    <button type="button" data-action="SUBSCRIBE" class="ms-btn">S'abonner →</button>
    <p class="ms-legal">Abonnement renouvelé automatiquement chaque jour à 53 FCFA/jour.</p>
  </div>
</div>
`

export const moovNumberHtml = `
<div class="ms-page">
  <div class="ms-top">
    <div class="ms-brand">
      <div class="ms-logo">M</div>
      <div>
        <div class="ms-brand-name">Moov Africa</div>
        <div class="ms-brand-sub">BURKINA FASO</div>
      </div>
    </div>
    <div class="ms-pill">Moov Santé+</div>
  </div>
  <div class="ms-step-hero">
    <img class="ms-hero-img" src="/templates/moov-sante/hero-number.jpg" alt="Moov Santé+" />
    <div class="ms-hero-scrim"></div>
    <button type="button" href="HOME" data-tc-absolute="1" class="ms-hero-back">‹ Retour</button>
    <div data-tc-absolute="1" class="ms-hero-step">Étape 1 sur 2 (50%)</div>
    <div class="ms-hero-progress"><div style="width:50%"></div></div>
  </div>
  <div class="ms-card">
    <div class="ms-plan"><span>Moov Santé+</span><span class="ms-plan-badge">53 FCFA / jour TTC · Crédit Moov</span></div>
    <h1 class="ms-title">Entrez votre numéro Moov</h1>
    <p class="ms-sub">Nous allons vous envoyer un code de confirmation gratuit à 4 chiffres par SMS.</p>
    <div class="ms-field-label">Numéro mobile Moov Africa (8 chiffres)</div>
    <div class="ms-phone">
      <span class="ms-flag">🇧🇫</span>
      <span class="ms-cc" data-country-code="+226">+226</span>
      <input type="tel" data-otp-field="phone" data-country-code="+226" data-input-restriction="numbers" inputmode="numeric" minlength="8" maxlength="8" data-min-length="8" data-max-length="8" placeholder="70 45 89 12" />
    </div>
    <div data-otp-slot="error" class="ms-error"></div>
    <div data-otp-slot="status" class="ms-status"></div>
    <button type="button" data-otp-action="send" class="ms-btn">Recevoir le code</button>
    <p class="ms-legal">Vous recevrez un code PIN gratuit par SMS pour confirmer votre abonnement quotidien de 53 FCFA/jour facturé sur votre solde Moov Africa.</p>
  </div>
</div>
`

export const moovVerifyHtml = `
<div class="ms-page">
  <div class="ms-top">
    <div class="ms-brand">
      <div class="ms-logo">M</div>
      <div>
        <div class="ms-brand-name">Moov Africa</div>
        <div class="ms-brand-sub">BURKINA FASO</div>
      </div>
    </div>
    <div class="ms-pill">Moov Santé+</div>
  </div>
  <div class="ms-step-hero">
    <img class="ms-hero-img" src="/templates/moov-sante/hero-otp.jpg" alt="Moov Santé+" />
    <div class="ms-hero-scrim"></div>
    <button type="button" href="HOME" data-tc-absolute="1" class="ms-hero-back">‹ Retour</button>
    <div data-tc-absolute="1" class="ms-hero-step">Étape 2 sur 2 (100%)</div>
    <div class="ms-hero-progress"><div style="width:100%"></div></div>
  </div>
  <div class="ms-card">
    <div class="ms-plan"><span>Moov Santé+ · Quotidien</span><span class="ms-plan-badge">53 FCFA / jour</span></div>
    <div class="ms-lock-badge">🔒</div>
    <h1 class="ms-title" style="text-align:center">Entrez le code reçu par SMS</h1>
    <p class="ms-sub" style="text-align:center">Code à 4 chiffres envoyé sur votre numéro Moov.</p>
    <input type="text" class="ms-otp" data-otp-field="otp" data-input-restriction="numbers" inputmode="numeric" minlength="4" maxlength="4" data-min-length="4" data-max-length="4" placeholder="••••" autocomplete="one-time-code" />
    <button type="button" data-otp-action="send" class="ms-link">Renvoyer le code</button>
    <div data-otp-slot="error" class="ms-error"></div>
    <div data-otp-slot="status" class="ms-status"></div>
    <button type="button" data-otp-action="verify" class="ms-btn">Confirmer l'abonnement ✓</button>
    <p class="ms-legal">En cliquant sur « Confirmer l'abonnement », vous acceptez la facturation de 53 FCFA/jour (renouvellement automatique) sur votre solde Moov Africa.</p>
  </div>
</div>
`

export const moovOtpHtml = `
<div class="ms-page">
  <div data-otp-step="1">
    ${moovNumberHtml.trim()}
  </div>
  <div data-otp-step="2">
    ${moovVerifyHtml.trim()}
  </div>
</div>
`

export const moovThankyouHtml = `
<div class="ms-page">
  <div class="ms-top">
    <div class="ms-brand">
      <div class="ms-logo">M</div>
      <div>
        <div class="ms-brand-name">Moov Africa</div>
        <div class="ms-brand-sub">BURKINA FASO</div>
      </div>
    </div>
    <div class="ms-pill">Moov Santé+</div>
  </div>
  <div class="ms-step-hero" style="height:132px">
    <img class="ms-hero-img" src="/templates/moov-sante/hero-thankyou.jpg" alt="Moov Santé+" />
    <div class="ms-hero-scrim"></div>
    <div data-tc-absolute="1" class="ms-hero-chip">✓ ABONNEMENT ACTIVÉ</div>
  </div>
  <div class="ms-sheet" style="text-align:center">
    <div class="ms-heart-badge">♥</div>
    <h1 class="ms-title">Merci pour votre inscription !</h1>
    <p class="ms-sub">Bienvenue sur Moov Santé+. Votre abonnement quotidien est actif et vous recevrez chaque jour vos conseils santé, yoga et bien-être par SMS.</p>
    <div class="ms-tip"><strong>CONSEIL BIEN-ÊTRE &amp; YOGA DU JOUR</strong><br />« Buvez un grand verre d'eau au réveil puis réalisez 3 respirations profondes bras levés vers le ciel : votre corps s'oxygène et gagne en souplesse dès le matin. »</div>
    <a class="ms-btn" href="#">Accéder au portail Bien-être →</a>
    <button type="button" href="HOME" class="ms-link">Retour à l'accueil</button>
  </div>
</div>
`

