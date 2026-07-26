function redirectAfterAuth(user) {
  const params = new URLSearchParams(window.location.search);
  const next = params.get('next');
  if (next) { window.location.href = next; return; }
  window.location.href = user.role === 'doctor' ? '/admin/index.html' : '/dashboard.html';
}

function showFormError(msg) {
  const banner = document.getElementById('errorBanner');
  banner.textContent = msg;
  banner.classList.add('show');
}

if (sessionStorage.getItem('sessionChanged')) {
  sessionStorage.removeItem('sessionChanged');
  document.addEventListener('i18n:ready', () => {
    showFormError(window.i18n.t('auth.sessionchanged'));
  });
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submitBtn');
    btn.disabled = true;
    try {
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const { token, user } = await api.post('/api/auth/login', { email, password });
      auth.setSession(token, user);
      redirectAfterAuth(user);
    } catch (err) {
      showFormError(err.message);
      btn.disabled = false;
    }
  });
}

const registerForm = document.getElementById('registerForm');
if (registerForm) {
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('submitBtn');
    btn.disabled = true;
    try {
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const password = document.getElementById('password').value;
      const { token, user } = await api.post('/api/auth/register', { name, email, phone, password });
      auth.setSession(token, user);
      redirectAfterAuth(user);
    } catch (err) {
      showFormError(err.message);
      btn.disabled = false;
    }
  });
}
