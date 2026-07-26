function statusBadge(status) {
  const key = `dash.status.${status}`;
  return `<span class="badge badge-${status}" data-i18n="${key}">${status}</span>`;
}

function apptRowHtml(a, lang, forPatient) {
  const d = new Date(a.appt_date + 'T00:00:00');
  const day = d.getDate();
  const month = d.toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-US', { month: 'short' });
  const serviceName = lang === 'bn' ? a.service.name_bn : a.service.name_en;
  const canCancel = forPatient && ['pending', 'confirmed'].includes(a.status);
  return `
  <div class="appt-row" data-id="${a.id}">
    <div class="appt-date-box"><div class="d">${day}</div><div class="m">${month}</div></div>
    <div>
      <div style="font-weight:700;">${serviceName}</div>
      <div style="color:var(--muted); font-size:13.5px;">${a.appt_time} &middot; ${forPatient ? a.doctor.name : (a.patient ? a.patient.name : '')}</div>
      <div style="margin-top:6px;">${statusBadge(a.status)}</div>
    </div>
    <div class="appt-actions">
      ${canCancel ? `<button class="btn btn-danger btn-sm cancel-btn" data-i18n="dash.cancel">Cancel</button>` : ''}
    </div>
  </div>`;
}

async function loadAppointments() {
  const { appointments } = await api.get('/api/appointments');
  const lang = window.i18n.lang;
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = appointments.filter((a) => ['pending', 'confirmed'].includes(a.status) && a.appt_date >= today);
  const history = appointments.filter((a) => !(['pending', 'confirmed'].includes(a.status) && a.appt_date >= today));

  const upPanel = document.getElementById('panel-upcoming');
  const histPanel = document.getElementById('panel-history');
  upPanel.innerHTML = upcoming.length ? upcoming.map((a) => apptRowHtml(a, lang, true)).join('') : `<p class="empty-state" data-i18n="dash.empty.upcoming">No upcoming appointments yet.</p>`;
  histPanel.innerHTML = history.length ? history.map((a) => apptRowHtml(a, lang, true)).join('') : `<p class="empty-state" data-i18n="dash.empty.history">No past appointments yet.</p>`;

  upPanel.querySelectorAll('.cancel-btn').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.closest('.appt-row').dataset.id;
      btn.disabled = true;
      try {
        await api.put(`/api/appointments/${id}/cancel`);
        showToast('Appointment cancelled.');
        loadAppointments();
      } catch (err) {
        showToast(err.message);
        btn.disabled = false;
      }
    });
  });
  window.i18n.applyToDom();
}

async function loadRecords() {
  const panel = document.getElementById('panel-records');
  try {
    const { records } = await api.get('/api/patients/me/records');
    panel.innerHTML = records.length ? records.map((r) => `
      <div class="review-card" style="margin-bottom:12px;">
        <div style="font-size:12.5px; color:var(--muted);">${new Date(r.created_at).toLocaleDateString()}</div>
        ${r.diagnosis ? `<p><b>Diagnosis:</b> ${r.diagnosis}</p>` : ''}
        ${r.prescription ? `<p><b>Prescription:</b> ${r.prescription}</p>` : ''}
        ${r.notes ? `<p><b>Notes:</b> ${r.notes}</p>` : ''}
      </div>`).join('') : `<p class="empty-state" data-i18n="dash.empty.records">No medical records yet.</p>`;
  } catch (e) {
    panel.innerHTML = `<p class="empty-state">${e.message}</p>`;
  }
  window.i18n.applyToDom();
}

function loadProfile() {
  const user = auth.getUser();
  const panel = document.getElementById('panel-profile');
  panel.innerHTML = `
  <div class="form-card" style="margin:0; max-width:420px;">
    <div class="field"><label data-i18n="auth.name">Full name</label><input value="${user.name}" disabled></div>
    <div class="field"><label data-i18n="auth.email">Email address</label><input value="${user.email}" disabled></div>
    <div class="field"><label data-i18n="auth.phone">Phone number</label><input value="${user.phone || ''}" disabled></div>
  </div>`;
  window.i18n.applyToDom();
}

function setupTabs() {
  document.querySelectorAll('.dash-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.dash-tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.dash-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`panel-${tab.dataset.tab}`).classList.add('active');
    });
  });
}

async function initDashboard() {
  if (!auth.isLoggedIn()) { window.location.href = '/login.html?next=/dashboard.html'; return; }
  if (auth.isDoctor()) { window.location.href = '/admin/index.html'; return; }

  const user = auth.getUser();
  document.getElementById('welcomeLine').innerHTML = `${window.i18n.t('dash.welcome')}, <b>${user.name}</b>`;
  setupTabs();
  await Promise.all([loadAppointments(), loadRecords()]);
  loadProfile();
}

document.addEventListener('i18n:ready', initDashboard);
document.addEventListener('i18n:changed', () => { loadAppointments(); loadRecords(); loadProfile(); document.getElementById('welcomeLine').innerHTML = `${window.i18n.t('dash.welcome')}, <b>${auth.getUser().name}</b>`; });
