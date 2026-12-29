const $ = id => document.getElementById(id);
const form = $('customer-form');
const FIELDS = ['name', 'business', 'email', 'phone', 'address'];
let editingId = null;

function render() {
  const term = $('search').value.trim().toLowerCase();
  const list = Store.get('customers').filter(c =>
    FIELDS.map(f => c[f]).join(' ').toLowerCase().includes(term));

  $('rows').innerHTML = list.map(c => `
    <tr>
      <td>${escapeHtml(c.name)}</td>
      <td>${escapeHtml(c.business || '')}</td>
      <td>${escapeHtml(c.email || '')}</td>
      <td>${escapeHtml(c.phone || '')}</td>
      <td>
        <button class="btn" data-action="history" data-id="${c.id}">History</button>
        <button class="btn" data-action="edit" data-id="${c.id}">Edit</button>
        <button class="btn" data-action="delete" data-id="${c.id}">Delete</button>
      </td>
    </tr>`).join('') || '<tr><td colspan="5" class="empty">No customers found.</td></tr>';
}

// Get the latest records and keep a copy for offline viewing
async function load() {
  render();
  if (!db) return;
  const { data, error } = await db.from('customers').select('*').order('name');
  if (error) return console.error(error.message);
  Store.set('customers', data);
  render();
}

function openForm(customer) {
  form.reset();
  $('error').textContent = '';
  editingId = customer ? customer.id : null;
  $('form-title').textContent = customer ? 'Edit customer' : 'Add customer';
  if (customer) FIELDS.forEach(f => form.elements[f].value = customer[f] || '');
  $('form-dialog').showModal();
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!db || !navigator.onLine) return $('error').textContent = 'Connect to the internet to save.';
  const data = {};
  FIELDS.forEach(f => data[f] = form.elements[f].value.trim());
  const customers = Store.get('customers');
  if (!data.name) return $('error').textContent = 'Enter the customer name.';
  if (customers.some(c => c.id !== editingId && c.name.toLowerCase() === data.name.toLowerCase())) {
    return $('error').textContent = 'A customer with this name already exists.';
  }

  const old = customers.find(c => c.id === editingId);
  const { error } = old
    ? await db.from('customers').update(data).eq('id', old.id)
    : await db.from('customers').insert(data);
  if (error) return $('error').textContent = error.message;

  // Keep invoices in this browser linked after a rename
  if (old) {
    const invoices = Store.get('invoices');
    invoices.forEach(i => { if (i.customer === old.name) i.customer = data.name; });
    Store.set('invoices', invoices);
  }
  $('form-dialog').close();
  load();
});

function showHistory(customer) {
  const invoices = Store.get('invoices').filter(i => i.customer === customer.name);
  $('history-title').textContent = customer.name;
  $('history').innerHTML = invoices.map(i =>
    `<p>${escapeHtml(i.number)}, ${i.date}: ${money(i.total)} (paid ${money(i.paid)})</p>`
  ).join('') || '<p class="empty">No invoices for this customer yet.</p>';
  $('history-dialog').showModal();
}

$('rows').addEventListener('click', async e => {
  const button = e.target.closest('button');
  if (!button) return;
  const customer = Store.get('customers').find(c => String(c.id) === button.dataset.id);
  const action = button.dataset.action;
  if (action === 'edit') openForm(customer);
  if (action === 'history') showHistory(customer);
  if (action === 'delete' && confirm(`Delete ${customer.name}?`)) {
    if (!db || !navigator.onLine) return alert('Connect to the internet to delete.');
    const { error } = await db.from('customers').delete().eq('id', customer.id);
    if (error) return alert(error.message);
    load();
  }
});

$('add-btn').addEventListener('click', () => openForm());
$('search').addEventListener('input', render);
document.querySelectorAll('.close-btn').forEach(b =>
  b.addEventListener('click', () => b.closest('dialog').close()));

load();