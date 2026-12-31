/* ==========================================================
   CONTENTS
   1. Settings you can change
   2. Character: blink
   3. Character: eyes follow the cursor
   4. Nav: WORK opens into two links
   5. About: headline letters and photo tabs
   6. Graphic design filters
   7. Scroll effects
   ========================================================== */


/* ---------- 1. SETTINGS YOU CAN CHANGE ---------- */
const BLINK_EVERY = 8000;   // time between blinks (8000 = 8 seconds)
const BLINK_RANDOM = 1000;  // up to 1 second earlier or later, so it feels natural
const BLINK_LENGTH = 160;   // how long her eyes stay closed
const EYE_SPEED = 0.16;     // 0.05 = slow and dreamy, 1 = instant

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (number) => Math.min(1, Math.max(0, number));

document.documentElement.classList.add('js');

// Links that still say href="#" do nothing, instead of jumping to the top
document.querySelectorAll('a[href="#"]').forEach((link) => {
  link.addEventListener('click', (event) => event.preventDefault());
});


/* ---------- 2. CHARACTER: BLINK ---------- */
const character = document.getElementById('character');

function blink() {
  character.classList.add('is-blinking');
  setTimeout(() => character.classList.remove('is-blinking'), BLINK_LENGTH);
  scheduleBlink();
}

function scheduleBlink() {
  const random = (Math.random() * 2 - 1) * BLINK_RANDOM;
  setTimeout(blink, BLINK_EVERY + random);
}

if (!reduceMotion) scheduleBlink();


/* ---------- 3. CHARACTER: EYES FOLLOW THE CURSOR ---------- */
// Each pupil moves inside an invisible oval that fits its eye,
// so it can never touch or cross the eyelids.
const RESTING = { x: -20, y: -18 }; // where she looks before you move the mouse

const pupils = [...document.querySelectorAll('.pupil')].map((element) => ({
  element,
  reachX: Number(element.dataset.reachX),
  reachY: Number(element.dataset.reachY),
  tilt: Number(element.dataset.tilt) * Math.PI / 180,
  now: { ...RESTING },
  goal: { ...RESTING },
}));

let eyesMoving = false;

function drawPupils() {
  let stillMoving = false;

  pupils.forEach(({ element, now, goal }) => {
    const speed = reduceMotion ? 1 : EYE_SPEED;
    now.x += (goal.x - now.x) * speed;
    now.y += (goal.y - now.y) * speed;
    element.setAttribute('cx', now.x.toFixed(2));
    element.setAttribute('cy', now.y.toFixed(2));
    if (Math.hypot(goal.x - now.x, goal.y - now.y) > 0.1) stillMoving = true;
  });

  eyesMoving = stillMoving;
  if (stillMoving) requestAnimationFrame(drawPupils);
}

function moveEyes() {
  if (!eyesMoving) {
    eyesMoving = true;
    requestAnimationFrame(drawPupils);
  }
}

function lookAt(event) {
  const size = character.getBoundingClientRect().width;

  pupils.forEach((pupil) => {
    const eye = pupil.element.parentNode.getScreenCTM(); // middle of this eye on screen
    const x = event.clientX - eye.e;
    const y = event.clientY - eye.f;
    const angle = Math.atan2(y, x) - pupil.tilt;
    const distance = clamp(Math.hypot(x, y) / (size * 0.4)); // 1 = looking as far as she can
    pupil.goal.x = Math.cos(angle) * pupil.reachX * distance;
    pupil.goal.y = Math.sin(angle) * pupil.reachY * distance;
  });

  moveEyes();
}

window.addEventListener('pointermove', lookAt);
window.addEventListener('pointerdown', lookAt); // phones: she looks where you tap

// Back to resting when the mouse leaves the window
document.documentElement.addEventListener('mouseleave', () => {
  pupils.forEach((pupil) => { pupil.goal = { ...RESTING }; });
  moveEyes();
});

drawPupils();


/* ---------- 4. NAV: WORK OPENS INTO TWO LINKS ---------- */
// Computer: opens on hover. Phone: opens on tap. The arrow always toggles it.
const sideNav = document.getElementById('side-nav');

function setWorkOpen(work, open) {
  work.classList.toggle('is-open', open);
  work.querySelector('.nav-chevron').setAttribute('aria-expanded', open);
}

document.querySelectorAll('.nav-work').forEach((work) => {
  let closeTimer;
  const isOpen = () => work.classList.contains('is-open');

  work.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(closeTimer);
    setWorkOpen(work, true);
  });

  work.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'mouse') return;
    // the sticky nav stays open while you're in a work section
    closeTimer = setTimeout(() => setWorkOpen(work, work.dataset.keepOpen === 'yes'), 250);
  });

  work.querySelector('.nav-work-label').addEventListener('click', () => setWorkOpen(work, true));
  work.querySelector('.nav-chevron').addEventListener('click', () => setWorkOpen(work, !isOpen()));
  work.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setWorkOpen(work, false);
  });
});


/* ---------- 5. ABOUT ---------- */
// HEADLINE: wraps every letter in a <span> so each one can move on its own
const headline = document.getElementById('headline');
let letterCount = 0;

function splitLetters(node) {
  [...node.childNodes].forEach((child) => {
    if (child.nodeType !== Node.TEXT_NODE) return splitLetters(child);

    const pieces = child.textContent.split(/(\s+)/).map((piece) => {
      if (!piece.trim()) return piece ? ' ' : '';
      const word = document.createElement('span');
      word.className = 'word';
      [...piece].forEach((character) => {
        const letter = document.createElement('span');
        letter.className = 'letter';
        letter.textContent = character;
        letter.style.setProperty('--i', letterCount++);
        word.append(letter);
      });
      return word;
    });
    child.replaceWith(...pieces);
  });
}

headline.setAttribute('aria-label', headline.textContent); // screen readers hear whole words
splitLetters(headline);

// TABS: designer / developer / maker
const tabs = [...document.querySelectorAll('.tab')];

function selectTab(selected) {
  tabs.forEach((tab) => {
    const active = tab === selected;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', active);
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).classList.toggle('is-active', active);
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = tabs[(index + step + tabs.length) % tabs.length];
    selectTab(next);
    next.focus();
  });
});


/* ---------- 6. GRAPHIC DESIGN FILTERS ---------- */
const filters = document.querySelectorAll('.filter');
const grid = document.getElementById('gd-grid');
let filterTimer;

filters.forEach((filter) => {
  filter.addEventListener('click', () => {
    filters.forEach((other) => {
      other.classList.toggle('is-active', other === filter);
      other.setAttribute('aria-pressed', other === filter);
    });

    // fade out, swap the projects, fade back in
    grid.classList.add('is-changing');
    clearTimeout(filterTimer);
    filterTimer = setTimeout(() => {
      const wanted = filter.dataset.filter;
      grid.querySelectorAll('.gd-item').forEach((item) => {
        item.hidden = wanted !== 'all' && item.dataset.category !== wanted;
      });
      grid.classList.remove('is-changing');
      updateScroll();
    }, 200);
  });
});


/* ---------- 7. SCROLL EFFECTS ---------- */
// Things that appear once when you reach them
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-visible');
    observer.unobserve(entry.target);
  });
}, { threshold: 0.15 });

document.querySelectorAll('.reveal, .headline, .scrapbook').forEach((element) => observer.observe(element));

// cards in the same row appear one after another
document.querySelectorAll('.ux-grid, .gd-grid').forEach((list) => {
  const columns = list.classList.contains('ux-grid') ? 2 : 3;
  [...list.children].forEach((card, index) => card.style.setProperty('--delay', `${(index % columns) * 0.1}s`));
});

// Things that move along with the scroll
const heroStage = document.querySelector('.hero-stage');
const about = document.getElementById('about');
const slidingLogo = document.getElementById('sliding-logo');
const sections = [...document.querySelectorAll('.section')];
const sideWork = sideNav.querySelector('.nav-work');
let currentSection = null;

// 0 when a point is at "start" on the screen, 1 when it reaches "end"
// (1 = bottom of the screen, 0 = top)
const progress = (position, start, end) => clamp((start - position / innerHeight) / (start - end));

function updateScroll() {
  const firstTop = sections[0].getBoundingClientRect().top;

  // which section are we in?
  const current = sections.filter((section) => section.getBoundingClientRect().top < innerHeight * 0.5).pop();
  const id = current ? current.id : 'about';

  sideNav.classList.toggle('is-visible', firstTop < innerHeight * 0.6);

  if (id !== currentSection) {
    currentSection = id;
    const inWork = id === 'ux-case-studies' || id === 'graphic-design';
    document.body.classList.toggle('is-contact', id === 'contact');
    sideNav.querySelectorAll('.nav-link').forEach((link) => {
      const active = link.dataset.section === id;
      link.classList.toggle('is-current', active);
      if (active) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    sideWork.dataset.keepOpen = inWork ? 'yes' : 'no';
    setWorkOpen(sideWork, inWork);
  }

  if (reduceMotion) return;

  // About slides over the hero and grows from a rounded card to full width
  const cover = progress(about.getBoundingClientRect().top, 1, 0.15);
  about.style.setProperty('--grow', cover);
  heroStage.style.opacity = 1 - cover * 0.8;
  heroStage.style.scale = 1 - cover * 0.06;

  // Big logo slides off the right side
  //slidingLogo.style.translate = `${progress(firstTop, 0.7, 0) * 260}% 0`;

  // Sections rise and fade in, then rise and fade out (works both directions)
  sections.forEach((section, index) => {
    const box = section.getBoundingClientRect();
    const isLast = index === sections.length - 1;
    const enter = progress(box.top, 0.85, 0.35);
    const leave = isLast ? 0 : progress(box.bottom, 0.65, 0.35);
    const inner = section.querySelector('.section-inner');
    inner.style.opacity = enter * (1 - leave);
    inner.style.translate = `0 ${(1 - enter) * 100 - leave * 100}px`;
  });
}

// Runs at most once per frame, so scrolling stays smooth
let waiting = false;
function requestUpdate() {
  if (waiting) return;
  waiting = true;
  requestAnimationFrame(() => {
    waiting = false;
    updateScroll();
  });
}

window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', requestUpdate);
updateScroll();
