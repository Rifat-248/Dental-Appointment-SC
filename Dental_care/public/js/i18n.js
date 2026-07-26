(function () {
  const DICTS = {};
  let currentLang = localStorage.getItem('lang') || 'en';

  async function loadDict(lang) {
    if (DICTS[lang]) return DICTS[lang];
    const res = await fetch(`/locales/${lang}.json`);
    DICTS[lang] = await res.json();
    return DICTS[lang];
  }

  function t(key) {
    const dict = DICTS[currentLang] || {};
    return dict[key] || (DICTS.en && DICTS.en[key]) || key;
  }

  function applyToDom(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      el.setAttribute('placeholder', t(el.getAttribute('data-i18n-placeholder')));
    });
    document.documentElement.lang = currentLang;
    document.querySelectorAll('.lang-switch button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });
  }

  async function setLang(lang) {
    currentLang = lang;
    localStorage.setItem('lang', lang);
    await loadDict(lang);
    applyToDom();
    document.dispatchEvent(new CustomEvent('i18n:changed', { detail: { lang } }));
  }

  async function initI18n() {
    await loadDict('en');
    if (currentLang !== 'en') await loadDict(currentLang);
    applyToDom();
    document.dispatchEvent(new CustomEvent('i18n:ready', { detail: { lang: currentLang } }));
  }

  window.i18n = {
    t,
    setLang,
    applyToDom,
    init: initI18n,
    get lang() { return currentLang; }
  };
})();
