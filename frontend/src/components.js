import { html, render } from './dom.js';
import { icon } from './icons.js';
import { api } from './api/client.js';
export const statuses = { pending: 'На рассмотрении', active: 'Сбор открыт', rejected: 'Отклонена', completed: 'Завершена', success: 'Подтверждено', failed: 'Ошибка оплаты' };
export const money = minor => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: Number(minor) % 100 ? 2 : 0 }).format(Number(minor) / 100);
const plurals = new Intl.PluralRules('ru-RU');
export const countLabel = (count, one, few, many) => `${count} ${plurals.select(count) === 'one' ? one : plurals.select(count) === 'few' ? few : many}`;
export const campaignPath = id => `/campaigns/${encodeURIComponent(id)}`;
export const notice = () => html`<div class="notice" role="alert" hidden></div>`;
export const badge = status => html`<span class="status ${status}"><span></span>${statuses[status] || status}</span>`;
export const empty = (title, text) => html`<div class="empty">${icon('hand', 36)}<h2>${title}</h2><p>${text}</p><a class="text-link" href="/">К акциям ${icon('arrow', 16)}</a></div>`;
export function art(index = 0, large = false) {
  const i = ((Number.isFinite(index) ? index : 0) % 3 + 3) % 3;
  const kind = ['animals', 'children', 'nature'][i];
  return html`<div class="campaign-art ${kind} ${large ? 'large-art' : ''}" aria-hidden="true"><div class="art-orbit one"></div><div class="art-orbit two"></div><div class="art-stamp">${icon(['paw', 'hand', 'sprout'][i])}</div><span class="art-word">${['дом, где ждут', 'возможно всё', 'больше жизни'][i]}</span><span class="art-spark">✳</span><span class="art-label">МАЛЕНЬКИЕ ШАГИ. БОЛЬШИЕ ПЕРЕМЕНЫ.</span></div>`;
}
export function progress(campaign, total = null, unavailable = false) {
  const percent = Math.max(0, Math.min(100, Number(total?.amountMinor || 0) / campaign.goalAmountMinor * 100));
  return html`<div class="progress-wrap"><div class="progress-caption"><strong>${unavailable ? 'Сумма временно недоступна' : total ? money(total.amountMinor) : 'Загружаем сумму…'}</strong><span>из ${money(campaign.goalAmountMinor)}</span></div><div class="progress" role="progressbar" aria-label="Прогресс сбора" aria-valuenow="${Math.round(percent)}" aria-valuemin="0" aria-valuemax="100"><span style="width: ${percent}%"></span></div><div class="progress-bottom"><span>${total ? countLabel(total.donationsCount, 'пожертвование', 'пожертвования', 'пожертвований') : 'Учебная кампания'}</span><span>${Math.round(percent)}%</span></div></div>`;
}
export function campaignCard(campaign, index) {
  const path = campaignPath(campaign.id);
  return html`<article class="campaign-card"><a href="${path}" tabindex="-1">${art(index)}</a><div class="card-content">${badge(campaign.status)}<h3><a href="${path}">${campaign.title}</a></h3><p>${campaign.description}</p><div data-total="${campaign.id}">${progress(campaign)}</div><a class="card-link" href="${path}">Поддержать акцию ${icon('up', 19)}</a></div></article>`;
}
export async function loadCardTotals(container, campaigns, signal) {
  await Promise.all(campaigns.map(async campaign => {
    const slots = [...container.querySelectorAll('[data-total]')].filter(slot => slot.dataset.total === campaign.id);
    try {
      const total = await api(`/donations/campaign/${encodeURIComponent(campaign.id)}/total`, { signal });
      if (!signal.aborted) for (const slot of slots) render(slot, progress(campaign, total));
    } catch {
      if (!signal.aborted) for (const slot of slots) render(slot, progress(campaign, null, true));
    }
  }));
}
