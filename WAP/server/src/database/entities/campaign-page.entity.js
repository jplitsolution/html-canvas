import { EntitySchema } from 'typeorm';

export const CampaignPageType = {
  HOME: 'HOME',
  OTP: 'OTP',
  CONFIRM: 'CONFIRM',
  THANKYOU: 'THANKYOU',
  INPROGRESS: 'INPROGRESS',
  LOW_BALANCE: 'LOW_BALANCE',
  BLOCKED: 'BLOCKED',
  ERROR: 'ERROR',
};

export const ALL_CAMPAIGN_PAGE_TYPES = [
  CampaignPageType.HOME,
  CampaignPageType.OTP,
  CampaignPageType.CONFIRM,
  CampaignPageType.THANKYOU,
  CampaignPageType.INPROGRESS,
  CampaignPageType.LOW_BALANCE,
  CampaignPageType.BLOCKED,
  CampaignPageType.ERROR,
];

export const CampaignPage = new EntitySchema({
  name: 'CampaignPage',
  tableName: 'campaign_pages',
  indices: [
    { name: 'IDX_CAMPAIGN_PAGE_TYPE', columns: ['campaignId', 'pageType'], unique: true },
  ],
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    campaignId: { name: 'campaign_id', type: 'int' },
    pageType: { name: 'page_type', type: 'varchar', length: 32 },
    templateId: { name: 'template_id', type: 'int', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamp', updateDate: true },
  },
  relations: {
    campaign: {
      type: 'many-to-one',
      target: 'Campaign',
      joinColumn: { name: 'campaign_id' },
      onDelete: 'CASCADE',
    },
    template: {
      type: 'many-to-one',
      target: 'Template',
      joinColumn: { name: 'template_id' },
      onDelete: 'SET NULL',
    },
  },
});
