// Shared by every page: sidebar, menu and formatting helpers.
// Set ready to true as each page is built.
const PAGES = [
  { id: 'dashboard', label: 'Dashboard', ready: true },
  { id: 'invoices', label: 'Invoices', ready: true },
  { id: 'customers', label: 'Customers', ready: true },
  { id: 'products', label: 'Products & services', ready: true },
  { id: 'expenses', label: 'Expenses', ready: true },
  { id: 'reports', label: 'Reports', ready: true },
  { id: 'settings', label: 'Settings and Account', ready: true }
];

const sidebar = document.getElementById('sidebar');
sidebar.innerHTML = '<div class="brand">InvoiceKit Pro</div><nav>' + PAGES.map(p => {
  const active = p.id === document.body.dataset.page ? ' active' : '';
  return p.ready
    ? `<a class="nav-link${active}" href="${p.id}.html">${p.label}</a>`
    : `<span class="nav-link soon">${p.label}<small>Soon</small></span>`;
}).join('') + '</nav>';

document.getElementById('menu-btn').addEventListener('click', e => {
  e.stopPropagation();
  sidebar.classList.toggle('open');
});
document.addEventListener('click', e => {
  if (!sidebar.contains(e.target)) sidebar.classList.remove('open');
});

const settings = (() => { try { return JSON.parse(localStorage.getItem('ik_settings')) || {}; } catch { return {}; } })();
const money = kobo => new Intl.NumberFormat('en-NG', { style: 'currency', currency: settings.currency || 'NGN' }).format(kobo / 100);

// Local date as YYYY-MM-DD
const isoDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const escapeHtml = text => String(text).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Default tax on new invoices
const taxInput = document.querySelector('input[name="tax"]:not([data-setting])');
if (taxInput) taxInput.defaultValue = settings.tax || 0;

// Business details on printed invoices
addEventListener('beforeprint', () => {
  const box = document.getElementById('print');
  if (!box || box.querySelector('.business')) return;
  box.insertAdjacentHTML('afterbegin', `<div class="business">
    ${settings.logo ? `<img src="${settings.logo}" alt="" style="max-height:70px">` : ''}
    <p><strong>${escapeHtml(settings.name || '')}</strong><br>${escapeHtml(settings.address || '')}<br>
    ${escapeHtml(settings.email || '')} ${escapeHtml(settings.phone || '')}</p></div>`);
});

// Account link and offline support
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
