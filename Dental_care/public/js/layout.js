(function () {
  function headerHtml() {
    const user = window.auth.getUser();
    const loggedIn = window.auth.isLoggedIn();
    const isDoctor = loggedIn && user.role === 'doctor';

    let rightLinks = '';
    if (!loggedIn) {
      rightLinks = `
        <a href="/login.html" class="btn btn-ghost btn-sm" data-i18n="nav.login">Log In</a>
        <a href="/register.html" class="btn btn-primary btn-sm" data-i18n="nav.register">Sign Up</a>`;
    } else if (isDoctor) {
      rightLinks = `
        <span class="identity-pill" title="${user.email}"><span data-i18n="nav.loggedinas">Logged in as</span> ${user.name}</span>
        <a href="/admin/index.html" class="btn btn-ghost btn-sm" data-i18n="nav.admin">Doctor Panel</a>
        <button class="btn btn-outline btn-sm" id="logoutBtn" data-i18n="nav.logout">Log Out</button>`;
    } else {
      rightLinks = `
        <span class="identity-pill" title="${user.email}"><span data-i18n="nav.loggedinas">Logged in as</span> ${user.name}</span>
        <a href="/dashboard.html" class="btn btn-ghost btn-sm" data-i18n="nav.dashboard">My Dashboard</a>
        <button class="btn btn-outline btn-sm" id="logoutBtn" data-i18n="nav.logout">Log Out</button>`;
    }

    return `
    <div class="container nav">
      <a href="/index.html" class="brand">
        <svg class="brand-mark" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="20" cy="20" r="20" fill="#0F5C56"/>
          <path d="M20 11c-2.6 0-4.3 1.4-5.6 1.4-1.4 0-2.6-1-4-.8-1.8.2-3 1.5-3.6 3.2-1.2 3.4.7 8.4 2.3 11 .9 1.5 1.9 3.1 3.3 3.1 1.3 0 1.8-.9 3.4-.9s2 .9 3.4.9c1.4 0 2.3-1.4 3.2-2.9.7-1.1 1.2-2.3 1.5-3.1-3.5-1.4-4-6.3-.6-8.2-1-1.5-2.7-2.4-4.4-2.5-.3 0-.6-.1-.9-.1z" fill="#fff" opacity=".92"/>
        </svg>
        <span data-i18n="brand.name">Smile Arch Dental</span>
      </a>
      <button class="nav-toggle" id="navToggle" aria-label="Menu">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none"><path d="M3 6h18M3 12h18M3 18h18" stroke="#0F5C56" stroke-width="2" stroke-linecap="round"/></svg>
      </button>
      <div class="nav-links" id="navLinks">
        <a href="/index.html" data-i18n="nav.home">Home</a>
        <a href="/services.html" data-i18n="nav.services">Services</a>
        <a href="/doctors.html" data-i18n="nav.doctors">Doctor</a>
        <a href="/book.html" data-i18n="nav.book">Book Appointment</a>
      </div>
      <div class="nav-actions">
        <div class="lang-switch">
          <button data-lang="en">EN</button>
          <button data-lang="bn">বাং</button>
        </div>
        ${rightLinks}
      </div>
    </div>`;
  }

  function footerHtml() {
    return `
    <div class="container footer-grid">
      <div>
        <div class="brand" style="margin-bottom:10px;">
          <span data-i18n="brand.name">Smile Arch Dental</span>
        </div>
        <p style="color:#BFE0DA; max-width:34ch;" data-i18n="brand.tagline">Gentle, modern dental care</p>
      </div>
      <div>
        <h4 data-i18n="nav.services">Services</h4>
        <p><a href="/services.html" data-i18n="services.title">Our Services</a></p>
        <p><a href="/doctors.html" data-i18n="doctors.title">Meet Your Doctor</a></p>
        <p><a href="/book.html" data-i18n="nav.book">Book Appointment</a></p>
      </div>
      <div>
        <h4 data-i18n="footer.address">Zindabazar, Sylhet, Bangladesh</h4>
        <p data-i18n="footer.hours">Sat - Thu, 10:00 AM - 8:00 PM</p>
        <p>+880 1700-000000</p>
      </div>
    </div>
    <div class="footer-bottom">
      <span data-i18n="brand.name">Smile Arch Dental</span> &middot; <span data-i18n="footer.rights">All rights reserved.</span>
    </div>`;
  }

  function mountLayout() {
    const headerEl = document.getElementById('site-header');
    const footerEl = document.getElementById('site-footer');
    if (headerEl) headerEl.innerHTML = headerHtml();
    if (footerEl) footerEl.innerHTML = footerHtml();

    const toggle = document.getElementById('navToggle');
    const links = document.getElementById('navLinks');
    if (toggle) toggle.addEventListener('click', () => links.classList.toggle('open'));

    document.querySelectorAll('.lang-switch button').forEach((btn) => {
      btn.addEventListener('click', () => window.i18n.setLang(btn.dataset.lang));
    });

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => window.auth.logout());

    // highlight active nav link
    const path = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-links a').forEach((a) => {
      if (a.getAttribute('href') === `/${path}`) a.classList.add('active');
    });

    window.i18n.applyToDom();
  }

  document.addEventListener('DOMContentLoaded', () => {
    mountLayout();
    document.addEventListener('i18n:ready', () => window.i18n.applyToDom());
  });
})();
