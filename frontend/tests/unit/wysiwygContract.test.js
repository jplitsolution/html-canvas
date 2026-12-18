import { describe, expect, it } from 'vitest'
import { sanitizeSavedPageHtml, WYSIWYG_INVARIANTS } from '../../src/editor/services/wysiwygContract'
import { FLOW_RUNTIME_CSS } from '../../src/editor/services/flowRuntimeCss'

describe('WYSIWYG canvas <-> preview contract', () => {
  it('defines all expected WYSIWYG invariants', () => {
    expect(WYSIWYG_INVARIANTS.runtimeCssModule).toBe('flowRuntimeCss.js')
    expect(WYSIWYG_INVARIANTS.saveMustHealFlowButtons).toBe('healFlowButtonsInEditor')
    expect(WYSIWYG_INVARIANTS.liveMustHealFlowButtons).toBe('healLiveFlowButtons')
    expect(WYSIWYG_INVARIANTS.snapshotMustSanitize).toBe('sanitizeSavedPageHtml')
    expect(WYSIWYG_INVARIANTS.forbiddenFlowPageInnerWidthImportant.test(FLOW_RUNTIME_CSS)).toBe(false)
  })

  it('strips stray absolute geometry from in-card CTAs and flow cards', () => {
    const dirty = `
      <div class="home-page">
        <div class="home-card" style="position: absolute; top: 24px; left: 10px;">
          <button class="flow-btn" data-action="CONFIRM" style="position: absolute; top: 120px; left: 40px;">Continue</button>
          <p style="position: absolute; top: 10px; left: 20px;">Promo text</p>
        </div>
      </div>
    `
    const cleaned = sanitizeSavedPageHtml(dirty)
    const doc = new DOMParser().parseFromString(cleaned, 'text/html')

    const card = doc.querySelector('.home-card')
    const btn = doc.querySelector('.flow-btn')
    const para = doc.querySelector('p')

    expect(card.style.position).toBe('relative')
    expect(card.style.top).toBe('')
    expect(btn.style.position).toBe('relative')
    expect(btn.style.top).toBe('')
    expect(para.style.position).toBe('relative')
    expect(para.style.top).toBe('')
  })

  it('preserves explicit data-tc-absolute and hotspot overlays', () => {
    const overlayHtml = `
      <div data-tc-type="image-banner" style="position: relative;">
        <img src="banner.jpg" alt="Banner" />
        <a data-tc-type="hotspot" href="CONFIRM" style="position: absolute; top: 40%; left: 25%; width: 50%; height: 15%;"></a>
        <button data-tc-type="button" data-tc-absolute="1" style="position: absolute; top: 75%; left: 20%;">Subscribe</button>
      </div>
    `
    const result = sanitizeSavedPageHtml(overlayHtml)
    const doc = new DOMParser().parseFromString(result, 'text/html')
    const hotspot = doc.querySelector('[data-tc-type="hotspot"]')
    const cta = doc.querySelector('[data-tc-absolute="1"]')

    expect(hotspot.style.position).toBe('absolute')
    expect(hotspot.style.top).toBe('40%')
    expect(cta.style.position).toBe('absolute')
    expect(cta.style.top).toBe('75%')
  })
})
