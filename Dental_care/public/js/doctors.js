let ALL_DOCTORS = [];

function doctorPhotoHtml(d, size) {
  const initial = d.name.replace('Dr.', '').trim().charAt(0);
  if (d.photo_path) return `<img src="${d.photo_path}" alt="${d.name}" style="width:100%; height:100%; object-fit:cover;">`;
  return initial;
}

function doctorCardHtml(d, lang) {
  const specialty = lang === 'bn' ? d.specialty_bn : d.specialty_en;
  const bio = lang === 'bn' ? d.bio_bn : d.bio_en;
  const ratingHtml = d.avg_rating
    ? `<span class="rating-pill">★ ${d.avg_rating} <span style="font-weight:500;">(${d.review_count} <span data-i18n="doctors.reviews">reviews</span>)</span></span>`
    : '';
  return `
  <div class="doctor-card">
    <div class="doctor-photo">${doctorPhotoHtml(d)}</div>
    <div>
      <h2 style="margin-bottom:2px;">${d.name}</h2>
      <p style="color:var(--accent); font-weight:600; margin-bottom:8px;">${specialty}</p>
      ${ratingHtml}
      <p style="margin-top:14px;">${bio}</p>
      <div class="doctor-meta">
        <div><b data-i18n="doctors.experience">years of experience</b>${d.experience_years} <span data-i18n="doctors.experience">years of experience</span></div>
        <div><b data-i18n="doctors.qualifications">Qualifications</b>${d.qualifications}</div>
        <div><b data-i18n="doctors.chamber">Chamber Hours</b>${d.chamber_days}, ${d.chamber_time}</div>
      </div>
      <a href="/book.html?doctor=${d.id}" class="btn btn-primary" data-i18n="doctors.book">Book an Appointment</a>
    </div>
  </div>`;
}

async function renderDoctor() {
  const wrap = document.getElementById('doctorWrap');
  if (!wrap) return;
  try {
    const { doctors } = await api.get('/api/doctors');
    ALL_DOCTORS = doctors;
    if (!doctors.length) { wrap.innerHTML = `<p class="empty-state">—</p>`; return; }
    wrap.innerHTML = doctors.map((d) => doctorCardHtml(d, window.i18n.lang)).join('<div style="height:24px;"></div>');

    const allReviews = (await Promise.all(doctors.map((d) => api.get(`/api/reviews?doctor_id=${d.id}`))))
      .flatMap((r) => r.reviews);
    const grid = document.getElementById('doctorReviewGrid');
    if (grid) grid.innerHTML = allReviews.length ? allReviews.map(reviewCardHtml).join('') : `<p class="empty-state">—</p>`;
  } catch (e) {
    wrap.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
  window.i18n.applyToDom();
}

document.addEventListener('i18n:ready', renderDoctor);
document.addEventListener('i18n:changed', renderDoctor);
