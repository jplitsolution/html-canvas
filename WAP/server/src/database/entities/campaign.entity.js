import { EntitySchema } from 'typeorm';

export const VerificationMode = {
  HEADER_INJECTION: 'HEADER_INJECTION',
  OTP_ONLY: 'OTP_ONLY',
  BOTH: 'BOTH',
  NONE: 'NONE',
  CG_HOME: 'CG_HOME',
  UNIVERSE_DCB: 'UNIVERSE_DCB',
  ORANGE_BF: 'ORANGE_BF',
  ASIACELL_BEECELL: 'ASIACELL_BEECELL',
};

export const Campaign = new EntitySchema({
  name: 'Campaign',
  tableName: 'campaigns',
  indices: [
    { name: 'IDX_CAMPAIGN_OPERATOR_NAME', columns: ['operatorId', 'name'], unique: true },
  ],
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    name: { type: 'varchar', length: 255 },
    country: { type: 'varchar', length: 128 },
    operator: { type: 'varchar', length: 128 },
    operatorId: { name: 'operator_id', type: 'int', nullable: true },
    serviceId: { name: 'service_id', type: 'varchar', length: 128, nullable: true },
    active: { type: 'boolean', default: true },
    userId: { name: 'user_id', type: 'int' },
    verificationMode: { name: 'verification_mode', type: 'varchar', length: 32, default: VerificationMode.BOTH },
    flowConfig: { name: 'flow_config', type: 'text', nullable: true },
    cgRedirectUrl: { name: 'cg_redirect_url', type: 'varchar', length: 1024, nullable: true },
    successRedirectUrl: { name: 'success_redirect_url', type: 'varchar', length: 1024, nullable: true },
    successRedirectMode: { name: 'success_redirect_mode', type: 'varchar', length: 16, default: 'thankyou' },
    postbackRegisterAt: { name: 'postback_register_at', type: 'varchar', length: 16, default: 'confirm' },
    funnelLayout: { name: 'funnel_layout', type: 'varchar', length: 32, default: 'classic' },
    allowedCallbackStatuses: { name: 'allowed_callback_statuses', type: 'text', nullable: true },
    cappingEnabled: { name: 'capping_enabled', type: 'boolean', default: false },
    cappingMetric: { name: 'capping_metric', type: 'varchar', length: 16, default: 'conversions' },
    cappingLimit: { name: 'capping_limit', type: 'int', nullable: true },
    cappingAction: { name: 'capping_action', type: 'varchar', length: 16, default: 'stop' },
    cappingInterval: { name: 'capping_interval', type: 'varchar', length: 16, default: 'daily' },
    fallbackCampaignId: { name: 'fallback_campaign_id', type: 'int', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
  relations: {
    operatorEntity: {
      type: 'many-to-one',
      target: 'Operator',
      joinColumn: { name: 'operator_id' },
      onDelete: 'SET NULL',
    },
    pages: {
      type: 'one-to-many',
      target: 'CampaignPage',
      inverseSide: 'campaign',
    },
    apiConfig: {
      type: 'one-to-one',
      target: 'ApiConfig',
      inverseSide: 'campaign',
    },
  },
});
