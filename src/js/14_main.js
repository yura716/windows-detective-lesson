/* ============ ЗАГРУЗКА, ВХОД, ГОРЯЧИЕ КЛАВИШИ ============ */
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];
function mergeState(saved) {
  const f = freshState();
  const out = Object.assign(f, saved);
  out.player = Object.assign(freshState().player, saved.player || {});
  out.settings = Object.assign(freshState().settings, saved.settings || {});
  out.progress = Object.assign(freshState().progress, saved.progress || {});
  out.flags = Object.assign(freshState().flags, saved.flags || {});
  return out;
}

const Boot = {
  booted: false,
  async start() {
    const boot = $('#boot');
    boot.innerHTML = `<div class="boot-logo"><i></i><i></i><i></i><i></i></div><div class="spinner"><i></i><i></i><i></i><i></i><i></i></div>`;
    await sleep(1500);
    this.lock(false);
    boot.classList.add('gone');
    setTimeout(() => boot.remove(), 700);
  },
  lockEl() {
    const d = new Date();
    return h(`<div id="lockscreen" style="position:fixed;inset:0;z-index:99980" class="wp${S ? S.settings.wallpaper || 0 : 0}"><div class="lk-wrap"><div class="lk-time">${fmtTime(d)}</div><div class="lk-date">${d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</div><div class="lk-hint">Щёлкните или нажмите любую клавишу, чтобы войти</div></div></div>`);
  },
  lock(relock) {
    const el = this.lockEl();
    document.body.appendChild(el);
    const iv = setInterval(() => { const t = $('.lk-time', el); if (t) t.textContent = fmtTime(Date.now()); }, 5000);
    let gone = false;
    const go = () => {
      if (gone) return; gone = true; clearInterval(iv);
      window.removeEventListener('keydown', key, true);
      Snd.ac();
      if (relock) { el.remove(); return; }
      $('.lk-wrap', el).style.display = 'none';
      this.login(el);
    };
    const key = e => { e.preventDefault(); e.stopPropagation(); go(); };
    el.onclick = go;
    setTimeout(() => window.addEventListener('keydown', key, true), 300);
  },
  login(host) {
    const saved = Store.load();
    const savedName = saved && saved.player ? saved.player.name : '';
    let diff = saved && saved.player ? saved.player.difficulty : 'normal';
    const t = saved && TASKS[saved.progress ? saved.progress.idx : 0];
    const el = h(`<div class="login"><div class="ava"><div style="width:96px;height:96px">${ICON.detective}</div></div>
      <h1>${saved ? 'С возвращением, ' + esc(savedName) + '!' : 'Цифровой детектив'}</h1>
      <div class="sub">${saved ? `Расследование сохранено: ${t ? `глава ${t.ch + 1} «${esc(CHAPTERS[t.ch].title)}», задание «${esc(t.title)}»` : 'все задания выполнены'} · ${S ? '' : fmtDur(saved.playMs || 0).replace(/ \d+ с$/, '')} в игре` : 'NEXUS GAMES нужна ваша помощь: перед презентацией исчезли файлы игры ORION. Вам выдали копию компьютера разработчика. Всё, что вы сделаете здесь, происходит только внутри симулятора.'}</div>
      ${saved ? '' : `<input class="inp nm" maxlength="24" placeholder="Как вас зовут, детектив?" value="">
      <div class="diff">${Object.entries(DIFF).map(([k, d]) => `<label class="${k === diff ? 'on' : ''}" data-d="${k}"><b>${d.name}</b>${esc(d.desc)}</label>`).join('')}</div>`}
      <button class="go">${saved ? 'Продолжить расследование →' : 'Начать расследование →'}</button>
      ${saved ? '<div class="lnk restart">Начать заново (прогресс будет удалён)</div>' : ''}
      <div class="fs">⛶ Полноэкранный режим</div></div>`);
    host.appendChild(el);
    const nm = $('.nm', el);
    if (nm) { setTimeout(() => nm.focus(), 50); nm.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') $('.go', el).click(); }; }
    $$('.diff label', el).forEach(l => l.onclick = () => { diff = l.dataset.d; $$('.diff label', el).forEach(x => x.classList.toggle('on', x === l)); });
    $('.fs', el).onclick = () => { const d = document.documentElement; if (!document.fullscreenElement) (d.requestFullscreen || d.webkitRequestFullscreen || (() => { })).call(d); else document.exitFullscreen && document.exitFullscreen(); };
    const r = $('.restart', el);
    if (r) r.onclick = async () => { if (confirm('Удалить сохранённый прогресс и начать заново?')) { Store.clear(); location.reload(); } };
    $('.go', el).onclick = () => {
      if (saved) { S = mergeState(saved); VFS.load(S.vfs); }
      else {
        const name = (nm.value || '').trim().replace(/[<>]/g, '') || 'Агент';
        S = freshState(); S.player.name = name; S.player.difficulty = diff;
        buildFS();
      }
      Intake.prepare();
      Store.saveNow();
      host.classList.add('gone'); host.style.transition = 'opacity .5s'; host.style.opacity = '0';
      setTimeout(() => host.remove(), 500);
      this.initOS(!saved);
    };
  },
  initOS(isNew) {
    if (this.booted) return; this.booted = true;
    const defs = document.createElement('div');
    defs.setAttribute('aria-hidden', 'true');
    defs.style.cssText = 'position:absolute;left:-9999px;top:0;width:48px;height:48px;overflow:hidden;pointer-events:none';
    defs.innerHTML = [ICON.drive(true), ICON.drive(false), ICON.bin(true), ICON.bin(false), folderIcon('', false), folderIcon('', true),
      ...Object.values(ICON).filter(v => typeof v === 'string'), ...Object.keys(ARTS).map(k => artSVG(k, 48, 30))].map(s => `<div style="width:48px;height:48px">${s}</div>`).join('');
    document.body.insertBefore(defs, document.body.firstChild);
    Shell.init(); Desktop.init(); applyWallpaper(); Shell.updateXP();
    Snd.startup();
    Quest.start();
    setInterval(() => { if (S && !document.hidden) S.playMs += 1000; }, 1000);
    setInterval(() => { if (S) Store.save(); }, 15000);
    window.addEventListener('beforeunload', () => { if (S) Store.saveNow(); });
    window.addEventListener('keydown', routeKey);
    window.addEventListener('contextmenu', e => { if (!e.target.closest('input,textarea')) e.preventDefault(); });
    window.addEventListener('resize', () => WM.wins.forEach(w => Bus.emit('winresize', w)));
    void isNew;
  }
};

let konamiPos = 0;
function routeKey(e) {
  if (!S) return;
  konamiPos = e.code === KONAMI[konamiPos] ? konamiPos + 1 : (e.code === KONAMI[0] ? 1 : 0);
  if (konamiPos === KONAMI.length) { konamiPos = 0; Quest.secretEvent('konami'); }
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.shiftKey && e.code === 'KeyP') { e.preventDefault(); Teacher.open(); return; }
  if (ctrl && (e.code === 'KeyS' || e.code === 'KeyP' || e.code === 'KeyO')) e.preventDefault();
  if (e.key === 'F5' || e.key === 'F3') e.preventDefault();
  const modals = [...WM.wins.values()].filter(w => w.opt.modal);
  const top = modals[modals.length - 1];
  if (top) { if (top.onKey && top.onKey(e)) e.preventDefault(); return; }
  if (!$('#startmenu').classList.contains('hidden') && e.key === 'Escape') { Shell.toggleStart(false); return; }
  if (Ctx.el && e.key === 'Escape') { Ctx.hide(); return; }
  const typing = e.target.closest && e.target.closest('input,textarea,[contenteditable]');
  const win = WM.active();
  if (typing) {
    if (win && win.acceptTyping && win.onKey && (ctrl || e.key === 'Escape' || e.key === 'Enter') && win.onKey(e)) e.preventDefault();
    return;
  }
  if (e.altKey && e.key === 'F4' && win) { e.preventDefault(); win.close(); return; }
  if (win && !win.minimized) { if (win.onKey && win.onKey(e)) e.preventDefault(); return; }
  if (Desktop.key && Desktop.key(e)) e.preventDefault();
}

window.addEventListener('DOMContentLoaded', () => Boot.start());
