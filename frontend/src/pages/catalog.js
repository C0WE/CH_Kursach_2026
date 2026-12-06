import { api } from '../api/client.js';
import { html, render, bind, showError } from '../dom.js';
import { icon } from '../icons.js';
import { notice, empty, campaignCard, countLabel, loadCardTotals } from '../components.js';
export async function catalog(context) {
  const { root, signal } = context;
  render(root, html`
    <section class="hero"><div class="hero-copy"><span class="eyebrow"><span></span> ПЛАТФОРМА ДОБРЫХ ДЕЛ</span><h1>Большие перемены<br>начинаются с <span>нас.</span><svg viewBox="0 0 310 20" aria-hidden="true"><path d="M3 12 Q150 -3 303 8 M40 19 Q175 4 280 13"/></svg></h1><p>Объединяем тех, кому нужна помощь,<br class="desktop-br"> и тех, кто готов её оказать. Найдите своё доброе дело.</p><a href="#campaigns" class="button">Хочу помочь ${icon('up', 19)}</a><div class="hero-note">${icon('shield', 16)}<span>Прозрачно. Вместе. Со смыслом.</span></div></div>
    <div class="hero-visual" aria-hidden="true"><div class="hero-circle"></div><div class="hero-ring"></div><span class="hero-spark top">✳</span><span class="hero-spark bottom">✳</span><div class="giving-card"><span class="giving-tag"><span></span> СИЛА В МАЛЕНЬКИХ ДЕЛАХ</span><div class="giving-heart">${icon('heart')}${icon('sprout', 24, 'heart-sprout')}</div><span class="giving-caption">Быть рядом —<br><b>уже помогать.</b></span></div><div class="floating-pill"><span>${icon('check', 16)}</span>Каждый вклад имеет значение</div><div class="floating-mini">${icon('hand', 23)}<span>От человека<br><b>к человеку</b></span></div></div></section>
    <section class="principles"><div>${icon('hand')}<span><b>Помощь, которая рядом</b><small>Выберите близкую вам историю</small></span></div><div>${icon('users')}<span><b>Вместе получается больше</b><small>Объединяем людей и добрые идеи</small></span></div><div>${icon('shield')}<span><b>Понятно на каждом шаге</b><small>Открытый прогресс каждого сбора</small></span></div></section>
    <section id="campaigns" class="catalog"><div class="section-heading"><div><span class="eyebrow muted">У КАЖДОГО ДОБРА ЕСТЬ ИСТОРИЯ</span><h2>Кому поможем сегодня<span>?</span></h2></div><span class="count-label"></span></div><div class="catalog-tools"><span class="filter-chip"><span></span>Все акции</span><label class="search">${icon('search', 18)}<input type="search" aria-label="Поиск акций" placeholder="Найти доброе дело"></label></div>${notice()}<div data-results><div class="loading">Загружаем добрые дела…</div></div></section>
    <section class="callout"><div><span class="eyebrow">У ВАС ЕСТЬ ИДЕЯ ДОБРОГО ДЕЛА?</span><h2>Дайте ей стать реальностью.</h2><p>Создайте акцию и найдите тех, кто поддержит вашу инициативу.</p></div><a href="/campaigns/new" class="button">Создать акцию ${icon('plus', 18)}</a></section>`);
  const results = root.querySelector('[data-results]');
  try {
    const campaigns = await api('/campaigns', { signal });
    if (signal.aborted) return;
    root.querySelector('.count-label').textContent = countLabel(campaigns.length, 'активная акция', 'активные акции', 'активных акций');
    const search = root.querySelector('input[type=search]');
    // Filter existing cards so typing does not repeat requests for donation totals.
    render(results, campaigns.length ? html`<div class="campaign-grid">${campaigns.map(campaignCard)}</div><div data-no-match hidden>${empty('Пока ничего не найдено', 'Попробуйте другой запрос или создайте первую акцию.')}</div>` : empty('Пока ничего не найдено', 'Попробуйте другой запрос или создайте первую акцию.'));
    bind(context, search, 'input', () => {
      const term = search.value.toLocaleLowerCase('ru-RU');
      let visible = 0;
      [...results.querySelectorAll('.campaign-card')].forEach((card, i) => {
        card.hidden = !`${campaigns[i].title} ${campaigns[i].description}`.toLocaleLowerCase('ru-RU').includes(term);
        if (!card.hidden) visible++;
      });
      const noMatch = results.querySelector('[data-no-match]');
      if (noMatch) noMatch.hidden = visible > 0;
    });
    await loadCardTotals(results, campaigns, signal);
  } catch (error) {
    if (!signal.aborted) { results.replaceChildren(); showError(root.querySelector('.notice'), error.message); }
  }
}
