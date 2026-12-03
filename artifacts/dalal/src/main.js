const slides = [...document.querySelectorAll('.slide')];
const labels = ['Home', 'About me', 'Education', 'Courses', 'Skills', 'Languages', 'Hobbies', 'Contact'];
const sectionLinks = [...document.querySelectorAll('[data-section]')];
const sideMenu = document.getElementById('side-menu');
const menuToggle = document.getElementById('menu-toggle');
const announce = document.getElementById('announce');
const snow = document.querySelector('.snow');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current = -1;

function setSnow(on) {
  snow.innerHTML = '';
  if (!on || reduced.matches) return;
  for (let i = 0; i < 28; i++) {
    const f = document.createElement('span');
    f.className = 'flake';
    f.style.left = Math.random() * 100 + '%';
    f.style.setProperty('--s', 3 + Math.random() * 6 + 'px');
    f.style.setProperty('--d', 6 + Math.random() * 7 + 's');
    f.style.setProperty('--del', -Math.random() * 10 + 's');
    f.style.setProperty('--x', (Math.random() * 60 - 30) + 'px');
    snow.appendChild(f);
  }
}

function go(i, focus = false, updateUrl = true, scroll = true) {
  const index = Math.max(0, Math.min(slides.length - 1, i));
  const section = slides[index];
  slides.forEach((slide, slideIndex) => {
    const active = slideIndex === index;
    slide.hidden = !active;
    slide.classList.toggle('active', active);
    slide.setAttribute('aria-hidden', String(!active));
    if ('inert' in slide) slide.inert = !active;
  });
  sectionLinks.forEach((link, linkIndex) => {
    if (linkIndex === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  announce.textContent = `Section ${index + 1} of 8: ${labels[index]}`;
  setSnow(index === 6);
  if (scroll) window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
  else {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }
  if (updateUrl) history.replaceState(null, '', '#' + section.id);
  current = index;
  sideMenu.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  if (focus) {
    const heading = section.querySelector('h1,h2');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
}

document.querySelectorAll('[data-go]').forEach(el =>
  el.addEventListener('click', e => { e.preventDefault(); go(Number(el.dataset.go), true); }));

sectionLinks.forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  go(Number(link.dataset.section), true);
}));

menuToggle.addEventListener('click', () => {
  const isOpen = sideMenu.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
});

document.addEventListener('keydown', event => {
  if (event.target.closest('input,textarea,button')) return;
  if (event.key === 'ArrowRight') go(current + 1);
  else if (event.key === 'ArrowLeft') go(current - 1);
  else if (event.key === 'Home') go(0);
  else if (event.key === 'End') go(slides.length - 1);
});

// Skill tap bounce
document.querySelectorAll('.skills li').forEach(li => {
  li.addEventListener('click', () => {
    li.classList.remove('tap'); void li.offsetWidth; li.classList.add('tap');
  });
  li.addEventListener('animationend', () => li.classList.remove('tap'));
});

// Floating heart/sparkle on buttons
document.addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (!btn || reduced.matches) return;
  const r = btn.getBoundingClientRect();
  for (let k = 0; k < 2; k++) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', 'float');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<use href="#${k ? 'sparkle' : 'heart'}"/>`;
    s.style.left = r.left + window.scrollX + r.width / 2 - 8 + (k ? 14 : -10) + 'px';
    s.style.top = r.top + window.scrollY - 4 + 'px';
    s.style.position = 'absolute';
    s.style.setProperty('--dx', (k ? 12 : -12) + 'px');
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 950);
  }
});

// Copy email
const status = document.getElementById('copy-status');
document.getElementById('copy').addEventListener('click', async () => {
  const email = 'alrsheeddalal@gmail.com';
  let ok = false;
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(email); ok = true; }
    else {
      const ta = document.createElement('textarea');
      ta.value = email; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      ok = document.execCommand('copy'); ta.remove();
    }
  } catch { ok = false; }
  status.className = 'status ' + (ok ? 'ok' : 'err');
  status.textContent = ok ? 'Copied! Can\u2019t wait to hear from you.' : 'Couldn\u2019t copy automatically — please select the email above.';
});

const start = slides.findIndex(s => '#' + s.id === location.hash);
history.scrollRestoration = 'manual';
go(start < 0 ? 0 : start, false, false, false);
