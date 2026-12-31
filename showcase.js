import { createPoster } from './chromatic.js?v=2';

const viewer = document.querySelector('.screening');
const stage = viewer.querySelector('.screening-art');
const viewerPlay = viewer.querySelector('.screening-play');
const seek = viewer.querySelector('.film-seek');
const clock = viewer.querySelector('.film-time');
const portrait = matchMedia('(max-width: 630px) and (orientation: portrait), (max-aspect-ratio: 4/5)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let active = null;
const stamp = t => '00:' + String(Math.floor(t)).padStart(2, '0');

function setupFilm(film) {
  const aura = film.id === 'perfume';
  const cover = film.querySelector('.film-cover');
  const board = cover.querySelector('.artboard');
  const clip = board.querySelector('video');
  const dual = Boolean(clip?.dataset.portrait);
  const duration = Number(clip?.dataset.duration || 12);
  const caption = film.querySelector('.work-caption p');
  const renderHint = caption.textContent;
  const renderLabel = cover.getAttribute('aria-label');
  const play = film.querySelector('.film-play');
  const expandButton = film.querySelector('.film-expand');
  const autoplay = () => document.documentElement.dataset.motion !== 'off' && !reduced.matches;
  let playing = autoplay();
  let clipFailed = false;
  let visible = false;
  let drag = null;
  let time = 0, frame = 0, previous = 0;
  let poster, mounted = false, focusTarget;
  const expanded = () => active === player;
  const length = () => clip?.duration || duration;
  const position = () => clip ? clip.currentTime : time;

  function describe() {
    play.hidden = clipFailed;
    caption.textContent = clipFailed ? 'Видео недоступно' : renderHint;
    const title = film.querySelector('h3').textContent;
    cover.setAttribute('aria-label', clipFailed ? 'Развернуть изображение ' + title : renderLabel);
    if (!expanded()) return;
    viewer.classList.toggle('still', clipFailed);
    seek.max = length();
    stage.setAttribute('aria-label', clipFailed ? title :
      'Потяни вбок для перемотки. Пробел ставит воспроизведение на паузу.');
  }
  function syncButtons() {
    const label = playing ? 'Пауза' : 'Смотреть';
    play.setAttribute('aria-label', label);
    play.querySelector('path').setAttribute('d', playing ? 'M8 5v14M16 5v14' : 'M6 4L19 12 6 20Z');
    if (expanded()) viewerPlay.textContent = label;
  }
  function progress() {
    if (!expanded()) return;
    const current = position();
    seek.value = current;
    const text = stamp(current) + ' / ' + stamp(length());
    if (clock.textContent !== text) clock.textContent = text;
  }
  // Chromatic is still drawn live. Video projects use the browser's clock.
  function paint() {
    poster?.draw(time);
    progress();
  }
  function tick(now) {
    const dt = previous ? Math.min(.1, (now - previous) / 1000) : 0;
    previous = now;
    time = (time + dt) % duration;
    paint();
    frame = requestAnimationFrame(tick);
  }
  let resumeAt = 0;
  function loadFilm() {
    const vertical = dual && portrait.matches;
    const src = vertical ? clip.dataset.portrait : clip.dataset.src;
    if (clip.getAttribute('src') === src) return;
    resumeAt = clip.currentTime || resumeAt;
    clip.poster = vertical ? clip.dataset.portraitPoster : clip.dataset.poster;
    clip.preload = playing ? 'auto' : 'metadata';
    clip.src = src;
  }
  function sync() {
    cancelAnimationFrame(frame);
    previous = 0;
    syncButtons();
    const inView = !document.hidden && !document.querySelector('.lightbox[open]') &&
      (active ? expanded() : visible);
    if (clip) {
      if (inView && !clipFailed) loadFilm();
      progress();
      if (!playing || !inView || clipFailed || drag) clip.pause();
      else if (clip.paused) clip.play().catch(error => {
        if (error.name === 'AbortError') return;
        playing = false;
        syncButtons();
      });
      return;
    }
    if (!inView || !poster) return;
    if (playing && !drag) frame = requestAnimationFrame(tick);
    else paint();
  }
  function toggle() {
    playing = !playing;
    sync();
  }
  function resize() {
    const w = board.clientWidth, h = board.clientHeight;
    if (!poster || !w || !h) return;
    poster.resize(w, h);
    sync();
  }
  function mount() {
    if (mounted || clip) return;
    mounted = true;
    poster = createPoster(board, () => {
      // The first draw compiles the artwork, so do it before the film is on screen.
      if (!visible && !expanded()) paint();
      sync();
    });
    resize();
    new ResizeObserver(resize).observe(board);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) mount();
    sync();
  }).observe(cover);
  if (!clip) {
    const early = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      early.disconnect();
      if ('requestIdleCallback' in window) requestIdleCallback(mount, {timeout: 1500});
      else setTimeout(mount, 200);
    }, {rootMargin: '200% 0px'});
    early.observe(cover);
  }

  function expand(event) {
    focusTarget = event.currentTarget;
    active = player;
    viewer.querySelector('h2').textContent = film.querySelector('h3').textContent;
    viewer.classList.toggle('aura', aura);
    viewer.classList.toggle('lego', film.id === 'lego');
    viewer.classList.toggle('dual-film', (dual && !aura) || film.id === 'figma-forma');
    viewer.classList.toggle('forma',film.id === 'figma-forma');
    if (film.id === 'figma-forma') {
      const audio = document.createElement('button');
      audio.type='button'; audio.className='forma-sound'; audio.textContent='Звук';
      audio.setAttribute('aria-pressed','false');
      audio.onclick=()=>{clip.muted=!clip.muted; audio.setAttribute('aria-pressed',String(!clip.muted));};
      viewerPlay.after(audio);
    }
    describe();
    viewer.showModal();
    stage.append(board);
    mount();
    resize();
    stage.focus({preventScroll:true});
    document.dispatchEvent(new Event('screening-change'));
  }
  function close() {
    drag = null;
    if (film.id === 'figma-forma') {clip.muted=true; viewer.querySelector('.forma-sound')?.remove();}
    active = null;
    cover.append(board);
    resize();
    focusTarget.focus({preventScroll:true});
    document.dispatchEvent(new Event('screening-change'));
  }
  function jump(value) {
    playing = false;
    if (clip) clip.currentTime = value;
    else time = value;
    sync();
  }
  function step(direction) {
    if (!clipFailed) jump((position() + length() + direction * .1) % length());
  }
  function start(event) {
    if (drag || event.button !== 0 || clipFailed) return;
    drag = {id:event.pointerId, x:event.clientX, time:position(), width:stage.clientWidth};
    stage.setPointerCapture(event.pointerId);
    sync();
  }
  function move(event) {
    if (event.pointerId !== drag?.id) return;
    const total = length();
    const offset = (event.clientX - drag.x) / drag.width * total;
    const next = ((drag.time + offset) % total + total) % total;
    if (clip) {
      clip.currentTime = next;
      progress();
    } else {
      time = next;
      paint();
    }
  }
  function end(event) {
    if (event.pointerId !== drag?.id) return;
    drag = null;
    sync();
  }
  const player = {toggle, jump, step, start, move, end, close};
  if (dual) portrait.addEventListener('change', sync);
  if (clip) {
    clip.addEventListener('loadedmetadata', () => {
      if (resumeAt) {
        clip.currentTime = resumeAt;
        resumeAt = 0;
      }
      if (expanded()) seek.max = length();
    });
    clip.addEventListener('timeupdate', progress);
    clip.addEventListener('error', () => {
      clipFailed = true;
      clip.removeAttribute('src');
      clip.load();
      describe();
      sync();
    });
  }
  cover.addEventListener('click', expand);
  expandButton.addEventListener('click', expand);
  play.addEventListener('click', toggle);
  document.addEventListener('motion-preference-change', () => {
    playing = document.documentElement.dataset.motion !== 'off';
    sync();
  });
  reduced.addEventListener('change', () => { playing = autoplay(); sync(); });
  for (const event of ['visibilitychange','portfolio-card-open','portfolio-card-close','screening-change']) {
    document.addEventListener(event, sync);
  }
  syncButtons();
}

document.querySelectorAll('.showcase .film').forEach(setupFilm);
viewer.querySelector('.screening-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => active?.close());
viewerPlay.addEventListener('click', () => active?.toggle());
seek.addEventListener('input', () => active?.jump(Number(seek.value)));
viewer.addEventListener('keydown', e => {
  if (viewer.classList.contains('still')) return;
  if (e.code === 'Space' && !e.target.closest('button')) {
    e.preventDefault();
    if (!e.repeat) active.toggle();
  }
  if (e.target !== stage || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  active.step(e.key === 'ArrowLeft' ? -1 : 1);
});
stage.addEventListener('pointerdown', e => active?.start(e));
stage.addEventListener('pointermove', e => active?.move(e));
stage.addEventListener('lostpointercapture', e => active?.end(e));
