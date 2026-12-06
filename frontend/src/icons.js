import { html } from './dom.js';
// Small local SVG drawings; no icon package or external resource is needed.
const drawings = {
  heart: html`<path d="M20.5 4.7a5.3 5.3 0 0 0-7.5 0L12 5.8l-1.1-1.1a5.3 5.3 0 0 0-7.5 7.5L12 21l8.5-8.8a5.3 5.3 0 0 0 0-7.5Z"/>`,
  arrow: html`<path d="M5 12h14M13 6l6 6-6 6"/>`,
  up: html`<path d="M6 18 18 6M6 6h12v12"/>`,
  plus: html`<path d="M12 5v14M5 12h14"/>`,
  search: html`<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>`,
  shield: html`<path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6Z"/><path d="m8 12 3 3 5-6"/>`,
  sprout: html`<path d="M12 21v-9M12 14C5 15 3 10 3 5c6 0 10 2 9 9ZM12 10c0-5 4-7 9-7 0 5-3 9-9 9"/>`,
  hand: html`<path d="M3 14h4l3-3h5a2 2 0 0 1 0 4h-4m5-1 4-3a2 2 0 0 1 2 3l-6 6H8l-5-3ZM3 12v9"/><path d="m11 7-3-3c-3-3-5 2-2 4l5 4 5-4c3-2 1-7-2-4Z"/>`,
  paw: html`<ellipse cx="6" cy="7" rx="2" ry="3"/><ellipse cx="12" cy="5" rx="2" ry="3"/><ellipse cx="18" cy="7" rx="2" ry="3"/><path d="M6 17c0-3 3-6 6-6s6 3 6 6c0 5-4 2-6 2s-6 3-6-2Z"/>`,
  users: html`<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v2"/>`,
  check: html`<path d="m5 12 4 4L19 6"/>`,
  logout: html`<path d="M9 4H4v16h5M9 12h12m-5-5 5 5-5 5"/>`,
  menu: html`<path d="M4 6h16M4 12h16M4 18h16"/>`,
  x: html`<path d="m6 6 12 12M6 18 18 6"/>`,
  clock: html`<circle cx="12" cy="12" r="9"/><path d="M12 7v6l4 2"/>`,
};
export function icon(name, size = 24, className = '') {
  return html`<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawings[name] || drawings.heart}</svg>`;
}
