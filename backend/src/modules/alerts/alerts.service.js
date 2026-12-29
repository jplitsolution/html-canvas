import axios from 'axios';
import nodemailer from 'nodemailer';
import getConfig from '../../config/configuration.js';
import { getRepository } from '../../database/index.js';
import {
  AlertChannel,
  AlertSetting,
} from '../../database/entities/alert-setting.entity.js';
import { Operator } from '../../database/entities/operator.entity.js';
import { Campaign } from '../../database/entities/campaign.entity.js';
import { Visit } from '../../database/entities/visit.entity.js';
import { ConversionPostback } from '../../database/entities/conversion-postback.entity.js';

const VALID_CHANNELS = new Set([
  AlertChannel.TELEGRAM,
  AlertChannel.EMAIL,
  AlertChannel.BOTH,
]);

const TOKEN_MASK_PREFIX = '********';

const maskSecret = (value) => {
  const raw = String(value || '');
  if (!raw) return '';
  return `${TOKEN_MASK_PREFIX}${raw.slice(-4)}`;
};

const isUnchangedSecret = (incoming, current) => {
  const value = String(incoming || '').trim();
  if (!value) return true;
  if (value === maskSecret(current)) return true;
  return value.startsWith(TOKEN_MASK_PREFIX);
};

let cachedTransporter = null;
let cachedTransporterKey = '';

const getSmtpTransporter = (smtp) => {
  if (!smtp?.host || !smtp?.port) {
    throw new Error('SMTP_HOST / SMTP_PORT is not configured in backend .env');
  }
  const key = `${smtp.host}:${smtp.port}:${smtp.secure}:${smtp.user}`;
  if (cachedTransporter && cachedTransporterKey === key) {
    return cachedTransporter;
  }
  cachedTransporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: Boolean(smtp.secure),
    auth: smtp.user
      ? {
          user: smtp.user,
          pass: smtp.pass || '',
        }
      : undefined,
  });
  cachedTransporterKey = key;
  return cachedTransporter;
};

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const createAlertsService = () => {
  const getSettingRepo = () => getRepository(AlertSetting);
  const getOperatorRepo = () => getRepository(Operator);
  const getCampaignRepo = () => getRepository(Campaign);
  const getVisitRepo = () => getRepository(Visit);
  const getPostbackRepo = () => getRepository(ConversionPostback);

  const getAlertSettings = async (userId) => {
    const config = getConfig();
    const row = await getSettingRepo().findOne({ where: { userId } });
    const envAlerts = config.alerts || {};
    const smtp = envAlerts.smtp || {};

    const channel = VALID_CHANNELS.has(row?.channel)
      ? row.channel
      : VALID_CHANNELS.has(envAlerts.channel)
        ? envAlerts.channel
        : AlertChannel.BOTH;

    const storedToken = row?.telegramBotToken || '';
    return {
      channel,
      emailTo: row?.emailTo || '',
      telegramBotToken: maskSecret(storedToken),
      telegramConfigured: Boolean(storedToken),
      telegramChatId: row?.telegramChatId || '',
      cooldownMinutes: row?.cooldownMinutes ?? envAlerts.cooldownMinutes ?? 60,
      fallbacks: {
        emailToConfigured: Boolean(envAlerts.emailTo),
        telegramConfigured: Boolean(
          storedToken || (envAlerts.telegramBotToken && envAlerts.telegramChatId),
        ),
        smtpConfigured: Boolean(smtp.host && smtp.from),
      },
    };
  };

  const getEffectiveAlertConfig = async (userId) => {
    const config = getConfig();
    const row = await getSettingRepo().findOne({ where: { userId } });
    const envAlerts = config.alerts || {};

    const channel = VALID_CHANNELS.has(row?.channel)
      ? row.channel
      : VALID_CHANNELS.has(envAlerts.channel)
        ? envAlerts.channel
        : AlertChannel.BOTH;

    return {
      channel,
      emailTo: (row?.emailTo || envAlerts.emailTo || '').trim(),
      telegramBotToken: (
        row?.telegramBotToken ||
        envAlerts.telegramBotToken ||
        ''
      ).trim(),
      telegramChatId: (
        row?.telegramChatId ||
        envAlerts.telegramChatId ||
        ''
      ).trim(),
      cooldownMinutes: Math.max(
        1,
        Number(row?.cooldownMinutes ?? envAlerts.cooldownMinutes ?? 60) || 60,
      ),
    };
  };

  const upsertAlertSettings = async (userId, dto = {}) => {
    const repo = getSettingRepo();
    let row = await repo.findOne({ where: { userId } });

    const channel = VALID_CHANNELS.has(dto.channel)
      ? dto.channel
      : row?.channel || AlertChannel.BOTH;
    const cooldown = Math.min(
      1440,
      Math.max(1, parseInt(dto.cooldownMinutes ?? row?.cooldownMinutes ?? 60, 10) || 60),
    );

    if (!row) {
      row = repo.create({
        userId,
        channel,
        emailTo: dto.emailTo != null ? String(dto.emailTo).trim() || null : null,
        telegramBotToken:
          dto.telegramBotToken != null &&
          !isUnchangedSecret(dto.telegramBotToken, '')
            ? String(dto.telegramBotToken).trim() || null
            : null,
        telegramChatId:
          dto.telegramChatId != null
            ? String(dto.telegramChatId).trim() || null
            : null,
        cooldownMinutes: cooldown,
      });
    } else {
      row.channel = channel;
      row.cooldownMinutes = cooldown;
      if (dto.emailTo !== undefined) {
        row.emailTo = String(dto.emailTo || '').trim() || null;
      }
      if (
        dto.telegramBotToken !== undefined &&
        !isUnchangedSecret(dto.telegramBotToken, row.telegramBotToken)
      ) {
        row.telegramBotToken = String(dto.telegramBotToken || '').trim() || null;
      }
      if (dto.telegramChatId !== undefined) {
        row.telegramChatId = String(dto.telegramChatId || '').trim() || null;
      }
    }

    await repo.save(row);
    return getAlertSettings(userId);
  };

  const sendTelegramAlert = async (botToken, chatId, message) => {
    if (!botToken || !chatId) {
      throw new Error('Telegram bot token or chat ID is missing');
    }
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    await axios.post(
      url,
      {
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      },
      { timeout: 10000 },
    );
  };

  const sendEmailAlert = async (emailTo, subject, text, html) => {
    if (!emailTo) {
      throw new Error('Recipient email is missing');
    }
    const smtp = getConfig().alerts?.smtp || {};
    const transporter = getSmtpTransporter(smtp);
    await transporter.sendMail({
      from: smtp.from || smtp.user || 'alerts@wapmanager.local',
      to: emailTo,
      subject,
      text,
      html: html || `<pre style="font-family: sans-serif;">${escapeHtml(text)}</pre>`,
    });
  };

  const dispatchAlert = async (userId, { subject, telegramHtml, emailText, emailHtml }) => {
    const cfg = await getEffectiveAlertConfig(userId);
    const wantsTelegram =
      cfg.channel === AlertChannel.TELEGRAM || cfg.channel === AlertChannel.BOTH;
    const wantsEmail =
      cfg.channel === AlertChannel.EMAIL || cfg.channel === AlertChannel.BOTH;

    const results = [];
    const errors = [];

    if (wantsTelegram && cfg.telegramBotToken && cfg.telegramChatId) {
      try {
        await sendTelegramAlert(
          cfg.telegramBotToken,
          cfg.telegramChatId,
          telegramHtml,
        );
        results.push('telegram');
      } catch (err) {
        errors.push(`Telegram: ${err.response?.data?.description || err.message}`);
      }
    }

    if (wantsEmail && cfg.emailTo) {
      try {
        await sendEmailAlert(cfg.emailTo, subject, emailText, emailHtml);
        results.push('email');
      } catch (err) {
        errors.push(`Email: ${err.message}`);
      }
    }

    if (results.length === 0 && errors.length > 0) {
      throw new Error(errors.join('; '));
    }
    return { sentChannels: results, errors };
  };

  /**
   * Find all alert-enabled markets with visits > 0 and 0 conversions
   * over the past 1 hour.
   */
  const findZeroConversionMarkets = async () => {
    const enabledOperators = await getOperatorRepo().find({
      where: { zeroConvAlertEnabled: true },
      relations: { country: true },
    });

    if (!enabledOperators.length) return [];

    const since = new Date(Date.now() - 60 * 60 * 1000);
    const triggered = [];

    for (const op of enabledOperators) {
      const campaigns = await getCampaignRepo().find({
        where: { operatorId: op.id },
        select: ['id'],
      });
      const campaignIds = campaigns.map((c) => c.id);
      if (campaignIds.length === 0) continue;

      const visitsCount = await getVisitRepo()
        .createQueryBuilder('v')
        .where('v.campaignId IN (:...campaignIds)', { campaignIds })
        .andWhere('v.createdAt >= :since', { since })
        .getCount();

      if (visitsCount <= 0) continue;

      const conversionsCount = await getPostbackRepo()
        .createQueryBuilder('cp')
        .where('cp.campaignId IN (:...campaignIds)', { campaignIds })
        .andWhere('cp.createdAt >= :since', { since })
        .getCount();

      if (conversionsCount === 0) {
        triggered.push({
          operatorId: op.id,
          userId: op.userId,
          countryName: op.country?.name || '',
          countryCode: op.country?.code || '',
          operatorName: op.name,
          operatorCode: op.code,
          visitsCount,
        });
      }
    }

    return triggered;
  };

  return {
    getAlertSettings,
    getEffectiveAlertConfig,
    upsertAlertSettings,
    sendTelegramAlert,
    sendEmailAlert,
    dispatchAlert,
    findZeroConversionMarkets,
  };
};

export const alertsService = createAlertsService();
