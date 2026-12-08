import { EntitySchema } from 'typeorm';

export class Visit {}

export const VisitStatus = {
  VISIT: 'VISIT',
  BLOCKED: 'BLOCKED',
  SUBSCRIBED: 'SUBSCRIBED',
  HOME_SHOWN: 'HOME_SHOWN',
  OTP_SHOWN: 'OTP_SHOWN',
  CONFIRM_SHOWN: 'CONFIRM_SHOWN',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
};

export const VisitSchema = new EntitySchema({
  name: 'Visit',
  target: Visit,
  tableName: 'visits',
  columns: {
    id: {
      primary: true,
      type: 'int',
      generated: true,
    },
    campaignId: {
      name: 'campaign_id',
      type: 'int',
      nullable: true,
    },
    phone: {
      type: 'varchar',
      nullable: true,
    },
    country: {
      type: 'varchar',
      nullable: true,
    },
    operator: {
      type: 'varchar',
      nullable: true,
    },
    ipAddress: {
      name: 'ip_address',
      type: 'varchar',
      nullable: true,
    },
    userAgent: {
      name: 'user_agent',
      type: 'varchar',
      nullable: true,
    },
    landingUrl: {
      name: 'landing_url',
      type: 'text',
      nullable: true,
    },
    vendorId: {
      name: 'vendor_id',
      type: 'int',
      nullable: true,
    },
    affiliateId: {
      name: 'affiliate_id',
      type: 'int',
      nullable: true,
    },
    clickId: {
      name: 'click_id',
      type: 'varchar',
      nullable: true,
    },
    /** Affiliate / network original click id (incoming click_id or rcid). */
    rcid: {
      type: 'varchar',
      nullable: true,
    },
    /**
     * Vendor / network campid from tracking URL (?campid=).
     * Used for postback {campid} — not our BF-OBF-11.
     */
    campid: {
      type: 'varchar',
      length: 128,
      nullable: true,
    },
    /** Our tracking id from ?tracking_campid= (e.g. BF-OBF-11). */
    trackingCampid: {
      name: 'tracking_campid',
      type: 'varchar',
      length: 128,
      nullable: true,
    },
    vidRaw: {
      name: 'vid_raw',
      type: 'varchar',
      nullable: true,
    },
    affRaw: {
      name: 'aff_raw',
      type: 'varchar',
      nullable: true,
    },
    visitStatus: {
      name: 'visit_status',
      type: 'varchar',
      default: VisitStatus.VISIT,
    },
    pageType: {
      name: 'page_type',
      type: 'varchar',
      nullable: true,
    },
    createdAt: {
      name: 'created_at',
      type: 'timestamp',
      createDate: true,
    },
    updatedAt: {
      name: 'updated_at',
      type: 'timestamp',
      updateDate: true,
    },
    otpVerifiedAt: {
      name: 'otp_verified_at',
      type: 'timestamp',
      nullable: true,
    },
    checksubStatus: {
      name: 'checksub_status',
      type: 'varchar',
      length: 32,
      nullable: true,
    },
    checksubExecutedAt: {
      name: 'checksub_executed_at',
      type: 'timestamp',
      nullable: true,
    },
    checksubResponse: {
      name: 'checksub_response',
      type: 'text',
      nullable: true,
    },
  },
  relations: {
    events: {
      type: 'one-to-many',
      target: 'VisitEvent',
      inverseSide: 'visit',
    },
  },
  indices: [
    { name: 'IDX_VISIT_CAMPAIGN_ID', columns: ['campaignId'] },
    { name: 'IDX_VISIT_VENDOR_ID', columns: ['vendorId'] },
    { name: 'IDX_VISIT_AFFILIATE_ID', columns: ['affiliateId'] },
    { name: 'IDX_VISIT_CLICK_ID', columns: ['clickId'] },
    { name: 'IDX_VISIT_RCID', columns: ['rcid'] },
    { name: 'IDX_VISIT_CAMPID', columns: ['campid'] },
    { name: 'IDX_VISIT_TRACKING_CAMPID', columns: ['trackingCampid'] },
    { name: 'IDX_VISIT_CAMPAIGN_CREATED_AT', columns: ['campaignId', 'createdAt'] },
  ],
});
