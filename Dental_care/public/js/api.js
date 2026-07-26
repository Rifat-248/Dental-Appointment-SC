(function () {
  async function request(method, url, body) {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    let data = {};
    try { data = await res.json(); } catch (e) { /* no body */ }
    if ((res.status === 401 || res.status === 403) && token) {
      // Same-browser tabs share localStorage — if the user logged in as a
      // different role in another tab, this tab's token no longer matches
      // what the page expects. Force a clean re-login instead of quietly
      // showing wrong/empty data.
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.setItem('sessionChanged', '1');
      window.location.href = `/login.html?next=${encodeURIComponent(window.location.pathname)}`;
      return new Promise(() => {}); // halt further handling; navigation is in flight
    }
    if (!res.ok) {
      const err = new Error(data.error || 'Something went wrong. Please try again.');
      err.status = res.status;
      throw err;
    }
    return data;
  }

  window.api = {
    get: (url) => request('GET', url),
    post: (url, body) => request('POST', url, body),
    put: (url, body) => request('PUT', url, body),
    del: (url) => request('DELETE', url),
    upload: async (url, formData) => {
      const token = localStorage.getItem('token');
      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(url, { method: 'POST', headers, body: formData });
      let data = {};
      try { data = await res.json(); } catch (e) { /* no body */ }
      if (!res.ok) {
        const err = new Error(data.error || 'Upload failed.');
        err.status = res.status;
        throw err;
      }
      return data;
    }
  };

  window.auth = {
    getToken: () => localStorage.getItem('token'),
    getUser: () => {
      try { return JSON.parse(localStorage.getItem('user')); } catch (e) { return null; }
    },
    isLoggedIn: () => !!localStorage.getItem('token'),
    isDoctor: () => (window.auth.getUser() || {}).role === 'doctor',
    setSession: (token, user) => {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    },
    logout: () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/index.html';
    }
  };

  window.showToast = function (message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  };

  window.fmtDate = function (isoDate, lang) {
    const d = new Date(isoDate + 'T00:00:00');
    return d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  };
})();
