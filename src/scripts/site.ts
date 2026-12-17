import { shufflePhotos, takeCompatible } from './galleryQueue';
import { seguros } from '../data/seguros';
import { apresentacoes } from '../data/apresentacoes';
import { contato } from '../data/contato';

// No desktop, evitar que o atalho encubra os créditos do rodapé.
const floatingContact = document.querySelector<HTMLElement>('.whatsapp-float');
if (floatingContact) {
  const mobile = window.matchMedia('(max-width: 767px)');
  let frame = 0;
  const updateContactOverlap = () => {
    frame = 0;
    if (mobile.matches || document.activeElement === floatingContact) { floatingContact.classList.remove('content-overlap'); return; }
    const a = floatingContact.getBoundingClientRect();
    const targets = '.footer-bottom span';
    const overlaps = [...document.querySelectorAll<HTMLElement>(targets)].some(element => {
      if (!element.getClientRects().length) return false;
      const b = element.getBoundingClientRect();
      return b.width > 0 && b.height > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    });
    floatingContact.classList.toggle('content-overlap', overlaps);
  };
  const scheduleContactOverlap = () => { if (!frame) frame = requestAnimationFrame(updateContactOverlap); };
  window.addEventListener('scroll', scheduleContactOverlap, { passive: true });
  window.addEventListener('resize', scheduleContactOverlap);
  document.addEventListener('toggle', scheduleContactOverlap, true);
  scheduleContactOverlap();
}
document.addEventListener('pointerdown', () => { document.documentElement.dataset.inputModality = 'pointer'; }, true);
document.addEventListener('keydown', event => { if (!event.metaKey && !event.ctrlKey && !event.altKey) document.documentElement.dataset.inputModality = 'keyboard'; }, true);

// Mantém os links de âncora utilizáveis sem acrescentar fragmentos ao endereço.
document.addEventListener('click', event => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
  const fragment = link.getAttribute('href');
  if (!fragment || fragment.length < 2) return;
  let id: string;
  try { id = decodeURIComponent(fragment.slice(1)); } catch { return; }
  const destination = document.getElementById(id);
  if (!destination) return;
  event.preventDefault();
  if (document.documentElement.dataset.inputModality === 'keyboard') {
    if (!destination.hasAttribute('tabindex')) {
      destination.setAttribute('tabindex', '-1');
      destination.addEventListener('blur', () => destination.removeAttribute('tabindex'), { once: true });
    }
    destination.focus({ preventScroll: true });
  }
  destination.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
});

const panel = document.querySelector<HTMLElement>('#menu-painel');
const overlay = document.querySelector<HTMLElement>('[data-menu-overlay]');
const toggles = [...document.querySelectorAll<HTMLButtonElement>('[data-menu-open]')];
const closeButton = document.querySelector<HTMLButtonElement>('[data-menu-close]');
let lastFocused: HTMLElement | null = null;
let hideTimer: number | undefined;
let blockHoverUntilLeave = false;
let openedByHover = false;
let hoverReadyAt = 0;
let leaveTimer: number | undefined;
let pointerX = -1, pointerY = -1;
document.addEventListener('pointermove', event => { if (event.pointerType === 'mouse') { pointerX = event.clientX; pointerY = event.clientY; } });
function closeMenu(restoreFocus = true) {
  if (!panel || !overlay) return;
  if (!panel.classList.contains('is-open')) return;
  const trigger = toggles.find(button => button.getBoundingClientRect().width > 0);
  const rect = trigger?.getBoundingClientRect();
  blockHoverUntilLeave = !!rect && pointerX >= rect.left && pointerX <= rect.right && pointerY >= rect.top && pointerY <= rect.bottom;
  panel.classList.remove('is-open'); overlay.classList.remove('is-open'); panel.setAttribute('aria-hidden', 'true'); panel.inert = true;
  document.body.classList.remove('menu-open'); toggles.forEach(button => button.setAttribute('aria-expanded', 'false'));
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => { if (!panel.classList.contains('is-open')) overlay.hidden = true; }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700);
  window.clearTimeout(leaveTimer);
  if (restoreFocus && !openedByHover) lastFocused?.focus();
}
function openMenu(button: HTMLButtonElement, byHover = false) {
  if (!panel || !overlay || panel.classList.contains('is-open')) return;
  window.clearTimeout(hideTimer);
  openedByHover = byHover; hoverReadyAt = performance.now() + (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
  lastFocused = button; overlay.hidden = false; panel.inert = false; panel.setAttribute('aria-hidden', 'false');
  document.body.classList.add('menu-open'); toggles.forEach(item => item.setAttribute('aria-expanded', 'true'));
  requestAnimationFrame(() => { panel.classList.add('is-open'); overlay.classList.add('is-open'); }); if (!byHover) closeButton?.focus();
}
toggles.forEach(button => button.addEventListener('click', () => openMenu(button)));
toggles.forEach(button => {
  button.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse' && !blockHoverUntilLeave && window.matchMedia('(min-width: 768px)').matches) openMenu(button, true);
  });
  button.addEventListener('pointerleave', () => { blockHoverUntilLeave = false; });
});
closeButton?.addEventListener('click', () => closeMenu()); overlay?.addEventListener('click', () => closeMenu());
closeButton?.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse' && window.matchMedia('(min-width: 768px)').matches && performance.now() >= hoverReadyAt) closeMenu(false); });
panel?.addEventListener('pointerenter', () => window.clearTimeout(leaveTimer));
overlay?.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 768px)').matches || performance.now() < hoverReadyAt || !panel?.classList.contains('is-open')) return;
  if (event.clientX > panel.getBoundingClientRect().right) {
    if (leaveTimer === undefined) leaveTimer = window.setTimeout(() => { leaveTimer = undefined; closeMenu(false); }, 100);
  }
});
panel?.addEventListener('pointerenter', () => { window.clearTimeout(leaveTimer); leaveTimer = undefined; });
panel?.querySelectorAll('a:not([data-menu-service])').forEach(link => link.addEventListener('click', () => closeMenu()));
document.addEventListener('keydown', event => {
  if (!panel?.classList.contains('is-open')) return;
  if (event.key === 'Escape') { event.preventDefault(); closeMenu(); }
  if (event.key === 'Tab') {
    const focusable = [...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
});
const form = document.querySelector<HTMLFormElement>('#form-cotacao');
const experience = document.querySelector<HTMLElement>('#service-experience');
if (experience) {
  const dialog = experience;
  const close = dialog.querySelector<HTMLButtonElement>('.service-close')!;
  const quote = dialog.querySelector<HTMLButtonElement>('.service-quote')!;
  const picture = dialog.querySelector<HTMLImageElement>('.service-main-image')!;
  const brand = document.querySelector<HTMLElement>('.service-transition-brand')!;
  const products = document.querySelector<HTMLElement>('.products')!;
  const background = [...document.body.children].filter((element): element is HTMLElement => element instanceof HTMLElement && element !== dialog && element !== brand && element.tagName !== 'SCRIPT');
  const originalInert = new Map<HTMLElement, boolean>();
  let previous: HTMLElement | null = null, chosen = 0, state: 'closed' | 'loading' | 'open' | 'closing' = 'closed', token = 0;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wait = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, motion.matches ? 0 : ms));
  async function finishClose(toQuote = false) {
    const wasOpen = state === 'open'; const ticket = ++token; state = 'closing'; dialog.classList.remove('is-open');
    if (wasOpen) await wait(800);
    if (ticket !== token) return;
    dialog.inert = true; dialog.classList.remove('is-mounted'); dialog.setAttribute('aria-hidden', 'true');
    brand.classList.remove('is-visible'); await wait(250);
    if (ticket !== token) return;
    products.classList.remove('service-leaving'); await wait(350);
    if (ticket !== token) return;
    background.forEach(element => { element.inert = originalInert.get(element) ?? false; }); originalInert.clear(); document.body.classList.remove('service-active'); state = 'closed';
    if (toQuote) { const select = form?.querySelector<HTMLSelectElement>('select[name="seguro"]'); if (select) { select.value = seguros[chosen].title; select.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('#cotacao')?.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth' }); }
    else previous?.focus({ preventScroll: true });
  }
  async function showService(index: number, trigger: HTMLElement) {
    if (state !== 'closed' || !seguros[index] || !apresentacoes[index]) return;
    state = 'loading'; const ticket = ++token, data = apresentacoes[index]; chosen = index; previous = trigger;
    background.forEach(element => { originalInert.set(element, element.inert); element.inert = true; }); document.body.classList.add('service-active'); products.classList.add('service-leaving');
    const image = new Image(); image.src = `/imagens/servicos/${data.image}.webp`;
    try { await Promise.all([image.decode(), wait(350)]); } catch { if (ticket === token) void finishClose(); return; }
    if (ticket !== token || state !== 'loading') return;
    brand.classList.add('is-visible'); await wait(400);
    if (ticket !== token || state !== 'loading') return;
    chosen = index; previous = trigger; picture.src = image.src;
    picture.dataset.serviceIndex = String(index);
    picture.style.objectPosition = ['76% 50%', '50% 50%', '50% 50%', '50% 50%', '50% 50%', '47% 50%'][index];
    dialog.querySelector<HTMLElement>('.service-label')!.textContent = seguros[index].title;
    const heading = dialog.querySelector<HTMLElement>('#service-title')!;
    const highlights = ['em movimento.', 'você construiu.', 'proteção.', 'o mesmo espaço.', 'mais importa.', 'seus planos.'];
    const emphasized = highlights[index], start = data.heading.lastIndexOf(emphasized);
    heading.replaceChildren(document.createTextNode(data.heading.slice(0, start)));
    const accent = document.createElement('span'); accent.className = 'service-title-accent'; accent.textContent = emphasized; heading.append(accent);
    dialog.querySelector<HTMLElement>('.service-intro')!.textContent = data.intro;
    dialog.querySelector<HTMLElement>('.service-note')!.textContent = index === 5 ? 'As coberturas estão sujeitas às condições da apólice contratada. Consórcios possuem regras próprias.' : 'As coberturas estão sujeitas às condições da apólice contratada.';
    const list = dialog.querySelector<HTMLElement>('.service-list')!; list.replaceChildren();
    data.benefits.forEach(text => { const li = document.createElement('li'); const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true'); icon.innerHTML = '<path d="m5 12 4 4L19 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'; li.append(icon, document.createTextNode(text)); list.append(li); });
    dialog.inert = false; dialog.setAttribute('aria-hidden', 'false'); dialog.scrollTop = 0; state = 'open'; dialog.classList.add('is-mounted');
    requestAnimationFrame(() => {
      if (state !== 'open' || ticket !== token) return;
      dialog.classList.add('is-open');
      if (motion.matches) {
        let frames = 0;
        const focusWhenVisible = () => {
          if (state !== 'open' || ticket !== token) return;
          if (document.activeElement === document.body) close.focus({ preventScroll: true });
          if (++frames < 12) requestAnimationFrame(focusWhenVisible);
        };
        requestAnimationFrame(focusWhenVisible);
      } else close.focus({ preventScroll: true });
    });
  }
  function hideService(toQuote = false) {
    if (state !== 'open' && state !== 'loading') return;
    void finishClose(toQuote);
  }
  document.querySelectorAll<HTMLButtonElement>('.service-open').forEach(button => button.addEventListener('click', () => { void showService(Number(button.dataset.serviceIndex), button); }));
  let menuServicePending = false;
  panel?.querySelectorAll<HTMLAnchorElement>('[data-menu-service]').forEach(link => link.addEventListener('click', async event => {
    event.preventDefault();
    if (menuServicePending || state !== 'closed' || !panel.classList.contains('is-open')) return;
    const index = Number(link.dataset.menuService);
    const trigger = document.querySelector<HTMLButtonElement>(`.service-open[data-service-index="${index}"]`);
    if (!trigger) return;
    menuServicePending = true;
    closeMenu(false);
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    await Promise.all(panel.getAnimations().map(animation => animation.finished.catch(() => undefined)));
    if (panel.classList.contains('is-open')) { menuServicePending = false; return; }
    const target = Math.max(0, products.getBoundingClientRect().top + window.scrollY - 80);
    const instant = motion.matches || Math.abs(window.scrollY - target) < 1;
    if (!instant) {
      await new Promise<void>(resolve => {
        if (typeof window.onscrollend !== 'undefined') window.addEventListener('scrollend', () => resolve(), { once: true });
        else {
          let last = window.scrollY, stable = 0;
          const observe = () => {
            const current = window.scrollY;
            stable = Math.abs(current - last) < 0.5 ? stable + 1 : 0;
            last = current;
            if (stable >= 6) resolve(); else requestAnimationFrame(observe);
          };
          requestAnimationFrame(observe);
        }
        window.scrollTo({ top: target, behavior: 'smooth' });
      });
    } else window.scrollTo({ top: target, behavior: 'instant' });
    if (!panel.classList.contains('is-open')) void showService(index, trigger);
    menuServicePending = false;
  }));
  close.addEventListener('click', () => hideService()); quote.addEventListener('click', () => hideService(true));
  document.addEventListener('keydown', event => {
    if (state !== 'open' && state !== 'loading') return;
    if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); hideService(); }
    if (event.key === 'Tab') { if (state === 'loading') { event.preventDefault(); return; } const elements = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')]; const first = elements[0], last = elements[elements.length - 1]; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); } }
  }, true);
}
form?.addEventListener('submit', event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const values = new FormData(form);
  const get = (key: string) => String(values.get(key) ?? '').trim();
  const name = form.querySelector<HTMLInputElement>('[name="nome"]');
  const telephone = form.querySelector<HTMLInputElement>('[name="telefone"]');
  for (const field of [name, telephone]) {
    if (field && !field.value.trim()) { field.setCustomValidity('Preencha este campo.'); field.reportValidity(); field.setCustomValidity(''); return; }
  }
  const lines = ['🟢 MULTILIFE SEGUROS — NOVA COTAÇÃO', '', `Nome: ${get('nome')}`, `Telefone: ${get('telefone')}`, `E-mail: ${get('email')}`, `Modalidade: ${get('seguro')}`];
  const message = get('mensagem');
  if (message) lines.push('', `Mensagem: ${message}`);
  window.location.assign(`https://wa.me/${contato.whatsappDestino}?text=${encodeURIComponent(lines.join('\n'))}`);
});
const statementPause = document.querySelector<HTMLButtonElement>('.statement-pause');
document.querySelector<HTMLButtonElement>('.partners-pause')?.addEventListener('click', event => { const button = event.currentTarget as HTMLButtonElement; const paused = button.getAttribute('aria-pressed') !== 'true'; button.setAttribute('aria-pressed', String(paused)); button.textContent = paused ? 'Retomar movimento das seguradoras' : 'Pausar movimento das seguradoras'; button.closest('.partners')?.classList.toggle('is-paused', paused); });
document.querySelector<HTMLButtonElement>('.map-activate')?.addEventListener('click', event => { const map = (event.currentTarget as HTMLButtonElement).closest('.location-map'); map?.classList.add('is-active'); map?.querySelector<HTMLIFrameElement>('iframe')?.focus(); });
const statementTracks = [...document.querySelectorAll<HTMLElement>('.statement-track')];
const updateStatementSpeed = () => statementTracks.forEach(track => {
  const group = track.querySelector<HTMLElement>('.statement-group');
  if (group) track.style.setProperty('--statement-duration', `${group.getBoundingClientRect().width / 60}s`);
});
if (statementTracks.length) {
  void document.fonts.ready.then(updateStatementSpeed);
  if ('ResizeObserver' in window) {
    const statementResize = new ResizeObserver(updateStatementSpeed);
    statementTracks.forEach(track => { const group = track.querySelector<HTMLElement>('.statement-group'); if (group) statementResize.observe(group); });
  }
}
statementPause?.addEventListener('click', () => {
  const paused = statementPause.getAttribute('aria-pressed') !== 'true';
  statementPause.setAttribute('aria-pressed', String(paused));
  statementPause.textContent = paused ? 'Retomar movimento das frases' : 'Pausar movimento das frases';
  statementPause.closest('.statement')?.classList.toggle('statement-paused', paused);
});
const indicatorSection = document.querySelector<HTMLElement>('.indicators');
if (indicatorSection && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect(); indicatorSection.classList.add('indicators-active');
    indicatorSection.querySelectorAll<HTMLElement>('[data-count]').forEach((element, index) => {
      const target = Number(element.dataset.count), prefix = element.dataset.prefix ?? '', suffix = element.dataset.suffix ?? '';
      element.textContent = `${prefix}0${suffix}`;
      window.setTimeout(() => {
        const start = performance.now();
        const tick = (now: number) => { const progress = Math.min((now - start) / 1800, 1); const eased = 1 - Math.pow(1 - progress, 3); element.textContent = `${prefix}${Math.round(target * eased)}${suffix}`; if (progress < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      }, index * 150);
    });
  }, { threshold: .2 });
  observer.observe(indicatorSection);
}
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('motion-ready');
  const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } }), { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
}
const portraits = document.querySelector<HTMLElement>('.hero-portraits');
const editorialArt = document.querySelector<HTMLElement>('.editorial-art');
if (editorialArt && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  editorialArt.classList.add('motion-prepared');
  const editorialObserver = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { editorialArt.classList.add('motion-visible'); editorialObserver.disconnect(); } }, { threshold: .15 });
  editorialObserver.observe(editorialArt);
  let editorialFrame = 0;
  window.addEventListener('scroll', () => {
    if (editorialFrame) return;
    editorialFrame = requestAnimationFrame(() => {
      const rect = editorialArt.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < innerHeight) {
        const shift = Math.max(-8, Math.min(8, (innerHeight / 2 - (rect.top + rect.height / 2)) * .015));
        editorialArt.querySelector<HTMLElement>('.photo-one')?.style.setProperty('--editorial-shift', `${shift}px`);
        editorialArt.querySelector<HTMLElement>('.photo-two')?.style.setProperty('--editorial-shift', `${-shift * .6}px`);
      }
      editorialFrame = 0;
    });
  }, { passive: true });
}
const hero = document.querySelector<HTMLElement>('.hero');
const portraitLayers = [...document.querySelectorAll<HTMLElement>('.portrait-motion')];
if (portraits && hero && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let x = 0, y = 0, scroll = 0, frame = 0;
  const render = () => {
    portraitLayers.forEach((layer, i) => { const depth = i === 0 ? 1 : 1.55; layer.style.setProperty('--x', `${x * depth}px`); layer.style.setProperty('--y', `${y * depth}px`); layer.style.setProperty('--scroll', `${scroll * (i === 0 ? 1 : .55)}px`); });
    frame = 0;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };
  portraits.addEventListener('pointermove', event => { if (event.pointerType !== 'mouse') return; const rect = portraits.getBoundingClientRect(); x = ((event.clientX - rect.left) / rect.width - .5) * 9; y = ((event.clientY - rect.top) / rect.height - .5) * 9; schedule(); });
  portraits.addEventListener('pointerleave', () => { x = 0; y = 0; schedule(); });
  window.addEventListener('scroll', () => { scroll = Math.min(window.scrollY, hero.offsetHeight) * .025; schedule(); }, { passive: true });
}

type GalleryPhoto = { src: string; position: string };
const galleryPhotos: GalleryPhoto[] = [
  { src: '/imagens/hero-v4/cliente-onix.webp', position: '50% 37%' },
  { src: '/imagens/hero-v4/cliente-residencial.webp', position: '50% 36%' },
  { src: '/imagens/hero-v4/cliente-familia.webp', position: '50% 45%' },
  { src: '/imagens/hero-v4/cliente-condominio.webp', position: '50% 36%' },
  { src: '/imagens/hero-v4/cliente-empresarial.webp', position: '52% 43%' },
  { src: '/imagens/hero-v4/cliente-consorcio.webp', position: '28% 37%' },
  { src: '/imagens/hero-v4/cliente-frota.webp', position: '50% 40%' },
  { src: '/imagens/hero-v4/cliente-velho.webp', position: '68% 45%' },
];
const slots = [...document.querySelectorAll<HTMLElement>('[data-gallery-slot]')];
const pauseGallery = document.querySelector<HTMLButtonElement>('.gallery-pause');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if (slots.length === 2 && pauseGallery && hero) {
  const button = pauseGallery;
  const visibleImages = slots.map(slot => [...slot.querySelectorAll<HTMLImageElement>('img')]);
  const current = [-1, -1];
  let queue: number[] = [];
  let activeLayer = [0, 0], nextSlot = 0, timer: number | undefined;
  let userPaused = false, inView = false, busy = false, initialized = false, generation = 0;
  const takeNext = () => takeCompatible(queue, current, galleryPhotos.length);
  const loadPhoto = async (photo: GalleryPhoto) => { const img = new Image(); img.src = photo.src; await img.decode(); };
  const running = () => initialized && !userPaused && !reducedMotion.matches && !document.hidden && inView;
  const scheduleGallery = (delay = 4000) => { window.clearTimeout(timer); if (running() && !busy) timer = window.setTimeout(advanceGallery, delay); };
  async function advanceGallery() {
    if (!running() || busy) return;
    const chosen = takeNext(); if (chosen === undefined) return;
    busy = true; const turn = generation; let switched = false;
    try {
      const photo = galleryPhotos[chosen]; await loadPhoto(photo);
      if (!running() || turn !== generation) { queue.unshift(chosen); return; }
      const layer = 1 - activeLayer[nextSlot], image = visibleImages[nextSlot][layer], previous = visibleImages[nextSlot][activeLayer[nextSlot]];
      image.src = photo.src; image.style.objectPosition = photo.position; await image.decode();
      if (!running() || turn !== generation) { queue.unshift(chosen); return; }
      image.classList.add('is-current'); previous.classList.remove('is-current');
      activeLayer[nextSlot] = layer; current[nextSlot] = chosen; nextSlot = 1 - nextSlot;
      switched = true;
      await new Promise(resolve => window.setTimeout(resolve, 650));
    } catch { queue.unshift(chosen); } finally { busy = false; scheduleGallery(switched ? 3350 : 4000); }
  }
  const updatePause = () => { button.setAttribute('aria-pressed', String(userPaused)); button.textContent = userPaused ? 'Retomar galeria' : 'Pausar galeria'; button.setAttribute('aria-label', userPaused ? 'Retomar galeria de fotografias' : 'Pausar galeria de fotografias'); };
  button.addEventListener('click', () => { userPaused = !userPaused; generation++; updatePause(); scheduleGallery(); });
  document.addEventListener('visibilitychange', () => { generation++; scheduleGallery(); });
  reducedMotion.addEventListener('change', () => { generation++; scheduleGallery(); });
  const observer = new IntersectionObserver(entries => { inView = entries.some(entry => entry.isIntersecting); generation++; scheduleGallery(); }, { threshold: .1 });
  observer.observe(hero);
  queue = shufflePhotos(galleryPhotos.length);
  const first = takeNext()!; current[0] = first;
  const second = takeNext()!;
  Promise.all([loadPhoto(galleryPhotos[first]), loadPhoto(galleryPhotos[second])]).then(() => {
    [first, second].forEach((photoIndex, i) => { const image = visibleImages[i][0], photo = galleryPhotos[photoIndex]; image.src = photo.src; image.style.objectPosition = photo.position; current[i] = photoIndex; });
    initialized = true; scheduleGallery();
  }).catch(() => { current[0] = 0; current[1] = 3; queue = galleryPhotos.map((_, i) => i).filter(i => !current.includes(i)); initialized = true; scheduleGallery(); });
}
