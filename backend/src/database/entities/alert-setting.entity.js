import { EntitySchema } from 'typeorm';

export class AlertSetting {}

export const AlertChannel = {
  TELEGRAM: 'telegram',
  EMAIL: 'email',
  BOTH: 'both',
};

export const AlertSettingSchema = new EntitySchema({
  name: 'AlertSetting',
  target: AlertSetting,
  tableName: 'alert_settings',
  columns: {
    id: {
      primary: true,
      type: 'int',
      generated: true,
    },
    userId: {
      name: 'user_id',
      type: 'int',
    },
    channel: {
      type: 'varchar',
      length: 16,
      default: AlertChannel.BOTH,
    },
    emailTo: {
      name: 'email_to',
      type: 'varchar',
      length: 255,
      nullable: true,
    },
    telegramBotToken: {
      name: 'telegram_bot_token',
      type: 'varchar',
      length: 255,
      nullable: true,
    },
    telegramChatId: {
      name: 'telegram_chat_id',
      type: 'varchar',
      length: 128,
      nullable: true,
    },
    cooldownMinutes: {
      name: 'cooldown_minutes',
      type: 'int',
      default: 60,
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
  },
  indices: [
    {
      name: 'UQ_alert_settings_user_id',
      unique: true,
      columns: ['userId'],
    },
  ],
});
