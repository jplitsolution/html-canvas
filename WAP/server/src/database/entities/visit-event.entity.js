import { EntitySchema } from 'typeorm';

export const VisitEventType = {
  VISIT: 'VISIT',
  BLOCKED: 'BLOCKED',
  HOME_VIEW: 'HOME_VIEW',
  OTP_VIEW: 'OTP_VIEW',
  OTP_SEND: 'OTP_SEND',
  OTP_VERIFY: 'OTP_VERIFY',
  CONFIRM_VIEW: 'CONFIRM_VIEW',
  SUBSCRIBE_CLICK: 'SUBSCRIBE_CLICK',
  SUBSCRIBE_SUCCESS: 'SUBSCRIBE_SUCCESS',
  SUBSCRIBE_FAILED: 'SUBSCRIBE_FAILED',
  CONFIRM_CLICK: 'CONFIRM_CLICK',
  POSTBACK_PENDING: 'POSTBACK_PENDING',
  POSTBACK_SENT: 'POSTBACK_SENT',
  POSTBACK_FAILED: 'POSTBACK_FAILED',
  CALLBACK_RECEIVED: 'CALLBACK_RECEIVED',
};

export const VisitEvent = new EntitySchema({
  name: 'VisitEvent',
  tableName: 'visit_events',
  columns: {
    id: { type: 'int', primary: true, generated: 'increment' },
    visitId: { name: 'visit_id', type: 'int' },
    eventType: { name: 'event_type', type: 'varchar', length: 64 },
    metadata: { type: 'jsonb', nullable: true },
    createdAt: { name: 'created_at', type: 'timestamp', createDate: true },
  },
  relations: {
    visit: {
      type: 'many-to-one',
      target: 'Visit',
      joinColumn: { name: 'visit_id' },
      onDelete: 'CASCADE',
    },
  },
});
