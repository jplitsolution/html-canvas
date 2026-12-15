import { User, UserStatus } from './user.entity.js';
import { Country } from './country.entity.js';
import { Operator } from './operator.entity.js';
import { Template } from './template.entity.js';
import { Campaign, VerificationMode } from './campaign.entity.js';
import { CampaignPage, CampaignPageType, ALL_CAMPAIGN_PAGE_TYPES } from './campaign-page.entity.js';
import { ApiConfig } from './api-config.entity.js';
import { Vendor } from './vendor.entity.js';
import { CampaignTracking } from './campaign-tracking.entity.js';
import { Visit, VisitStatus } from './visit.entity.js';
import { VisitEvent, VisitEventType } from './visit-event.entity.js';
import { ConversionPostback } from './conversion-postback.entity.js';
import { ApiCallLog } from './api-call-log.entity.js';

export const ENTITIES = [
  User,
  Country,
  Operator,
  Template,
  Campaign,
  CampaignPage,
  ApiConfig,
  Vendor,
  CampaignTracking,
  Visit,
  VisitEvent,
  ConversionPostback,
  ApiCallLog,
];

export {
  User,
  UserStatus,
  Country,
  Operator,
  Template,
  Campaign,
  VerificationMode,
  CampaignPage,
  CampaignPageType,
  ALL_CAMPAIGN_PAGE_TYPES,
  ApiConfig,
  Vendor,
  CampaignTracking,
  Visit,
  VisitStatus,
  VisitEvent,
  VisitEventType,
  ConversionPostback,
  ApiCallLog,
};
