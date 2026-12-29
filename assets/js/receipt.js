document.getElementById('rows').addEventListener('click', e => {
  const id = e.target.dataset.receipt;
  if (!id) return;
  const i = Store.get('invoices').find(inv => String(inv.id) === id);
  const number = i.number.replace('INV', 'RCT');
  const payments = [...(i.payments || [])].sort((a, b) => a.date.localeCompare(b.date));

  document.getElementById('print').innerHTML = `
    <h1>Payment Receipt</h1>
    <p>Receipt no: <strong>${number}</strong><br>
    Issued: ${isoDate()}<br>
    Received from: <strong>${escapeHtml(i.customer)}</strong><br>
    For invoice: ${i.number}</p>
    <table>
      <tr><th>Payment date</th><th class="num">Amount</th></tr>
      ${payments.map(p => `<tr><td>${p.date}</td><td class="num">${money(p.amount)}</td></tr>`).join('')}
    </table>
    <p class="num">Invoice total: ${money(i.total)}<br>
    <strong>Total received: ${money(i.paid)}</strong><br>
    Balance due: ${money(i.total - i.paid)}</p>
    <p style="margin-top:50px">Authorised signature: ______________________</p>
    <p>Thank you for your business.</p>`;

  const title = document.title;
  document.title = `${number} ${i.customer}`; // suggested PDF file name
  addEventListener('afterprint', () => document.title = title, { once: true });
  window.print();
});