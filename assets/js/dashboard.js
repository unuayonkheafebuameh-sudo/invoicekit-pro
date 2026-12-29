function invoiceStatus(inv) {
  if (inv.status === 'draft') return 'draft';
  if (inv.paid >= inv.total) return 'paid';
  return inv.due < isoDate() ? 'overdue' : 'pending';
}

const sum = (list, fn) => list.reduce((total, item) => total + fn(item), 0);

function render() {
  const invoices = Store.get('invoices');
  const expenses = Store.get('expenses');
  const issued = invoices.filter(i => i.status !== 'draft');
  const balance = i => Math.max(i.total - i.paid, 0);

  const stats = [
    ['Total revenue', sum(issued, i => i.total)],
    ['Payments received', sum(issued, i => i.paid)],
    ['Outstanding', sum(issued, balance)],
    ['Overdue', sum(issued.filter(i => invoiceStatus(i) === 'overdue'), balance)],
    ['Total expenses', sum(expenses, e => e.amount)]
  ];
  document.getElementById('stats').innerHTML = stats.map(([label, value]) =>
    `<div class="stat"><span>${label}</span><strong>${money(value)}</strong></div>`).join('');

  const now = new Date();
  const months = [5, 4, 3, 2, 1, 0].map(back => {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const key = isoDate(d).slice(0, 7);
    return {
      name: d.toLocaleString('en', { month: 'short' }),
      income: sum(issued.filter(i => i.date.startsWith(key)), i => i.total),
      spent: sum(expenses.filter(e => e.date.startsWith(key)), e => e.amount)
    };
  });
  const max = Math.max(1, ...months.flatMap(m => [m.income, m.spent]));
  const bar = (type, value) =>
    `<div class="bar bar-${type}" style="height:${value / max * 100}%" title="${money(value)}"></div>`;
  document.getElementById('chart').innerHTML = months.map(m =>
    `<div class="month"><div class="bars">${bar('in', m.income)}${bar('out', m.spent)}</div>${m.name}</div>`).join('');

  const rows = [
    ...invoices.map(i => ({ date: i.date, text: `${i.number}, ${i.customer}`, status: invoiceStatus(i), amount: i.total })),
    ...expenses.map(e => ({ date: e.date, text: e.description, status: 'expense', amount: e.amount }))
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

  document.getElementById('recent').innerHTML = rows.map(r =>
    `<tr><td>${escapeHtml(r.date)}</td><td>${escapeHtml(r.text)}</td>
     <td><span class="badge ${r.status}">${r.status}</span></td><td class="num">${money(r.amount)}</td></tr>`
  ).join('') || '<tr><td colspan="4" class="empty">No transactions yet. Load sample data to test the dashboard.</td></tr>';
}

document.getElementById('sample-btn').addEventListener('click', () => {
  const hasData = Store.get('invoices').length || Store.get('expenses').length;
  if (hasData && !confirm('Replace your current data with sample data?')) return;
  const day = offset => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return isoDate(d);
  };
  const inv = (n, customer, total, paid, date, due, status = 'sent') =>
    ({ id: n, number: 'INV-000' + n, customer, total, paid, date: day(date), due: day(due), status });
  Store.set('invoices', [
    inv(1, 'Adaeze Stores', 25000000, 25000000, -95, -80),
    inv(2, 'Delta Prints', 18000000, 5000000, -45, -30),
    inv(3, 'Okoro Consulting', 42000000, 0, -5, 10),
    inv(4, 'Niger Foods', 9500000, 0, -1, 14, 'draft')
  ]);
  Store.set('expenses', [
    { id: 1, description: 'Office rent', amount: 12000000, date: day(-60) },
    { id: 2, description: 'Internet subscription', amount: 2500000, date: day(-8) }
  ]);
  render();
});
render();
