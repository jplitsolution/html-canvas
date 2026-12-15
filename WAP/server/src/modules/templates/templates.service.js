import { getRepo } from '../../infra/database.js';
import { Template } from '../../database/entities/index.js';

export async function listPrebuiltTemplates() {
  return getRepo(Template).find({
    where: { isPrebuilt: true },
    order: { id: 'ASC' },
  });
}

export async function listUserTemplates(userId) {
  return getRepo(Template).find({
    where: { userId, isPrebuilt: false },
    order: { updatedAt: 'DESC' },
  });
}

export async function getTemplateById(id, userId = null) {
  const tpl = await getRepo(Template).findOne({ where: { id: Number(id) } });
  if (!tpl) {
    const err = new Error('Template not found');
    err.statusCode = 404;
    throw err;
  }
  if (!tpl.isPrebuilt && tpl.userId && tpl.userId !== userId) {
    const err = new Error('Forbidden');
    err.statusCode = 403;
    throw err;
  }
  return tpl;
}

export async function createUserTemplate(userId, payload) {
  const name = String(payload.name || '').trim();
  if (!name) {
    const err = new Error('Template name is required');
    err.statusCode = 400;
    throw err;
  }
  return getRepo(Template).save(
    getRepo(Template).create({
      name,
      data: payload.data || {},
      userId,
      isPrebuilt: false,
    }),
  );
}

export async function deleteUserTemplate(userId, id) {
  const tpl = await getTemplateById(id, userId);
  if (tpl.isPrebuilt) {
    const err = new Error('Cannot delete prebuilt template');
    err.statusCode = 400;
    throw err;
  }
  await getRepo(Template).delete(tpl.id);
  return { deleted: true, id: tpl.id };
}
