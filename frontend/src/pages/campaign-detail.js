import { api, json } from '../api/client.js';
import { html, render, bind } from '../dom.js';
import { icon } from '../icons.js';
import { parseRubles } from '../money.js';
import { art, badge, progress, statuses, money, campaignPath } from '../components.js';
export async function campaignDetail(context, id) {
  const { root, auth, signal } = context;
  const encodedId = encodeURIComponent(id);
  let campaign, total = null, unavailable = false, pending = null, amount = '500', busy = false, success = false, error = '';
  render(root, html`<section class="narrow"><p>Загружаем историю…</p></section>`);
  function paint() {
    if (signal.aborted) return;
    const own = auth.user?.id === campaign.creatorId;
    render(root, html`<section class="detail"><a href="/" class="back-link">← Все акции</a><div class="detail-grid"><div>${art(parseInt(id.slice(-1), 16) - 1, true)}<div class="detail-story">${badge(campaign.status)}<h1>${campaign.title}</h1><p class="date-label">Создана ${new Date(campaign.createdAt).toLocaleDateString('ru-RU')}</p><h3>Об этой акции</h3><p class="description">${campaign.description}</p>${own && campaign.status === 'pending' ? html`<a href="${campaignPath(id)}/edit" class="button secondary">Редактировать</a>` : ''}${(own || auth.user?.role === 'admin') && campaign.status === 'active' ? html`<button class="button secondary" data-complete ${busy ? html`disabled` : ''}>Завершить сбор</button>` : ''}</div></div>
      <aside class="panel donation-panel"><span class="eyebrow">КАЖДЫЙ ВКЛАД ВАЖЕН</span><h2>Помочь этой истории</h2>${progress(campaign, total, unavailable)}${error ? html`<div class="notice" role="alert">${error}</div>` : ''}${success ? html`<div class="success" role="status">${icon('check', 20)}Спасибо! Тестовое пожертвование подтверждено.</div>` : ''}
      ${campaign.status !== 'active' ? html`<div class="info-line">${icon('clock', 20)}${statuses[campaign.status]}. Пожертвования недоступны.</div>` : !auth.user ? html`<a class="button full" href="/login">Войти, чтобы помочь ${icon('arrow', 18)}</a>` : pending ? html`<div class="demo-checkout"><h3>Тестовая оплата</h3><p>Подтвердите пожертвование на ${money(pending.amountMinor)}. Деньги не списываются.</p><button class="button full" data-confirm ${busy || unavailable ? html`disabled` : ''}>${busy ? 'Подтверждаем…' : 'Подтвердить тестовую оплату'}</button><small>Также можно подтвердить позже в истории пожертвований.</small></div>` : html`<form><div class="amount-options">${['100', '500', '1000'].map(value => html`<button type="button" data-amount="${value}" class="${amount === value ? 'selected' : ''}" ${busy ? html`disabled` : ''}>${value} ₽</button>`)}</div><label>Своя сумма, ₽<input name="amount" aria-label="Сумма пожертвования" inputmode="decimal" value="${amount}" required ${busy ? html`disabled` : ''}></label><button class="button full" type="submit" ${busy || !total || unavailable ? html`disabled` : ''}>${busy ? 'Создаём…' : 'Помочь сейчас'} ${icon('heart', 18)}</button></form>`}
      <div class="demo-note">${icon('shield', 17)}<span>Учебный проект. Только имитация оплаты, без перевода реальных денег.</span></div></aside></div></section>`);
    const form = root.querySelector('form');
    if (form) {
      const input = form.elements.amount;
      bind(context, input, 'input', () => {
        amount = input.value;
        for (const button of form.querySelectorAll('[data-amount]')) button.classList.toggle('selected', button.dataset.amount === amount);
      });
      for (const button of form.querySelectorAll('[data-amount]')) bind(context, button, 'click', () => { amount = button.dataset.amount; paint(); });
      bind(context, form, 'submit', event => {
        event.preventDefault();
        act(async () => {
          const minor = parseRubles(amount);
          if (minor === null || minor < 100 || minor > 1000000) throw new Error('Введите сумму от 1 до 10 000 ₽, не более двух знаков после запятой');
          const created = await api('/donations', { ...json('POST', { campaignId: id, amountMinor: minor, currency: 'RUB' }), signal });
          if (!signal.aborted) { pending = created; success = false; }
        });
      });
    }
    const confirm = root.querySelector('[data-confirm]');
    if (confirm) bind(context, confirm, 'click', () => act(async () => {
      await api(`/donations/${encodeURIComponent(pending.id)}/confirm-demo`, { ...json('POST'), signal });
      if (signal.aborted) return;
      pending = null; success = true;
      try { total = await api(`/donations/campaign/${encodedId}/total`, { signal }); unavailable = false; }
      catch (failure) { if (!signal.aborted) { total = null; unavailable = true; error = failure.message; } }
    }));
    const complete = root.querySelector('[data-complete]');
    if (complete) bind(context, complete, 'click', () => act(async () => {
      const updated = await api(`/campaigns/${encodedId}/status`, { ...json('PATCH', { status: 'completed' }), signal });
      if (!signal.aborted) campaign = updated;
    }));
  }
  async function act(action) {
    if (busy || signal.aborted) return;
    busy = true; error = ''; paint();
    try { await action(); }
    catch (failure) { if (!signal.aborted) error = failure.message; }
    finally { busy = false; paint(); }
  }
  try {
    campaign = await api(`/campaigns/${encodedId}`, { signal });
    if (signal.aborted) return;
    paint();
    try { total = await api(`/donations/campaign/${encodedId}/total`, { signal }); }
    catch { unavailable = true; }
    paint();
  } catch (failure) {
    if (!signal.aborted) render(root, html`<section class="narrow"><div class="notice" role="alert">${failure.message}</div><a class="text-link" href="/">← Все акции</a></section>`);
  }
}
