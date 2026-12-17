import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts'
import {
  RefreshCw,
  Search,
  Database,
  AlertCircle,
  Activity,
  Users,
  UserCheck,
  Calendar,
  Filter,
  Phone,
  Clock,
  ChevronLeft,
  ChevronRight,
  Eye,
  KeyRound,
  Percent,
  Shield,
  Download,
  FileSpreadsheet,
} from 'lucide-react'
import AppShell from '../components/ui/AppShell'
import Button from '../components/ui/Button'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { formatDate, formatChartLabel, DATE_PRESETS, getDateRangeForPreset, DEFAULT_TIMEZONE } from '../utils/date'
import useStore from '../store/useStore'
import {
  getLogsStatus,
  searchCampaignLogs,
  getCampaignLogAggregations,
  searchAllCampaignLogs,
  getAllCampaignLogAggregations,
  downloadLogsExport,
} from '../services/api/logs'
import { isApiExposeCampaign, normalizeModeId } from '../components/flow/verificationModes'

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6']
const PAGE_SIZE = 25
const LOGS_DATE_PRESETS = [
  ...DATE_PRESETS.filter((p) => p.id !== 'custom'),
  { id: 'all', label: 'All' },
  { id: 'custom', label: 'Custom' },
]

const COMPARE_COLORS = ['#3b82f6', '#f59e0b', '#14b8a6', '#8b5cf6']
const MAX_COMPARE_EVENTS = 4

export const FLOW_SPECS = {
  ORANGE_BF: {
    label: 'Orange Burkina Faso (DCB)',
    funnelEvents: [
      'VISIT',
      'HOME_VIEW',
      'CONFIRM_VIEW',
      'CONFIRM_CLICK',
      'OTP_VIEW',
      'OTP_SEND',
      'OTP_VERIFY',
      'SUBSCRIBE_SUCCESS',
      'SUBSCRIBE_FAILED',
    ],
    apiEvents: [
      'API_ORANGE_BF_CHECKSUB',
      'API_ORANGE_BF_OTP_SEND',
      'API_ORANGE_BF_OTP_VERIFY',
      'API_ORANGE_BF_SYNC',
      'API_ORANGE_BF_EXPOSE_SEND_IN',
      'API_ORANGE_BF_EXPOSE_VERIFY_IN',
      'CALLBACK_RECEIVED',
      'POSTBACK_PENDING',
      'POSTBACK_SENT',
      'POSTBACK_FAILED',
      'RATE_LIMIT_HIT',
      'BRUTE_FORCE_ATTEMPT',
      'BLOCKED_REQUEST',
      'BLOCKED',
    ],
    statuses: [
      'VISIT',
      'HOME_SHOWN',
      'CONFIRM_SHOWN',
      'OTP_SHOWN',
      'SUBSCRIBED',
      'SUCCESS',
      'FAILED',
      'BLOCKED',
      'ACTIVE',
    ],
    presets: [
      { id: 'obf-funnel', label: 'Screen Funnel (Visit → Confirm → OTP → Success)', events: ['VISIT', 'CONFIRM_VIEW', 'OTP_VERIFY', 'SUBSCRIBE_SUCCESS'] },
      { id: 'obf-screens', label: 'Screens (Home → Confirm → OTP)', events: ['HOME_VIEW', 'CONFIRM_VIEW', 'OTP_VIEW'] },
      { id: 'obf-otp', label: 'OTP: Send vs Verify', events: ['API_ORANGE_BF_OTP_SEND', 'API_ORANGE_BF_OTP_VERIFY'] },
      { id: 'obf-checksub', label: 'Visit vs CheckSub', events: ['VISIT', 'API_ORANGE_BF_CHECKSUB'] },
    ],
    defaultCompare: ['VISIT', 'CONFIRM_VIEW', 'OTP_VERIFY', 'SUBSCRIBE_SUCCESS'],
  },
  UNIVERSE_DCB: {
    label: 'Universe Telecom DCB',
    funnelEvents: [
      'VISIT',
      'HOME_VIEW',
      'PLAN_VIEW',
      'CONFIRM_VIEW',
      'OTP_VIEW',
      'OTP_SEND',
      'OTP_VERIFY',
      'SUBSCRIBE_SUCCESS',
      'SUBSCRIBE_FAILED',
    ],
    apiEvents: [
      'API_DCB_CONFIG',
      'API_DCB_SUBSCRIPTIONS',
      'API_DCB_PINCODE',
      'API_DCB_CONFIRM',
      'API_DCB_EXPOSE_CONFIG_IN',
      'API_DCB_EXPOSE_PINCODE_IN',
      'API_DCB_EXPOSE_CONFIRM_IN',
      'API_DCB_EXPOSE_STATUS_IN',
      'API_BILLING_CALLBACK',
      'CALLBACK_RECEIVED',
      'POSTBACK_PENDING',
      'POSTBACK_SENT',
      'POSTBACK_FAILED',
      'RATE_LIMIT_HIT',
      'BLOCKED_REQUEST',
      'BLOCKED',
    ],
    statuses: [
      'VISIT',
      'HOME_SHOWN',
      'CONFIRM_SHOWN',
      'OTP_SHOWN',
      'SUBSCRIBED',
      'SUCCESS',
      'FAILED',
      'BLOCKED',
      'ACTIVE',
      'PENDING',
    ],
    presets: [
      { id: 'dcb-funnel', label: 'DCB Funnel (Visit → PIN → Confirm → Success)', events: ['VISIT', 'API_DCB_PINCODE', 'API_DCB_CONFIRM', 'SUBSCRIBE_SUCCESS'] },
      { id: 'dcb-api', label: 'PIN Send vs PIN Confirm', events: ['API_DCB_EXPOSE_PINCODE_IN', 'API_DCB_EXPOSE_CONFIRM_IN'] },
      { id: 'dcb-conv', label: 'Success vs Postback', events: ['SUBSCRIBE_SUCCESS', 'POSTBACK_SENT'] },
    ],
    defaultCompare: ['VISIT', 'API_DCB_PINCODE', 'API_DCB_CONFIRM', 'SUBSCRIBE_SUCCESS'],
  },
  OTP_ONLY: {
    label: 'OTP Only Flow',
    funnelEvents: [
      'VISIT',
      'HOME_VIEW',
      'SUBSCRIBE_CLICK',
      'OTP_VIEW',
      'OTP_SEND',
      'OTP_VERIFY',
      'SUBSCRIBE_SUCCESS',
      'SUBSCRIBE_FAILED',
    ],
    apiEvents: [
      'API_OTP_SEND',
      'API_OTP_VERIFY',
      'API_OTP_EXPOSE_SEND_IN',
      'API_OTP_EXPOSE_VERIFY_IN',
      'API_CHECKSUB',
      'API_SUBSCRIBE',
      'CALLBACK_RECEIVED',
      'POSTBACK_PENDING',
      'POSTBACK_SENT',
      'POSTBACK_FAILED',
      'RATE_LIMIT_HIT',
      'BLOCKED',
    ],
    statuses: [
      'VISIT',
      'HOME_SHOWN',
      'OTP_SHOWN',
      'SUBSCRIBED',
      'SUCCESS',
      'FAILED',
      'BLOCKED',
    ],
    presets: [
      { id: 'otp-funnel', label: 'OTP Funnel (Visit → Send → Verify → Success)', events: ['VISIT', 'OTP_SEND', 'OTP_VERIFY', 'SUBSCRIBE_SUCCESS'] },
      { id: 'otp-screens', label: 'Visit vs Home vs OTP', events: ['VISIT', 'HOME_VIEW', 'OTP_VERIFY'] },
    ],
    defaultCompare: ['VISIT', 'OTP_SEND', 'OTP_VERIFY', 'SUBSCRIBE_SUCCESS'],
  },
  HEADER_INJECTION: {
    label: 'Header Injection',
    funnelEvents: [
      'VISIT',
      'HOME_VIEW',
      'PLAN_VIEW',
      'CONFIRM_VIEW',
      'CONFIRM_CLICK',
      'SUBSCRIBE_CLICK',
      'SUBSCRIBE_SUCCESS',
      'SUBSCRIBE_FAILED',
    ],
    apiEvents: [
      'API_HE_TOKEN',
      'API_HE_MSISDN',
      'API_HE_RESOLVE',
      'API_HE_REDIRECT',
      'API_RESOLVE_MSISDN',
      'API_CHECKSUB',
      'API_SUBSCRIBE',
      'CALLBACK_RECEIVED',
      'POSTBACK_PENDING',
      'POSTBACK_SENT',
      'POSTBACK_FAILED',
      'BLOCKED',
    ],
    statuses: [
      'VISIT',
      'HOME_SHOWN',
      'CONFIRM_SHOWN',
      'SUBSCRIBED',
      'SUCCESS',
      'FAILED',
      'BLOCKED',
    ],
    presets: [
      { id: 'he-funnel', label: 'HE Funnel (Visit → HE Resolve → Click → Success)', events: ['VISIT', 'API_HE_RESOLVE', 'SUBSCRIBE_CLICK', 'SUBSCRIBE_SUCCESS'] },
    ],
    defaultCompare: ['VISIT', 'API_HE_RESOLVE', 'SUBSCRIBE_CLICK', 'SUBSCRIBE_SUCCESS'],
  },
  BOTH: {
    label: 'Header Injection + OTP',
    funnelEvents: [
      'VISIT',
      'HOME_VIEW',
      'PLAN_VIEW',
      'CONFIRM_VIEW',
      'CONFIRM_CLICK',
      'SUBSCRIBE_CLICK',
      'OTP_VIEW',
      'OTP_SEND',
      'OTP_VERIFY',
      'SUBSCRIBE_SUCCESS',
      'SUBSCRIBE_FAILED',
    ],
    apiEvents: [
      'API_HE_TOKEN',
      'API_HE_MSISDN',
      'API_HE_RESOLVE',
      'API_HE_REDIRECT',
      'API_RESOLVE_MSISDN',
      'API_CHECKSUB',
      'API_SUBSCRIBE',
      'API_OTP_SEND',
      'API_OTP_VERIFY',
      'CALLBACK_RECEIVED',
      'POSTBACK_PENDING',
      'POSTBACK_SENT',
      'POSTBACK_FAILED',
      'BLOCKED',
    ],
    statuses: [
      'VISIT',
      'HOME_SHOWN',
      'CONFIRM_SHOWN',
      'OTP_SHOWN',
      'SUBSCRIBED',
      'SUCCESS',
      'FAILED',
      'BLOCKED',
    ],
    presets: [
      { id: 'both-funnel', label: 'Funnel: Visit → OTP → Success', events: ['VISIT', 'OTP_VERIFY', 'SUBSCRIBE_SUCCESS'] },
      { id: 'both-he-otp', label: 'HE vs OTP Verify', events: ['API_HE_RESOLVE', 'OTP_VERIFY'] },
    ],
    defaultCompare: ['VISIT', 'OTP_VERIFY', 'SUBSCRIBE_SUCCESS'],
  },
  NONE: {
    label: 'Consent Gateway / Redirect',
    funnelEvents: [
      'VISIT',
      'HOME_VIEW',
      'SUBSCRIBE_CLICK',
      'CG_REDIRECT',
      'SUBSCRIBE_SUCCESS',
      'SUBSCRIBE_FAILED',
    ],
    apiEvents: [
      'API_CG_REDIRECT',
      'CALLBACK_RECEIVED',
      'POSTBACK_PENDING',
      'POSTBACK_SENT',
      'POSTBACK_FAILED',
      'BLOCKED',
    ],
    statuses: [
      'VISIT',
      'HOME_SHOWN',
      'SUBSCRIBED',
      'SUCCESS',
      'FAILED',
      'BLOCKED',
    ],
    presets: [
      { id: 'visit-cg', label: 'Visit vs CG', events: ['VISIT', 'CG_REDIRECT'] },
      { id: 'visit-home-cg', label: 'Visit vs Home vs CG', events: ['VISIT', 'HOME_VIEW', 'CG_REDIRECT'] },
      { id: 'visit-banner-cg', label: 'Visit vs Banner vs CG', events: ['VISIT', 'SUBSCRIBE_CLICK', 'CG_REDIRECT'] },
    ],
    defaultCompare: ['VISIT', 'CG_REDIRECT'],
  },
  CG_HOME: {
    label: 'CG via Home',
    funnelEvents: [
      'VISIT',
      'HOME_VIEW',
      'SUBSCRIBE_CLICK',
      'CG_REDIRECT',
      'SUBSCRIBE_SUCCESS',
      'SUBSCRIBE_FAILED',
    ],
    apiEvents: [
      'API_CG_REDIRECT',
      'CALLBACK_RECEIVED',
      'POSTBACK_PENDING',
      'POSTBACK_SENT',
      'POSTBACK_FAILED',
      'BLOCKED',
    ],
    statuses: [
      'VISIT',
      'HOME_SHOWN',
      'SUBSCRIBED',
      'SUCCESS',
      'FAILED',
      'BLOCKED',
    ],
    presets: [
      { id: 'visit-cg', label: 'Visit vs CG', events: ['VISIT', 'CG_REDIRECT'] },
      { id: 'visit-home-cg', label: 'Visit vs Home vs CG', events: ['VISIT', 'HOME_VIEW', 'CG_REDIRECT'] },
      { id: 'visit-banner-cg', label: 'Visit vs Banner vs CG', events: ['VISIT', 'SUBSCRIBE_CLICK', 'CG_REDIRECT'] },
    ],
    defaultCompare: ['VISIT', 'HOME_VIEW', 'CG_REDIRECT'],
  },
  ASIACELL_BEECELL: {
    label: 'Asiacell Iraq (Beecell)',
    funnelEvents: [
      'VISIT',
      'HOME_VIEW',
      'OTP_VIEW',
      'OTP_SEND',
      'OTP_VERIFY',
      'SUBSCRIBE_SUCCESS',
      'SUBSCRIBE_FAILED',
    ],
    apiEvents: [
      'API_ASIACELL_GET_JS',
      'API_ASIACELL_SEND_PIN',
      'API_ASIACELL_VERIFY_PIN',
      'API_CHECKSUB',
      'API_ASIACELL_USER_INFO',
      'API_ASIACELL_EXPOSE_JS_IN',
      'API_ASIACELL_EXPOSE_SEND_IN',
      'API_ASIACELL_EXPOSE_VERIFY_IN',
      'API_ASIACELL_EXPOSE_INFO_IN',
      'API_BILLING_CALLBACK',
      'CALLBACK_RECEIVED',
      'POSTBACK_PENDING',
      'POSTBACK_SENT',
      'POSTBACK_FAILED',
      'RATE_LIMIT_HIT',
      'BLOCKED_REQUEST',
      'BLOCKED',
    ],
    statuses: [
      'VISIT',
      'HOME_SHOWN',
      'OTP_SHOWN',
      'SUBSCRIBED',
      'SUCCESS',
      'FAILED',
      'BLOCKED',
      'ACTIVE',
      'PENDING',
    ],
    presets: [
      {
        id: 'asiacell-funnel',
        label: 'Asiacell (Visit → Send PIN → Verify → Info)',
        events: ['VISIT', 'API_ASIACELL_SEND_PIN', 'API_ASIACELL_VERIFY_PIN', 'API_ASIACELL_USER_INFO'],
      },
      {
        id: 'asiacell-operator',
        label: 'Operator: JS vs Send vs Verify',
        events: ['API_ASIACELL_GET_JS', 'API_ASIACELL_SEND_PIN', 'API_ASIACELL_VERIFY_PIN'],
      },
    ],
    defaultCompare: ['VISIT', 'API_ASIACELL_SEND_PIN', 'API_ASIACELL_VERIFY_PIN', 'API_ASIACELL_USER_INFO'],
  },
}

export function isForeignFlowEvent(eventType, flowType) {
  if (!flowType) return false
  const t = String(eventType).toUpperCase()
  if (flowType === 'ORANGE_BF') {
    return t.includes('DCB') || t.includes('API_HE') || t.includes('CG_REDIRECT')
  }
  if (flowType === 'UNIVERSE_DCB') {
    return t.includes('ORANGE_BF') || t.includes('API_HE') || t.includes('CG_REDIRECT')
  }
  if (flowType === 'OTP_ONLY') {
    return t.includes('ORANGE_BF') || t.includes('DCB') || t.includes('API_HE') || t.includes('CG_REDIRECT')
  }
  if (flowType === 'HEADER_INJECTION') {
    return t.includes('ORANGE_BF') || t.includes('DCB') || t.includes('CG_REDIRECT')
  }
  if (flowType === 'NONE' || flowType === 'CG_HOME') {
    return t.includes('ORANGE_BF') || t.includes('DCB') || t.includes('API_HE') || t.includes('OTP_')
  }
  if (flowType === 'ASIACELL_BEECELL') {
    return t.includes('ORANGE_BF') || t.includes('DCB') || t.includes('API_HE') || t.includes('CG_REDIRECT')
  }
  return false
}

const COMPARE_PRESETS = [
  { id: 'visit-cg', label: 'Visit vs CG', events: ['VISIT', 'CG_REDIRECT'] },
  { id: 'visit-home-cg', label: 'Visit vs Home vs CG', events: ['VISIT', 'HOME_VIEW', 'CG_REDIRECT'] },
  { id: 'visit-banner-cg', label: 'Visit vs Banner vs CG', events: ['VISIT', 'SUBSCRIBE_CLICK', 'CG_REDIRECT'] },
]

export function eventLabel(type, flowType) {
  if (flowType === 'ORANGE_BF') {
    const obf = {
      VISIT: 'Ad Visit (Landing)',
      HOME_VIEW: 'Screen 1: Mobile Number Entry',
      CONFIRM_VIEW: 'Screen 2: Confirm Pack',
      CONFIRM_CLICK: 'Screen 2: Confirm Click',
      OTP_VIEW: 'Screen 3: Enter 4-Digit OTP',
      OTP_SEND: 'OTP Sent to User',
      OTP_VERIFY: 'Screen 3: OTP Verified',
      SUBSCRIBE_SUCCESS: 'Conversion: Subscribed & Charged',
      SUBSCRIBE_FAILED: 'Subscription Failed',
      API_ORANGE_BF_CHECKSUB: 'API: CheckSub (Operator)',
      API_ORANGE_BF_OTP_SEND: 'API: Send OTP (Operator)',
      API_ORANGE_BF_OTP_VERIFY: 'API: Verify OTP (Operator)',
      API_ORANGE_BF_SYNC: 'API: Sync Subscription',
      API_ORANGE_BF_EXPOSE_SEND_IN: 'API: Expose Send In',
      API_ORANGE_BF_EXPOSE_VERIFY_IN: 'API: Expose Verify In',
      CALLBACK_RECEIVED: 'Operator Callback Received',
      POSTBACK_SENT: 'Affiliate Postback Sent',
      POSTBACK_FAILED: 'Affiliate Postback Failed',
      RATE_LIMIT_HIT: 'Rate Limit Hit',
      BRUTE_FORCE_ATTEMPT: 'Brute Force Attempt',
      BLOCKED_REQUEST: 'Blocked Request',
      BLOCKED: 'Blocked Traffic',
    }
    if (obf[type]) return obf[type]
  }

  if (flowType === 'UNIVERSE_DCB') {
    const dcb = {
      VISIT: 'Ad Visit (Landing)',
      HOME_VIEW: 'Screen 1: Welcome & Overview',
      PLAN_VIEW: 'Screen 2: Select Pack',
      CONFIRM_VIEW: 'Screen 2: Confirm Pack',
      OTP_VIEW: 'Screen 3: Enter PIN Code',
      OTP_SEND: 'PIN Requested',
      OTP_VERIFY: 'Screen 3: Confirm PIN',
      SUBSCRIBE_SUCCESS: 'Conversion: Subscribed & Charged',
      SUBSCRIBE_FAILED: 'Subscription Failed',
      API_DCB_PINCODE: 'API: Send PIN (Universe DCB)',
      API_DCB_CONFIRM: 'API: Confirm PIN (Universe DCB)',
      API_DCB_CONFIG: 'API: DCB Config',
      API_DCB_EXPOSE_PINCODE_IN: 'API: PIN Send In',
      API_DCB_EXPOSE_CONFIRM_IN: 'API: PIN Confirm In',
      API_BILLING_CALLBACK: 'API: Billing Callback',
      CALLBACK_RECEIVED: 'Callback Received',
      POSTBACK_SENT: 'Affiliate Postback Sent',
      BLOCKED: 'Blocked Traffic',
    }
    if (dcb[type]) return dcb[type]
  }

  if (flowType === 'OTP_ONLY') {
    const otpOnly = {
      VISIT: 'Ad Visit (Landing)',
      HOME_VIEW: 'Screen 1: Welcome & Mobile Number',
      OTP_VIEW: 'Screen 2: Enter OTP',
      OTP_SEND: 'OTP Sent to User',
      OTP_VERIFY: 'Screen 2: OTP Verified',
      SUBSCRIBE_SUCCESS: 'Conversion: Subscribed',
      SUBSCRIBE_FAILED: 'Subscription Failed',
      API_OTP_SEND: 'API: Send OTP Gateway',
      API_OTP_VERIFY: 'API: Verify OTP Gateway',
      POSTBACK_SENT: 'Affiliate Postback Sent',
      BLOCKED: 'Blocked Traffic',
    }
    if (otpOnly[type]) return otpOnly[type]
  }

  if (flowType === 'HEADER_INJECTION') {
    const he = {
      VISIT: 'Ad Visit (Landing)',
      HOME_VIEW: 'Screen 1: Welcome (HE Number Resolved)',
      CONFIRM_VIEW: 'Screen 2: Confirm Pack',
      SUBSCRIBE_CLICK: 'Subscribe Click',
      SUBSCRIBE_SUCCESS: 'Conversion: Subscribed',
      SUBSCRIBE_FAILED: 'Subscription Failed',
      API_HE_RESOLVE: 'API: Resolve Carrier Header',
      API_HE_TOKEN: 'API: Carrier Token',
      API_HE_MSISDN: 'API: Decrypt MSISDN',
      POSTBACK_SENT: 'Affiliate Postback Sent',
      BLOCKED: 'Blocked / Non-Carrier IP',
    }
    if (he[type]) return he[type]
  }

  if (flowType === 'NONE' || flowType === 'CG_HOME') {
    const cg = {
      VISIT: 'Ad Visit (Landing)',
      HOME_VIEW: 'Screen 1: Landing Page',
      SUBSCRIBE_CLICK: 'Continue / Subscribe Click',
      CG_REDIRECT: 'Redirected to Telecom Consent Gateway',
      SUBSCRIBE_SUCCESS: 'Conversion: Operator CG Success',
      SUBSCRIBE_FAILED: 'Gateway Subscription Failed',
      API_CG_REDIRECT: 'API: Consent Gateway Redirect',
      CALLBACK_RECEIVED: 'Telecom Callback Received',
      POSTBACK_SENT: 'Affiliate Postback Sent',
      BLOCKED: 'Blocked Traffic',
    }
    if (cg[type]) return cg[type]
  }

  if (flowType === 'ASIACELL_BEECELL') {
    const asiacell = {
      VISIT: 'Ad Visit (Landing)',
      HOME_VIEW: 'Screen 1: Landing',
      OTP_VIEW: 'Screen 2: Enter PIN',
      OTP_SEND: 'PIN Sent to User',
      OTP_VERIFY: 'Screen 2: PIN Verified',
      SUBSCRIBE_SUCCESS: 'Conversion: Subscribed & Charged',
      SUBSCRIBE_FAILED: 'Subscription Failed',
      API_ASIACELL_GET_JS: 'API: Get JS (Operator)',
      API_ASIACELL_SEND_PIN: 'API: Send PIN (Operator)',
      API_ASIACELL_VERIFY_PIN: 'API: Verify PIN (Operator)',
      API_CHECKSUB: 'API: CheckSub (Operator)',
      API_ASIACELL_USER_INFO: 'API: Subscriber Info (Operator)',
      API_ASIACELL_EXPOSE_JS_IN: 'API: Expose Get JS In',
      API_ASIACELL_EXPOSE_SEND_IN: 'API: Expose Send PIN In',
      API_ASIACELL_EXPOSE_VERIFY_IN: 'API: Expose Verify PIN In',
      API_ASIACELL_EXPOSE_INFO_IN: 'API: Expose Subscriber Info In',
      API_BILLING_CALLBACK: 'API: Billing Callback',
      CALLBACK_RECEIVED: 'Operator Callback Received',
      POSTBACK_SENT: 'Affiliate Postback Sent',
      POSTBACK_FAILED: 'Affiliate Postback Failed',
      BLOCKED: 'Blocked Traffic',
    }
    if (asiacell[type]) return asiacell[type]
  }

  const standard = {
    VISIT: 'Ad Visit (Landing)',
    HOME_VIEW: 'Screen 1: Home Shown',
    CONFIRM_VIEW: 'Screen 2: Confirm Shown',
    OTP_VIEW: 'Screen 3: OTP Box',
    OTP_SEND: 'OTP Send',
    OTP_VERIFY: 'Screen 3: OTP Verify',
    SUBSCRIBE_SUCCESS: 'Subscribe Success (Converted)',
    SUBSCRIBE_FAILED: 'Subscribe Failed',
    CG_REDIRECT: 'CG Redirect',
    POSTBACK_SENT: 'Postback Sent',
    BLOCKED: 'Blocked',
  }
  return standard[type] || type.replace(/_/g, ' ')
}

export function statusLabel(status, flowType, options = {}) {
  const hasHoldStatusOptions = Boolean(options?.hasHoldStatusOptions)
  if (hasHoldStatusOptions) {
    if (status === 'SUCCESS') return 'Success — All (Sent & Held)'
    if (status === 'SUCCESS_SENT') return 'Success — Sent (Not Held)'
    if (status === 'HELD') return 'Success — Held (Withheld)'
  }

  if (flowType === 'ORANGE_BF') {
    const obf = {
      VISIT: '1. Landed (Dropped at Screen 1)',
      HOME_SHOWN: '1. Screen 1: Home / Number Shown',
      CONFIRM_SHOWN: '2. Screen 2: Reached Pack Confirm',
      OTP_SHOWN: '3. Screen 3: Reached OTP Screen',
      SUBSCRIBED: '4. Subscribed & Charged (Success)',
      SUCCESS: '4. Subscribed & Charged (Success)',
      FAILED: 'Failed / Insufficient Balance',
      BLOCKED: 'Blocked (Anti-Fraud / Wrong Carrier)',
      ACTIVE: 'Already Active Subscriber',
    }
    if (obf[status]) return obf[status]
  }

  if (flowType === 'UNIVERSE_DCB') {
    const dcb = {
      VISIT: '1. Landed (Dropped at Landing)',
      HOME_SHOWN: '1. Screen 1: Home Shown',
      CONFIRM_SHOWN: '2. Screen 2: Reached Pack Selection',
      OTP_SHOWN: '3. Screen 3: Reached PIN Entry',
      SUBSCRIBED: '4. Subscribed & Charged (Success)',
      SUCCESS: '4. Subscribed & Charged (Success)',
      FAILED: 'Failed / Insufficient Balance',
      BLOCKED: 'Blocked Traffic',
      ACTIVE: 'Active Subscriber',
      PENDING: 'Pending Confirmation',
    }
    if (dcb[status]) return dcb[status]
  }

  if (flowType === 'OTP_ONLY') {
    const otp = {
      VISIT: '1. Landed (Dropped at Landing)',
      HOME_SHOWN: '1. Screen 1: Home Shown',
      OTP_SHOWN: '2. Screen 2: Reached OTP Screen',
      SUBSCRIBED: '3. Subscribed (Success)',
      SUCCESS: '3. Subscribed (Success)',
      FAILED: 'Failed',
      BLOCKED: 'Blocked',
    }
    if (otp[status]) return otp[status]
  }

  if (flowType === 'HEADER_INJECTION') {
    const he = {
      VISIT: '1. Landed (Dropped at Landing)',
      HOME_SHOWN: '1. Screen 1: Home Shown (HE Resolved)',
      CONFIRM_SHOWN: '2. Screen 2: Reached Confirm Pack',
      SUBSCRIBED: '3. Subscribed (Success)',
      SUCCESS: '3. Subscribed (Success)',
      FAILED: 'Failed',
      BLOCKED: 'Blocked (Non-Carrier IP)',
    }
    if (he[status]) return he[status]
  }

  if (flowType === 'NONE' || flowType === 'CG_HOME') {
    const cg = {
      VISIT: '1. Landed (Dropped at Landing)',
      HOME_SHOWN: '1. Screen 1: Home Shown',
      SUBSCRIBED: '2. Converted (Operator CG Success)',
      SUCCESS: '2. Success',
      FAILED: 'Failed at Operator Gateway',
      BLOCKED: 'Blocked Traffic',
    }
    if (cg[status]) return cg[status]
  }

  const standard = {
    VISIT: 'Visit (Landed)',
    HOME_SHOWN: 'Home Shown',
    CONFIRM_SHOWN: 'Confirm Shown',
    OTP_SHOWN: 'OTP Shown',
    SUBSCRIBED: 'Subscribed (Success)',
    SUCCESS: 'Success',
    SUCCESS_SENT: 'Success — Sent (Not Held)',
    HELD: 'Success — Held (Withheld)',
    FAILED: 'Failed',
    BLOCKED: 'Blocked',
    ACTIVE: 'Active',
    PENDING: 'Pending',
  }
  return standard[status] || status
}

function seriesColor(index) {
  return COMPARE_COLORS[index % COMPARE_COLORS.length]
}

const STANDARD_EVENT_TYPES = [
  'VISIT',
  'HOME_VIEW',
  'CONFIRM_VIEW',
  'OTP_VIEW',
  'OTP_SEND',
  'OTP_VERIFY',
  'SUBSCRIBE_SUCCESS',
  'SUBSCRIBE_FAILED',
  'API_ORANGE_BF_OTP_SEND',
  'API_ORANGE_BF_OTP_VERIFY',
  'API_ORANGE_BF_CHECKSUB',
  'API_DCB_PINCODE',
  'API_DCB_CONFIRM',
  'API_ASIACELL_GET_JS',
  'API_ASIACELL_SEND_PIN',
  'API_ASIACELL_VERIFY_PIN',
  'API_ASIACELL_USER_INFO',
  'API_HE_RESOLVE',
  'CG_REDIRECT',
  'CALLBACK_RECEIVED',
  'POSTBACK_SENT',
  'POSTBACK_FAILED',
  'BLOCKED',
]


function resolveInterval(preset, from, to) {
  if (preset === 'all') return 'day'
  if (preset === 'today') return 'hour'
  if (from && to && from === to) return 'hour'
  return 'day'
}

function SectionCard({ title, children, actions, className = "" }) {
  return (
    <div className={`bg-white border border-gray-100 rounded-2xl shadow-xs overflow-hidden hover:border-gray-200/80 transition-all duration-300 ${className}`}>
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/30">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-3.5 bg-indigo-500 rounded-full" />
          <h2 className="text-sm font-bold text-gray-800">{title}</h2>
        </div>
        {actions}
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

function StatCard({ label, value, hint, icon: Icon, colorClass = "from-indigo-500 to-indigo-600" }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-5 shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-sm">
      <div className={`absolute top-0 left-0 h-1 w-full bg-gradient-to-r ${colorClass}`} />
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{label}</p>
          <p className="text-3xl font-extrabold text-gray-900 mt-2 tracking-tight">{value}</p>
          {hint ? (
            <p className="text-[11px] text-gray-400 mt-1 font-medium">{hint}</p>
          ) : null}
        </div>
        {Icon && (
          <div className="rounded-xl p-3 bg-gray-50 border border-gray-100 text-gray-500 transition-all duration-300 group-hover:scale-110">
            <Icon className="w-5 h-5 text-gray-600" />
          </div>
        )}
      </div>
    </div>
  )
}

const CustomTooltip = ({ active, payload, label, hourly }) => {
  if (active && payload && payload.length) {
    const displayLabel =
      payload[0]?.payload?.label ||
      (label != null ? formatChartLabel(label, { hourly, timezone: DEFAULT_TIMEZONE }) : '')
    return (
      <div className="rounded-xl border border-gray-800 bg-gray-900/95 p-3 text-white shadow-xl backdrop-blur-md">
        <p className="text-[10px] font-semibold text-gray-300">{displayLabel}</p>
        <div className="mt-1.5 space-y-1">
          {payload.map((entry) => (
            <p key={entry.dataKey || entry.name} className="text-xs font-bold flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: entry.color }} />
              {entry.name || 'Events'}:{' '}
              <span className="font-mono text-indigo-300">{entry.value ?? 0}</span>
            </p>
          ))}
        </div>
      </div>
    )
  }
  return null
}

function getEventBadgeClass(type) {
  const t = String(type).toUpperCase();
  if (t.includes('SUCCESS') || t.includes('SUBSCRIBED')) {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200/50';
  }
  if (t.includes('FAILED') || t.includes('LIMIT') || t.includes('BRUTE') || t.includes('BLOCKED')) {
    return 'bg-rose-50 text-rose-700 border-rose-200/50';
  }
  if (t.includes('API_SUBSCRIBE') || t === 'SUBSCRIBE' || t.includes('SUBSCRIBE_CLICK') || t.includes('CG_REDIRECT')) {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200/50';
  }
  if (t.includes('OTP_VERIFY') || t.includes('API_OTP_VERIFY') || t.includes('OTP_EXPOSE_VERIFY')) {
    return 'bg-violet-50 text-violet-700 border-violet-200/50';
  }
  if (
    t.includes('OTP_SEND') ||
    t.includes('API_OTP_SEND') ||
    t.includes('OTP_EXPOSE_SEND') ||
    t.includes('OTP_VIEW') ||
    t.includes('OTP_SHOWN') ||
    t.includes('OTP')
  ) {
    return 'bg-amber-50 text-amber-700 border-amber-200/50';
  }
  if (t.includes('CLICK')) {
    return 'bg-indigo-50 text-indigo-700 border-indigo-200/50';
  }
  if (t.includes('HOME_VIEW') || t.includes('HOME')) {
    return 'bg-teal-50 text-teal-700 border-teal-200/50';
  }
  if (t.includes('CONFIRM_VIEW') || t.includes('CONFIRM')) {
    return 'bg-purple-50 text-purple-700 border-purple-200/50';
  }
  if (t.includes('PLAN_VIEW') || t.includes('PLAN')) {
    return 'bg-sky-50 text-sky-700 border-sky-200/50';
  }
  if (t.includes('VISIT')) {
    return 'bg-blue-50 text-blue-700 border-blue-200/50';
  }
  return 'bg-gray-50 text-gray-700 border-gray-200/50';
}

const getStatusBadgeClass = (status) => {
  const s = String(status).toUpperCase();
  if (s === 'ACTIVE' || s.includes('SUCCESS') || s.includes('SUBSCRIBED')) {
    return 'text-emerald-600';
  }
  if (s === 'NEW' || s === 'INACTIVE' || s === 'PENDING' || s === 'GRACE' || s === 'PARKING' || s === 'HELD') {
    return 'text-amber-600';
  }
  if (s.includes('FAILED') || s.includes('BLOCKED')) {
    return 'text-rose-600';
  }
  if (s.includes('OTP_SHOWN') || s.includes('CONFIRM_SHOWN')) {
    return 'text-amber-600';
  }
  if (s.includes('PLAN_SHOWN') || s.includes('HOME_SHOWN')) {
    return 'text-indigo-600';
  }
  if (s.includes('VISIT')) {
    return 'text-blue-600';
  }
  return 'text-gray-500';
}

function CampaignLogsPage() {
  const navigate = useNavigate()
  const addToast = useStore((s) => s.addToast)
  const campaigns = useStore((s) => s.campaigns)
  const fetchCampaigns = useStore((s) => s.fetchCampaigns)
  const vendors = useStore((s) => s.vendors)
  const fetchVendors = useStore((s) => s.fetchVendors)
  const timezone = DEFAULT_TIMEZONE
  const dateFormat = useStore((s) => s.dateFormat)
  const [searchParams] = useSearchParams()
  const paramCampaignId = searchParams.get('campaignId')
  const paramPreset = searchParams.get('preset')
  const paramFrom = searchParams.get('from')
  const paramTo = searchParams.get('to')
  const paramEventType = searchParams.get('eventType')
  const paramVendorId = searchParams.get('vendorId')

  const cachedState = useMemo(() => {
    try {
      const raw = sessionStorage.getItem('tc_campaign_logs_filter_state')
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }, [])

  const [selectedId, setSelectedId] = useState(() => {
    if (paramCampaignId) return Number(paramCampaignId)
    if (cachedState?.selectedId != null && cachedState.selectedId !== '') return cachedState.selectedId
    return ''
  })
  const [esEnabled, setEsEnabled] = useState(true)

  const openVisitDetail = useCallback((visitId) => {
    if (!visitId) return
    navigate(`/analytics/visits/${visitId}`)
  }, [navigate])

  const [datePreset, setDatePreset] = useState(() => {
    if (paramPreset) return paramPreset
    if (paramFrom && paramTo) return 'custom'
    if (cachedState?.datePreset) return cachedState.datePreset
    return 'today'
  })
  const [compareEvents, setCompareEvents] = useState(() => {
    if (cachedState?.compareEvents && Array.isArray(cachedState.compareEvents) && cachedState.compareEvents.length > 0) {
      return cachedState.compareEvents
    }
    return ['VISIT', 'CONFIRM_VIEW', 'OTP_VERIFY', 'SUBSCRIBE_SUCCESS']
  })
  const [filters, setFilters] = useState(() => {
    const hasParam = paramPreset || paramFrom || paramTo || paramEventType || paramVendorId
    if (hasParam) {
      const range = getDateRangeForPreset(paramPreset || 'today', timezone)
      return {
        eventType: paramEventType || '',
        status: '',
        vendorId: paramVendorId || '',
        clickId: '',
        q: '',
        from: paramFrom || range.from,
        to: paramTo || range.to,
      }
    }
    if (cachedState?.filters) {
      return cachedState.filters
    }
    const range = getDateRangeForPreset('today', timezone)
    return {
      eventType: '',
      status: '',
      vendorId: '',
      clickId: '',
      q: '',
      from: range.from,
      to: range.to,
    }
  })
  const [page, setPage] = useState(() => {
    if (cachedState?.page && Number(cachedState.page) > 0) {
      return Number(cachedState.page)
    }
    return 1
  })

  // Persist filter state across visit detail view & navigation
  useEffect(() => {
    if (!selectedId) return
    try {
      sessionStorage.setItem(
        'tc_campaign_logs_filter_state',
        JSON.stringify({
          selectedId,
          datePreset,
          compareEvents,
          filters,
          page,
        }),
      )
    } catch {}
  }, [selectedId, datePreset, compareEvents, filters, page])

  const [aggs, setAggs] = useState(null)
  const [logs, setLogs] = useState({ items: [], total: 0, page: 1, size: PAGE_SIZE })
  const [loading, setLoading] = useState(false)
  const [exportingFormat, setExportingFormat] = useState(null)
  const [debouncedQ, setDebouncedQ] = useState(() => filters.q || '')
  const fetchRequestIdRef = useRef(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(filters.q || '')
    }, 350)
    return () => clearTimeout(timer)
  }, [filters.q])

  const handleExport = useCallback(async (format = 'csv') => {
    if (!selectedId || exportingFormat) return
    if (datePreset === 'custom') {
      if (!filters.from || !filters.to) {
        addToast('Please select both From Date and To Date before exporting', 'error')
        return
      }
      if (filters.from > filters.to) {
        addToast('From Date cannot be after To Date', 'error')
        return
      }
    }
    setExportingFormat(format)
    try {
      const exportParams = { ...filters, timezone, view: 'sessions' }
      if (datePreset === 'all') {
        delete exportParams.from
        delete exportParams.to
      }
      await downloadLogsExport(selectedId, exportParams, format)
      addToast(`Campaign logs exported successfully (${format.toUpperCase()})`, 'success')
    } catch (err) {
      addToast(err.message || 'Failed to export logs', 'error')
    } finally {
      setExportingFormat(null)
    }
  }, [selectedId, filters, datePreset, timezone, exportingFormat, addToast])

  const chartInterval = resolveInterval(datePreset, filters.from, filters.to)
  const isHourly = chartInterval === 'hour'

  const selectedCampaign = useMemo(() => {
    if (!selectedId || selectedId === 'all') return null
    return campaigns.find((item) => String(item.id) === String(selectedId)) || null
  }, [campaigns, selectedId])

  const flowType = useMemo(() => {
    if (!selectedCampaign) return null
    return normalizeModeId(selectedCampaign.verificationMode)
  }, [selectedCampaign])

  const currentFlowSpec = useMemo(() => {
    if (!flowType) return null
    return FLOW_SPECS[flowType] || null
  }, [flowType])

  const activePresets = useMemo(() => {
    if (currentFlowSpec?.presets) return currentFlowSpec.presets
    return COMPARE_PRESETS
  }, [currentFlowSpec])

  const hasHoldStatusOptions = useMemo(() => {
    if (!selectedCampaign) return true
    if (isApiExposeCampaign(selectedCampaign) || flowType === 'ORANGE_BF') return true
    return Number(aggs?.otpStats?.held) > 0
  }, [selectedCampaign, flowType, aggs?.otpStats?.held])

  // Synchronize compare events and active filter when switching campaigns/flow
  useEffect(() => {
    if (!currentFlowSpec) return
    const allowed = new Set([...currentFlowSpec.funnelEvents, ...currentFlowSpec.apiEvents])
    const hasInvalid = compareEvents.some((ev) => !allowed.has(ev))
    if (hasInvalid && currentFlowSpec.defaultCompare) {
      setCompareEvents(currentFlowSpec.defaultCompare)
    }
    if (filters.eventType && !allowed.has(filters.eventType)) {
      setFilters((f) => ({ ...f, eventType: '' }))
    }
    const allowedStatuses = new Set(currentFlowSpec.statuses || [])
    if (hasHoldStatusOptions) {
      allowedStatuses.add('SUCCESS_SENT')
      allowedStatuses.add('HELD')
    }
    if (filters.status && currentFlowSpec.statuses && !allowedStatuses.has(filters.status)) {
      setFilters((f) => ({ ...f, status: '' }))
    }
  }, [currentFlowSpec, hasHoldStatusOptions])

  const getCampaignLabel = useCallback((campaignId) => {
    if (!campaignId) return '—'
    const c = campaigns.find((item) => String(item.id) === String(campaignId))
    if (!c) return `Campaign #${campaignId}`
    return `${c.trackingId || `${c.country} / ${c.operator}`} — ${c.name}`
  }, [campaigns])

  const getVendorLabel = useCallback((vendorId) => {
    if (!vendorId || vendorId === 'null') return 'Unknown'
    const v = vendors.find((item) => String(item.id) === String(vendorId))
    return v ? `${v.name} (${v.code})` : `Vendor #${vendorId}`
  }, [vendors])

  useEffect(() => {
    getLogsStatus()
      .then((res) => setEsEnabled(Boolean(res?.enabled)))
      .catch(() => setEsEnabled(false))
    fetchCampaigns()
      .then(() => {
        if (paramCampaignId) {
          setSelectedId(Number(paramCampaignId))
        } else if (cachedState?.selectedId != null && cachedState.selectedId !== '') {
          setSelectedId(cachedState.selectedId)
        } else {
          setSelectedId((prev) => prev || 'all')
        }
      })
      .catch(() => {})
    fetchVendors().catch(() => {})
  }, [addToast, paramCampaignId, cachedState, fetchCampaigns, fetchVendors])

  // Keep Today/Week/Month ranges aligned when profile timezone changes
  useEffect(() => {
    if (datePreset === 'custom' || datePreset === 'all' || !timezone) return
    const range = getDateRangeForPreset(datePreset, timezone)
    setFilters((f) => {
      if (f.from === range.from && f.to === range.to) return f
      return { ...f, from: range.from, to: range.to }
    })
  }, [timezone, datePreset])

  const effectiveFilters = useMemo(
    () => ({ ...filters, q: debouncedQ }),
    [filters, debouncedQ],
  )

  const fetchData = useCallback(async () => {
    if (!selectedId) return
    const reqId = ++fetchRequestIdRef.current
    setLoading(true)
    try {
      const interval = resolveInterval(datePreset, effectiveFilters.from, effectiveFilters.to)
      const aggParams = {
        ...effectiveFilters,
        interval,
        timezone,
        compareEvents: compareEvents.join(','),
      }
      const params = { ...effectiveFilters, page, size: PAGE_SIZE, timezone, view: 'sessions' }
      if (datePreset === 'all') {
        delete aggParams.from
        delete aggParams.to
        delete params.from
        delete params.to
      }
      const isAll = selectedId === 'all'
      const [aggRes, logRes] = await Promise.all([
        isAll ? getAllCampaignLogAggregations(aggParams) : getCampaignLogAggregations(selectedId, aggParams),
        isAll ? searchAllCampaignLogs(params) : searchCampaignLogs(selectedId, params),
      ])
      if (reqId !== fetchRequestIdRef.current) return
      setAggs(aggRes)
      setLogs(logRes)
    } catch (err) {
      if (reqId !== fetchRequestIdRef.current) return
      addToast(err.message || 'Failed to load logs', 'error')
    } finally {
      if (reqId === fetchRequestIdRef.current) {
        setLoading(false)
      }
    }
  }, [selectedId, effectiveFilters, page, addToast, datePreset, timezone, compareEvents])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const totalEvents = useMemo(
    () => (aggs?.byEventType || []).reduce((sum, b) => sum + b.count, 0),
    [aggs],
  )

  const otpStats = aggs?.otpStats || {
    requested: 0,
    verifiedLive: 0,
    verifiedVendor: 0,
    held: 0,
    liveConvPercent: 0,
    vendorConvPercent: 0,
    holdPercent: 0,
  }

  const eventTypeOptions = useMemo(() => {
    if (currentFlowSpec) {
      const allowed = new Set([...currentFlowSpec.funnelEvents, ...currentFlowSpec.apiEvents])
      if (aggs?.byEventType) {
        aggs.byEventType.forEach((item) => {
          if (item.key && !isForeignFlowEvent(item.key, flowType)) {
            allowed.add(item.key)
          }
        })
      }
      if (filters.eventType) {
        allowed.add(filters.eventType)
      }
      return Array.from(allowed)
    }

    const set = new Set(STANDARD_EVENT_TYPES)
    if (aggs?.byEventType) {
      aggs.byEventType.forEach((item) => {
        if (item.key) set.add(item.key)
      })
    }
    if (filters.eventType && !set.has(filters.eventType)) {
      set.add(filters.eventType)
    }
    return Array.from(set).sort()
  }, [aggs, filters.eventType, currentFlowSpec, flowType])

  const statusOptions = useMemo(() => {
    const base = currentFlowSpec?.statuses
      ? [...currentFlowSpec.statuses]
      : [
          'VISIT',
          'HOME_SHOWN',
          'CONFIRM_SHOWN',
          'OTP_SHOWN',
          'SUBSCRIBED',
          'SUCCESS',
          'FAILED',
          'BLOCKED',
          'ACTIVE',
          'PENDING',
        ]
    const set = new Set()
    for (const st of base) {
      set.add(st)
      if (st === 'SUCCESS' && hasHoldStatusOptions) {
        set.add('SUCCESS_SENT')
        set.add('HELD')
      }
    }
    if (hasHoldStatusOptions) {
      set.add('SUCCESS')
      set.add('SUCCESS_SENT')
      set.add('HELD')
    }
    if (aggs?.byStatus) {
      aggs.byStatus.forEach((item) => {
        if (item.key && item.count > 0) set.add(item.key)
      })
    }
    if (filters.status && !set.has(filters.status)) {
      set.add(filters.status)
    }
    return Array.from(set)
  }, [currentFlowSpec, hasHoldStatusOptions, aggs, filters.status])

  const [chartEventCategory, setChartEventCategory] = useState('funnel')

  const eventsByTypeData = useMemo(() => {
    const raw = aggs?.byEventType || []
    if (!currentFlowSpec) return raw

    if (chartEventCategory === 'funnel') {
      const funnelSet = new Set(currentFlowSpec.funnelEvents)
      return raw.filter((item) => funnelSet.has(item.key) && item.count > 0)
    }

    const allowed = new Set([...currentFlowSpec.funnelEvents, ...currentFlowSpec.apiEvents])
    return raw.filter(
      (item) => (allowed.has(item.key) || !isForeignFlowEvent(item.key, flowType)) && item.count > 0,
    )
  }, [aggs, currentFlowSpec, flowType, chartEventCategory])

  const statusDistributionData = useMemo(() => {
    const raw = aggs?.byStatus || []
    if (!currentFlowSpec) return raw.filter((item) => item.count > 0)
    const allowed = new Set(currentFlowSpec.statuses)
    return raw.filter((item) => allowed.has(item.key) && item.count > 0)
  }, [aggs, currentFlowSpec])

  const totalPages = Math.max(1, Math.ceil((logs.total || 0) / PAGE_SIZE))

  const timeSeriesData = useMemo(() => {
    const series = aggs?.timeSeries || []
    return series.map((row) => ({
      ...row,
      label: formatChartLabel(row.key, { hourly: isHourly, timezone: DEFAULT_TIMEZONE }),
    }))
    // dateFormat/timezone intentionally included so labels refresh with profile prefs
  }, [aggs, isHourly, dateFormat, timezone])

  const funnelCompareData = useMemo(() => {
    const series = aggs?.timeSeriesByEvent || []
    return series.map((row) => ({
      ...row,
      label: formatChartLabel(row.key, { hourly: isHourly, timezone: DEFAULT_TIMEZONE }),
    }))
  }, [aggs, isHourly, dateFormat, timezone])

  const selectedSeries = useMemo(
    () =>
      compareEvents.map((key, index) => ({
        key,
        label: eventLabel(key, flowType),
        color: seriesColor(index),
      })),
    [compareEvents, flowType],
  )

  const funnelTotals = aggs?.funnelTotals || {}
  const funnelBarData = selectedSeries.map((s) => ({
    key: s.label,
    count: Number(funnelTotals[s.key]) || 0,
    fill: s.color,
  }))
  const firstCount = Number(funnelTotals[compareEvents[0]]) || 0
  const lastCount = Number(funnelTotals[compareEvents[compareEvents.length - 1]]) || 0
  const compareRatio =
    compareEvents.length >= 2 && firstCount > 0
      ? `${((lastCount / firstCount) * 100).toFixed(1)}%`
      : '—'
  const compareRatioHint =
    compareEvents.length >= 2
      ? `${eventLabel(compareEvents[compareEvents.length - 1], flowType)} ÷ ${eventLabel(compareEvents[0], flowType)}`
      : 'Pick 2 events'

  const toggleCompareEvent = (type) => {
    setCompareEvents((prev) => {
      if (prev.includes(type)) {
        if (prev.length <= 1) return prev
        return prev.filter((key) => key !== type)
      }
      if (prev.length >= MAX_COMPARE_EVENTS) {
        addToast(`Pick up to ${MAX_COMPARE_EVENTS} events`, 'warning')
        return prev
      }
      return [...prev, type]
    })
  }

  const updateFilter = (key, value) => {
    setPage(1)
    if (key === 'from' || key === 'to') setDatePreset('custom')
    setFilters((f) => {
      const next = { ...f, [key]: value }
      if (key === 'from' && value && next.to && value > next.to) {
        next.to = value
      } else if (key === 'to' && value && next.from && value < next.from) {
        next.from = value
      }
      return next
    })
  }

  const applyDatePreset = (preset) => {
    setDatePreset(preset)
    setPage(1)
    if (preset === 'custom') {
      const todayRange = getDateRangeForPreset('today', timezone)
      setFilters((f) => ({
        ...f,
        from: f.from || todayRange.from,
        to: f.to || todayRange.to,
      }))
      return
    }
    const range = getDateRangeForPreset(preset, timezone)
    setFilters((f) => ({ ...f, from: range.from, to: range.to }))
  }

  return (
    <AppShell>
      <div className="w-full px-4 py-8 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-2">
              Campaign Logs
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              One row per click ID. Open a row for funnel pages, events, and API timeline.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <div className="inline-flex rounded-xl shadow-2xs border border-gray-200/80 bg-white overflow-hidden p-0.5">
              <button
                type="button"
                onClick={() => handleExport('csv')}
                disabled={loading || Boolean(exportingFormat)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:text-indigo-600 hover:bg-indigo-50/60 rounded-lg transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                title="Export all filtered clicks without pagination as CSV"
              >
                <Download className={`w-3.5 h-3.5 ${exportingFormat === 'csv' ? 'animate-bounce text-indigo-600' : 'text-gray-500'}`} />
                {exportingFormat === 'csv' ? 'Exporting...' : 'Export CSV'}
              </button>
              <div className="w-[1px] bg-gray-200 my-1" />
              <button
                type="button"
                onClick={() => handleExport('xlsx')}
                disabled={loading || Boolean(exportingFormat)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:text-emerald-600 hover:bg-emerald-50/60 rounded-lg transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                title="Export all filtered clicks without pagination as Excel (.xlsx)"
              >
                <FileSpreadsheet className={`w-3.5 h-3.5 ${exportingFormat === 'xlsx' ? 'animate-bounce text-emerald-600' : 'text-gray-500'}`} />
                {exportingFormat === 'xlsx' ? 'Exporting...' : 'Excel'}
              </button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              disabled={loading}
              className="flex items-center gap-2 border-gray-200/80 bg-white hover:bg-gray-50 text-gray-700 shadow-2xs font-semibold px-4 py-2 rounded-xl"
            >
              <RefreshCw className={`w-4 h-4 text-gray-500 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {!esEnabled && (
          <div className="mb-6 rounded-2xl border border-amber-200/60 bg-amber-50/50 px-5 py-4 text-sm text-amber-800 flex items-start gap-3 backdrop-blur-xs">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Elasticsearch not configured</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Set <code className="font-mono bg-amber-100/60 px-1 py-0.5 rounded text-amber-900">ELASTICSEARCH_NODE</code> to enable search. Falling back to SQL Database logs mode.
              </p>
            </div>
          </div>
        )}

        {/* Dynamic Filters Panel */}
        <div className="bg-white border border-gray-100 shadow-2xs rounded-2xl p-5 mb-8">
          <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" />
            Query Filters
          </h3>

          <div className="mb-4">
            <label className="block text-xs font-bold text-gray-500 mb-1.5">Date Range</label>
            <div className="flex flex-wrap gap-2">
              {LOGS_DATE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyDatePreset(preset.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition-all duration-200 ${
                    datePreset === preset.id
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-gray-50/60 text-gray-600 border-gray-200 hover:bg-gray-100 hover:border-gray-300'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            {datePreset === 'all' ? (
              <p className="mt-2 text-[11px] text-gray-400 font-medium">
                Showing all time · daily
                {timezone === 'Asia/Kolkata' || timezone === 'Asia/Calcutta' ? ' · IST' : timezone ? ` · ${timezone}` : ''}
              </p>
            ) : filters.from && filters.to ? (
              <p className="mt-2 text-[11px] text-gray-400 font-medium">
                Showing {formatChartLabel(filters.from)} → {formatChartLabel(filters.to)}
                {isHourly ? ' · hourly' : ' · daily'}
                {timezone === 'Asia/Kolkata' || timezone === 'Asia/Calcutta' ? ' · IST' : timezone ? ` · ${timezone}` : ''}
              </p>
            ) : null}
          </div>

          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${
              datePreset === 'custom' ? 'lg:grid-cols-6' : 'lg:grid-cols-4'
            }`}
          >
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">Campaign Node</label>
              <select
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 bg-gray-50/40 text-gray-800 font-medium focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                value={selectedId}
                onChange={(e) => {
                  setPage(1)
                  setSelectedId(e.target.value)
                }}
              >
                <option value="all">— All Campaigns —</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.trackingId || `${c.country} / ${c.operator}`} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5 flex items-center justify-between">
                <span>Event Type</span>
                {currentFlowSpec && (
                  <span className="text-[10px] text-indigo-600 font-semibold">{currentFlowSpec.label}</span>
                )}
              </label>
              <select
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 bg-gray-50/40 text-gray-800 font-medium focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200 cursor-pointer"
                value={filters.eventType}
                onChange={(e) => updateFilter('eventType', e.target.value)}
              >
                <option value="">— All Event Types —</option>
                {currentFlowSpec ? (
                  <>
                    <optgroup label="Screens & Funnel Steps">
                      {currentFlowSpec.funnelEvents
                        .filter((t) => eventTypeOptions.includes(t))
                        .map((type) => (
                          <option key={type} value={type}>
                            {eventLabel(type, flowType)}
                          </option>
                        ))}
                    </optgroup>
                    <optgroup label="API & Background Events">
                      {eventTypeOptions
                        .filter(
                          (t) =>
                            !currentFlowSpec.funnelEvents.includes(t) &&
                            (currentFlowSpec.apiEvents.includes(t) || !isForeignFlowEvent(t, flowType))
                        )
                        .map((type) => (
                          <option key={type} value={type}>
                            {eventLabel(type, flowType)}
                          </option>
                        ))}
                    </optgroup>
                  </>
                ) : (
                  eventTypeOptions.map((type) => (
                    <option key={type} value={type}>
                      {eventLabel(type, flowType)} ({type})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">Verification Status</label>
              <select
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 bg-gray-50/40 text-gray-800 font-medium focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200 cursor-pointer"
                value={filters.status || ''}
                onChange={(e) => updateFilter('status', e.target.value)}
              >
                <option value="">— All Statuses —</option>
                {statusOptions.map((st) => (
                  <option key={st} value={st}>
                    {statusLabel(st, flowType, { hasHoldStatusOptions })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">Vendor</label>
              <select
                className="w-full text-sm border border-gray-200 rounded-xl px-3 py-2 bg-gray-50/40 text-gray-800 font-medium focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200 cursor-pointer"
                value={filters.vendorId}
                onChange={(e) => updateFilter('vendorId', e.target.value)}
              >
                <option value="">— All Vendors —</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.code})
                  </option>
                ))}
              </select>
            </div>

            {datePreset === 'custom' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5">From Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      className="w-full text-sm border border-gray-200 rounded-xl pl-9 pr-3 py-2 bg-gray-50/40 text-gray-800 font-medium focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                      value={filters.from}
                      max={filters.to || undefined}
                      onChange={(e) => updateFilter('from', e.target.value)}
                    />
                    <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 mb-1.5">To Date</label>
                  <div className="relative">
                    <input
                      type="date"
                      className="w-full text-sm border border-gray-200 rounded-xl pl-9 pr-3 py-2 bg-gray-50/40 text-gray-800 font-medium focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                      value={filters.to}
                      min={filters.from || undefined}
                      onChange={(e) => updateFilter('to', e.target.value)}
                    />
                    <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>
              </>
            )}
            <div>
              <label className="block text-xs font-bold text-gray-500 mb-1.5">Global Search</label>
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  className="w-full text-sm border border-gray-200 rounded-xl pl-9 pr-3 py-2 bg-gray-50/40 text-gray-800 font-medium placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all duration-200"
                  value={filters.q}
                  onChange={(e) => updateFilter('q', e.target.value)}
                  placeholder="Click ID, RCID, phone..."
                />
              </div>
            </div>
          </div>
        </div>

        <SectionCard
          className="mb-4"
          title="Compare events"
          actions={
            <span className="text-[11px] text-gray-400 font-medium">
              Pick 2–4 events · {datePreset === 'all' ? 'all time' : 'selected dates'}
            </span>
          }
        >
          <div className="flex flex-wrap gap-2 mb-3">
            {activePresets.map((preset) => {
              const active =
                preset.events.length === compareEvents.length &&
                preset.events.every((e, i) => e === compareEvents[i])
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCompareEvents(preset.events)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {selectedSeries.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleCompareEvent(s.key)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white"
                style={{ background: s.color }}
                title="Remove from graph"
              >
                {s.label}
                <span className="opacity-80">×</span>
              </button>
            ))}
            {compareEvents.length < MAX_COMPARE_EVENTS ? (
              <select
                className="text-[11px] font-semibold border border-gray-200 rounded-lg px-2 py-1 bg-white text-gray-700"
                value=""
                onChange={(e) => {
                  const next = e.target.value
                  if (next) toggleCompareEvent(next)
                }}
              >
                <option value="">+ Add event</option>
                {eventTypeOptions
                  .filter((type) => !compareEvents.includes(type))
                  .map((type) => (
                    <option key={type} value={type}>
                      {eventLabel(type, flowType)}
                    </option>
                  ))}
              </select>
            ) : (
              <span className="text-[11px] text-gray-400">Max {MAX_COMPARE_EVENTS} events</span>
            )}
          </div>
        </SectionCard>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
          {selectedSeries.map((s) => (
            <StatCard
              key={s.key}
              label={s.label}
              value={Number(funnelTotals[s.key]) || 0}
              icon={s.key.includes('VISIT') ? Database : s.key.includes('CG') ? Activity : Users}
              colorClass="from-indigo-500 to-blue-500"
            />
          ))}
          {compareEvents.length >= 2 ? (
            <StatCard
              label={`${eventLabel(compareEvents[compareEvents.length - 1], flowType)} / ${eventLabel(compareEvents[0], flowType)}`}
              value={compareRatio}
              hint={compareRatioHint}
              icon={Percent}
              colorClass="from-indigo-500 to-purple-500"
            />
          ) : null}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <SectionCard
            title={
              datePreset === 'all'
                ? `${selectedSeries.map((s) => s.label).join(' vs ')} (all time)`
                : isHourly
                  ? `${selectedSeries.map((s) => s.label).join(' vs ')} (by hour)`
                  : `${selectedSeries.map((s) => s.label).join(' vs ')} (by day)`
            }
          >
            {funnelCompareData.length === 0 ? (
              <p className="text-sm text-gray-400 py-16 text-center">No events in this range for the selected types.</p>
            ) : (
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={funnelCompareData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis
                      dataKey="key"
                      stroke="#94a3b8"
                      tick={{ fontSize: 10, fontWeight: 500 }}
                      tickFormatter={(v) => formatChartLabel(v, { hourly: isHourly })}
                      interval={isHourly ? 'preserveStartEnd' : 0}
                      minTickGap={isHourly ? 28 : 8}
                    />
                    <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fontWeight: 500 }} allowDecimals={false} />
                    <Tooltip content={<CustomTooltip hourly={isHourly} />} />
                    <Legend wrapperStyle={{ fontSize: 11, fontWeight: 600 }} />
                    {selectedSeries.map((s) => (
                      <Area
                        key={s.key}
                        type="monotone"
                        name={s.label}
                        dataKey={s.key}
                        stroke={s.color}
                        fill={s.color}
                        fillOpacity={0.12}
                        strokeWidth={2}
                      />
                    ))}
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>

          <SectionCard title={datePreset === 'all' ? 'Totals (all time)' : 'Totals (selected range)'}>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={funnelBarData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="key" stroke="#94a3b8" tick={{ fontSize: 10, fontWeight: 500 }} />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fontWeight: 500 }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Count" radius={[6, 6, 0, 0]}>
                    {funnelBarData.map((row) => (
                      <Cell key={row.key} fill={row.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>

        {/* KPI Summary Widgets */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <StatCard label="Total Event Count" value={totalEvents} icon={Activity} colorClass="from-indigo-500 to-purple-500" />
          <StatCard label="Clicks in filter" value={logs.total || 0} icon={Database} colorClass="from-blue-500 to-indigo-500" />
          <StatCard label="Unique Vendors" value={(aggs?.byVendor || []).length} icon={Users} colorClass="from-teal-500 to-emerald-500" />
          <StatCard label="Campaigns in view" value={selectedId === 'all' ? (aggs?.byCampaign || []).length || '—' : 1} icon={UserCheck} colorClass="from-amber-500 to-orange-500" />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatCard
            label="OTP requested"
            value={otpStats.requested}
            hint="Successful send"
            icon={KeyRound}
            colorClass="from-amber-500 to-orange-500"
          />
          <StatCard
            label="OTP verified"
            value={otpStats.verifiedLive}
            hint={`${otpStats.verifiedVendor} shown to vendor`}
            icon={KeyRound}
            colorClass="from-violet-500 to-indigo-500"
          />
          <StatCard
            label="Live conv %"
            value={`${otpStats.liveConvPercent}%`}
            hint="Verified / requested"
            icon={Percent}
            colorClass="from-emerald-500 to-teal-500"
          />
          <StatCard
            label="Vendor conv %"
            value={`${otpStats.vendorConvPercent}%`}
            hint="After hold, what vendor sees"
            icon={Percent}
            colorClass="from-sky-500 to-blue-500"
          />
          <StatCard
            label="Hold %"
            value={`${otpStats.holdPercent}%`}
            hint={`${otpStats.held} held of live verifies`}
            icon={Shield}
            colorClass="from-rose-500 to-orange-500"
          />
        </div>

        {/* Charts Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <SectionCard title={isHourly ? 'Events over time (by hour)' : 'Events over time'}>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={timeSeriesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="evGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="key"
                    stroke="#94a3b8"
                    tick={{ fontSize: 10, fontWeight: 500 }}
                    tickFormatter={(v) => formatChartLabel(v, { hourly: isHourly })}
                    interval={isHourly ? 'preserveStartEnd' : 0}
                    minTickGap={isHourly ? 28 : 8}
                  />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fontWeight: 500 }} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip hourly={isHourly} />} />
                  <Area type="monotone" name="Events Count" dataKey="count" stroke="#6366f1" strokeWidth={2} fill="url(#evGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard
            title="Events by type"
            actions={
              currentFlowSpec ? (
                <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setChartEventCategory('funnel')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      chartEventCategory === 'funnel'
                        ? 'bg-white text-indigo-600 shadow-xs'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    Screen Funnel
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartEventCategory('all')}
                    className={`px-2.5 py-1 rounded-md transition-all ${
                      chartEventCategory === 'all'
                        ? 'bg-white text-indigo-600 shadow-xs'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    All Events
                  </button>
                </div>
              ) : null
            }
          >
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={eventsByTypeData} margin={{ top: 10, right: 10, left: -20, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="key"
                    stroke="#94a3b8"
                    tick={{ fontSize: 9, fontWeight: 500 }}
                    tickFormatter={(v) => eventLabel(v, flowType)}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis stroke="#94a3b8" tick={{ fontSize: 10, fontWeight: 500 }} allowDecimals={false} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const row = payload[0]?.payload
                        return (
                          <div className="rounded-xl border border-gray-800 bg-gray-900/95 p-3 text-white shadow-xl backdrop-blur-md">
                            <p className="text-[10px] font-semibold text-gray-300">
                              {eventLabel(row.key, flowType)}
                            </p>
                            <p className="text-xs font-bold mt-1 text-indigo-300">
                              Count: <span className="font-mono text-white">{row.count}</span>
                            </p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Bar dataKey="count" name="Frequency" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard title="Verification Status Distribution">
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={statusDistributionData}
                    dataKey="count"
                    nameKey="key"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {statusDistributionData.map((entry, i) => (
                      <Cell key={entry.key} fill={PIE_COLORS[i % PIE_COLORS.length]} stroke="#fff" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [value, statusLabel(name, flowType)]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>

          <SectionCard title="Vendor Traffic Volumes">
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={aggs?.byVendor || []} layout="vertical" margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" stroke="#94a3b8" tick={{ fontSize: 10, fontWeight: 500 }} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="key"
                    stroke="#94a3b8"
                    tick={{ fontSize: 10, fontWeight: 500 }}
                    width={110}
                    tickFormatter={getVendorLabel}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" name="Total Events" fill="#10b981" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        </div>

        {/* Click ID list */}
        <SectionCard
          title="Clicks (one row per click ID)"
          actions={
            <div className="flex items-center gap-2">
              <span className="hidden md:inline-block text-[11px] text-gray-400 font-medium">
                Total: <strong className="text-gray-700 font-bold">{logs.total || 0}</strong> clicks
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 bg-white p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleExport('csv')}
                  disabled={loading || Boolean(exportingFormat) || logs.total === 0}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:text-indigo-600 hover:bg-indigo-50/50 rounded-md transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  title="Export all rows with selected filters without pagination"
                >
                  <Download className={`w-3.5 h-3.5 ${exportingFormat === 'csv' ? 'animate-bounce text-indigo-600' : 'text-indigo-500'}`} />
                  {exportingFormat === 'csv' ? 'Exporting...' : 'Export (Full)'}
                </button>
                <div className="w-[1px] bg-gray-200 my-1" />
                <button
                  type="button"
                  onClick={() => handleExport('xlsx')}
                  disabled={loading || Boolean(exportingFormat) || logs.total === 0}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-gray-700 hover:text-emerald-600 hover:bg-emerald-50/50 rounded-md transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  title="Export all rows with selected filters as Excel (.xlsx)"
                >
                  <FileSpreadsheet className={`w-3.5 h-3.5 ${exportingFormat === 'xlsx' ? 'animate-bounce text-emerald-600' : 'text-emerald-500'}`} />
                  {exportingFormat === 'xlsx' ? 'Exporting...' : 'XLSX'}
                </button>
              </div>
            </div>
          }
        >
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
              <p className="text-xs font-semibold text-gray-500">Retrieving campaign logs telemetry...</p>
            </div>
          ) : logs.items.length === 0 ? (
            <div className="text-center py-12">
              <Database className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-gray-500">
                No clicks match these filters.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto border border-gray-100 rounded-xl">
                <table className="min-w-full divide-y divide-gray-100 text-left">
                  <thead>
                    <tr className="bg-gray-50/75 border-b border-gray-100">
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                        <span className="inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> Time</span>
                      </th>
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Click ID</th>
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">RCID</th>
                      {selectedId === 'all' && (
                        <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Campaign</th>
                      )}
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Vendor</th>
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Campid</th>
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                        <span className="inline-flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> MSISDN</span>
                      </th>
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Last Event</th>
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                      <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {logs.items.map((row, idx) => (
                      <tr
                        key={`${row.visitId}-${row.clickId || 's'}-${idx}`}
                        className="hover:bg-indigo-50/40 transition-colors duration-150 cursor-pointer"
                        onClick={() => openVisitDetail(row.visitId)}
                      >
                        <td className="px-4 py-3 text-xs font-mono text-gray-500 whitespace-nowrap">
                          {row.timestamp ? formatDate(row.timestamp, undefined, DEFAULT_TIMEZONE) : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-gray-800 font-semibold whitespace-nowrap">
                          {row.clickId || <span className="text-gray-300 font-normal">—</span>}
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-gray-700 whitespace-nowrap max-w-[180px] truncate" title={row.rcid || ''}>
                          {row.rcid || <span className="text-gray-300">—</span>}
                        </td>
                        {selectedId === 'all' && (
                          <td className="px-4 py-3 text-xs text-gray-700 whitespace-nowrap">
                            {row.campaignId ? (
                              <span className="font-semibold text-gray-800">
                                {getCampaignLabel(row.campaignId)}
                              </span>
                            ) : <span className="text-gray-300">—</span>}
                          </td>
                        )}
                        <td className="px-4 py-3 text-xs text-gray-700">
                          {row.vendorId || row.vidRaw ? (
                            <span className="font-semibold text-gray-800">
                              {row.vendorId ? getVendorLabel(row.vendorId) : row.vidRaw}
                            </span>
                          ) : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-gray-700 whitespace-nowrap max-w-[140px] truncate" title={row.campid || ''}>
                          {row.campid || <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-gray-600 whitespace-nowrap">
                          {row.phone || row.phoneMasked ? (
                            row.phone || row.phoneMasked
                          ) : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium">
                          {row.eventType ? (
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${getEventBadgeClass(row.eventType)}`}>
                              {row.eventType}
                            </span>
                          ) : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          {row.status ? (
                            <div className="inline-flex items-center gap-1.5">
                              <span className={`font-bold tracking-wide text-[11px] ${getStatusBadgeClass(row.status)}`}>
                                {row.status}
                              </span>
                              {row.held ? (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border text-amber-700 bg-amber-50 border-amber-200">
                                  HELD
                                </span>
                              ) : row.otpVerified && (row.status === 'SUCCESS' || row.status === 'SUBSCRIBED') ? (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold border text-emerald-700 bg-emerald-50 border-emerald-200">
                                  SENT
                                </span>
                              ) : null}
                            </div>
                          ) : '—'}
                        </td>
                        <td className="px-4 py-3 text-xs whitespace-nowrap">
                          <button
                            type="button"
                            title="View click detail"
                            aria-label="View click detail"
                            disabled={!row.visitId}
                            onClick={(e) => {
                              e.stopPropagation()
                              openVisitDetail(row.visitId)
                            }}
                            className="inline-flex items-center justify-center h-8 w-8 rounded-lg border border-gray-200 text-gray-500 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              {/* Pagination Controls */}
              <div className="flex items-center justify-between mt-5 bg-gray-50/50 p-4 border border-gray-100 rounded-xl">
                <p className="text-xs font-medium text-gray-500">
                  Page <span className="font-bold text-gray-800">{logs.page}</span> of <span className="font-bold text-gray-800">{totalPages}</span> · Total{' '}
                  <span className="font-bold text-indigo-600">{logs.total}</span>{' '}
                  clicks
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-gray-200 text-gray-600 bg-white disabled:bg-gray-50 disabled:text-gray-300"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border-gray-200 text-gray-600 bg-white disabled:bg-gray-50 disabled:text-gray-300"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </SectionCard>
      </div>

    </AppShell>
  )
}

export default memo(CampaignLogsPage)
