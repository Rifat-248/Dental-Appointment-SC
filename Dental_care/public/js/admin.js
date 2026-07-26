let ADMIN_STATE = { statusFilter: 'all', services: [] };

const ADMIN_TAB_LOADERS = {
  appointments: () => loadAdminAppointments(),
  patients: () => loadAdminPatients(),
  services: () => loadAdminServices(),
  doctors: () => loadAdminDoctors(),
  gallery: () => loadAdminGallery(),
  reviews: () => loadAdminReviews(),
  profile: () => loadAdminProfile()
};

function setupAdminTabs() {
  document.querySelectorAll('.dash-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.dash-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.dash-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
      const loader = ADMIN_TAB_LOADERS[tab.dataset.tab];
      if (loader) loader();
    });
  });
}

/* ---------------- Appointments ---------------- */
function renderStatusFilters() {
  const statuses = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];
  const wrap = document.getElementById('statusFilters');
  wrap.innerHTML = statuses.map((s) => `
    <button class="btn btn-sm ${ADMIN_STATE.statusFilter === s ? 'btn-primary' : 'btn-ghost'}" data-status="${s}">
      ${s === 'all' ? window.i18n.t('admin.filter.all') : window.i18n.t('dash.status.' + s)}
    </button>`).join('') + `<button class="btn btn-sm btn-outline" id="refreshApptBtn" style="margin-left:auto;" data-i18n="admin.refresh">Refresh</button>`;
  wrap.querySelectorAll('button[data-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ADMIN_STATE.statusFilter = btn.dataset.status;
      renderStatusFilters();
      loadAdminAppointments();
    });
  });
  document.getElementById('refreshApptBtn').addEventListener('click', loadAdminAppointments);
}

function adminApptActions(a) {
  const buttons = [];
  if (a.status === 'pending') buttons.push(`<button class="btn btn-sm btn-primary act" data-action="confirmed" data-i18n="admin.appt.confirm">Confirm</button>`);
  if (a.status === 'confirmed') buttons.push(`<button class="btn btn-sm btn-primary act" data-action="completed" data-i18n="admin.appt.complete">Mark Completed</button>`);
  if (['pending', 'confirmed'].includes(a.status)) buttons.push(`<button class="btn btn-sm btn-danger act" data-action="cancelled" data-i18n="admin.appt.cancel">Cancel</button>`);
  if (['confirmed', 'completed'].includes(a.status)) buttons.push(`<button class="btn btn-sm btn-outline remind-btn" data-i18n="admin.appt.remind">Send Reminder</button>`);
  buttons.push(`<button class="btn btn-sm btn-danger delete-btn" data-i18n="admin.appt.delete">Delete</button>`);
  return buttons.join('');
}

async function loadAdminAppointments() {
  const lang = window.i18n.lang;
  const list = document.getElementById('apptList');
  const q = ADMIN_STATE.statusFilter !== 'all' ? `?status=${ADMIN_STATE.statusFilter}` : '';
  try {
    const { appointments } = await api.get(`/api/appointments${q}`);
    list.innerHTML = appointments.length ? appointments.map((a) => {
      const row = apptRowHtml(a, lang, false);
      return row.replace('<div class="appt-actions">', `<div class="appt-actions" data-id="${a.id}">${adminApptActions(a)}`);
    }).join('') : `<p class="empty-state" data-i18n="dash.empty.upcoming">No appointments yet.</p>`;

    list.querySelectorAll('.act').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('.appt-actions').dataset.id;
        btn.disabled = true;
        try {
          await api.put(`/api/appointments/${id}/status`, { status: btn.dataset.action });
          showToast('Updated.');
          loadAdminAppointments();
        } catch (e) {
          showToast(e.message);
          btn.disabled = false;
        }
      });
    });
    list.querySelectorAll('.remind-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('.appt-actions').dataset.id;
        btn.disabled = true;
        try {
          await api.post(`/api/appointments/${id}/remind`);
          showToast(window.i18n.t('admin.appt.reminded'));
        } catch (e) {
          showToast(e.message);
        }
        btn.disabled = false;
      });
    });
    list.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('.appt-actions').dataset.id;
        if (!confirm(window.i18n.t('admin.appt.deleteconfirm'))) return;
        btn.disabled = true;
        try {
          await api.del(`/api/appointments/${id}`);
          showToast('Deleted.');
          loadAdminAppointments();
        } catch (e) {
          showToast(e.message);
          btn.disabled = false;
        }
      });
    });
    window.i18n.applyToDom();
  } catch (e) {
    list.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
}

/* ---------------- Patients ---------------- */
async function loadAdminPatients() {
  const tbody = document.getElementById('patientTableBody');
  try {
    const { patients } = await api.get('/api/patients');
    tbody.innerHTML = patients.length ? patients.map((p) => `
      <tr>
        <td>${p.name}</td><td>${p.email}</td><td>${p.phone || '—'}</td>
        <td><button class="btn btn-sm btn-outline view-patient" data-id="${p.id}" data-i18n="admin.patients.view">View Records</button></td>
      </tr>`).join('') : `<tr><td colspan="4" class="empty-state">—</td></tr>`;
    tbody.querySelectorAll('.view-patient').forEach((btn) => {
      btn.addEventListener('click', () => openPatientModal(btn.dataset.id));
    });
    window.i18n.applyToDom();
  } catch (e) {
    tbody.innerHTML = `<tr><td colspan="4" class="empty-state">${e.message}</td></tr>`;
  }
}

async function openPatientModal(id) {
  const modal = document.getElementById('patientModal');
  const body = document.getElementById('patientModalBody');
  body.innerHTML = `<p>${window.i18n.t('common.loading')}</p>`;
  modal.classList.add('open');
  try {
    const { patient, appointments, records } = await api.get(`/api/patients/${id}`);
    body.innerHTML = `
      <h2 style="font-size:20px;">${patient.name}</h2>
      <p style="color:var(--muted); font-size:14px;">${patient.email} &middot; ${patient.phone || '—'}</p>
      <h4 style="margin-top:22px;">${window.i18n.t('admin.tab.appointments')}</h4>
      ${appointments.map((a) => `<div class="summary-row"><span>${window.i18n.lang === 'bn' ? a.service_name_bn : a.service_name_en}</span><span>${a.appt_date} · ${statusBadge(a.status)}</span></div>`).join('') || '<p class="empty-state">—</p>'}
      <h4 style="margin-top:22px;">${window.i18n.t('dash.tab.records')}</h4>
      <div id="recordsList">
        ${records.map((r) => `<div class="review-card" style="margin-bottom:10px;">
          ${r.diagnosis ? `<p><b>Dx:</b> ${r.diagnosis}</p>` : ''}
          ${r.prescription ? `<p><b>Rx:</b> ${r.prescription}</p>` : ''}
          ${r.notes ? `<p><b>Notes:</b> ${r.notes}</p>` : ''}
        </div>`).join('') || '<p class="empty-state">—</p>'}
      </div>
      <h4 style="margin-top:22px;" data-i18n="admin.records.add">Add Medical Record</h4>
      <form id="recordForm">
        <div class="field"><label data-i18n="admin.records.diagnosis">Diagnosis</label><textarea id="rDiagnosis"></textarea></div>
        <div class="field"><label data-i18n="admin.records.prescription">Prescription</label><textarea id="rPrescription"></textarea></div>
        <div class="field"><label data-i18n="admin.records.notes">Notes</label><textarea id="rNotes"></textarea></div>
        <button type="submit" class="btn btn-primary btn-block" data-i18n="admin.records.save">Save Record</button>
      </form>
      <button class="btn btn-ghost btn-block" style="margin-top:10px;" id="closePatientModal" data-i18n="common.close">Close</button>
    `;
    document.getElementById('closePatientModal').addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('recordForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api.post(`/api/patients/${id}/records`, {
          diagnosis: document.getElementById('rDiagnosis').value.trim(),
          prescription: document.getElementById('rPrescription').value.trim(),
          notes: document.getElementById('rNotes').value.trim()
        });
        showToast('Record saved.');
        openPatientModal(id);
      } catch (err) { showToast(err.message); }
    });
    window.i18n.applyToDom();
  } catch (e) {
    body.innerHTML = `<p class="empty-state">${e.message}</p><button class="btn btn-ghost btn-block" id="closePatientModal2">Close</button>`;
    document.getElementById('closePatientModal2').addEventListener('click', () => modal.classList.remove('open'));
  }
}

/* ---------------- Services ---------------- */
function serviceAdminCardHtml(s, lang) {
  return `
  <div class="svc-card">
    <div class="svc-icon">${svcIcon(s.icon)}</div>
    <h3>${lang === 'bn' ? s.name_bn : s.name_en}</h3>
    <p class="svc-short">${lang === 'bn' ? s.short_bn : s.short_en}</p>
    <div class="svc-foot">
      <span class="svc-price">৳${s.price}</span>
      <div style="display:flex; gap:8px;">
        <button class="btn btn-sm btn-outline edit-svc" data-id="${s.id}" data-i18n="admin.services.edit">Edit</button>
        <button class="btn btn-sm btn-danger del-svc" data-id="${s.id}" data-i18n="admin.services.delete">Remove</button>
      </div>
    </div>
  </div>`;
}

async function loadAdminServices() {
  const grid = document.getElementById('serviceAdminGrid');
  try {
    const { services } = await api.get('/api/services');
    ADMIN_STATE.services = services;
    grid.innerHTML = services.map((s) => serviceAdminCardHtml(s, window.i18n.lang)).join('');
    grid.querySelectorAll('.edit-svc').forEach((btn) => btn.addEventListener('click', () => openServiceModal(btn.dataset.id)));
    grid.querySelectorAll('.del-svc').forEach((btn) => btn.addEventListener('click', async () => {
      if (!confirm('Remove this service?')) return;
      try { await api.del(`/api/services/${btn.dataset.id}`); loadAdminServices(); } catch (e) { showToast(e.message); }
    }));
    window.i18n.applyToDom();
  } catch (e) {
    grid.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
}

function serviceFormHtml(s) {
  const v = (k, d = '') => (s ? s[k] : d);
  return `
    <h2 style="font-size:20px;">${s ? window.i18n.t('admin.services.edit') : window.i18n.t('admin.services.add')}</h2>
    <form id="serviceForm">
      <div class="field"><label>Name (EN)</label><input id="fNameEn" value="${v('name_en')}" required></div>
      <div class="field"><label>Name (BN)</label><input id="fNameBn" value="${v('name_bn')}" required></div>
      <div class="field"><label>Short description (EN)</label><input id="fShortEn" value="${v('short_en')}" required></div>
      <div class="field"><label>Short description (BN)</label><input id="fShortBn" value="${v('short_bn')}" required></div>
      <div class="field"><label>Full detail (EN)</label><textarea id="fDetailEn" required>${v('detail_en')}</textarea></div>
      <div class="field"><label>Full detail (BN)</label><textarea id="fDetailBn" required>${v('detail_bn')}</textarea></div>
      <div class="field"><label>Helps with / treats (EN)</label><input id="fTreatsEn" value="${v('treats_en')}" required></div>
      <div class="field"><label>Helps with / treats (BN)</label><input id="fTreatsBn" value="${v('treats_bn')}" required></div>
      <div style="display:flex; gap:12px;">
        <div class="field" style="flex:1;"><label>Price (BDT)</label><input type="number" id="fPrice" value="${v('price', 1000)}" required></div>
        <div class="field" style="flex:1;"><label>Duration (min)</label><input type="number" id="fDuration" value="${v('duration_minutes', 30)}" required></div>
      </div>
      <button type="submit" class="btn btn-primary btn-block" data-i18n="common.save">Save</button>
    </form>
    <button class="btn btn-ghost btn-block" style="margin-top:10px;" id="closeServiceModal" data-i18n="common.close">Close</button>
  `;
}

function openServiceModal(id) {
  const modal = document.getElementById('serviceModal');
  const body = document.getElementById('serviceModalBody');
  const s = id ? ADMIN_STATE.services.find((x) => String(x.id) === String(id)) : null;
  body.innerHTML = serviceFormHtml(s);
  modal.classList.add('open');
  document.getElementById('closeServiceModal').addEventListener('click', () => modal.classList.remove('open'));
  document.getElementById('serviceForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name_en: document.getElementById('fNameEn').value.trim(),
      name_bn: document.getElementById('fNameBn').value.trim(),
      short_en: document.getElementById('fShortEn').value.trim(),
      short_bn: document.getElementById('fShortBn').value.trim(),
      detail_en: document.getElementById('fDetailEn').value.trim(),
      detail_bn: document.getElementById('fDetailBn').value.trim(),
      treats_en: document.getElementById('fTreatsEn').value.trim(),
      treats_bn: document.getElementById('fTreatsBn').value.trim(),
      price: Number(document.getElementById('fPrice').value),
      duration_minutes: Number(document.getElementById('fDuration').value),
      icon: s ? s.icon : 'tooth',
      active: 1
    };
    try {
      if (s) await api.put(`/api/services/${s.id}`, payload);
      else await api.post('/api/services', payload);
      modal.classList.remove('open');
      loadAdminServices();
      showToast('Saved.');
    } catch (err) { showToast(err.message); }
  });
  window.i18n.applyToDom();
}

/* ---------------- Doctors (multi-doctor support) ---------------- */
function doctorAdminCardHtml(d, lang) {
  const initial = d.name.replace('Dr.', '').trim().charAt(0);
  const photo = d.photo_path ? `<img src="${d.photo_path}" alt="${d.name}" style="width:100%; height:100%; object-fit:cover; border-radius:12px;">` : initial;
  return `
  <div class="svc-card">
    <div class="svc-icon" style="width:60px; height:60px; border-radius:12px; overflow:hidden;">${photo}</div>
    <h3>${d.name}</h3>
    <p class="svc-short">${lang === 'bn' ? d.specialty_bn : d.specialty_en}</p>
    <p style="font-size:13px; color:var(--muted);">${d.experience_years} yrs &middot; ${d.qualifications}</p>
  </div>`;
}

async function loadAdminDoctors() {
  const grid = document.getElementById('doctorAdminGrid');
  try {
    const { doctors } = await api.get('/api/doctors');
    grid.innerHTML = doctors.map((d) => doctorAdminCardHtml(d, window.i18n.lang)).join('');
  } catch (e) {
    grid.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
}

function doctorFormHtml() {
  return `
    <h2 style="font-size:20px;" data-i18n="admin.doctors.add">Add a Doctor</h2>
    <form id="doctorForm">
      <div class="field"><label data-i18n="auth.name">Full name</label><input id="dName" required></div>
      <div class="field"><label data-i18n="auth.email">Email address</label><input type="email" id="dEmail" required></div>
      <div class="field"><label data-i18n="auth.phone">Phone number</label><input id="dPhone"></div>
      <div class="field"><label data-i18n="auth.password">Password</label><input type="password" id="dPassword" minlength="6" required></div>
      <div class="field"><label>Specialty (EN)</label><input id="dSpecEn" value="General Dentistry"></div>
      <div class="field"><label>Specialty (BN)</label><input id="dSpecBn" value="জেনারেল ডেন্টিস্ট্রি"></div>
      <div class="field"><label>Bio (EN)</label><textarea id="dBioEn"></textarea></div>
      <div class="field"><label>Bio (BN)</label><textarea id="dBioBn"></textarea></div>
      <div style="display:flex; gap:12px;">
        <div class="field" style="flex:1;"><label>Experience (years)</label><input type="number" id="dExp" value="0"></div>
        <div class="field" style="flex:2;"><label>Qualifications</label><input id="dQual" value="BDS"></div>
      </div>
      <button type="submit" class="btn btn-primary btn-block" data-i18n="common.save">Save</button>
    </form>
    <button class="btn btn-ghost btn-block" style="margin-top:10px;" id="closeDoctorModal" data-i18n="common.close">Close</button>
  `;
}

function openDoctorModal() {
  const modal = document.getElementById('doctorModal');
  const body = document.getElementById('doctorModalBody');
  body.innerHTML = doctorFormHtml();
  modal.classList.add('open');
  window.i18n.applyToDom();
  document.getElementById('closeDoctorModal').addEventListener('click', () => modal.classList.remove('open'));
  document.getElementById('doctorForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/doctors/register', {
        name: document.getElementById('dName').value.trim(),
        email: document.getElementById('dEmail').value.trim(),
        phone: document.getElementById('dPhone').value.trim(),
        password: document.getElementById('dPassword').value,
        specialty_en: document.getElementById('dSpecEn').value,
        specialty_bn: document.getElementById('dSpecBn').value,
        bio_en: document.getElementById('dBioEn').value,
        bio_bn: document.getElementById('dBioBn').value,
        experience_years: Number(document.getElementById('dExp').value) || 0,
        qualifications: document.getElementById('dQual').value
      });
      modal.classList.remove('open');
      loadAdminDoctors();
      showToast('Doctor added.');
    } catch (err) { showToast(err.message); }
  });
}

/* ---------------- Gallery ---------------- */
async function loadAdminGallery() {
  const grid = document.getElementById('galleryAdminGrid');
  try {
    const { gallery } = await api.get('/api/gallery');
    grid.innerHTML = gallery.length ? gallery.map((g) => `
      <div class="gallery-card" data-id="${g.id}">
        ${g.image_path ? `<img class="gallery-img" src="${g.image_path}" alt="${g.caption_en}">` : `<div class="gallery-img-placeholder">${g.caption_en}</div>`}
        <div class="gallery-body">
          <h4>${window.i18n.lang === 'bn' ? g.caption_bn : g.caption_en}</h4>
          <p>${window.i18n.lang === 'bn' ? g.detail_bn : g.detail_en}</p>
          <button class="btn btn-sm btn-danger del-gallery" style="margin-top:10px;" data-i18n="common.remove">Remove</button>
        </div>
      </div>`).join('') : `<p class="empty-state">—</p>`;
    grid.querySelectorAll('.del-gallery').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('.gallery-card').dataset.id;
        if (!confirm('Remove this photo?')) return;
        try { await api.del(`/api/gallery/${id}`); loadAdminGallery(); } catch (e) { showToast(e.message); }
      });
    });
    window.i18n.applyToDom();
  } catch (e) {
    grid.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
}

function galleryFormHtml() {
  return `
    <h2 style="font-size:20px;" data-i18n="admin.gallery.add">Add a Photo</h2>
    <form id="galleryForm">
      <div class="field"><label data-i18n="admin.gallery.image">Image</label><input type="file" id="gImage" accept="image/*" required></div>
      <div class="field"><label data-i18n="admin.gallery.caption_en">Caption (English)</label><input id="gCaptionEn" required></div>
      <div class="field"><label data-i18n="admin.gallery.caption_bn">Caption (Bangla)</label><input id="gCaptionBn" required></div>
      <div class="field"><label data-i18n="admin.gallery.detail_en">Detail (English)</label><textarea id="gDetailEn"></textarea></div>
      <div class="field"><label data-i18n="admin.gallery.detail_bn">Detail (Bangla)</label><textarea id="gDetailBn"></textarea></div>
      <button type="submit" class="btn btn-primary btn-block" id="gSubmitBtn" data-i18n="admin.gallery.upload">Upload</button>
    </form>
    <button class="btn btn-ghost btn-block" style="margin-top:10px;" id="closeGalleryModal" data-i18n="common.close">Close</button>
  `;
}

function openGalleryModal() {
  const modal = document.getElementById('galleryModal');
  const body = document.getElementById('galleryModalBody');
  body.innerHTML = galleryFormHtml();
  modal.classList.add('open');
  window.i18n.applyToDom();
  document.getElementById('closeGalleryModal').addEventListener('click', () => modal.classList.remove('open'));
  document.getElementById('galleryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fileInput = document.getElementById('gImage');
    if (!fileInput.files[0]) { showToast('Please choose an image.'); return; }
    const fd = new FormData();
    fd.append('image', fileInput.files[0]);
    fd.append('caption_en', document.getElementById('gCaptionEn').value.trim());
    fd.append('caption_bn', document.getElementById('gCaptionBn').value.trim());
    fd.append('detail_en', document.getElementById('gDetailEn').value.trim());
    fd.append('detail_bn', document.getElementById('gDetailBn').value.trim());
    const btn = document.getElementById('gSubmitBtn');
    btn.disabled = true;
    try {
      await api.upload('/api/gallery', fd);
      modal.classList.remove('open');
      loadAdminGallery();
      showToast('Uploaded.');
    } catch (err) {
      showToast(err.message);
      btn.disabled = false;
    }
  });
}

/* ---------------- Reviews ---------------- */
async function loadAdminReviews() {
  const list = document.getElementById('reviewAdminList');
  try {
    const { reviews } = await api.get('/api/reviews/pending');
    list.innerHTML = reviews.length ? reviews.map((r) => `
      <div class="review-card" style="margin-bottom:12px;" data-id="${r.id}">
        <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
        <p>"${r.comment}"</p>
        <div class="review-name">— ${r.patient_name}</div>
        <button class="btn btn-sm btn-primary approve-review" data-i18n="admin.reviews.approve">Publish Review</button>
      </div>`).join('') : `<p class="empty-state">—</p>`;
    list.querySelectorAll('.approve-review').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.closest('.review-card').dataset.id;
        try { await api.put(`/api/reviews/${id}/approve`); loadAdminReviews(); } catch (e) { showToast(e.message); }
      });
    });
    window.i18n.applyToDom();
  } catch (e) {
    list.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
}

/* ---------------- Profile ---------------- */
async function loadAdminProfile() {
  const form = document.getElementById('profileForm');
  try {
    const { doctors } = await api.get('/api/doctors');
    const user = auth.getUser();
    const d = doctors.find((x) => x.id === user.id) || doctors[0];
    form.innerHTML = `
      <div class="field">
        <label data-i18n="admin.profile.photo">Profile Photo</label>
        <div style="display:flex; align-items:center; gap:14px;">
          <div style="width:64px; height:64px; border-radius:12px; overflow:hidden; background:var(--surface-tint); flex:none;">
            ${d.photo_path ? `<img src="${d.photo_path}" style="width:100%; height:100%; object-fit:cover;">` : ''}
          </div>
          <input type="file" id="pPhoto" accept="image/*">
        </div>
      </div>
      <div class="field"><label>Specialty (EN)</label><input id="pSpecEn" value="${d.specialty_en}"></div>
      <div class="field"><label>Specialty (BN)</label><input id="pSpecBn" value="${d.specialty_bn}"></div>
      <div class="field"><label>Bio (EN)</label><textarea id="pBioEn">${d.bio_en}</textarea></div>
      <div class="field"><label>Bio (BN)</label><textarea id="pBioBn">${d.bio_bn}</textarea></div>
      <div style="display:flex; gap:12px;">
        <div class="field" style="flex:1;"><label>Experience (years)</label><input type="number" id="pExp" value="${d.experience_years}"></div>
        <div class="field" style="flex:2;"><label>Qualifications</label><input id="pQual" value="${d.qualifications}"></div>
      </div>
      <div style="display:flex; gap:12px;">
        <div class="field" style="flex:1;"><label>Chamber days</label><input id="pDays" value="${d.chamber_days}"></div>
        <div class="field" style="flex:1;"><label>Chamber time</label><input id="pTime" value="${d.chamber_time}"></div>
      </div>
      <button type="submit" class="btn btn-primary btn-block" data-i18n="common.save">Save</button>
    `;
    window.i18n.applyToDom();

    document.getElementById('pPhoto').addEventListener('change', async (e) => {
      if (!e.target.files[0]) return;
      const fd = new FormData();
      fd.append('photo', e.target.files[0]);
      try {
        await api.upload('/api/doctors/me/photo', fd);
        showToast('Photo updated.');
        loadAdminProfile();
      } catch (err) { showToast(err.message); }
    });

    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api.put('/api/doctors/me', {
          specialty_en: document.getElementById('pSpecEn').value,
          specialty_bn: document.getElementById('pSpecBn').value,
          bio_en: document.getElementById('pBioEn').value,
          bio_bn: document.getElementById('pBioBn').value,
          experience_years: Number(document.getElementById('pExp').value),
          qualifications: document.getElementById('pQual').value,
          chamber_days: document.getElementById('pDays').value,
          chamber_time: document.getElementById('pTime').value
        });
        showToast('Profile updated.');
      } catch (err) { showToast(err.message); }
    };
  } catch (e) {
    form.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
}

/* ---------------- Init ---------------- */
async function initAdmin() {
  if (!auth.isLoggedIn() || !auth.isDoctor()) { window.location.href = '/login.html?next=/admin/index.html'; return; }
  document.getElementById('adminWelcome').innerHTML = `${window.i18n.t('dash.welcome')}, <b>${auth.getUser().name}</b>`;
  setupAdminTabs();
  renderStatusFilters();
  document.getElementById('addServiceBtn').addEventListener('click', () => openServiceModal(null));
  document.getElementById('addDoctorBtn').addEventListener('click', () => openDoctorModal());
  document.getElementById('addGalleryBtn').addEventListener('click', () => openGalleryModal());
  [
    document.getElementById('patientModal'),
    document.getElementById('serviceModal'),
    document.getElementById('doctorModal'),
    document.getElementById('galleryModal')
  ].forEach((m) => {
    m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('open'); });
  });
  await Promise.all([
    loadAdminAppointments(),
    loadAdminPatients(),
    loadAdminServices(),
    loadAdminDoctors(),
    loadAdminGallery(),
    loadAdminReviews()
  ]);
  loadAdminProfile();
}

document.addEventListener('i18n:ready', initAdmin);
document.addEventListener('i18n:changed', () => {
  renderStatusFilters(); loadAdminAppointments(); loadAdminServices(); loadAdminDoctors(); loadAdminGallery(); loadAdminReviews();
});
