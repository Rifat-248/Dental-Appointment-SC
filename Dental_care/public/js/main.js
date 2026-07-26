const SVC_ICONS = {
  checkup: '<path d="M9 12l2 2 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.6"/>',
  filling: '<path d="M12 3c-4 0-7 2.5-7 6 0 4 3 6 3 9 0 1.5 2 1.5 2 0 0-2 1-2 2-2s2 0 2 2c0 1.5 2 1.5 2 0 0-3 3-5 3-9 0-3.5-3-6-7-6z" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  rootcanal: '<path d="M12 2v20M8 6l4-4 4 4M6 12h12M8 18l4 4 4-4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  extraction: '<path d="M12 3c-4 0-7 2.5-7 6 0 4 3 6 3 9 0 1.5 2 1.5 2 0 0-2 1-2 2-2s2 0 2 2c0 1.5 2 1.5 2 0 0-3 3-5 3-9 0-3.5-3-6-7-6z" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M4 4l16 16" stroke="currentColor" stroke-width="1.6"/>',
  crown: '<path d="M4 8l4 3 4-6 4 6 4-3-2 10H6L4 8z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"/>',
  whitening: '<path d="M12 2v3M5 5l2 2M19 5l-2 2M4 13h3M17 13h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M9 13c-3 0-4 4-4 6 0 3 3 5 7 5s7-2 7-5c0-2-1-6-4-6" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  braces: '<path d="M4 9h16M4 9l1 8h14l1-8M8 9v3M12 9v3M16 9v3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  implant: '<path d="M12 2l5 3v4l-5 3-5-3V5l5-3z" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M12 12v10M9 22h6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  gum: '<path d="M4 17c2-6 4-9 8-9s6 3 8 9" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M4 17h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  kids: '<circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="1.6"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  denture: '<path d="M4 10c0-3 4-5 8-5s8 2 8 5-4 3-8 3-8 0-8-3z" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M4 14c0 3 4 5 8 5s8-2 8-5" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  emergency: '<path d="M12 2L2 21h20L12 2z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" fill="none"/><path d="M12 9v5M12 17h.01" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  tooth: '<path d="M12 3c-4 0-7 2.5-7 6 0 4 3 6 3 9 0 1.5 2 1.5 2 0 0-2 1-2 2-2s2 0 2 2c0 1.5 2 1.5 2 0 0-3 3-5 3-9 0-3.5-3-6-7-6z" stroke="currentColor" stroke-width="1.6" fill="none"/>'
};

function svcIcon(name) {
  return `<svg viewBox="0 0 24 24" fill="none">${SVC_ICONS[name] || SVC_ICONS.tooth}</svg>`;
}

function serviceCardHtml(s, lang) {
  const name = lang === 'bn' ? s.name_bn : s.name_en;
  const short = lang === 'bn' ? s.short_bn : s.short_en;
  const treats = lang === 'bn' ? s.treats_bn : s.treats_en;
  return `
  <div class="svc-card">
    <div class="svc-icon">${svcIcon(s.icon)}</div>
    <h3>${name}</h3>
    <p class="svc-short">${short}</p>
    <div class="svc-treats"><b data-i18n="services.card.treats">Helps with</b>${treats}</div>
    <div class="svc-foot">
      <div class="svc-price-box">
        <div>
          <span class="price-label" data-i18n="services.card.price">Price</span>
          <span class="svc-price">৳${s.price}</span>
        </div>
        <span class="svc-duration">${s.duration_minutes} <span data-i18n="services.card.duration">min</span></span>
      </div>
      <a href="/book.html?service=${s.id}" class="btn btn-primary btn-sm btn-block" data-i18n="services.card.book">Book This</a>
    </div>
  </div>`;
}

function reviewCardHtml(r) {
  const stars = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
  return `
  <div class="review-card">
    <div class="review-stars">${stars}</div>
    <p>"${r.comment}"</p>
    <div class="review-name">— ${r.patient_name}</div>
  </div>`;
}

function galleryCardHtml(item, lang) {
  const caption = lang === 'bn' ? item.caption_bn : item.caption_en;
  const detail = lang === 'bn' ? item.detail_bn : item.detail_en;
  const img = item.image_path
    ? `<img class="gallery-img" src="${item.image_path}" alt="${caption}">`
    : `<div class="gallery-img-placeholder">${caption || 'Smile Arch Dental'}</div>`;
  return `
  <div class="gallery-card">
    ${img}
    <div class="gallery-body">
      <h4>${caption}</h4>
      ${detail ? `<p>${detail}</p>` : ''}
    </div>
  </div>`;
}

async function renderHomeGallery() {
  const grid = document.getElementById('galleryGrid');
  if (!grid) return;
  try {
    const { gallery } = await api.get('/api/gallery');
    const section = document.getElementById('gallerySection');
    if (!gallery.length) { if (section) section.style.display = 'none'; return; }
    if (section) section.style.display = '';
    grid.innerHTML = gallery.map((g) => galleryCardHtml(g, window.i18n.lang)).join('');
  } catch (e) { /* ignore on homepage */ }
}

async function renderHomeDynamic() {
  const lang = window.i18n.lang;
  try {
    const { services } = await api.get('/api/services');
    document.getElementById('serviceGrid').innerHTML = services.slice(0, 6).map((s) => serviceCardHtml(s, lang)).join('');
  } catch (e) { /* ignore */ }
  try {
    const { reviews } = await api.get('/api/reviews');
    const grid = document.getElementById('reviewGrid');
    if (grid) {
      grid.innerHTML = reviews.length
        ? reviews.slice(0, 3).map(reviewCardHtml).join('')
        : `<p class="empty-state">—</p>`;
    }
  } catch (e) { /* ignore */ }
  window.i18n.applyToDom();
}

document.addEventListener('i18n:ready', () => { renderHomeDynamic(); renderHomeGallery(); });
document.addEventListener('i18n:changed', () => { renderHomeDynamic(); renderHomeGallery(); });
