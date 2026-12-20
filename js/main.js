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

let openDropdown = null;

function setDropdown(button) {
  for (const toggle of navigation.querySelectorAll('.nav-dropdown-toggle')) {
    const submenu = document.getElementById(toggle.getAttribute('aria-controls'));
    const open = toggle === button && Boolean(submenu && navigation.contains(submenu));
    toggle.setAttribute('aria-expanded', String(open));
    if (submenu && navigation.contains(submenu)) submenu.inert = !open;
  }
  openDropdown = button?.getAttribute('aria-expanded') === 'true' ? button : null;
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

navigation.addEventListener('click', (event) => {
  const toggle = event.target.closest('.nav-dropdown-toggle');
  if (toggle) {
    setDropdown(openDropdown === toggle ? null : toggle);
    return;
  }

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
const bookingTitle = bookingDialog.querySelector('#booking-title');
const initialBookingTitle = bookingTitle.textContent;
const nameField = bookingForm.elements.namedItem('name');
const phoneField = bookingForm.elements.namedItem('phone');

// Skip separators when deleting a digit in the middle of a formatted number.
phoneField.addEventListener('beforeinput', (event) => {
  const { value, selectionStart: start, selectionEnd: end } = phoneField;
  if (start !== end || !value.startsWith('+7')) return;
  if (event.inputType === 'deleteContentBackward' && start > 4) {
    const digit = value.slice(0, start).search(/\d\D*$/);
    if (digit >= 4) phoneField.setSelectionRange(digit, start);
  } else if (event.inputType === 'deleteContentForward') {
    const digit = value.slice(Math.max(start, 4)).search(/\d/);
    if (digit >= 0) phoneField.setSelectionRange(Math.max(start, 4), Math.max(start, 4) + digit + 1);
  }
});

phoneField.addEventListener('input', () => {
  const { value, selectionStart } = phoneField;
  const digits = value.replace(/\D/g, '');
  const prefix = /^[78]/.test(digits) && (digits.length !== 10 || value.startsWith('+7') || value.startsWith('+8'));
  const number = digits.slice(Number(prefix)).slice(0, 10);
  const mask = '+7 (000) 000-00-00';
  const count = value.slice(0, selectionStart).replace(/\D/g, '').length - Number(prefix);
  let formatted = prefix && !number && value.length <= 2 ? '+7' : '';
  let cursor = 4;
  for (const [index, digit] of Array.from(number).entries()) {
    const position = mask.indexOf('0', formatted.length);
    formatted += mask.slice(formatted.length, position) + digit;
    if (index < count) cursor = formatted.length;
  }
  phoneField.value = formatted;
  phoneField.setSelectionRange(cursor, cursor);
});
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

  if (!/^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/.test(phoneField.value)) {
    phoneField.setCustomValidity('Введите 10 цифр номера после +7.');
    phoneField.reportValidity();
    return;
  }

  bookingForm.reset();
  bookingForm.hidden = true;
  bookingService.hidden = true;
  bookingTitle.textContent = 'Спасибо за заявку!';
  bookingStatus.textContent = 'Мы скоро свяжемся с вами, чтобы согласовать время приёма.';
  bookingDialog.querySelector('.dialog-close').focus();
});

bookingDialog.addEventListener('close', () => {
  bookingReturnTarget?.focus({ preventScroll: true });
  bookingReturnTarget = null;
  bookingForm.hidden = false;
  bookingTitle.textContent = initialBookingTitle;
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

// OpenStreetMap can retain a 400 × 300 canvas if initialized while hidden.
document.querySelectorAll('.map-slot').forEach((slot) => {
  const template = slot.querySelector('template');
  function showMap() {
    if (document.hidden || !slot.offsetWidth || !slot.offsetHeight) return;
    observer.disconnect();
    document.removeEventListener('visibilitychange', showMap);
    template.replaceWith(template.content);
  }
  const observer = new ResizeObserver(showMap);
  observer.observe(slot);
  document.addEventListener('visibilitychange', showMap);
});
