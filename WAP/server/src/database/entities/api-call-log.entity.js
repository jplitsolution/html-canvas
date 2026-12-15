import { EntitySchema } from 'typeorm';

export const ApiCallLog = new EntitySchema({
  name: 'ApiCallLog',
  tableName: 'api_call_logs',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    visitId: { name: 'visit_id', type: 'int', nullable: true },
    campaignId: { name: 'campaign_id', type: 'int', nullable: true },
    msisdn: { type: 'varchar', length: 64, nullable: true },
    rcid: { type: 'varchar', length: 128, nullable: true },
    clickId: { name: 'click_id', type: 'varchar', length: 64, nullable: true },
    callType: { name: 'call_type', type: 'varchar', length: 32 },
    requestUrl: { name: 'request_url', type: 'text', nullable: true },
    requestBody: { name: 'request_body', type: 'text', nullable: true },
    responseStatus: { name: 'response_status', type: 'int', nullable: true },
    responseBody: { name: 'response_body', type: 'text', nullable: true },
    success: { type: 'boolean', default: false },
    errorMessage: { name: 'error_message', type: 'text', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
  },
});
