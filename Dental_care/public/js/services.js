async function renderAllServices() {
  const grid = document.getElementById('allServiceGrid');
  if (!grid) return;
  try {
    const { services } = await api.get('/api/services');
    grid.innerHTML = services.map((s) => serviceCardHtml(s, window.i18n.lang)).join('');
  } catch (e) {
    grid.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
  window.i18n.applyToDom();
}

document.addEventListener('i18n:ready', renderAllServices);
document.addEventListener('i18n:changed', renderAllServices);
