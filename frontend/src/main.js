import { auth } from './auth.js';
import { html, render } from './dom.js';
import { icon } from './icons.js';
import { empty } from './components.js';
import { createRouter } from './router.js';
import { catalog } from './pages/catalog.js';
import { loginPage } from './pages/login.js';
import { campaignForm } from './pages/campaign-form.js';
import { campaignDetail } from './pages/campaign-detail.js';
import { myCampaigns, myDonations } from './pages/account.js';
const header = document.getElementById('header'), root = document.getElementById('page');
let pageController;
const protectedPages = new Set(['create', 'edit', 'mine', 'donations', 'moderation']);
function renderHeader() {
  const user = auth.user;
  const navLink = (path, label) => html`<a href="${path}" class="${location.pathname === path ? 'active' : ''}" ${location.pathname === path ? html`aria-current="page"` : ''}>${label}</a>`;
  render(header, html`<a href="/" class="brand"><span class="brand-icon">${icon('heart', 21)}</span>charity<span>hub</span><span class="brand-dot">.</span></a><button class="menu-button icon-button" aria-label="Открыть меню" aria-expanded="false" aria-controls="main-nav">${icon('menu')}</button><nav class="nav" id="main-nav" aria-label="Основная навигация">${navLink('/', 'Найти акцию')}${user ? html`${navLink('/my/campaigns', 'Мои акции')}${navLink('/my/donations', 'Пожертвования')}${user.role === 'admin' ? navLink('/admin/campaigns', 'Модерация') : ''}` : ''}</nav><div class="header-actions">${user ? html`<span class="user-name">${user.name}</span><button class="icon-button" aria-label="Выйти" data-logout>${icon('logout', 18)}</button>` : html`<a href="/login" class="login-link">Войти</a>`}<a href="/campaigns/new" class="button small">${icon('plus', 16)}Создать акцию</a></div>`);
  const menu = header.querySelector('.menu-button'), nav = header.querySelector('nav');
  menu.addEventListener('click', () => { const open = nav.classList.toggle('open'); menu.setAttribute('aria-expanded', String(open)); render(menu, icon(open ? 'x' : 'menu')); });
  nav.addEventListener('keydown', event => { if (event.key === 'Escape') { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); menu.focus(); } });
  header.querySelector('[data-logout]')?.addEventListener('click', () => auth.logout());
}
const router = createRouter(route => {
  pageController?.abort(); pageController = new AbortController();
  if (protectedPages.has(route.name) && !auth.user) { router.navigate('/login', true); return; }
  renderHeader();
  root.replaceChildren();
  root.focus({ preventScroll: true });
  const context = { root, auth, signal: pageController.signal, navigate: router.navigate };
  const titles = { catalog: 'Каталог акций', login: 'Вход', register: 'Регистрация', create: 'Новая акция', edit: 'Редактирование', detail: 'Акция', mine: 'Мои акции', donations: 'Мои пожертвования', moderation: 'Модерация', missing: 'Страница не найдена' };
  document.title = `${titles[route.name]} — CharityHub`;
  if (route.name === 'moderation' && auth.user.role !== 'admin') { render(root, empty('Недостаточно прав', 'Эта страница доступна администратору.')); return; }
  const views = { catalog: () => catalog(context), login: () => loginPage(context), register: () => loginPage(context, true), create: () => campaignForm(context), edit: () => campaignForm(context, route.id), detail: () => campaignDetail(context, route.id), mine: () => myCampaigns(context), donations: () => myDonations(context), moderation: () => myCampaigns(context, true), missing: () => render(root, empty('Страница не найдена', 'Вернитесь в каталог добрых дел.')) };
  Promise.resolve().then(() => { if (!context.signal.aborted) return views[route.name](); }).catch(error => {
    if (!context.signal.aborted) render(root, empty('Не удалось открыть страницу', error.message));
  });
});
auth.subscribe(user => { renderHeader(); if (!user) router.refresh(); });
router.refresh();
