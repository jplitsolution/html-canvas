import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PAGES,
  STARTER_TEMPLATES,
  HOME_STARTER_TEMPLATES,
  OTP_STARTER_TEMPLATES,
  CONFIRM_STARTER_TEMPLATES,
  THANKYOU_STARTER_TEMPLATES,
  BLOCKED_STARTER_TEMPLATES,
} from '../../src/editor/templates/starterTemplates'
import {
  Z_IMAGE,
  Z_OVERLAY,
  Z_HOTSPOT,
  OVERLAY_STACKING_CANVAS_CSS,
  OVERLAY_STACKING_CSS,
  dropPointHitsImage,
} from '../../src/editor/utils/overlayStacking'
import {
  MIN_BTN_HEIGHT,
  MIN_BTN_WIDTH,
  healLiveFlowButtons,
  healFlowButtonsInEditor,
} from '../../src/editor/utils/textSizeAlign'
import { eventLabel, FLOW_SPECS, isForeignFlowEvent, statusLabel } from '../../src/pages/campaignLogs/flowSpecs'
import { orangeBfPageLabel, orangeBfPageSubtitle, toRfNodes } from '../../src/components/flow/flowBuilderUtils'
import { sumPinColumns, serializeTrackings } from '../../src/pages/campaignDetail/vendorStatsHelpers'
import { parseListParam } from '../../src/pages/postbacks/postbackHelpers'
import { categorizeTimelineItem, eventDescription } from '../../src/pages/sessionDetail/sessionEventHelpers'

describe('Refactored modularized helpers & barrel exports', () => {
  it('preserves starterTemplates exports for all funnel pages', () => {
    expect(Array.isArray(STARTER_TEMPLATES)).toBe(true)
    expect(STARTER_TEMPLATES.length).toBeGreaterThan(0)
    expect(HOME_STARTER_TEMPLATES.length).toBeGreaterThan(0)
    expect(OTP_STARTER_TEMPLATES.length).toBeGreaterThan(0)
    expect(CONFIRM_STARTER_TEMPLATES.length).toBeGreaterThan(0)
    expect(THANKYOU_STARTER_TEMPLATES.length).toBeGreaterThan(0)
    expect(BLOCKED_STARTER_TEMPLATES.length).toBeGreaterThan(0)
    expect(Array.isArray(DEFAULT_PAGES)).toBe(true)
    expect(DEFAULT_PAGES.some((p) => p.id === 'home')).toBe(true)
  })

  it('preserves overlayStacking and textSizeAlign exports', () => {
    expect(Z_IMAGE).toBe(1)
    expect(Z_OVERLAY).toBe(40)
    expect(Z_HOTSPOT).toBe(50)
    expect(OVERLAY_STACKING_CANVAS_CSS).toContain('z-index')
    expect(OVERLAY_STACKING_CSS).toContain('!important')
    expect(typeof dropPointHitsImage).toBe('function')
    expect(MIN_BTN_HEIGHT).toBeGreaterThan(0)
    expect(MIN_BTN_WIDTH).toBeGreaterThan(0)
    expect(typeof healLiveFlowButtons).toBe('function')
    expect(typeof healFlowButtonsInEditor).toBe('function')
  })

  it('formats flow specs, labels, and Orange BF graph node labels', () => {
    expect(FLOW_SPECS.ORANGE_BF).toBeDefined()
    expect(eventLabel('VISIT', 'OTP_ONLY')).toBe('Ad Visit (Landing)')
    expect(statusLabel('HELD', 'OTP_ONLY', { hasHoldStatusOptions: true })).toContain('Held')
    expect(typeof isForeignFlowEvent('API_DCB_PINCODE', 'ORANGE_BF')).toBe('boolean')
    expect(orangeBfPageLabel('HOME')).toBe('Enter PIN / Number')
    expect(orangeBfPageSubtitle('OTP')).toBe('Enter SMS OTP code')
    const nodes = toRfNodes({ nodes: [{ id: 'HOME', pageType: 'HOME', position: { x: 0, y: 0 } }], edges: [] }, {}, 'ORANGE_BF')
    expect(nodes.some((n) => n.id === 'HOME')).toBe(true)
  })

  it('computes campaign vendor stats sums, tracking payloads, postback query params, and session timeline buckets', () => {
    const totals = sumPinColumns([
      { pinRequest: 10, pinSendSuccess: 8, pinValSuccess: 5, sendConversion: 4 },
      { pinRequest: 10, pinSendSuccess: 7, pinValSuccess: 5, sendConversion: 4 },
    ])
    expect(totals.pinRequest).toBe(20)
    expect(totals.advCrPercent).toBeCloseTo(50, 1)
    expect(totals.pubCrPercent).toBeCloseTo(40, 1)

    const serialized = serializeTrackings([{ vendorId: '7', payoutPercent: 80, active: true }])
    expect(serialized).toHaveLength(1)
    expect(serialized[0].vendorId).toBe(7)

    expect(parseListParam('sent, pending, all, sent')).toEqual(['sent', 'pending'])
    expect(eventDescription('VISIT')).toContain('Visitor landed')
    expect(categorizeTimelineItem({ eventType: 'CHECKSUB_30M' }, null).stepKey).toBe('OUTCOME')
  })
})
