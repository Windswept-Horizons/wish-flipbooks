/* WiSH Flipbooks v1.0.0 | WiSH Development | "Ad Astra Per Aspera!"
   Page turning by StPageFlip (MIT, see lib/page-flip-LICENSE.txt).
   Each book lives in books/<name>/book.json. Open one with ?book=<name>. */
(async function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const wanted = query.get('book') || 'newcomer';
  const name = /^[a-z0-9_-]+$/i.test(wanted) ? wanted : 'newcomer';
  const base = 'books/' + name + '/';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let data;
  try {
    const reply = await fetch(base + 'book.json', { cache: 'no-cache' });
    if (!reply.ok) throw new Error('HTTP ' + reply.status);
    data = await reply.json();
  } catch (err) {
    console.error('[wish-flipbooks] could not load', base, err);
    $('status').textContent = 'This book could not be opened. Please refresh, or visit wish-rp.com.';
    return;
  }

  const last = data.pages.length - 1;
  document.title = data.title;
  $('title').textContent = data.title;
  $('description').textContent = data.description || '';
  if (data.pdf) $('pdf').href = base + data.pdf; else $('pdf').hidden = true;
  $('slider').max = last;

  // ---- Build the pages ----
  const sheets = data.pages.map((page, i) => {
    const sheet = document.createElement('div');
    sheet.className = 'page';
    if (i === 0 || i === last) sheet.dataset.density = 'hard';
    const img = document.createElement('img');
    img.src = base + page.image;
    img.alt = page.title;
    img.draggable = false;
    sheet.append(img);
    for (const link of page.links || []) {
      const a = document.createElement('a');
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.title = link.label;
      a.setAttribute('aria-label', link.label);
      Object.assign(a.style, { left: link.x + '%', top: link.y + '%', width: link.w + '%', height: link.h + '%' });
      sheet.append(a);
    }
    return sheet;
  });
  const cover = sheets[0].firstChild;
  await cover.decode().catch(() => {});

  // ---- Fit the book to the window: two pages when wide, one when tall ----
  const ratio = data.pageWidth / data.pageHeight;
  const book = $('book');
  let single = false;
  function measure() {
    const w = $('stage').clientWidth - 24;
    const h = $('stage').clientHeight - 24;
    single = w < h * ratio * 1.35;
    document.body.classList.toggle('double', !single);
    const pageW = Math.floor(Math.min(single ? w : w / 2, h * ratio));
    book.style.width = pageW * (single ? 1 : 2) + 'px';
    book.style.height = Math.floor(pageW / ratio) + 'px';
  }
  measure();

  const asked = parseInt((location.hash.match(/page=(\d+)/) || [])[1], 10);
  const start = asked >= 1 ? Math.min(asked - 1, last) : 0;
  const flip = new St.PageFlip(book, {
    width: data.pageWidth, height: data.pageHeight, size: 'stretch',
    minWidth: single ? 100000 : 1, maxWidth: 100000, minHeight: 1, maxHeight: 100000,
    autoSize: false, showCover: true, startPage: start,
    flippingTime: 800, maxShadowOpacity: 0.5, mobileScrollSupport: false
  });

  // The library picks one or two pages from minWidth, so steer it to our choice.
  function applyMode() {
    flip.getSettings().minWidth = single ? 100000 : 1;
    book.style.minWidth = book.style.minHeight = '0';
  }

  // Centre a closed book; an open one already sits in the middle.
  function centre(page) {
    let shift = 0;
    if (!single && page === 0) shift = -25;
    if (!single && page === last) shift = 25;
    $('mover').style.transform = 'translateX(' + shift + '%)';
  }

  function visible() {
    const p = flip.getCurrentPageIndex();
    return single || p === 0 || p >= last ? [p] : [p, p + 1];
  }

  function refresh() {
    const shown = visible();
    const p = shown[0];
    $('slider').value = p;
    $('where').textContent = shown.map((n) => data.pages[n].title).join('  |  ');
    $('slider').setAttribute('aria-valuetext', $('where').textContent);
    $('prev').disabled = p === 0;
    $('next').disabled = shown[shown.length - 1] === last;
    centre(p);
    history.replaceState(null, '', '#page=' + (p + 1));
  }

  // ---- Page-turn sound, made in the browser so there is no audio file ----
  let audio = null;
  let soundOn = true;
  try { soundOn = localStorage.getItem('wish-flip-sound') !== 'off'; } catch (e) { /* storage blocked */ }
  function showSound() {
    $('sound').textContent = soundOn ? 'Sound on' : 'Sound off';
    $('sound').setAttribute('aria-pressed', soundOn);
  }
  function rustle() {
    if (!soundOn || !(navigator.userActivation ? navigator.userActivation.hasBeenActive : true)) return;
    audio = audio || new AudioContext();
    audio.resume();
    const time = 0.38;
    const buffer = audio.createBuffer(1, audio.sampleRate * time, audio.sampleRate);
    const wave = buffer.getChannelData(0);
    for (let i = 0; i < wave.length; i++) {
      const t = i / wave.length;
      wave[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) * (1 - t) * (0.6 + 0.4 * Math.sin(t * 60));
    }
    const source = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, audio.currentTime);
    filter.frequency.linearRampToValueAtTime(3800, audio.currentTime + time);
    gain.gain.value = 0.35;
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start();
  }

  // ---- Turning ----
  function go(step) {
    if ($('reader').open) return;
    if (calm) { step > 0 ? flip.turnToNextPage() : flip.turnToPrevPage(); refresh(); return; }
    step > 0 ? flip.flipNext('bottom') : flip.flipPrev('bottom');
  }
  flip.on('flip', refresh);
  flip.on('changeState', (e) => {
    if (e.data === 'flipping') { rustle(); centre(-1); }
    if (e.data === 'read') refresh();
  });
  flip.on('init', () => { refresh(); $('status').hidden = true; book.classList.add('ready'); });

  flip.loadFromHTML(sheets);
  applyMode();
  flip.update();

  let timer;
  new ResizeObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(() => { measure(); applyMode(); flip.update(); refresh(); }, 80);
  }).observe($('stage'));

  // ---- Controls ----
  $('prev').onclick = () => go(-1);
  $('next').onclick = () => go(1);
  $('slider').oninput = (e) => { flip.turnToPage(+e.target.value); refresh(); };
  $('sound').onclick = () => {
    soundOn = !soundOn;
    try { localStorage.setItem('wish-flip-sound', soundOn ? 'on' : 'off'); } catch (e) { /* storage blocked */ }
    showSound();
    rustle();
  };
  $('read').onclick = () => {
    $('readerPages').replaceChildren(...visible().map((n) => {
      const img = new Image();
      img.src = base + data.pages[n].image;
      img.alt = data.pages[n].title;
      return img;
    }));
    $('reader').showModal();
    $('readerPages').scrollTo(0, 0);
  };
  $('close').onclick = () => $('reader').close();
  if (document.fullscreenEnabled) {
    $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
    document.addEventListener('fullscreenchange', () => {
      $('full').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
    });
  } else $('full').hidden = true;
  addEventListener('keydown', (e) => {
    if (e.target === $('slider')) return;
    if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1);
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
  });
  addEventListener('hashchange', () => {
    const n = parseInt((location.hash.match(/page=(\d+)/) || [])[1], 10);
    if (n >= 1 && n <= last + 1) { flip.turnToPage(n - 1); refresh(); }
  });
  showSound();
})();
