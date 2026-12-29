const form = document.getElementById('form');
const message = document.getElementById('message');
let logo = settings.logo || '';
form.querySelectorAll('[data-setting]').forEach(field => {
  if (settings[field.name] !== undefined) field.value = settings[field.name];
});

document.getElementById('logo').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 200000) {
    e.target.value = '';
    return message.textContent = 'Choose an image under 200 KB.';
  }
  const reader = new FileReader();
  reader.onload = () => { logo = reader.result; message.textContent = 'Logo ready. Select Save settings.'; };
  reader.readAsDataURL(file);
});
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!db || !navigator.onLine) return message.textContent = 'Connect to the internet to save.';
  const d = Object.fromEntries(new FormData(form));
  const { data } = await db.auth.getSession();
  const { error } = await db.from('profiles').upsert({
    user_id: data.session.user.id, business_name: d.name, email: d.email, phone: d.phone,
    address: d.address, currency: d.currency, tax_rate: Number(d.tax) || 0, logo
  });
  if (error) return message.textContent = error.message;
  await sync();
  message.textContent = 'Settings saved.';
});
if (db) {
  db.auth.getSession().then(({ data }) => {
    if (!data.session) return;
    const user = data.session.user;
    document.getElementById('account-email').textContent = user.email;
    document.getElementById('account-date').textContent = new Date(user.created_at).toLocaleDateString('en-GB');
  });
}

document.getElementById('logout').addEventListener('click', async () => {
  if (!db) return;
  await db.auth.signOut();
  Object.keys(localStorage).filter(k => k.startsWith('ik_')).forEach(k => localStorage.removeItem(k));
  location.href = 'login.html';
});
