'use strict';

const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mast = one('.mast');
const links = all('#nav a');
const sections = links.map(link => one(link.hash));
const menu = one('#menu');

function toggleMenu(open) {
  mast.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.addEventListener('click', () => toggleMenu(!mast.classList.contains('open')));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mast.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
function updateNavigation() {
  mast.classList.toggle('solid', scrollY > 28);
  const edge = mast.offsetHeight + Math.min(170, innerHeight * .32);
  let current = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= edge) current = i;
  });
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) current = links.length - 1;
  if (!links[current].hasAttribute('aria-current')) {
    links.forEach(link => link.removeAttribute('aria-current'));
    links[current].setAttribute('aria-current', 'location');
  }
}
let scheduled = false;
function scrollUpdate() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(() => {
    updateNavigation();
    scheduled = false;
  });
}
addEventListener('scroll', scrollUpdate, {passive:true});
addEventListener('resize', scrollUpdate);
addEventListener('load', updateNavigation);
updateNavigation();

const people = all('[data-person]');
const portraits = all('.portrait img');
const bios = all('.bio article');
people.forEach(button => button.addEventListener('click', () => {
  const id = button.dataset.person;
  if (button.getAttribute('aria-pressed') === 'true') return;
  document.body.dataset.active = id;
  people.forEach(item => item.setAttribute('aria-pressed', item.dataset.person === id));
  bios.forEach((bio, i) => {
    bio.hidden = (id === 'lia' ? 1 : 0) !== i;
    portraits[i].setAttribute('aria-hidden', bio.hidden);
  });
}));
const choices = all('[data-scene]');
const scenes = all('.world-art figure');
const stories = all('.world-copy p');
choices.forEach(button => button.addEventListener('click', () => {
  choices.forEach((item, i) => {
    item.setAttribute('aria-pressed', item === button);
    scenes[i].hidden = stories[i].hidden = item !== button;
  });
}));

// O som ambiente só começa com um gesto do visitante.
const ambience = one('#ambience');
const audioControl = one('#audio');
const cinema = one('#cinema');
const film = one('#cinema video');
const viewer = one('#viewer');
ambience.volume = .52;
let enabled = false;
async function updateSound() {
  if (!enabled || cinema.open || document.hidden) {
    ambience.pause();
  } else {
    try {
      await ambience.play();
    } catch (error) {
      if (error.name === 'AbortError') return;
      enabled = false;
    }
  }
  audioControl.setAttribute('aria-pressed', enabled);
  one('#sound-label').textContent = enabled ? 'Som ligado' : 'Som desligado';
}
audioControl.addEventListener('click', () => {
  enabled = !enabled;
  updateSound();
});
one('#watch').addEventListener('click', () => {
  cinema.showModal();
  updateSound();
  film.play().catch(() => { /* Os controles nativos continuam acessíveis. */ });
});
cinema.addEventListener('close', () => {
  film.pause();
  film.currentTime = 0;
  updateSound();
});
all('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('toggle', updateMotion);
});

let currentPhoto = 0;
const photos = all('.gallery button');
function photo(index) {
  currentPhoto = (index + photos.length) % photos.length;
  const item = photos[currentPhoto];
  const img = item.querySelector('img');
  one('#viewer img').src = img.src;
  one('#viewer img').alt = img.alt;
  one('#caption').textContent = (currentPhoto + 1) + ' / ' + photos.length + '  —  ' + item.querySelector('span').textContent;
}
photos.forEach((item, i) => item.addEventListener('click', () => {
  photo(i);
  viewer.showModal();
}));
one('#prev').addEventListener('click', () => photo(currentPhoto - 1));
one('#next').addEventListener('click', () => photo(currentPhoto + 1));
viewer.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') photo(currentPhoto - 1);
  if (e.key === 'ArrowRight') photo(currentPhoto + 1);
});
let touchStart;
viewer.addEventListener('touchstart', e => { touchStart = e.touches[0].clientX; }, {passive:true});
viewer.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStart;
  if (Math.abs(dx) > 55) photo(currentPhoto + (dx > 0 ? -1 : 1));
});

// Desenho em baixa resolução, pausado quando a capa sai de cena.
const hero = one('.hero');
const landscape = one('.scenery');
const canvas = one('#cinders');
const ctx = canvas.getContext('2d');
let width, height, sparks = [], frame, last = 0, visible = true;
function resizeParticles() {
  width = hero.clientWidth;
  height = hero.clientHeight;
  canvas.width = width;
  canvas.height = height;
  const count = Math.min(106, Math.round(width / 14));
  sparks = Array.from({length:count}, (_, i) => ({
    x:Math.random() * width, y:Math.random() * height, phase:Math.random() * 12,
    speed:10 + Math.random() * 39, size:.45 + Math.random() ** 3 * 1.65, ash:i % 4 === 0
  }));
}
function animate(time) {
  frame = requestAnimationFrame(animate);
  if (time - last < 32) return;
  const dt = Math.min(.09, (time - last) / 1000);
  last = time;
  ctx.clearRect(0, 0, width, height);
  for (const p of sparks) {
    p.y -= dt * p.speed;
    p.x += dt * (7 + Math.cos(time / 1200 + p.phase) * 20);
    if (p.y < -6) { p.y = height + 5; p.x = Math.random() * width; }
    if (p.x > width + 6) p.x = -4;
    const fade = Math.min(1, p.y / (height * .4), (height - p.y) / (height * .13));
    const alpha = (.56 + .38 * Math.sin(time / 680 + p.phase)) * (p.ash ? .58 : .9);
    ctx.globalAlpha = Math.max(0, fade * alpha);
    ctx.strokeStyle = p.ash ? '#ffeed6' : '#ff9940';
    ctx.lineWidth = p.size;
    ctx.shadowColor = '#ff4c0b';
    ctx.shadowBlur = p.ash ? 0 : 4 * p.size;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.size * .92, p.y - p.size * (p.ash ? .9 : 2.25));
    ctx.stroke();
  }
}
function updateMotion() {
  cancelAnimationFrame(frame);
  const playing = visible && !document.hidden && !reduced.matches && !viewer.open && !cinema.open;
  if (playing && ctx) frame = requestAnimationFrame(animate);
  if (!playing) landscape.style.transform = '';
  one('.camera').style.animationPlayState = playing ? 'running' : 'paused';
}
hero.addEventListener('pointermove', event => {
  if (!visible || reduced.matches || event.pointerType !== 'mouse') return;
  const x = (0.5 - event.clientX / width) * 12;
  const y = (0.5 - event.clientY / height) * 9;
  landscape.style.transform = 'translate(' + x + 'px,' + y + 'px)';
});
hero.addEventListener('pointerleave', () => { landscape.style.transform = ''; });
resizeParticles();
addEventListener('resize', resizeParticles);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) film.pause();
  updateSound();
  updateMotion();
});
reduced.addEventListener('change', updateMotion);
if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    }
  }), {threshold:.08});
  all('.reveal').forEach(section => reveal.observe(section));
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    updateMotion();
  }).observe(hero);
}
updateMotion();

// Notas públicas do jogo. O estado do botão de download é independente desta fonte.
const archive = [
  {version:'1.0.4', date:'2026-12-28T00:06:06Z', title:'Carcereiro e Rasgada', lines:[
    'Dois novos infectados rondam o labirinto. O Carcereiro usa uma armadura enferrujada e a Rasgada tem garras e espinhos.',
    'O céu acompanha o ciclo de dia e noite. A luz atravessa a névoa, e as poças refletem os infectados próximos.',
    'Ajuste os efeitos individualmente ou escolha entre os perfis Econômico, Equilibrado e Alto.'
  ]},
  {version:'1.0.3', date:'2026-12-27T23:18:38Z', title:'Lia e a subida ao labirinto', lines:[
    'Escolha Lia ou o Vigia nas cenas e no multiplayer. Cada personagem tem seu jeito de andar e correr.',
    'A cabine perde tração durante a subida. A luz de emergência acende e as mãos reagem às faíscas.',
    'O labirinto ficou mais escuro, com neblina, passos distantes e rangidos de metal.'
  ]},
  {version:'1.0.2', date:'2026-12-26T20:50:25Z', title:'A clareira se expande', lines:[
    'A clareira passou de 56 para 72 metros de lado, com 64% mais área.',
    'As muralhas ganharam altura, hera, rachaduras e marcas de umidade.',
    'Os socos têm variações, as machadadas estão mais rápidas e o impacto se reflete no movimento da câmera.'
  ]}
];
function isNote(text) {
  return text && !/(?:https?:|www\.|github|@|[/\\<>[\]{}]|\.exe|\.zip|\.msi|\.rar|\.7z|\.bat|\.cmd|baix[ae]|download|instal|launcher|link\b|executável|antivírus|defender|https?\b|\w\.[a-z]{2,}\b)/i.test(text);
}
function readRelease(item) {
  if (!item || item.draft || item.prerelease || !/^v\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(item.tag_name)) return;
  if (!item.published_at || !Number.isFinite(Date.parse(item.published_at))) return;
  const version = item.tag_name.slice(1);
  const name = String(item.name || '').split('|').pop().trim();
  const title = isNote(name) ? name.slice(0, 64) : 'Novidades da versão ' + version;
  const lines = String(item.body || '').split(/\r?\n/)
    .filter(s => /^[-*] +/.test(s))
    .map(s => s.slice(2).replace(/[*_\x60]/g, '').trim())
    .filter(s => s.length < 460 && isNote(s)).slice(0, 9);
  if (!lines.length) lines.push('Versão ' + version + ' publicada.');
  return {version, title, date:item.published_at, lines};
}
const dateFormat = new Intl.DateTimeFormat('pt-BR', {
  day:'2-digit', month:'short', year:'numeric', timeZone:'America/Sao_Paulo'
});
function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}
function renderReleases(items) {
  const first = items[0];
  one('#latest-title').textContent = first.title;
  one('#latest-version').textContent = 'Atualização ' + first.version;
  const news = one('#news');
  const keep = Array.from(news.querySelectorAll('details[open]')).map(d => d.dataset.version);
  const initial = !news.children.length || news.firstElementChild.dataset.version !== first.version;
  if (news.contains(document.activeElement)) return;
  const fragment = document.createDocumentFragment();
  items.forEach((item, i) => {
    const entry = element('details');
    entry.dataset.version = item.version;
    entry.open = initial ? !i : keep.includes(item.version);
    const title = element('summary');
    const date = element('time', dateFormat.format(new Date(item.date)));
    date.dateTime = item.date;
    title.append(element('b', 'v' + item.version), element('strong', item.title), date);
    const list = element('ul');
    item.lines.forEach(line => list.append(element('li', line)));
    entry.append(title, list);
    fragment.append(entry);
  });
  news.replaceChildren(fragment);
}
async function releaseFeed() {
  renderReleases(archive);
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), 8000);
  try {
    const result = await fetch('https://api.github.com/repos/gabrielanzolin2/Gateblight-Releases/releases?per_page=12', {
      signal:abort.signal, credentials:'omit', referrerPolicy:'no-referrer'
    });
    if (!result.ok) throw Error();
    const items = (await result.json()).map(readRelease).filter(Boolean)
      .sort((a,b) => Date.parse(b.date) - Date.parse(a.date)).slice(0, 3);
    if (!items.length) throw Error();
    renderReleases(items);
    one('#source').classList.add('online');
  } catch {
    one('#source').textContent = 'GitHub Releases · última cópia';
  } finally {
    clearTimeout(timeout);
  }
}
releaseFeed();
