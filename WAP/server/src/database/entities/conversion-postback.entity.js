import { EntitySchema } from 'typeorm';

export const ConversionPostback = new EntitySchema({
  name: 'ConversionPostback',
  tableName: 'conversion_postbacks',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    visitId: { name: 'visit_id', type: 'int', nullable: true },
    campaignId: { name: 'campaign_id', type: 'int' },
    vendorId: { name: 'vendor_id', type: 'int', nullable: true },
    msisdn: { type: 'varchar', length: 64, nullable: true, unique: true },
    campid: { type: 'varchar', length: 128, nullable: true },
    trackingCampid: { name: 'tracking_campid', type: 'varchar', length: 128, nullable: true },
    clickId: { name: 'click_id', type: 'varchar', length: 64, nullable: true },
    rcid: { type: 'varchar', length: 128, nullable: true },
    postbackUrl: { name: 'postback_url', type: 'text', nullable: true },
    status: { type: 'varchar', length: 32, default: 'pending' },
    operatorStatus: { name: 'operator_status', type: 'varchar', length: 64, nullable: true },
    httpStatus: { name: 'http_status', type: 'int', nullable: true },
    responseBody: { name: 'response_body', type: 'text', nullable: true },
    errorMessage: { name: 'error_message', type: 'text', nullable: true },
    sentAt: { name: 'sent_at', type: 'timestamp', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
});
