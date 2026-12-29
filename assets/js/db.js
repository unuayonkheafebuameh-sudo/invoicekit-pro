const db = window.supabase && SUPABASE_URL && SUPABASE_KEY
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

async function fetchRows(table, columns = '*', order, ascending = true) {
  let query = db.from(table).select(columns);
  if (order) query = query.order(order, { ascending });
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

// Copy the account's records into this browser. Returns true if they changed.
async function sync() {
  const [customers, products, expenses, rows, profiles] = await Promise.all([
    fetchRows('customers', '*', 'name'),
    fetchRows('products', '*', 'name'),
    fetchRows('expenses', '*', 'date', false),
    fetchRows('invoices', '*, invoice_items(*), payments(*)', 'number'),
    fetchRows('profiles')
  ]);
  const invoices = rows.map(r => ({
    id: r.id, number: r.number, customer: r.customer_name, date: r.date, due: r.due,
    status: r.status, tax: r.tax_rate, total: r.total,
    lines: r.invoice_items, payments: r.payments,
    paid: r.payments.reduce((sum, p) => sum + p.amount, 0)
  }));
  const p = profiles[0];
  const settings = p ? { name: p.business_name, email: p.email, phone: p.phone, address: p.address,
    currency: p.currency, tax: p.tax_rate, logo: p.logo } : {};

  const all = { customers, products, expenses, invoices, settings };
  Object.entries(all).forEach(([key, value]) => localStorage.setItem('ik_' + key, JSON.stringify(value)));
  const signature = JSON.stringify(all);
  const changed = signature !== localStorage.getItem('ik_sig');
  localStorage.setItem('ik_sig', signature);
  return changed;
}

addEventListener('DOMContentLoaded', async () => {
  if (!db) return;
  const { data } = await db.auth.getSession();
  if (!data.session) return location.replace('login.html');
  // Never show one account's saved copy to another
  if (localStorage.getItem('ik_user') !== data.session.user.id) {
    Object.keys(localStorage).filter(k => k.startsWith('ik_')).forEach(k => localStorage.removeItem(k));
    localStorage.setItem('ik_user', data.session.user.id);
  }
  try {
    if (await sync()) location.reload();
  } catch (error) {
    console.error(error.message);
  }
});