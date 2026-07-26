let BOOK_STATE = { doctor: null, service: null, date: null, time: null, services: [], doctors: [] };

function todayISO() {
  const d = new Date();
  return d.toISOString().slice(0, 10);
}

function updateSummary() {
  const lang = window.i18n.lang;
  document.getElementById('sumDoctor').textContent = BOOK_STATE.doctor ? BOOK_STATE.doctor.name : '—';
  document.getElementById('sumService').textContent = BOOK_STATE.service
    ? (lang === 'bn' ? BOOK_STATE.service.name_bn : BOOK_STATE.service.name_en) : '—';
  document.getElementById('sumDate').textContent = BOOK_STATE.date ? fmtDate(BOOK_STATE.date, lang) : '—';
  document.getElementById('sumTime').textContent = BOOK_STATE.time || '—';
}

function renderDoctorList() {
  const wrap = document.getElementById('doctorList');
  wrap.innerHTML = BOOK_STATE.doctors.map((d) => `
    <div class="doctor-select-card ${BOOK_STATE.doctor && BOOK_STATE.doctor.id === d.id ? 'active' : ''}" data-id="${d.id}">
      <div class="doctor-select-photo">${d.photo_path ? `<img src="${d.photo_path}" alt="${d.name}">` : d.name.replace('Dr.', '').trim().charAt(0)}</div>
      <div>
        <div class="name">${d.name}</div>
        <div class="sub">${window.i18n.lang === 'bn' ? d.specialty_bn : d.specialty_en}</div>
      </div>
    </div>`).join('');
  wrap.querySelectorAll('.doctor-select-card').forEach((el) => {
    el.addEventListener('click', () => {
      BOOK_STATE.doctor = BOOK_STATE.doctors.find((d) => d.id == el.dataset.id);
      renderDoctorList();
      updateSummary();
      loadSlots();
    });
  });
}

function renderServiceList() {
  const lang = window.i18n.lang;
  const wrap = document.getElementById('serviceList');
  wrap.innerHTML = BOOK_STATE.services.map((s) => `
    <div class="select-item ${BOOK_STATE.service && BOOK_STATE.service.id === s.id ? 'active' : ''}" data-id="${s.id}">
      <div>
        <div class="name">${lang === 'bn' ? s.name_bn : s.name_en}</div>
        <div class="sub">${s.duration_minutes} min</div>
      </div>
    </div>`).join('');
  wrap.querySelectorAll('.select-item').forEach((el) => {
    el.addEventListener('click', () => {
      BOOK_STATE.service = BOOK_STATE.services.find((s) => s.id == el.dataset.id);
      renderServiceList();
      updateSummary();
    });
  });
}

async function loadSlots() {
  const grid = document.getElementById('slotGrid');
  BOOK_STATE.time = null;
  updateSummary();
  if (!BOOK_STATE.doctor || !BOOK_STATE.date) { grid.innerHTML = ''; return; }
  grid.innerHTML = `<p style="color:var(--muted); grid-column:1/-1;" data-i18n="common.loading">Loading...</p>`;
  window.i18n.applyToDom();
  try {
    const { slots } = await api.get(`/api/appointments/slots?doctor_id=${BOOK_STATE.doctor.id}&date=${BOOK_STATE.date}`);
    if (!slots.length) {
      grid.innerHTML = `<p style="color:var(--muted); grid-column:1/-1;" data-i18n="book.noslots">No slots left for this date. Try another date.</p>`;
      window.i18n.applyToDom();
      return;
    }
    grid.innerHTML = slots.map((s) => `<div class="slot" data-slot="${s}">${s}</div>`).join('');
    grid.querySelectorAll('.slot').forEach((el) => {
      el.addEventListener('click', () => {
        grid.querySelectorAll('.slot').forEach((s) => s.classList.remove('active'));
        el.classList.add('active');
        BOOK_STATE.time = el.dataset.slot;
        updateSummary();
      });
    });
  } catch (e) {
    grid.innerHTML = `<p style="color:var(--muted); grid-column:1/-1;">${e.message}</p>`;
  }
}

async function initBooking() {
  const loggedIn = auth.isLoggedIn();
  const isDoctor = auth.isDoctor();
  if (!loggedIn || isDoctor) {
    document.getElementById('bookingArea').style.display = 'none';
    document.getElementById('loginNotice').style.display = 'block';
    document.getElementById('loginNoticeLink').href = `/login.html?next=/book.html`;
    return;
  }

  const dateInput = document.getElementById('dateInput');
  dateInput.min = todayISO();
  dateInput.value = todayISO();
  BOOK_STATE.date = dateInput.value;

  try {
    const [{ doctors }, { services }] = await Promise.all([api.get('/api/doctors'), api.get('/api/services')]);
    BOOK_STATE.doctors = doctors;
    BOOK_STATE.services = services;
    const params = new URLSearchParams(window.location.search);
    const preselectDoctor = params.get('doctor');
    BOOK_STATE.doctor = (preselectDoctor && doctors.find((d) => String(d.id) === preselectDoctor)) || doctors[0];
    const preselectService = params.get('service');
    BOOK_STATE.service = (preselectService && services.find((s) => String(s.id) === preselectService)) || services[0];
    renderDoctorList();
    renderServiceList();
    updateSummary();
    await loadSlots();
  } catch (e) {
    showToast(e.message);
  }

  dateInput.addEventListener('change', () => {
    BOOK_STATE.date = dateInput.value;
    loadSlots();
    updateSummary();
  });

  document.getElementById('confirmBtn').addEventListener('click', async () => {
    const errBox = document.getElementById('bookError');
    errBox.classList.remove('show');
    if (!BOOK_STATE.service || !BOOK_STATE.date || !BOOK_STATE.time) {
      errBox.textContent = window.i18n.t('common.required');
      errBox.classList.add('show');
      return;
    }
    const btn = document.getElementById('confirmBtn');
    btn.disabled = true;
    try {
      await api.post('/api/appointments', {
        doctor_id: BOOK_STATE.doctor.id,
        service_id: BOOK_STATE.service.id,
        appt_date: BOOK_STATE.date,
        appt_time: BOOK_STATE.time,
        patient_note: document.getElementById('noteInput').value.trim()
      });
      document.getElementById('bookingArea').style.display = 'none';
      document.getElementById('successCard').style.display = 'block';
      window.i18n.applyToDom();
    } catch (e) {
      errBox.textContent = e.message;
      errBox.classList.add('show');
      btn.disabled = false;
      if (e.status === 409) loadSlots();
    }
  });
}

document.addEventListener('i18n:ready', initBooking);
document.addEventListener('i18n:changed', () => { renderDoctorList(); renderServiceList(); updateSummary(); });
