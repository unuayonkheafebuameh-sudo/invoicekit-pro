// All data access lives here, so Supabase can replace it later.
// Money is stored in kobo (100 kobo = 1 naira).
const Store = {
  get(name) {
    try {
      return JSON.parse(localStorage.getItem('ik_' + name)) || [];
    } catch {
      return [];
    }
  },
  set(name, items) {
    localStorage.setItem('ik_' + name, JSON.stringify(items));
  },
  clear() {
    ['invoices', 'expenses', 'customers', 'products'].forEach(n => localStorage.removeItem('ik_' + n));
  }
};
