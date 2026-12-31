import { isApiExposeEntry } from '../../../components/flow/verificationModes'
import { buildOrangeBfExposeUrls } from '../../../services/api/orangeBfExpose'
import {
  convPercentColumn,
  pubConvPercentColumn,
  totalClicksColumn,
  wapFlowDetail,
} from './shared/wapClicks'
import { PIN_VENDOR_HINT, pinApiColumns } from './shared/pinApiStats'

const wap = {
  ...wapFlowDetail('ORANGE_BF'),
  id: 'ORANGE_BF',
  isFlowLocked: true,
  vendorHint:
    'Orange Burkina Faso (+226). Conversion = vendor CPA fired on OTP success after payout %. Operator billing callback is not used. Skipped/failed rows can still be fired from Postbacks.',
  statsColumns: [
    totalClicksColumn,
    {
      key: 'conversions',
      label: 'Conversions',
      hint: 'Vendor CPA fired after payout %',
      render: (row) => row.conversions ?? 0,
    },
    convPercentColumn,
    pubConvPercentColumn,
  ],
}

const apiExpose = {
  id: 'ORANGE_BF',
  variant: 'api_expose',
  vendorHint: PIN_VENDOR_HINT,
  statsColumns: pinApiColumns,
  pinFooter: true,
  getVendorEndpoints({ origin, campaign, vendorId }) {
    const urls = buildOrangeBfExposeUrls(origin, campaign.id, vendorId)
    const copyKey = String(vendorId)
    return [
      { key: `${copyKey}-check`, method: 'POST', label: 'CheckSub', url: urls.checkUrl },
      { key: `${copyKey}-send`, method: 'POST', label: 'Send OTP', url: urls.sendUrl },
      { key: `${copyKey}-verify`, method: 'POST', label: 'Verify OTP', url: urls.verifyUrl },
      { key: `${copyKey}-unsub`, method: 'POST', label: 'Unsubscribe', url: urls.unsubUrl },
    ]
  },
  assignmentActions: {
    downloadApiGuide: 'orange-bf',
    downloadHtmlScreen: false,
    openHtmlScreen: false,
  },
}

export { buildOrangeBfExposeMarkdownGuide } from '../../../services/api/orangeBfExpose'

export default {
  id: 'ORANGE_BF',
  resolve(campaign) {
    return isApiExposeEntry(campaign?.flowConfig?.entryPage) ? apiExpose : wap
  },
}
