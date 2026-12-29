// Shared by Products and Expenses
const page = document.body.dataset.page;
const isExpense = page === 'expenses';
const moneyField = isExpense ? 'amount' : 'price';
const columns = isExpense ? ['date', 'category', 'description'] : ['name', 'category', 'description'];
const form = document.getElementById('form');
const dialog = document.getElementById('dialog');
const errorText = document.getElementById('error');
let editId = null;

function render() {
  document.getElementById('rows').innerHTML = Store.get(page).map(item => '<tr>' +
    columns.map(c => `<td>${escapeHtml(item[c] || '')}</td>`).join('') +
    `<td class="num">${money(item[moneyField])}</td><td>
    <button class="btn" data-action="edit" data-id="${item.id}">Edit</button>
    <button class="btn" data-action="delete" data-id="${item.id}">Delete</button></td></tr>`
  ).join('') || '<tr><td colspan="5" class="empty">Nothing here yet.</td></tr>';
}

// Get the latest records and keep a copy for offline viewing
async function load() {
  render();
  if (!db) return;
  const { data, error } = await db.from(page).select('*')
    .order(isExpense ? 'date' : 'name', { ascending: !isExpense });
  if (error) return console.error(error.message);
  Store.set(page, data);
  render();
}

function open(item) {
  form.reset();
  errorText.textContent = '';
  editId = item ? item.id : null;
  if (item) [...columns, moneyField].forEach(f => form.elements[f].value = f === moneyField ? item[f] / 100 : item[f] || '');
  else if (isExpense) form.elements.date.value = isoDate();
  dialog.showModal();
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!db || !navigator.onLine) return errorText.textContent = 'Connect to the internet to save.';
  const data = Object.fromEntries(new FormData(form));
  data[moneyField] = Math.round(Number(data[moneyField]) * 100);
  const { error } = editId
    ? await db.from(page).update(data).eq('id', editId)
    : await db.from(page).insert(data);
  if (error) return errorText.textContent = error.message;
  dialog.close();
  load();
});

document.getElementById('rows').addEventListener('click', async e => {
  const { action, id } = e.target.dataset;
  if (!action) return;
  if (action === 'edit') return open(Store.get(page).find(i => String(i.id) === id));
  if (!confirm('Delete this record?')) return;
  if (!db || !navigator.onLine) return alert('Connect to the internet to delete.');
  const { error } = await db.from(page).delete().eq('id', id);
  if (error) return alert(error.message);
  load();
});

document.getElementById('add-btn').addEventListener('click', () => open());
document.getElementById('cancel').addEventListener('click', () => dialog.close());
load();