import { isApiExposeEntry } from '../../../components/flow/verificationModes'
import { buildAsiacellExposeUrls } from '../../../services/api/asiacellExpose'
import { wapFlowDetail } from './shared/wapClicks'
import { PIN_VENDOR_HINT, pinApiColumns } from './shared/pinApiStats'

const wap = wapFlowDetail('ASIACELL_BEECELL')

const apiExpose = {
  id: 'ASIACELL_BEECELL',
  variant: 'api_expose',
  vendorHint: PIN_VENDOR_HINT,
  statsColumns: pinApiColumns,
  pinFooter: true,
  getVendorEndpoints({ origin, campaign, vendorId }) {
    const urls = buildAsiacellExposeUrls(origin, campaign.id, vendorId)
    const copyKey = String(vendorId)
    return [
      { key: `${copyKey}-js`, method: 'GET', label: 'Get JS', url: urls.jsUrl },
      { key: `${copyKey}-send`, method: 'POST', label: 'Send PIN', url: urls.sendPinUrl },
      { key: `${copyKey}-verify`, method: 'POST', label: 'Verify PIN', url: urls.verifyPinUrl },
      { key: `${copyKey}-checksub`, method: 'GET', label: 'Checksub', url: urls.checksubUrl },
    ]
  },
  assignmentActions: {
    downloadApiGuide: 'asiacell',
  },
}

export default {
  id: 'ASIACELL_BEECELL',
  resolve(campaign) {
    return isApiExposeEntry(campaign?.flowConfig?.entryPage) ? apiExpose : wap
  },
}
