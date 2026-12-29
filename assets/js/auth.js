const form = document.getElementById('auth-form');
const message = document.getElementById('message');
const mode = document.body.dataset.mode;
const client = window.supabase && SUPABASE_URL && SUPABASE_KEY
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const pageUrl = name => new URL(name, location.href).href;

if (!client) message.textContent = 'Accounts are not connected yet, or you are offline.';

const logout = document.getElementById('logout');
if (client && logout) {
  client.auth.getSession().then(({ data }) => {
    if (!data.session) return;
    logout.hidden = false;
    message.textContent = 'Logged in as ' + data.session.user.email;
  });
  logout.addEventListener('click', async () => {
    await client.auth.signOut();
    location.reload();
  });
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!client) return;
  const { email, password, business } = Object.fromEntries(new FormData(form));
  message.textContent = 'Please wait…';
  const actions = {
    login: () => client.auth.signInWithPassword({ email, password }),
    register: () => client.auth.signUp({ email, password, options: { data: { business }, emailRedirectTo: pageUrl('login.html') } }),
    'forgot-password': () => client.auth.resetPasswordForEmail(email, { redirectTo: pageUrl('reset-password.html') }),
    'reset-password': () => client.auth.updateUser({ password })
  };
  const { error } = await actions[mode]();
  if (error) return message.textContent = error.message;
  if (mode === 'login') return location.href = 'dashboard.html';
  message.textContent = {
    register: 'Check your email to confirm your account.',
    'forgot-password': 'If that email has an account, a reset link is on its way.',
    'reset-password': 'Password saved. You can now log in.'
  }[mode];
});
