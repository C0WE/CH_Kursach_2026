import { api, json } from '../api/client.js';
import { html, render, bind, submitAction, showError } from '../dom.js';
import { icon } from '../icons.js';
import { parseRubles } from '../money.js';
import { notice, campaignPath } from '../components.js';
export async function campaignForm(context, id) {
  const { root, signal, navigate } = context;
  render(root, html`<section class="narrow"><span class="eyebrow">ВАША ИНИЦИАТИВА ВАЖНА</span><h1>${id ? 'Редактировать акцию' : 'Начните доброе дело'}</h1><p class="lead">Расскажите, кому и как вы хотите помочь. Перед публикацией акцию рассмотрит администратор.</p>${notice()}<div data-form>${id ? 'Загружаем акцию…' : ''}</div></section>`);
  let campaign;
  if (id) {
    try { campaign = await api(`/campaigns/${encodeURIComponent(id)}`, { signal }); }
    catch (error) { if (!signal.aborted) { root.querySelector('[data-form]').replaceChildren(); showError(root.querySelector('.notice'), error.message); } return; }
    if (signal.aborted) return;
    if (campaign.creatorId !== context.auth.user.id || campaign.status !== 'pending') {
      root.querySelector('[data-form]').replaceChildren();
      showError(root.querySelector('.notice'), 'Редактировать можно только свою акцию до модерации.'); return;
    }
  }
  render(root.querySelector('[data-form]'), html`<form class="panel form"><label>Название акции<input name="title" required minlength="5" maxlength="160" value="${campaign?.title || ''}" placeholder="Пусть название расскажет главное"></label><label>История и цель<textarea name="description" required minlength="30" maxlength="15000" rows="7" placeholder="Кому нужна помощь? На что пойдут средства? Какой результат вы планируете?">${campaign?.description || ''}</textarea></label><label>Цель сбора, ₽<input name="goal" required inputmode="decimal" value="${campaign ? String(campaign.goalAmountMinor / 100) : ''}" placeholder="Например, 100000"></label><div class="info-line">${icon('shield', 20)}В проекте используются только тестовые пожертвования.</div><button class="button" type="submit">${id ? 'Сохранить изменения' : 'Отправить на рассмотрение'} ${icon('arrow', 18)}</button></form>`);
  const form = root.querySelector('form');
  bind(context, form, 'submit', event => {
    event.preventDefault();
    submitAction(context, form.querySelector('button'), async () => {
      const data = new FormData(form), amount = parseRubles(data.get('goal'));
      if (amount === null || amount < 100 || amount > 100000000000) throw new Error('Укажите цель от 1 до 1 000 000 000 ₽, не более двух знаков после запятой');
      const saved = await api(id ? `/campaigns/${encodeURIComponent(id)}` : '/campaigns', { ...json(id ? 'PATCH' : 'POST', { title: data.get('title'), description: data.get('description'), goalAmountMinor: amount, currency: 'RUB' }), signal });
      if (!signal.aborted) navigate(campaignPath(saved.id));
    }, root.querySelector('.notice'));
  });
}
