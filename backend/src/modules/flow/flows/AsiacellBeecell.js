import { CampaignPageType } from '../../../database/entities/campaign-page.entity.js';
import { edge, node } from './graph.js';

export default {
  id: 'ASIACELL_BEECELL',
  allowsHe: false,
  startConfig: {
    runHe: false,
    runBlocklist: true,
    runChecksub: false,
  },
  isNullIdentity: false,
  isLandingCg: false,
  isSubscribeCg: false,
  allowsApiExpose: false,
  requiresOtpNode: true,
  skipReachableValidate: false,
  useDcbDummyPages: false,
  needsIspResolve: false,
  isFlowLocked: false,
  conversionRule: 'callback',
  wapBlockedMessage: 'This service is only available for Asiacell Iraq subscribers (+964).',

  getDefaultFlowConfig() {
    return {
      version: 1,
      entryPage: CampaignPageType.HOME,
      startConfig: { ...this.startConfig },
      nodes: [
        node(CampaignPageType.HOME, 160, 160),
        node(CampaignPageType.OTP, 460, 160),
        node(CampaignPageType.INPROGRESS, 760, 160),
        node(CampaignPageType.THANKYOU, 1040, 160),
        node(CampaignPageType.BLOCKED, 1040, 300),
        node(CampaignPageType.ERROR, 1040, 440),
      ],
      edges: [
        edge(CampaignPageType.HOME, CampaignPageType.OTP, 'PIN_REQUESTED'),
        edge(CampaignPageType.HOME, CampaignPageType.THANKYOU, 'ACTIVE_SUBSCRIBER'),
        edge(CampaignPageType.HOME, CampaignPageType.ERROR, 'ERROR'),
        edge(CampaignPageType.OTP, CampaignPageType.INPROGRESS, 'OTP_VERIFIED'),
        edge(CampaignPageType.OTP, CampaignPageType.THANKYOU, 'ACTIVATED'),
        edge(CampaignPageType.OTP, CampaignPageType.BLOCKED, 'BLOCKED'),
        edge(CampaignPageType.OTP, CampaignPageType.ERROR, 'ERROR'),
        edge(CampaignPageType.INPROGRESS, CampaignPageType.THANKYOU, 'ACTIVATED'),
        edge(CampaignPageType.INPROGRESS, CampaignPageType.ERROR, 'ERROR'),
      ],
    };
  },

  resolveHomeSubscribeNext({ resolvedPhone } = {}) {
    return {
      nextPage: CampaignPageType.OTP,
      resolvedPhone,
    };
  },

  async guardConfirmThankYou(ctx = {}) {
    return ctx.resolvedPageType || CampaignPageType.THANKYOU;
  },
};
