const $ = id => document.getElementById(id);
const form = $('form');
let editId = null;

const statusOf = i => i.status === 'draft' ? 'draft' : i.paid >= i.total ? 'paid' : i.due < isoDate() ? 'overdue' : 'pending';
const linesOf = i => i.lines || [{ name: 'Goods and services', qty: 1, price: i.total }];

function render() {
  $('rows').innerHTML = Store.get('invoices').map(i => {
    const btn = (action, label) => `<button class="btn" data-action="${action}" data-id="${i.id}">${label}</button>`;
    return `<tr><td>${i.number}</td><td>${escapeHtml(i.customer)}</td><td>${i.due}</td>
      <td><span class="badge ${statusOf(i)}">${statusOf(i)}</span></td>
      <td class="num">${money(i.total)}</td><td class="num">${money(i.total - i.paid)}</td>
          <td>${btn('edit', 'Edit')}${i.status !== 'draft' && i.paid < i.total ? btn('pay', 'Record payment') : ''}${btn('print', 'Print / PDF')}${i.paid > 0 ? `<button class="btn" data-receipt="${i.id}">Receipt</button>` : ''}${btn('delete', 'Delete')}</td></tr>`;
  }).join('') || '<tr><td colspan="7" class="empty">No invoices yet.</td></tr>';
}

function addLine(line = { name: '', qty: 1, price: 0 }) {
  const row = document.createElement('div');
  row.className = 'line';
  row.innerHTML = `<input aria-label="Item" placeholder="Item" required value="${escapeHtml(line.name)}">
    <input aria-label="Quantity" type="number" min="0.01" step="0.01" required value="${line.qty}">
    <input aria-label="Unit price" type="number" min="0" step="0.01" required value="${line.price / 100}">
    <button type="button" class="btn">Remove</button>`;
  row.querySelector('button').onclick = () => { row.remove(); calculate(); };
  $('lines').append(row);
  calculate();
}

function readForm() {
  const lines = [...$('lines').children].map(row => {
    const [name, qty, price] = [...row.querySelectorAll('input')].map(input => input.value);
    return { name: name.trim(), qty: Number(qty), price: Math.round(price * 100) };
  });
  const subtotal = lines.reduce((s, l) => s + Math.round(l.qty * l.price), 0);
  const tax = Number(form.elements.tax.value);
  return { lines, tax, total: subtotal + Math.round(subtotal * tax / 100) };
}
const calculate = () => $('total').textContent = 'Total: ' + money(readForm().total);

function open(invoice) {
  const customers = Store.get('customers').map(c => c.name);
  if (invoice && !customers.includes(invoice.customer)) customers.push(invoice.customer);
  if (!customers.length) return alert('Add a customer first, on the Customers page.');
  form.reset();
  $('lines').innerHTML = '';
  $('error').textContent = '';
  editId = invoice ? invoice.id : null;
  form.elements.customer.innerHTML = customers.map(n => `<option>${escapeHtml(n)}</option>`).join('');
  $('product').innerHTML = '<option value="">Choose an item</option>' +
    Store.get('products').map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
  form.elements.date.value = form.elements.due.value = isoDate();
    form.elements.tax.value = Number(settings.tax) === 7.5 ? '7.5' : '0';
  if (invoice) {
    ['customer', 'date', 'due', 'status'].forEach(f => form.elements[f].value = invoice[f]);
    form.elements.tax.value = invoice.tax || 0;
    linesOf(invoice).forEach(addLine);
  } else addLine();
  $('dialog').showModal();
}

form.addEventListener('input', calculate);
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!db || !navigator.onLine) return $('error').textContent = 'Connect to the internet to save.';
  const { customer, date, due, status } = Object.fromEntries(new FormData(form));
  const { lines, tax } = readForm();
  if (!lines.length) return $('error').textContent = 'Add at least one line.';
  if (due < date) return $('error').textContent = 'The due date cannot be before the invoice date.';
  const match = Store.get('customers').find(c => c.name === customer);
  const { error } = await db.rpc('save_invoice', {
    p_id: editId, p_customer: match ? match.id : null, p_customer_name: customer,
    p_date: date, p_due: due, p_status: status, p_tax: tax, p_items: lines
  });
  if (error) return $('error').textContent = error.message;
  await sync();
  $('dialog').close();
  render();
});
async function pay(invoice) {
  const balance = invoice.total - invoice.paid;
  const answer = prompt('Amount received', balance / 100);
  if (answer === null) return;
  const amount = Math.round(Number(answer) * 100);
  if (!(amount > 0 && amount <= balance)) return alert('Enter an amount above 0 and not more than the balance.');
  const { error } = await db.rpc('record_payment', { p_invoice: invoice.id, p_amount: amount });
  if (error) alert(error.message);
}

function printInvoice(i) {
  $('print').innerHTML = `<h1>Invoice ${i.number}${i.status === 'draft' ? ' (draft)' : ''}</h1>
    <p>Billed to: ${escapeHtml(i.customer)}<br>Date: ${i.date}<br>Due: ${i.due}</p>
    <table><tr><th>Item</th><th class="num">Qty</th><th class="num">Price</th><th class="num">Amount</th></tr>
    ${linesOf(i).map(l => `<tr><td>${escapeHtml(l.name)}</td><td class="num">${l.qty}</td><td class="num">${money(l.price)}</td><td class="num">${money(Math.round(l.qty * l.price))}</td></tr>`).join('')}</table>
    <p class="num">Tax: ${i.tax || 0}%<br><strong>Total: ${money(i.total)}</strong><br>Paid: ${money(i.paid)}<br>Balance: ${money(i.total - i.paid)}</p>`;
  window.print();
}

$('rows').addEventListener('click', async e => {
  const { action, id } = e.target.dataset;
  if (!action) return;
  const invoice = Store.get('invoices').find(i => String(i.id) === id);
  if (action === 'edit') return open(invoice);
  if (action === 'print') return printInvoice(invoice);
  if (!db || !navigator.onLine) return alert('Connect to the internet first.');
  if (action === 'pay') await pay(invoice);
  if (action === 'delete' && confirm(`Delete ${invoice.number} and its payments?`)) {
    const { error } = await db.from('invoices').delete().eq('id', invoice.id);
    if (error) alert(error.message);
  }
  await sync();
  render();
});
$('product').addEventListener('change', e => {
  const item = Store.get('products').find(p => p.id === Number(e.target.value));
  if (item) addLine({ name: item.name, qty: 1, price: item.price });
  e.target.value = '';
});
$('add-line').addEventListener('click', () => addLine());
$('add-btn').addEventListener('click', () => open());
$('cancel').addEventListener('click', () => $('dialog').close());
render();
