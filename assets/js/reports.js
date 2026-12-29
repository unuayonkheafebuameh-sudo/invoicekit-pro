const from = document.getElementById('from');
const to = document.getElementById('to');
from.value = new Date().getFullYear() + '-01-01';
to.value = isoDate();
let rows = [];

function render() {
  const inRange = date => (!from.value || date >= from.value) && (!to.value || date <= to.value);
  const sum = (list, key) => list.reduce((total, item) => total + item[key], 0);
  const issued = Store.get('invoices').filter(i => i.status !== 'draft');
  const period = issued.filter(i => inRange(i.date));
  // Sample invoices have no payment history, so their invoice date is used
  const payments = issued.flatMap(i => i.payments
    ? [...i.payments, { date: i.date, amount: i.paid - sum(i.payments, 'amount') }]
    : [{ date: i.date, amount: i.paid }]).filter(p => inRange(p.date));
  const revenue = sum(period, 'total');
  const received = sum(payments, 'amount');
  const spent = sum(Store.get('expenses').filter(e => inRange(e.date)), 'amount');

  rows = [
    ['Revenue (invoiced, including tax)', revenue],
    ['Payments received', received],
    ['Outstanding on these invoices', revenue - sum(period, 'paid')],
    ['Expenses', spent],
    ['Profit (revenue minus expenses)', revenue - spent],
    ['Cash flow (payments minus expenses)', received - spent]
  ];
  document.getElementById('report').innerHTML = rows.map(([label, value]) =>
    `<tr><td>${label}</td><td class="num">${money(value)}</td></tr>`).join('');
}

document.getElementById('export').addEventListener('click', () => {
  const csv = [['From', from.value], ['To', to.value], ...rows.map(([label, value]) => [label, value / 100])]
    .map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = 'invoicekit-report.csv';
  link.click();
});
from.addEventListener('input', render);
to.addEventListener('input', render);
render();
