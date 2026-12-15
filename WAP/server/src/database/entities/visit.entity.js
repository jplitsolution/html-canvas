import { EntitySchema } from 'typeorm';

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

export const Visit = new EntitySchema({
  name: 'Visit',
  tableName: 'visits',
  indices: [
    { name: 'IDX_VISIT_CAMPAIGN_CREATED', columns: ['campaignId', 'createdAt'] },
    { name: 'IDX_VISIT_CLICK_ID', columns: ['clickId'] },
    { name: 'IDX_VISIT_RCID', columns: ['rcid'] },
  ],
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    campaignId: { name: 'campaign_id', type: 'int' },
    phone: { type: 'varchar', length: 64, nullable: true },
    country: { type: 'varchar', length: 128, nullable: true },
    operator: { type: 'varchar', length: 128, nullable: true },
    ipAddress: { name: 'ip_address', type: 'varchar', length: 64, nullable: true },
    userAgent: { name: 'user_agent', type: 'text', nullable: true },
    landingUrl: { name: 'landing_url', type: 'text', nullable: true },
    vendorId: { name: 'vendor_id', type: 'int', nullable: true },
    clickId: { name: 'click_id', type: 'varchar', length: 64, nullable: true },
    rcid: { type: 'varchar', length: 128, nullable: true },
    campid: { type: 'varchar', length: 128, nullable: true },
    trackingCampid: { name: 'tracking_campid', type: 'varchar', length: 128, nullable: true },
    visitStatus: { name: 'visit_status', type: 'varchar', length: 32, default: VisitStatus.VISIT },
    pageType: { name: 'page_type', type: 'varchar', length: 32, nullable: true },
    otpVerifiedAt: { name: 'otp_verified_at', type: 'timestamp', nullable: true },
    checksubStatus: { name: 'checksub_status', type: 'varchar', length: 64, nullable: true },
    checksubExecutedAt: { name: 'checksub_executed_at', type: 'timestamp', nullable: true },
    checksubResponse: { name: 'checksub_response', type: 'text', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
});
