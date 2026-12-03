const slides = [...document.querySelectorAll('.slide')];
const labels = ['Hello', 'About', 'Education', 'Courses', 'Skills', 'Languages', 'Hobbies', 'Contact'];
const announce = document.getElementById('announce');
const snow = document.querySelector('.snow');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let current = -1;
let snowIsOn = false;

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

function go(i, focus = false) {
  const section = slides[Math.max(0, Math.min(slides.length - 1, i))];
  section.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', '#' + section.id);
  if (focus) {
    const heading = section.querySelector('h1,h2');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
}

document.querySelectorAll('[data-go]').forEach(el =>
  el.addEventListener('click', e => { e.preventDefault(); go(Number(el.dataset.go), true); }));

function updateCurrentSection() {
  const center = window.innerHeight / 2;
  const currentSection = slides
    .map(section => {
      const bounds = section.getBoundingClientRect();
      const distance = center < bounds.top ? bounds.top - center
        : center > bounds.bottom ? center - bounds.bottom : 0;
      return { section, bounds, distance };
    })
    .sort((a, b) => a.distance - b.distance)[0];
  if (!currentSection) return;

  const index = slides.indexOf(currentSection.section);
  slides.forEach(section => section.classList.toggle('active', section === currentSection.section));
  if (index !== current) {
    current = index;
    announce.textContent = `Section ${index + 1} of 8: ${labels[index]}`;
  }
  const shouldSnow = currentSection.section.id === 'hobbies'
    && currentSection.bounds.bottom > 0
    && currentSection.bounds.top < window.innerHeight;
  if (shouldSnow !== snowIsOn) {
    snowIsOn = shouldSnow;
    setSnow(shouldSnow);
  }
}

let updateScheduled = false;
function scheduleSectionUpdate() {
  if (updateScheduled) return;
  updateScheduled = true;
  requestAnimationFrame(() => {
    updateScheduled = false;
    updateCurrentSection();
  });
}
window.addEventListener('scroll', scheduleSectionUpdate, { passive: true });
window.addEventListener('resize', scheduleSectionUpdate);
updateCurrentSection();

const initialSection = slides.find(section => '#' + section.id === location.hash);
if (initialSection) requestAnimationFrame(() => initialSection.scrollIntoView({ behavior: 'auto', block: 'start' }));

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
go(start < 0 ? 0 : start);
