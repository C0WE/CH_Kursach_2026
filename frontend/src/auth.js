import { api, json, setToken } from './api/client.js';
let user = null;
const subscribers = new Set();
function notify() { for (const callback of subscribers) callback(user); }
export const auth = {
  get user() { return user; },
  async login(email, password, signal) {
    const data = await api('/auth/login', { ...json('POST', { email, password }), signal });
    setToken(data.accessToken);
    try { user = await api('/auth/me', { signal }); }
    catch (error) { setToken(); throw error; }
    notify();
  },
  logout() { setToken(); user = null; notify(); },
  subscribe(callback) { subscribers.add(callback); return () => subscribers.delete(callback); },
};
window.addEventListener('auth:expired', () => auth.logout());
