import { api, json } from '../api/client.js';
import { html, render, bind, submitAction } from '../dom.js';
import { icon } from '../icons.js';
import { notice } from '../components.js';
export function loginPage(context, register = false) {
  const { root, auth, navigate, signal } = context;
  if (auth.user) { navigate('/', true); return; }
  render(root, html`<div class="auth-layout"><div class="auth-intro"><span class="eyebrow">ДОБРО НАЧИНАЕТСЯ С ВАС</span><h1>${register ? 'Давайте менять\nмир вместе.' : 'Рады видеть\nвас снова.'}</h1><p>Создавайте важные инициативы, поддерживайте близкие вам истории и следите за результатом.</p>${icon('hand', 100)}</div><form class="panel form"><h2>${register ? 'Создать аккаунт' : 'Войти в CharityHub'}</h2><p class="muted">${register ? 'Первый шаг к большому доброму делу.' : 'Продолжите свою историю добрых дел.'}</p>${notice()}
    ${register ? html`<label>Ваше имя<input name="name" required minlength="2" maxlength="120" autocomplete="name" placeholder="Как к вам обращаться"></label>` : ''}
    <label>Email<input name="email" type="email" required maxlength="255" autocomplete="email" placeholder="you@example.org"></label><label>Пароль<input name="password" type="password" required minlength="${register ? 12 : 1}" maxlength="72" autocomplete="${register ? 'new-password' : 'current-password'}">${register ? html`<small>12–72 печатных латинских символа, включая цифры и знаки.</small>` : ''}</label><button class="button full" type="submit">${register ? 'Зарегистрироваться' : 'Войти'} ${icon('arrow', 18)}</button><p class="form-switch">${register ? 'Уже есть аккаунт?' : 'Впервые здесь?'} <a href="${register ? '/login' : '/register'}">${register ? 'Войти' : 'Создать аккаунт'}</a></p></form></div>`);
  const form = root.querySelector('form');
  bind(context, form, 'submit', event => {
    event.preventDefault();
    submitAction(context, form.querySelector('button'), async () => {
      const data = new FormData(form);
      const email = String(data.get('email')), password = String(data.get('password'));
      if (register) await api('/auth/register', { ...json('POST', { name: String(data.get('name')), email, password }), signal });
      await auth.login(email, password, signal);
      if (!signal.aborted) navigate('/');
    }, form.querySelector('.notice'));
  });
}
