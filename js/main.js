const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#site-nav');
const compactHeader = window.matchMedia('(max-width: 64rem)');

function updateHeaderHeight() {
  const condensed = header.classList.contains('is-condensed');
  header.classList.toggle('is-condensed', window.scrollY > (condensed ? 12 : 48));
}

window.addEventListener('scroll', updateHeaderHeight, { passive: true });
updateHeaderHeight();

const dropdowns = [...navigation.querySelectorAll('.nav-dropdown-toggle')];
let openDropdown = null;

function setDropdown(button) {
  for (const toggle of dropdowns) {
    const open = toggle === button;
    toggle.setAttribute('aria-expanded', String(open));
    document.getElementById(toggle.getAttribute('aria-controls')).inert = !open;
  }
  openDropdown = button;
}

function setMenuOpen(open) {
  menuButton.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('is-open', open);
  navigation.inert = compactHeader.matches && !open;
  if (!open) setDropdown(null);
}

function updateHeader() {
  const restoreFocus = compactHeader.matches && navigation.contains(document.activeElement);
  menuButton.hidden = !compactHeader.matches;
  if (restoreFocus) menuButton.focus({ preventScroll: true });
  setMenuOpen(false);
}

menuButton.addEventListener('click', () => {
  setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
});

for (const toggle of dropdowns) {
  toggle.addEventListener('click', () => setDropdown(openDropdown === toggle ? null : toggle));
}

navigation.addEventListener('click', (event) => {
  if (!event.target.closest('a') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const returnTarget = compactHeader.matches ? menuButton : openDropdown;
  if (!event.defaultPrevented) returnTarget?.focus({ preventScroll: true });
  setMenuOpen(false);
});

document.addEventListener('click', (event) => {
  if (navigation.contains(event.target) || menuButton.contains(event.target)) return;
  setMenuOpen(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !header.contains(document.activeElement)) return;
  if (openDropdown) {
    openDropdown.focus({ preventScroll: true });
    setDropdown(null);
  } else if (menuButton.getAttribute('aria-expanded') === 'true') {
    menuButton.focus({ preventScroll: true });
    setMenuOpen(false);
  }
});

compactHeader.addEventListener('change', updateHeader);
updateHeader();

const bookingDialog = document.querySelector('#booking-dialog');
const bookingService = bookingDialog.querySelector('.booking-service');
const bookingForm = bookingDialog.querySelector('.booking-form');
const bookingStatus = bookingDialog.querySelector('.booking-status');
const nameField = bookingForm.elements.namedItem('name');
const phoneField = bookingForm.elements.namedItem('phone');
let bookingReturnTarget = null;

for (const link of document.querySelectorAll('[data-book]')) {
  link.addEventListener('click', (event) => {
    if (typeof bookingDialog.showModal !== 'function') {
      return;
    }

    event.preventDefault();
    const service = link.dataset.book === 'service'
      ? link.closest('.service-card').querySelector('h3').textContent
      : link.dataset.book;
    bookingService.textContent = service;
    bookingService.hidden = !service;
    bookingReturnTarget = navigation.contains(link)
      ? (compactHeader.matches ? menuButton : openDropdown)
      : null;
    bookingDialog.showModal();
    nameField.focus();
  });
}

bookingForm.addEventListener('input', () => {
  nameField.setCustomValidity('');
  phoneField.setCustomValidity('');
  bookingStatus.textContent = '';
});

bookingForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!nameField.value.trim()) {
    nameField.setCustomValidity('Укажите имя.');
    nameField.reportValidity();
    return;
  }

  const digits = phoneField.value.replace(/\D/g, '');
  const phoneCharacters = /^\+?[0-9\s().-]+$/;

  if (!phoneCharacters.test(phoneField.value.trim()) || digits.length < 10 || digits.length > 15) {
    phoneField.setCustomValidity('Проверьте номер телефона. В нём должно быть от 10 до 15 цифр.');
    phoneField.reportValidity();
    return;
  }

  bookingForm.reset();
  bookingStatus.textContent = 'Форма заполнена верно. Это демонстрационная запись.';
});

bookingDialog.addEventListener('close', () => {
  bookingReturnTarget?.focus({ preventScroll: true });
  bookingReturnTarget = null;
  bookingForm.reset();
  nameField.setCustomValidity('');
  phoneField.setCustomValidity('');
  bookingStatus.textContent = '';
});

function initCookiePopup() {
  const cookieBanner = document.createElement('section');
  cookieBanner.className = 'cookie-banner';
  cookieBanner.setAttribute('aria-label', 'Файлы cookie');
  cookieBanner.hidden = true;
  cookieBanner.innerHTML = [
    '<p>Мы используем файлы cookie, чтобы сайт работал корректно, а мы могли анализировать трафик и улучшать сервис. Продолжая пользоваться сайтом, вы соглашаетесь с использованием cookie и Политикой конфиденциальности.</p>',
    '<button class="button button-small" type="button">Принять</button>',
  ].join('');
  document.body.append(cookieBanner);
  const consentKey = 'dentmaster_cookie_consent';
  const maxAge = 30 * 24 * 60 * 60;
  const localPreview = location.protocol === 'file:';

  function updateCookieBanner() {
    let accepted = false;
    try {
      accepted = localPreview
        ? Number(localStorage.getItem(consentKey)) > Date.now()
        : document.cookie.split(';').some(cookie => cookie.trim() === consentKey + '=accepted');
    } catch {
      // The banner remains available when browser storage is unavailable.
    }
    cookieBanner.hidden = accepted;
  }

  cookieBanner.querySelector('button').addEventListener('click', () => {
    try {
      if (localPreview) {
        localStorage.setItem(consentKey, String(Date.now() + maxAge * 1000));
      } else {
        const secure = location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = consentKey + '=accepted; Max-Age=' + maxAge + '; Path=/; SameSite=Lax' + secure;
      }
    } catch {
      // Allow dismissal even if persistence is blocked.
    }
    cookieBanner.hidden = true;
  });

  window.addEventListener('pageshow', updateCookieBanner);
  updateCookieBanner();
}

initCookiePopup();
