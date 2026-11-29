/* ============ ОКОННЫЙ МЕНЕДЖЕР ============ */
const Apps = {}; // реестр приложений: { id: {name, icon, launch(arg), pinned, start} }
function registerApp(id, def) { Apps[id] = Object.assign({ id }, def); }

const WM = {
  wins: new Map(), z: 100, activeId: null, seq: 0,
  open(o) {
    if (o.single) {
      const ex = [...this.wins.values()].find(w => w.single === o.single);
      if (ex) { ex.restore(); ex.focus(); if (o.onReuse) o.onReuse(ex); return ex; }
    }
    const id = 'w' + (++this.seq);
    const area = $('#windows').getBoundingClientRect();
    const w = Math.min(o.w || 800, area.width - 20), hh = Math.min(o.h || 520, area.height - 20);
    const n = this.wins.size;
    let x = o.x ?? Math.round((area.width - w) / 2 + ((n % 6) - 2) * 28);
    let y = o.y ?? Math.round(Math.max(10, (area.height - hh) / 2 - 20 + ((n % 6) - 2) * 24));
    x = clamp(x, 0, Math.max(0, area.width - w)); y = clamp(y, 0, Math.max(0, area.height - hh));
    const el = h(`<div class="win" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px">
      <div class="titlebar"><span class="tb-ic">${o.icon || ''}</span><span class="tb-title">${esc(o.title || '')}</span>
        <div class="tb-btns">${o.modal ? '' : `<button class="mn" title="Свернуть">${UI.min}</button>`}${o.noMax || o.modal ? '' : `<button class="mx" title="Развернуть">${UI.max}</button>`}<button class="cls" title="Закрыть">${UI.close}</button></div></div>
      <div class="win-body ${o.mica ? 'mica' : ''}"></div>
      ${o.resizable === false ? '' : '<div class="rs rs-r"></div><div class="rs rs-b"></div><div class="rs rs-l"></div><div class="rs rs-br"></div>'}</div>`);
    const win = {
      id, el, app: o.app, single: o.single, opt: o, body: $('.win-body', el), onKey: null, cleanup: [], minimized: false,
      setTitle(t) { $('.tb-title', el).textContent = t; WM.renderTaskbar(); },
      setIcon(svg) { $('.tb-ic', el).innerHTML = svg; },
      focus: () => this.focus(id), close: (force) => this.close(id, force), min: () => this.minimize(id), restore: () => this.restore(id),
      toggleMax: () => { el.classList.toggle('max'); const b = $('.mx', el); if (b) b.innerHTML = el.classList.contains('max') ? UI.unmax : UI.max; Bus.emit('winresize', win); },
      shake() { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    };
    this.wins.set(id, win);
    (o.modal ? $('#modal-layer') : $('#windows')).appendChild(el);
    if (o.modal) $('#modal-layer').classList.add('on');
    el.addEventListener('mousedown', () => this.focus(id), true);
    const tb = $('.titlebar', el);
    tb.addEventListener('mousedown', e => { if (e.target.closest('.tb-btns') || e.button !== 0) return; this.drag(win, e); });
    tb.addEventListener('dblclick', e => { if (!e.target.closest('.tb-btns') && !o.noMax && !o.modal) win.toggleMax(); });
    $('.cls', el).onclick = () => win.close();
    const mn = $('.mn', el); if (mn) mn.onclick = e => { e.stopPropagation(); win.min(); };
    const mx = $('.mx', el); if (mx) mx.onclick = () => win.toggleMax();
    $$('.rs', el).forEach(r => r.addEventListener('mousedown', e => this.resize(win, e, r.className.split(' ')[1].slice(3))));
    if (o.max) win.toggleMax();
    try { o.body && o.body(win.body, win); } catch (e) { console.error(e); }
    this.focus(id);
    this.renderTaskbar();
    return win;
  },
  focus(id) {
    const win = this.wins.get(id); if (!win) return;
    if (this.activeId === id && win.el.style.zIndex) return;
    win.el.style.zIndex = ++this.z;
    this.activeId = id;
    this.wins.forEach(w => w.el.classList.toggle('inactive', w.id !== id));
    this.renderTaskbar();
  },
  blurAll() { this.activeId = null; this.wins.forEach(w => w.el.classList.add('inactive')); this.renderTaskbar(); },
  active() { return this.wins.get(this.activeId); },
  async close(id, force) {
    const win = this.wins.get(id); if (!win) return;
    if (!force && win.opt.beforeClose) { const ok = await win.opt.beforeClose(win); if (!ok) return; }
    win.cleanup.forEach(f => { try { f(); } catch (e) { } });
    win.opt.onClose && win.opt.onClose(win);
    this.wins.delete(id);
    win.el.classList.add('closing');
    setTimeout(() => win.el.remove(), 140);
    if (win.opt.modal && ![...this.wins.values()].some(w => w.opt.modal)) $('#modal-layer').classList.remove('on');
    if (this.activeId === id) {
      this.activeId = null;
      const top = [...this.wins.values()].filter(w => !w.minimized).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
      if (top) this.focus(top.id);
    }
    this.renderTaskbar();
  },
  minimize(id) {
    const win = this.wins.get(id); if (!win || win.opt.modal) return;
    win.minimized = true; win.el.classList.add('minimizing');
    setTimeout(() => { if (win.minimized) { win.el.style.visibility = 'hidden'; win.el.classList.remove('minimizing'); } }, 190);
    if (this.activeId === id) this.activeId = null;
    this.renderTaskbar();
  },
  restore(id) {
    const win = this.wins.get(id); if (!win) return;
    if (win.minimized) { win.minimized = false; win.el.classList.remove('minimizing'); win.el.style.visibility = ''; win.el.style.animation = 'none'; void win.el.offsetWidth; win.el.style.animation = ''; }
  },
  drag(win, e) {
    const el = win.el, sx = e.clientX, sy = e.clientY;
    let ox = el.offsetLeft, oy = el.offsetTop, moved = false;
    const shield = h('<div id="drag-shield"></div>'); document.body.appendChild(shield);
    const mv = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
      if (!moved && el.classList.contains('max')) { // «отклеить» развёрнутое окно
        const ratio = (sx - el.offsetLeft) / el.offsetWidth;
        win.toggleMax(); ox = sx - el.offsetWidth * ratio; oy = 0;
      }
      moved = true;
      const area = $('#windows').getBoundingClientRect();
      el.style.left = clamp(ox + dx, -el.offsetWidth + 80, area.width - 80) + 'px';
      el.style.top = clamp(oy + dy, 0, area.height - 32) + 'px';
    };
    const up = ev => {
      shield.remove(); window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up);
      if (moved && ev.clientY <= 2 && !win.opt.noMax && !win.opt.modal) { el.style.top = '40px'; win.toggleMax(); }
    };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  },
  resize(win, e, dir) {
    e.preventDefault(); e.stopPropagation();
    const el = win.el, sx = e.clientX, sy = e.clientY, ow = el.offsetWidth, oh = el.offsetHeight, ol = el.offsetLeft;
    const minW = win.opt.minW || 320, minH = win.opt.minH || 200;
    const shield = h('<div id="drag-shield"></div>'); shield.style.cursor = getComputedStyle(e.target).cursor; document.body.appendChild(shield);
    const mv = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (dir === 'r' || dir === 'br') el.style.width = Math.max(minW, ow + dx) + 'px';
      if (dir === 'b' || dir === 'br') el.style.height = Math.max(minH, oh + dy) + 'px';
      if (dir === 'l') { const nw = Math.max(minW, ow - dx); el.style.width = nw + 'px'; el.style.left = (ol + ow - nw) + 'px'; }
    };
    const up = () => { shield.remove(); window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); Bus.emit('winresize', win); };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
  },
  byApp(app) { return [...this.wins.values()].filter(w => w.app === app); },

  /* ---------- панель задач ---------- */
  pinned: ['explorer', 'mail', 'detective', 'archiver', 'notepad'],
  renderTaskbar() {
    const c = $('#tb-apps'); if (!c) return;
    const ids = [...this.pinned];
    this.wins.forEach(w => { if (w.app && !ids.includes(w.app) && !w.opt.modal) ids.push(w.app); });
    c.innerHTML = '';
    ids.forEach(app => {
      const def = Apps[app]; if (!def) return;
      const ws = this.byApp(app).filter(w => !w.opt.modal);
      const active = ws.some(w => w.id === this.activeId);
      const b = h(`<div class="tbi ${ws.length ? 'open' : ''} ${active ? 'active' : ''}" data-app="${app}"><span style="width:24px;height:24px">${def.icon}</span></div>`);
      if (app === 'mail') { const u = Mail.unread(); if (u) b.appendChild(h(`<span class="badge">${u}</span>`)); }
      if (app === 'detective' && Quest.attention) b.classList.add('attn');
      b.onclick = () => {
        if (!ws.length) return def.launch();
        const top = ws.sort((a, b2) => b2.el.style.zIndex - a.el.style.zIndex)[0];
        if (top.id === this.activeId && !top.minimized) top.min();
        else { top.restore(); top.focus(); }
      };
      b.oncontextmenu = e => {
        e.preventDefault();
        const items = [{ t: def.name, ic: def.icon, act: () => def.launch() }];
        if (ws.length) items.push({ sep: true }, { t: ws.length > 1 ? 'Закрыть все окна' : 'Закрыть окно', act: () => ws.forEach(w => w.close()) });
        Ctx.show(e.clientX, e.clientY - 10 - (items.length * 30), items);
      };
      tip(b, def.name + (ws.length > 1 ? ` (${ws.length})` : ''));
      c.appendChild(b);
    });
  }
};
function tip(el, text) {
  let t = null, tm;
  el.addEventListener('mouseenter', () => { tm = setTimeout(() => { const r = el.getBoundingClientRect(); t = h(`<div class="tb-tip">${esc(typeof text === 'function' ? text() : text)}</div>`); document.body.appendChild(t); t.style.left = (r.left + r.width / 2 - t.offsetWidth / 2) + 'px'; t.style.top = (r.top - t.offsetHeight - 8) + 'px'; }, 450); });
  el.addEventListener('mouseleave', () => { clearTimeout(tm); t && t.remove(); t = null; });
  el.addEventListener('mousedown', () => { clearTimeout(tm); t && t.remove(); t = null; });
}

/* ============ УВЕДОМЛЕНИЯ ============ */
const Toast = {
  show(o) {
    if (!o.silent) (o.kind === 'bad' ? Snd.error() : o.kind === 'ach' ? null : Snd.notify());
    const el = h(`<div class="toast ${o.kind || ''}"><div class="t-app"><span style="width:16px;height:16px">${o.ic || ICON.info}</span>${esc(o.app || 'Windows')}</div><div class="t-title">${esc(o.title || '')}</div><div class="t-text">${o.html || esc(o.text || '')}</div></div>`);
    const box = $('#toasts'); box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 300); };
    el.onclick = () => { kill(); o.onClick && o.onClick(); };
    setTimeout(kill, o.timeout || 6000);
    if (S && !o.noLog) { S.notifications.unshift({ app: o.app, title: o.title, text: o.text || '', at: Date.now() }); S.notifications = S.notifications.slice(0, 40); }
  }
};

/* ============ КОНТЕКСТНОЕ МЕНЮ ============ */
const Ctx = {
  el: null,
  show(x, y, items, top) {
    this.hide();
    const root = this.build(items, top);
    $('#ctxmenu').appendChild(root);
    this.place(root, x, y);
    this.el = root;
    setTimeout(() => {
      this._off = ev => { if (!ev.target.closest('.ctx')) this.hide(); };
      window.addEventListener('mousedown', this._off, true);
    });
  },
  place(el, x, y) {
    const W = innerWidth, H = innerHeight - 48;
    const r = el.getBoundingClientRect();
    el.style.left = clamp(x + r.width > W ? x - r.width : x, 4, W - r.width - 4) + 'px';
    el.style.top = clamp(y + r.height > H ? y - r.height : y, 4, H - r.height - 4) + 'px';
  },
  build(items, top) {
    const m = h('<div class="ctx"></div>');
    if (top && top.length) {
      const bar = h('<div class="ctx-top"></div>');
      top.forEach(b => { const btn = h(`<button title="${esc(b.t)}" ${b.dis ? 'disabled' : ''}>${b.ic}</button>`); btn.onclick = () => { this.hide(); b.act(); }; bar.appendChild(btn); });
      m.appendChild(bar);
    }
    items.filter(Boolean).forEach(it => {
      if (it.sep) { m.appendChild(h('<div class="sep"></div>')); return; }
      const row = h(`<div class="ci ${it.dis ? 'dis' : ''}"><span class="cic">${it.chk ? UI.check : (it.ic || '')}</span><span class="lbl">${esc(it.t)}</span>${it.sc ? `<span class="sc">${esc(it.sc)}</span>` : ''}${it.sub ? `<span class="arr">${UI.chevron}</span>` : ''}</div>`);
      if (it.sub) {
        let sub = null;
        row.onmouseenter = () => {
          $$('.ctx.sub', $('#ctxmenu')).forEach(s => { if (!s.contains(row)) s.remove(); });
          sub = this.build(it.sub); sub.classList.add('sub'); $('#ctxmenu').appendChild(sub);
          const r = row.getBoundingClientRect(); this.place(sub, r.right - 2, r.top - 4);
          if (r.right + sub.offsetWidth > innerWidth) sub.style.left = (r.left - sub.offsetWidth + 2) + 'px';
        };
      } else {
        row.onmouseenter = () => { $$('.ctx.sub', $('#ctxmenu')).forEach(s => { if (!m.classList.contains('sub')) s.remove(); }); };
        row.onclick = () => { this.hide(); it.act && it.act(); };
      }
      m.appendChild(row);
    });
    return m;
  },
  hide() { $('#ctxmenu').innerHTML = ''; this.el = null; if (this._off) window.removeEventListener('mousedown', this._off, true); }
};

/* ============ ДИАЛОГИ ============ */
const Dialog = {
  show(o) {
    return new Promise(resolve => {
      const btns = o.buttons || [{ t: 'ОК', v: 'ok', pri: true }];
      let done = false;
      const finish = v => { if (done) return; done = true; const inp = input ? input.value : undefined; win.close(true); resolve(o.input ? { v, value: inp } : v); };
      let input = null;
      const win = WM.open({
        title: o.title || 'Windows', icon: o.ic || '', modal: true, resizable: false, w: o.w || 460, h: o.h || 10, app: null,
        body: (b) => {
          b.innerHTML = `<div class="dlg-body">${o.icon ? `<div class="dlg-ic">${ICON[o.icon] || o.icon}</div>` : ''}<div class="dlg-txt">${o.head ? `<b class="h">${esc(o.head)}</b>` : ''}${o.html || esc(o.text || '').replace(/\n/g, '<br>')}${o.input ? `<input class="inp" type="${o.input.type || 'text'}" style="margin-top:12px" value="${esc(o.input.value || '')}" placeholder="${esc(o.input.ph || '')}">` : ''}${o.note ? `<div class="dlg-note">${o.note}</div>` : ''}</div></div><div class="dlg-foot"></div>`;
          const foot = $('.dlg-foot', b);
          btns.forEach(bt => { const e = h(`<button class="btn ${bt.pri ? 'pri' : ''}">${esc(bt.t)}</button>`); e.onclick = () => finish(bt.v); foot.appendChild(e); });
          input = $('input', b);
          setTimeout(() => { if (input) { input.focus(); input.select(); } else { const p = $('.btn.pri', b); p && p.focus(); } }, 30);
        }
      });
      win.el.style.height = 'auto';
      const area = $('#windows').getBoundingClientRect();
      win.el.style.top = Math.max(20, (area.height - win.el.offsetHeight) / 2 - 30) + 'px';
      win.onKey = e => {
        if (e.key === 'Escape') { finish(o.cancel ?? (btns.find(b => !b.pri) || btns[0]).v); return true; }
        if (e.key === 'Enter') { finish((btns.find(b => b.pri) || btns[0]).v); return true; }
        return false;
      };
      win.opt.beforeClose = async () => { finish(o.cancel ?? 'cancel'); return false; };
      Snd[o.icon === 'error' || o.icon === 'warn' ? 'error' : 'ding']();
    });
  },
  alert(text, o = {}) { return this.show(Object.assign({ text, icon: 'info' }, o)); },
  error(text, o = {}) { return this.show(Object.assign({ text, icon: 'error', title: o.title || 'Ошибка' }, o)); },
  confirm(text, o = {}) { return this.show(Object.assign({ text, icon: 'question', buttons: [{ t: o.yes || 'Да', v: true, pri: true }, { t: o.no || 'Нет', v: false }], cancel: false }, o)); }
};

/* ============ ПАНЕЛЬ ЗАДАЧ, ПУСК, ЧАСЫ ============ */
const Shell = {
  init() {
    $('#taskbar').innerHTML = `
      <div class="tb-left"><div class="tb-xp" id="tb-xp" title="Опыт детектива"></div></div>
      <div class="tb-center"><div class="tbi" id="tb-start">${ICON.start}</div><div class="tbi" id="tb-search">${ICON.search}</div><div id="tb-apps" style="display:flex;gap:4px"></div></div>
      <div class="tb-right"><div class="tray" id="tb-tray">${UI.wifi}<span id="tb-vol">${UI.vol}</span>${UI.bat}</div><div class="tray clock" id="tb-clock"></div><div class="tray" id="tb-bell" style="padding:0 10px">${UI.bell}</div></div>`;
    $('#tb-start').onclick = () => this.toggleStart();
    $('#tb-search').onclick = () => { this.toggleStart(true); setTimeout(() => $('#sm-q') && $('#sm-q').focus(), 50); };
    tip($('#tb-start'), 'Пуск'); tip($('#tb-search'), 'Поиск');
    $('#tb-clock').onclick = () => { this.clockClicks(); this.toggleNC(); };
    $('#tb-bell').onclick = () => this.toggleNC();
    $('#tb-vol').onclick = e => { e.stopPropagation(); S.settings.sound = !S.settings.sound; $('#tb-vol').innerHTML = S.settings.sound ? UI.vol : UI.mute; Store.save(); };
    tip($('#tb-vol'), () => S.settings.sound ? 'Звук: включён (нажмите, чтобы выключить)' : 'Звук выключен');
    $('#tb-vol').innerHTML = S.settings.sound ? UI.vol : UI.mute;
    $('#tb-xp').onclick = () => Apps.detective.launch();
    this.tick(); setInterval(() => this.tick(), 5000);
    window.addEventListener('mousedown', e => {
      if (!$('#startmenu').classList.contains('hidden') && !e.target.closest('#startmenu') && !e.target.closest('#tb-start') && !e.target.closest('#tb-search')) this.toggleStart(false);
      if (!$('#notifcenter').classList.contains('hidden') && !e.target.closest('#notifcenter') && !e.target.closest('#tb-clock') && !e.target.closest('#tb-bell')) $('#notifcenter').classList.add('hidden');
    });
    WM.renderTaskbar();
  },
  tick() {
    const d = new Date();
    $('#tb-clock').innerHTML = `${fmtTime(d)}<br>${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
    if (S) S.playMs += 0;
  },
  _cc: [], clockClicks() {
    const now = Date.now(); this._cc = this._cc.filter(t => now - t < 3000); this._cc.push(now);
    if (this._cc.length >= 7) { this._cc = []; Quest.secretEvent('clock'); }
  },
  toggleNC() {
    const nc = $('#notifcenter');
    if (!nc.classList.contains('hidden')) { nc.classList.add('hidden'); return; }
    this.toggleStart(false);
    const d = new Date(); const y = d.getFullYear(), m = d.getMonth();
    const first = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
    const months = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
    let cal = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => `<span class="wd">${x}</span>`).join('');
    for (let i = 0; i < first; i++) cal += '<span class="o"></span>';
    for (let i = 1; i <= days; i++) cal += `<span class="${i === d.getDate() ? 'today' : ''}">${i}</span>`;
    const list = (S.notifications || []).slice(0, 25);
    nc.innerHTML = `<div class="nc-h">Уведомления <button class="btn sm" id="nc-clear">Очистить все</button></div>
      <div class="nc-list">${list.length ? list.map(n => `<div class="nc-item"><div class="t-app">${esc(n.app || '')} · ${fmtTime(n.at)}</div><div class="t-title">${esc(n.title)}</div><div class="t-text">${esc(n.text)}</div></div>`).join('') : '<div style="color:#777;text-align:center;padding:20px">Нет новых уведомлений</div>'}</div>
      <div class="nc-cal"><div class="big">${d.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</div><div style="font-size:12px;color:#555;margin-bottom:6px;text-transform:capitalize">${months[m]} ${y}</div><div class="cal">${cal}</div></div>`;
    $('#nc-clear').onclick = () => { S.notifications = []; nc.classList.add('hidden'); Store.save(); };
    nc.classList.remove('hidden');
  },
  toggleStart(force) {
    const sm = $('#startmenu');
    const show = force ?? sm.classList.contains('hidden');
    if (!show) { sm.classList.add('hidden'); return; }
    $('#notifcenter').classList.add('hidden');
    const apps = Object.values(Apps).filter(a => a.start !== false);
    const rec = (S.recent || []).map(id => VFS.get(id)).filter(n => n && VFS.attached(n) && !VFS.inBin(n)).slice(0, 6);
    sm.innerHTML = `<div class="sm-search">${ICON.search}<input id="sm-q" placeholder="Поиск приложений, параметров и документов" autocomplete="off"></div>
      <div class="sm-sec" id="sm-main">
        <div class="sm-h">Закреплено</div>
        <div class="sm-grid">${apps.map(a => `<div class="sm-app" data-app="${a.id}"><span style="width:32px;height:32px">${a.icon}</span>${esc(a.name)}</div>`).join('')}</div>
        <div class="sm-h" style="margin-top:22px">Рекомендуем</div>
        <div class="sm-rec">${rec.length ? rec.map(n => `<div class="r" data-id="${n.id}"><span style="width:32px;height:32px">${nodeIcon(n)}</span><div>${esc(n.name)}<small>${esc(VFS.path(n.parent))}</small></div></div>`).join('') : '<div style="color:#666;padding:8px 10px;font-size:12px">Здесь появятся недавно открытые файлы.</div>'}</div>
      </div>
      <div class="sm-foot"><div class="sm-user"><div class="sm-ava">${esc((S.player.name || 'А')[0].toUpperCase())}</div>${esc(S.player.name)}</div><div class="sm-pw" id="sm-pw" title="Завершение работы">${UI.power}</div></div>`;
    sm.classList.remove('hidden');
    $$('.sm-app', sm).forEach(e => e.onclick = () => { this.toggleStart(false); Apps[e.dataset.app].launch(); });
    $$('.sm-rec .r', sm).forEach(e => e.onclick = () => { this.toggleStart(false); openNode(VFS.get(e.dataset.id)); });
    $('#sm-pw').onclick = e => {
      const r = e.currentTarget.getBoundingClientRect();
      Ctx.show(r.left, r.top - 100, [
        { t: 'Заблокировать', ic: UI.eye, act: () => { this.toggleStart(false); Boot.lock(true); } },
        { t: 'Начать занятие заново', ic: UI.restore, act: () => { this.toggleStart(false); Game.confirmRestart(); } }
      ]);
    };
    const q = $('#sm-q');
    q.oninput = () => this.startSearch(q.value);
    q.onkeydown = e => { if (e.key === 'Enter') { const f = $('.sm-results .r', sm); f && f.click(); } if (e.key === 'Escape') this.toggleStart(false); };
    setTimeout(() => q.focus(), 30);
  },
  startSearch(qs) {
    const main = $('#sm-main'); qs = qs.trim().toLowerCase();
    if (!qs) { this.toggleStart(true); return; }
    if (qs === 'orion' || qs === 'орион') Quest.secretEvent('start_orion');
    const apps = Object.values(Apps).filter(a => a.start !== false && a.name.toLowerCase().includes(qs));
    const files = VFS.all().filter(n => n.type !== 'root' && n.type !== 'drive' && n.type !== 'bin' && VFS.attached(n) && !VFS.inBin(n) && (!n.hidden || S.settings.showHidden) && n.name.toLowerCase().includes(qs)).slice(0, 8);
    main.innerHTML = `<div class="sm-results">${apps.length ? '<div class="sm-h">Приложения</div>' : ''}${apps.map(a => `<div class="r" data-app="${a.id}"><span style="width:28px;height:28px">${a.icon}</span>${esc(a.name)}</div>`).join('')}
      ${files.length ? '<div class="sm-h" style="margin-top:10px">Документы и папки</div>' : ''}${files.map(n => `<div class="r" data-id="${n.id}"><span style="width:28px;height:28px">${nodeIcon(n)}</span><div>${esc(n.name)}<small style="display:block;color:#666;font-size:11px">${esc(VFS.path(n.parent))}</small></div></div>`).join('')}
      ${!apps.length && !files.length ? '<div style="padding:20px;color:#666">Ничего не найдено. Попробуйте другое слово.</div>' : ''}</div>`;
    const f = $('.sm-results .r', main); if (f) f.classList.add('first');
    $$('.sm-results .r', main).forEach(e => e.onclick = () => { this.toggleStart(false); if (e.dataset.app) Apps[e.dataset.app].launch(); else openNode(VFS.get(e.dataset.id)); });
  },
  updateXP() {
    const el = $('#tb-xp'); if (!el) return;
    const r = Quest.rank();
    el.innerHTML = `<span style="width:22px;height:22px">${ICON.detective}</span><div style="line-height:1.2"><b>${S.xp} XP</b><div style="font-size:11px;color:#555">${esc(r.name)}</div></div>`;
  }
};
