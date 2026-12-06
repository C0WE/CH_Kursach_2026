import { api, json } from '../api/client.js';
import { html, render, bind, showError } from '../dom.js';
import { icon } from '../icons.js';
import { notice, empty, campaignCard, loadCardTotals, badge, money, campaignPath } from '../components.js';
export async function myCampaigns(context, admin = false) {
  const { root, signal } = context;
  let items = [], busy = new Set();
  render(root, html`<section class="page-section"><div class="section-heading"><div><span class="eyebrow">${admin ? 'КАБИНЕТ АДМИНИСТРАТОРА' : 'ЛИЧНЫЙ КАБИНЕТ'}</span><h1>${admin ? 'На рассмотрении' : 'Мои добрые дела'}</h1></div>${admin ? '' : html`<a class="button" href="/campaigns/new">${icon('plus', 18)}Создать акцию</a>`}</div>${notice()}<div data-items>Загрузка…</div></section>`);
  const content = root.querySelector('[data-items]'), errorBox = root.querySelector('.notice');
  function paint() {
    if (signal.aborted) return;
    render(content, !items.length ? empty(admin ? 'Все заявки рассмотрены' : 'Здесь начнётся ваша история', admin ? 'Новые акции появятся здесь после отправки на модерацию.' : 'Создайте первую акцию и объедините людей вокруг важной цели.') : admin ? html`<div class="moderation-list">${items.map(campaign => html`<article class="panel moderation-item"><div>${badge(campaign.status)}<h3><a href="${campaignPath(campaign.id)}">${campaign.title}</a></h3><p>${campaign.description}</p><strong>Цель: ${money(campaign.goalAmountMinor)}</strong></div><div class="moderation-actions"><button class="button" data-id="${campaign.id}" data-status="active" ${busy.has(campaign.id) ? html`disabled` : ''}>${icon('check', 16)}Одобрить</button><button class="button secondary" data-id="${campaign.id}" data-status="rejected" ${busy.has(campaign.id) ? html`disabled` : ''}>Отклонить</button></div></article>`)}</div>` : html`<div class="campaign-grid">${items.map(campaignCard)}</div>`);
    for (const button of content.querySelectorAll('[data-status]')) bind(context, button, 'click', async () => {
      const id = button.dataset.id;
      if (busy.has(id)) return;
      busy.add(id); showError(errorBox); paint();
      try {
        await api(`/campaigns/${encodeURIComponent(id)}/status`, { ...json('PATCH', { status: button.dataset.status }), signal });
        if (!signal.aborted) items = items.filter(item => item.id !== id);
      } catch (error) { if (!signal.aborted) showError(errorBox, error.message); }
      finally { busy.delete(id); paint(); }
    });
  }
  try {
    items = await api(admin ? '/campaigns?status=pending' : '/campaigns?mine=true', { signal });
    if (signal.aborted) return;
    paint(); if (!admin) await loadCardTotals(content, items, signal);
  } catch (error) { if (!signal.aborted) { content.replaceChildren(); showError(errorBox, error.message); } }
}
export async function myDonations(context) {
  const { root, signal } = context;
  let items = [], busy = new Set();
  render(root, html`<section class="page-section"><span class="eyebrow">ВАШ ВКЛАД В ДОБРЫЕ ДЕЛА</span><h1>Мои пожертвования</h1><p class="lead">История вашей поддержки. Все платежи в проекте тестовые.</p>${notice()}<div data-items>Загрузка…</div></section>`);
  const content = root.querySelector('[data-items]'), errorBox = root.querySelector('.notice');
  function paint() {
    if (signal.aborted) return;
    render(content, items.length ? html`<div class="donation-list">${items.map(donation => html`<article class="panel donation-row"><div class="donation-symbol">${icon('heart', 24)}</div><div><a href="${campaignPath(donation.campaignId)}">К акции ${icon('up', 14)}</a><small>${new Date(donation.createdAt).toLocaleString('ru-RU')}</small></div><strong>${money(donation.amountMinor)}</strong>${badge(donation.status)}${donation.status === 'pending' ? html`<button class="button small" data-confirm="${donation.id}" ${busy.has(donation.id) ? html`disabled` : ''}>Подтвердить тестовую оплату</button>` : ''}</article>`)}</div>` : empty('Пока без пожертвований', 'Найдите историю, которую хочется поддержать.'));
    for (const button of content.querySelectorAll('[data-confirm]')) bind(context, button, 'click', async () => {
      const id = button.dataset.confirm;
      if (busy.has(id)) return;
      busy.add(id); showError(errorBox); paint();
      try {
        const updated = await api(`/donations/${encodeURIComponent(id)}/confirm-demo`, { ...json('POST'), signal });
        if (!signal.aborted) items = items.map(item => item.id === id ? updated : item);
      } catch (error) { if (!signal.aborted) showError(errorBox, error.message); }
      finally { busy.delete(id); paint(); }
    });
  }
  try { items = await api('/donations/my', { signal }); paint(); }
  catch (error) { if (!signal.aborted) { content.replaceChildren(); showError(errorBox, error.message); } }
}
