import { getRepo } from '../../infra/database.js';
import {
  ALL_CAMPAIGN_PAGE_TYPES,
  ApiConfig,
  Campaign,
  CampaignPage,
  Operator,
  Template,
} from '../../database/entities/index.js';
import { getDefaultFunnelPageData } from '../../database/seeds/funnel-pages.seed.js';
import { formatTrackingId } from '../../common/utils/tracking.util.js';
import {
  getDefaultFlowConfig,
  normalizeModeId,
  validateFlowConfig,
} from './flow-graph.util.js';

function parseFlowConfig(raw, mode) {
  if (!raw) return getDefaultFlowConfig(mode);
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return getDefaultFlowConfig(mode);
  }
}

export async function listCampaigns(userId) {
  const campaigns = await getRepo(Campaign).find({
    where: { userId },
    relations: ['operatorEntity', 'operatorEntity.country'],
    order: { createdAt: 'DESC' },
  });

  return campaigns.map((c) => {
    const cc = c.operatorEntity?.country?.code || '';
    const oc = c.operatorEntity?.code || '';
    return {
      ...c,
      countryCode: cc,
      operatorCode: oc,
      trackingId: formatTrackingId(cc, oc, c.id),
    };
  });
}

export async function getCampaignById(userId, id) {
  const campaign = await getRepo(Campaign).findOne({
    where: { id: Number(id), userId },
    relations: ['operatorEntity', 'operatorEntity.country', 'pages', 'pages.template', 'apiConfig'],
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }

  const cc = campaign.operatorEntity?.country?.code || '';
  const oc = campaign.operatorEntity?.code || '';
  const mode = normalizeModeId(campaign.verificationMode);

  return {
    ...campaign,
    verificationMode: mode,
    flowConfig: parseFlowConfig(campaign.flowConfig, mode),
    countryCode: cc,
    operatorCode: oc,
    trackingId: formatTrackingId(cc, oc, campaign.id),
  };
}

export async function createCampaign(userId, payload) {
  const name = String(payload.name || '').trim();
  if (!name) {
    const err = new Error('Campaign name is required');
    err.statusCode = 400;
    throw err;
  }

  let operatorEntity = null;
  if (payload.operatorId) {
    operatorEntity = await getRepo(Operator).findOne({
      where: { id: Number(payload.operatorId), userId },
      relations: ['country'],
    });
  }

  const mode = normalizeModeId(payload.verificationMode);
  const flowConfig = payload.flowConfig || getDefaultFlowConfig(mode);

  const campaignRepo = getRepo(Campaign);
  const campaign = await campaignRepo.save(
    campaignRepo.create({
      userId,
      name,
      operatorId: operatorEntity?.id || null,
      country: payload.country || operatorEntity?.country?.name || '',
      operator: payload.operator || operatorEntity?.name || '',
      serviceId: payload.serviceId || null,
      active: payload.active !== undefined ? Boolean(payload.active) : true,
      verificationMode: mode,
      flowConfig: JSON.stringify(flowConfig),
      funnelLayout: payload.funnelLayout || 'classic',
      cgRedirectUrl: payload.cgRedirectUrl || null,
      successRedirectUrl: payload.successRedirectUrl || null,
      successRedirectMode: payload.successRedirectMode || 'thankyou',
      postbackRegisterAt: payload.postbackRegisterAt || 'confirm',
    }),
  );

  // Create default ApiConfig
  await getRepo(ApiConfig).save(getRepo(ApiConfig).create({ campaignId: campaign.id }));

  // Copy pages from source campaign or generate mode defaults for all 8 page types
  if (payload.copyFromCampaignId) {
    await copyCampaignPages(userId, Number(payload.copyFromCampaignId), campaign.id);
  } else {
    await applyDefaultPagesToCampaign(userId, campaign.id, mode);
  }

  return getCampaignById(userId, campaign.id);
}

async function copyCampaignPages(userId, sourceCampaignId, targetCampaignId) {
  const source = await getCampaignById(userId, sourceCampaignId);
  const templateRepo = getRepo(Template);
  const pageRepo = getRepo(CampaignPage);

  for (const page of source.pages || []) {
    let clonedTemplateId = null;
    if (page.template?.data) {
      const tpl = await templateRepo.save(
        templateRepo.create({
          name: `Campaign ${targetCampaignId} - ${page.pageType}`,
          data: page.template.data,
          userId,
          isPrebuilt: false,
        }),
      );
      clonedTemplateId = tpl.id;
    }
    await pageRepo.save(
      pageRepo.create({
        campaignId: targetCampaignId,
        pageType: page.pageType,
        templateId: clonedTemplateId,
      }),
    );
  }
}

export async function applyDefaultPagesToCampaign(userId, campaignId, modeOverride) {
  const campaign = await getRepo(Campaign).findOne({
    where: { id: Number(campaignId), userId },
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }

  const mode = normalizeModeId(modeOverride || campaign.verificationMode);
  const templateRepo = getRepo(Template);
  const pageRepo = getRepo(CampaignPage);

  for (const pageType of ALL_CAMPAIGN_PAGE_TYPES) {
    const defaultData = getDefaultFunnelPageData(pageType, { verificationMode: mode });
    let page = await pageRepo.findOne({ where: { campaignId: campaign.id, pageType } });

    if (page?.templateId) {
      await templateRepo.update(page.templateId, { data: defaultData });
    } else {
      const tpl = await templateRepo.save(
        templateRepo.create({
          name: `Campaign ${campaign.id} - ${pageType}`,
          data: defaultData,
          userId,
          isPrebuilt: false,
        }),
      );
      if (!page) {
        page = pageRepo.create({
          campaignId: campaign.id,
          pageType,
          templateId: tpl.id,
        });
      } else {
        page.templateId = tpl.id;
      }
      await pageRepo.save(page);
    }
  }

  return getCampaignById(userId, campaign.id);
}

export async function updateCampaign(userId, id, payload) {
  const campaignRepo = getRepo(Campaign);
  const campaign = await campaignRepo.findOne({ where: { id: Number(id), userId } });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }

  const updatable = [
    'name',
    'serviceId',
    'active',
    'cgRedirectUrl',
    'successRedirectUrl',
    'successRedirectMode',
    'postbackRegisterAt',
    'funnelLayout',
    'allowedCallbackStatuses',
    'cappingEnabled',
    'cappingMetric',
    'cappingLimit',
    'cappingAction',
    'cappingInterval',
    'fallbackCampaignId',
  ];

  for (const field of updatable) {
    if (payload[field] !== undefined) {
      campaign[field] = payload[field];
    }
  }

  await campaignRepo.save(campaign);
  return getCampaignById(userId, campaign.id);
}

export async function softDeleteCampaign(userId, id) {
  const campaignRepo = getRepo(Campaign);
  const campaign = await campaignRepo.findOne({ where: { id: Number(id), userId } });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }
  campaign.active = false;
  await campaignRepo.save(campaign);
  return { id: campaign.id, active: false };
}

export async function getCampaignPage(userId, campaignId, pageType) {
  const normalizedType = String(pageType || '').trim().toUpperCase();
  const campaign = await getRepo(Campaign).findOne({
    where: { id: Number(campaignId), userId },
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }

  let page = await getRepo(CampaignPage).findOne({
    where: { campaignId: campaign.id, pageType: normalizedType },
    relations: ['template'],
  });

  if (!page) {
    const defaultData = getDefaultFunnelPageData(normalizedType, {
      verificationMode: campaign.verificationMode,
    });
    const tpl = await getRepo(Template).save(
      getRepo(Template).create({
        name: `Campaign ${campaign.id} - ${normalizedType}`,
        data: defaultData,
        userId,
        isPrebuilt: false,
      }),
    );
    page = await getRepo(CampaignPage).save(
      getRepo(CampaignPage).create({
        campaignId: campaign.id,
        pageType: normalizedType,
        templateId: tpl.id,
      }),
    );
    page.template = tpl;
  }

  return {
    id: page.id,
    campaignId: campaign.id,
    pageType: page.pageType,
    templateId: page.templateId,
    data: page.template?.data || getDefaultFunnelPageData(normalizedType),
    updatedAt: page.updatedAt,
  };
}

export async function saveCampaignPage(userId, campaignId, pageType, payload) {
  const normalizedType = String(pageType || '').trim().toUpperCase();
  const page = await getCampaignPage(userId, campaignId, normalizedType);
  const templateRepo = getRepo(Template);

  const nextData = {
    editor: 'grapesjs',
    projectData: payload.projectData || {},
    html: payload.html || '',
    css: payload.css || '',
  };

  if (page.templateId) {
    await templateRepo.update(page.templateId, { data: nextData });
  } else {
    const tpl = await templateRepo.save(
      templateRepo.create({
        name: `Campaign ${campaignId} - ${normalizedType}`,
        data: nextData,
        userId,
        isPrebuilt: false,
      }),
    );
    await getRepo(CampaignPage).update(page.id, { templateId: tpl.id });
  }

  return getCampaignPage(userId, campaignId, normalizedType);
}

export async function getCampaignFlow(userId, campaignId) {
  const campaign = await getCampaignById(userId, campaignId);
  return {
    campaignId: campaign.id,
    verificationMode: campaign.verificationMode,
    funnelLayout: campaign.funnelLayout,
    flowConfig: campaign.flowConfig,
    cgRedirectUrl: campaign.cgRedirectUrl,
    successRedirectUrl: campaign.successRedirectUrl,
    successRedirectMode: campaign.successRedirectMode,
    postbackRegisterAt: campaign.postbackRegisterAt,
    cappingEnabled: campaign.cappingEnabled,
    cappingMetric: campaign.cappingMetric,
    cappingLimit: campaign.cappingLimit,
    cappingAction: campaign.cappingAction,
    cappingInterval: campaign.cappingInterval,
    fallbackCampaignId: campaign.fallbackCampaignId,
  };
}

export async function saveCampaignFlow(userId, campaignId, payload) {
  const campaignRepo = getRepo(Campaign);
  const campaign = await campaignRepo.findOne({
    where: { id: Number(campaignId), userId },
  });
  if (!campaign) {
    const err = new Error('Campaign not found');
    err.statusCode = 404;
    throw err;
  }

  const nextMode = payload.verificationMode
    ? normalizeModeId(payload.verificationMode)
    : normalizeModeId(campaign.verificationMode);

  const nextFlowConfig = payload.flowConfig || getDefaultFlowConfig(nextMode);
  const validationError = validateFlowConfig(nextFlowConfig);
  if (validationError) {
    const err = new Error(validationError);
    err.statusCode = 400;
    throw err;
  }

  campaign.verificationMode = nextMode;
  campaign.flowConfig = JSON.stringify(nextFlowConfig);

  if (payload.funnelLayout !== undefined) campaign.funnelLayout = payload.funnelLayout;
  if (payload.cgRedirectUrl !== undefined) campaign.cgRedirectUrl = payload.cgRedirectUrl;
  if (payload.successRedirectUrl !== undefined) campaign.successRedirectUrl = payload.successRedirectUrl;
  if (payload.successRedirectMode !== undefined) campaign.successRedirectMode = payload.successRedirectMode;
  if (payload.postbackRegisterAt !== undefined) campaign.postbackRegisterAt = payload.postbackRegisterAt;

  await campaignRepo.save(campaign);
  return getCampaignFlow(userId, campaign.id);
}

export async function getApiConfig(userId, campaignId) {
  await getCampaignById(userId, campaignId);
  let cfg = await getRepo(ApiConfig).findOne({ where: { campaignId: Number(campaignId) } });
  if (!cfg) {
    cfg = await getRepo(ApiConfig).save(getRepo(ApiConfig).create({ campaignId: Number(campaignId) }));
  }
  return cfg;
}

export async function upsertApiConfig(userId, campaignId, payload) {
  const cfg = await getApiConfig(userId, campaignId);
  const fields = [
    'blocklistApi',
    'subscriptionApi',
    'subscribeApi',
    'headersJson',
    'otpConfigJson',
    'resolveMsisdnUrl',
    'heProvider',
    'heConfigJson',
    'checksubConfigJson',
    'dcbConfigJson',
  ];
  for (const field of fields) {
    if (payload[field] !== undefined) {
      cfg[field] = payload[field];
    }
  }
  return getRepo(ApiConfig).save(cfg);
}
