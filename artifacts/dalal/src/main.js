const slides = [...document.querySelectorAll('.slide')];
const labels = ['Hello', 'About', 'Education', 'Courses', 'Skills', 'Languages', 'Hobbies', 'Contact'];
const dots = document.getElementById('dots');
const prev = document.getElementById('prev');
const next = document.getElementById('next');
const announce = document.getElementById('announce');
const snow = document.querySelector('.snow');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current = -1;

labels.forEach((l, i) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = `<span class="lbl">${l}</span>`;
  b.setAttribute('aria-label', `Slide ${i + 1}: ${l}`);
  b.addEventListener('click', () => go(i, true));
  li.appendChild(b);
  dots.appendChild(li);
});
const dotBtns = [...dots.querySelectorAll('button')];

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

function go(i, focus) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  if (i === current) return;
  slides.forEach((s, k) => {
    const on = k === i;
    s.classList.toggle('active', on);
    s.classList.toggle('before', k < i);
    s.hidden = !on;
    s.setAttribute('aria-hidden', String(!on));
    if ('inert' in s) s.inert = !on;
  });
  dotBtns.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  prev.disabled = i === 0;
  next.disabled = i === slides.length - 1;
  setSnow(i === 6);
  if (current !== -1) {
    announce.textContent = `Slide ${i + 1} of 8: ${labels[i]}`;
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#' + slides[i].id);
  }
  current = i;
  if (focus) {
    const h = slides[i].querySelector('h1,h2');
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }
}

prev.addEventListener('click', () => go(current - 1));
next.addEventListener('click', () => go(current + 1));
document.querySelectorAll('[data-go]').forEach(el =>
  el.addEventListener('click', e => { e.preventDefault(); go(+el.dataset.go, true); }));

document.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea')) return;
  if (e.key === 'ArrowRight') go(current + 1);
  else if (e.key === 'ArrowLeft') go(current - 1);
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(7);
});

// Swipe: only horizontal-dominant gestures
let sx = 0, sy = 0, tracking = false;
const deck = document.getElementById('deck');
deck.addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; tracking = true; }, { passive: true });
deck.addEventListener('touchend', e => {
  if (!tracking) return;
  tracking = false;
  const dx = e.changedTouches[0].clientX - sx;
  const dy = e.changedTouches[0].clientY - sy;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1));
}, { passive: true });

// Skill tap bounce
document.querySelectorAll('.skills li').forEach(li => {
  li.addEventListener('click', () => {
    li.classList.remove('tap'); void li.offsetWidth; li.classList.add('tap');
  });
  li.addEventListener('animationend', () => li.classList.remove('tap'));
});

// Floating heart/sparkle on buttons
document.addEventListener('click', e => {
  const btn = e.target.closest('.btn, .arrow');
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
go(start < 0 ? 0 : start);
