import { EntitySchema } from 'typeorm';

export const ApiConfig = new EntitySchema({
  name: 'ApiConfig',
  tableName: 'api_configs',
  indices: [
    { name: 'IDX_API_CONFIG_CAMPAIGN_ID', columns: ['campaignId'], unique: true },
  ],
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    campaignId: { name: 'campaign_id', type: 'int' },
    blocklistApi: { name: 'blocklist_api', type: 'text', nullable: true },
    subscriptionApi: { name: 'subscription_api', type: 'text', nullable: true },
    subscribeApi: { name: 'subscribe_api', type: 'text', nullable: true },
    headersJson: { name: 'headers_json', type: 'text', nullable: true },
    otpConfigJson: { name: 'otp_config_json', type: 'text', nullable: true },
    resolveMsisdnUrl: { name: 'resolve_msisdn_url', type: 'text', nullable: true },
    heProvider: { name: 'he_provider', type: 'varchar', length: 32, default: 'header' },
    heConfigJson: { name: 'he_config_json', type: 'text', nullable: true },
    checksubConfigJson: { name: 'checksub_config_json', type: 'text', nullable: true },
    dcbConfigJson: { name: 'dcb_config_json', type: 'text', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
  relations: {
    campaign: {
      type: 'one-to-one',
      target: 'Campaign',
      joinColumn: { name: 'campaign_id' },
      onDelete: 'CASCADE',
    },
  },
});
