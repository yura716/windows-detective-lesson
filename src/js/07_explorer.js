/* ============ ПРЕДСТАВЛЕНИЕ СПИСКА ФАЙЛОВ (общий компонент) ============ */
let DragState = null;
class FileView {
  constructor(host) {
    this.host = host; this.sel = new Set(); this.anchor = null; this.renaming = null;
    this.el = h('<div class="fv" tabindex="-1"></div>');
    this.bind();
  }
  get selIds() { return [...this.sel].filter(id => this._items.some(n => n.id === id)); }
  selNodes() { return this.selIds.map(id => this._items.find(n => n.id === id)).filter(Boolean); }
  setSel(ids) { this.sel = new Set(ids); this.paintSel(); this.host.onSel && this.host.onSel(); }
  paintSel() { $$('.fi', this.el).forEach(e => e.classList.toggle('sel', this.sel.has(e.dataset.id))); }
  render() {
    if (this.renaming) return; // не перерисовываем во время переименования
    const mode = this.host.mode();
    const items = this._items = this.host.items();
    this.sel = new Set([...this.sel].filter(id => items.some(n => n.id === id)));
    this.el.className = 'fv v-' + mode;
    const scroll = this.el.parentElement ? this.el.parentElement.scrollTop : 0;
    const cutSet = Clip.mode === 'cut' ? new Set(Clip.ids) : null;
    const name = n => n.virtual ? n.name : VFS.displayName(n);
    const cls = n => `fi ${this.sel.has(n.id) ? 'sel' : ''} ${!n.virtual && n.hidden ? 'hid' : ''} ${cutSet && cutSet.has(n.id) ? 'cut' : ''}`;
    const drag = n => (!n.virtual && n.type !== 'drive' && !VFS.inBin(n)) ? 'draggable="true"' : '';
    let html = '';
    if (mode === 'details') {
      const cols = this.host.columns();
      const sort = this.host.sort ? this.host.sort() : {};
      html += `<div class="dh">${cols.map(c => `<div class="${c.cls}" data-sort="${c.key}">${esc(c.label)}${sort.key === c.key ? `<span class="srt">${sort.dir > 0 ? '▲' : '▼'}</span>` : ''}</div>`).join('')}</div><div class="rows">`;
      html += items.map(n => `<div class="${cls(n)}" data-id="${n.id}" ${drag(n)}>${cols.map((c, i) => i === 0 ? `<div class="${c.cls}"><span class="ic">${nodeIcon(n)}</span><span class="nm">${esc(name(n))}</span></div>` : `<div class="${c.cls}">${esc(c.get(n))}</div>`).join('')}</div>`).join('');
      html += '</div>';
    } else {
      const big = mode === 'large' || this.host.desktop;
      html = items.map(n => `<div class="${cls(n)}" data-id="${n.id}" ${drag(n)} title="${esc(this.tipFor(n))}"><span class="ic">${nodeIcon(n, big && mode === 'large')}</span><span class="nm">${esc(name(n))}</span></div>`).join('');
    }
    if (!items.length && this.host.emptyText) html += `<div class="ex-empty">${this.host.emptyText()}</div>`;
    this.el.innerHTML = html;
    if (this.el.parentElement) this.el.parentElement.scrollTop = scroll;
    $$('.dh div', this.el).forEach(d => d.onclick = () => this.host.onSortClick && this.host.onSortClick(d.dataset.sort));
  }
  tipFor(n) {
    if (n.virtual) return n.name;
    if (n.type === 'file') return `${n.name}\nТип: ${typeName(n)}\nРазмер: ${fmtSize(n.size)}\nИзменён: ${fmtDate(n.modified)}`;
    if (n.type === 'folder') return `${n.name}\nДата создания: ${fmtDate(n.created)}`;
    return n.name;
  }
  nodeOf(el) { const fi = el.closest('.fi'); return fi ? this._items.find(n => n.id === fi.dataset.id) : null; }
  bind() {
    const el = this.el;
    el.addEventListener('mousedown', e => {
      if (this.renaming && !e.target.closest('input.ren')) { /* blur сохранит имя */ }
      if (e.target.closest('input.ren') || e.target.closest('.dh')) return;
      const n = this.nodeOf(e.target);
      if (n) {
        if (e.button === 2) { if (!this.sel.has(n.id)) this.setSel([n.id]); return; }
        if (e.ctrlKey || e.metaKey) { const s = new Set(this.sel); s.has(n.id) ? s.delete(n.id) : s.add(n.id); this.anchor = n.id; this.setSel([...s]); }
        else if (e.shiftKey && this.anchor) {
          const ids = this._items.map(x => x.id); const a = ids.indexOf(this.anchor), b = ids.indexOf(n.id);
          if (a >= 0 && b >= 0) this.setSel(ids.slice(Math.min(a, b), Math.max(a, b) + 1));
        } else if (!this.sel.has(n.id)) { this.anchor = n.id; this.setSel([n.id]); }
        else this._pendingSingle = n.id;
        return;
      }
      if (e.button === 0) this.band(e); else if (e.button === 2 && !e.ctrlKey) this.setSel([]);
    });
    el.addEventListener('mouseup', e => { if (this._pendingSingle && !e.ctrlKey && !e.shiftKey && !e.metaKey) { const id = this._pendingSingle; this.anchor = id; this.setSel([id]); } this._pendingSingle = null; });
    el.addEventListener('dblclick', e => { const n = this.nodeOf(e.target); if (n && !e.target.closest('input.ren')) this.host.open(n); });
    el.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); if (e.target.closest('input.ren')) return; const n = this.nodeOf(e.target); this.host.ctx(e, n ? this.selNodes() : null); });
    // drag & drop
    el.addEventListener('dragstart', e => {
      const n = this.nodeOf(e.target); if (!n) return;
      if (!this.sel.has(n.id)) this.setSel([n.id]);
      this._pendingSingle = null;
      DragState = { ids: this.selIds.filter(id => !this._items.find(x => x.id === id).virtual) };
      e.dataTransfer.effectAllowed = 'copyMove'; e.dataTransfer.setData('text/plain', 'files');
    });
    el.addEventListener('dragend', () => { DragState = null; $$('.drop').forEach(x => x.classList.remove('drop')); });
    el.addEventListener('dragover', e => {
      if (!DragState) return;
      const n = this.nodeOf(e.target);
      const dest = n && VFS.isContainer(n) && !n.virtual ? n : (this.host.dropFolder ? VFS.get(this.host.dropFolder()) : null);
      if (!dest || !this.canDrop(dest)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = dropMode(e, dest) === 'copy' ? 'copy' : 'move';
      $$('.fi.drop', el).forEach(x => x.classList.remove('drop'));
      if (n && dest === n) e.target.closest('.fi').classList.add('drop');
    });
    el.addEventListener('dragleave', e => { const fi = e.target.closest && e.target.closest('.fi'); fi && fi.classList.remove('drop'); });
    el.addEventListener('drop', e => {
      if (!DragState) return;
      e.preventDefault();
      const n = this.nodeOf(e.target);
      const dest = n && VFS.isContainer(n) && !n.virtual ? n : (this.host.dropFolder ? VFS.get(this.host.dropFolder()) : null);
      if (!dest || !this.canDrop(dest)) return;
      doDrop(e, dest);
    });
  }
  canDrop(dest) {
    if (!DragState || !dest || dest.type === 'root') return false;
    if (dest.type === 'bin') return true;
    return !DragState.ids.some(id => id === dest.id || VFS.isAncestor(id, dest.id));
  }
  band(e) {
    const el = this.el, scroller = el.parentElement || el;
    const r0 = el.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY;
    const base = (e.ctrlKey || e.metaKey) ? new Set(this.sel) : new Set();
    if (!(e.ctrlKey || e.metaKey)) this.setSel([]);
    let band = null;
    const mv = ev => {
      if (!band) { if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) < 4) return; band = h('<div class="band"></div>'); el.appendChild(band); }
      const r = el.getBoundingClientRect();
      const x1 = Math.min(sx, ev.clientX), y1 = Math.min(sy, ev.clientY), x2 = Math.max(sx, ev.clientX), y2 = Math.max(sy, ev.clientY);
      Object.assign(band.style, { left: (x1 - r.left) + 'px', top: (y1 - r.top) + 'px', width: (x2 - x1) + 'px', height: (y2 - y1) + 'px' });
      const s = new Set(base);
      $$('.fi', el).forEach(fi => { const b = fi.getBoundingClientRect(); if (b.right > x1 && b.left < x2 && b.bottom > y1 && b.top < y2) s.add(fi.dataset.id); });
      this.sel = s; this.paintSel();
    };
    const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); if (band) { band.remove(); if (this.sel.size > 1) Quest.event('bandselect', { n: this.sel.size }); } this.host.onSel && this.host.onSel(); };
    window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    void r0; void scroller;
  }
  startRename(id) {
    const node = VFS.get(id); if (!node || node.virtual) return;
    if (VFS.isProtected(node)) return FileOps.denyAdmin(node, 'переименовать');
    this.render(); this.setSel([id]);
    const fi = $(`.fi[data-id="${id}"]`, this.el); if (!fi) return;
    const nm = $('.nm', fi);
    const extHidden = node.type === 'file' && !S.settings.showExt && FT_KNOWN.has(VFS.ext(node));
    const value = extHidden ? VFS.base(node) : node.name;
    const inp = h(`<input class="ren" spellcheck="false">`); inp.value = value;
    nm.replaceWith(inp);
    this.renaming = id;
    inp.focus();
    const dot = node.type === 'file' && !extHidden ? value.lastIndexOf('.') : -1;
    inp.setSelectionRange(0, dot > 0 ? dot : value.length);
    let busy = false;
    const finish = async (commit) => {
      if (busy) return; busy = true;
      if (commit) {
        const ok = await FileOps.rename(node, inp.value);
        if (!ok) { busy = false; inp.focus(); inp.select(); return; }
      }
      this.renaming = null; this.render(); this.host.focusView && this.host.focusView();
    };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); finish(true); } if (e.key === 'Escape') { e.preventDefault(); finish(false); } });
    inp.addEventListener('blur', () => setTimeout(() => { if (this.renaming === id && !busy) finish(true); }, 50));
    inp.addEventListener('mousedown', e => e.stopPropagation());
    inp.addEventListener('dblclick', e => e.stopPropagation());
  }
  moveFocus(key, shift) {
    const items = this._items; if (!items.length) return;
    const ids = items.map(n => n.id);
    let cur = ids.indexOf(this.anchor); if (cur < 0) cur = -1;
    const els = $$('.fi', this.el);
    let cols = 1;
    if (els.length > 1) { const t0 = els[0].offsetTop; cols = els.findIndex(x => x.offsetTop !== t0); if (cols <= 0) cols = els.length; }
    const mode = this.host.mode();
    const vertical = mode === 'details' || mode === 'list';
    let d = 0;
    if (key === 'ArrowRight') d = vertical ? 0 : 1; if (key === 'ArrowLeft') d = vertical ? 0 : -1;
    if (key === 'ArrowDown') d = vertical ? 1 : cols; if (key === 'ArrowUp') d = vertical ? -1 : -cols;
    if (key === 'Home') d = -cur; if (key === 'End') d = ids.length - 1 - cur;
    const nx = clamp(cur + d, 0, ids.length - 1);
    this.anchor = ids[nx]; this.setSel([ids[nx]]);
    const fe = $(`.fi[data-id="${ids[nx]}"]`, this.el); fe && fe.scrollIntoView({ block: 'nearest' });
    void shift;
  }
}
function dropMode(e, dest) {
  if (dest.type === 'bin') return 'trash';
  if (e.ctrlKey || e.altKey) return 'copy';
  if (e.shiftKey) return 'move';
  const src = VFS.get(DragState.ids[0]);
  return VFS.drive(src) === VFS.drive(dest) ? 'move' : 'copy';
}
async function doDrop(e, dest) {
  const ids = DragState.ids.slice(); const mode = dropMode(e, dest); DragState = null;
  $$('.drop').forEach(x => x.classList.remove('drop'));
  if (mode === 'trash') return FileOps.del(ids);
  const res = await FileOps.transfer(ids, dest.id, mode);
  if (res && mode === 'copy' && !e.ctrlKey && !e.altKey) {
    const src = VFS.get(ids[0]);
    if (src && VFS.drive(src) !== VFS.drive(dest)) Toast.show({ app: 'Проводник', title: 'Файлы скопированы, а не перемещены', text: 'При перетаскивании на ДРУГОЙ диск Windows копирует файлы. Чтобы переместить — удерживай Shift при перетаскивании или используй Ctrl+X → Ctrl+V.', ic: ICON.explorer, kind: 'info', timeout: 9000 });
  }
}

/* ============ ПРОВОДНИК ============ */
const QUICK = [['Рабочий стол', 'C:\\Users\\Max\\Desktop'], ['Загрузки', 'C:\\Users\\Max\\Downloads'], ['Документы', 'C:\\Users\\Max\\Documents'], ['Изображения', 'C:\\Users\\Max\\Pictures'], ['Музыка', 'C:\\Users\\Max\\Music'], ['Видео', 'C:\\Users\\Max\\Videos']];
class Explorer {
  constructor(win, start) {
    this.win = win; this.hist = []; this.hi = -1; this.mode = 'large'; this.sortKey = 'name'; this.sortDir = 1; this.search = null; this.expanded = new Set(['root']);
    win.body.innerHTML = `<div class="ex">
      <div class="ex-cmd"></div>
      <div class="ex-addr"><button class="nb b-back" title="Назад (Alt+←)">${UI.back}</button><button class="nb b-fwd" title="Вперёд">${UI.fwd}</button><button class="nb b-up" title="Вверх (Alt+↑)">${UI.up}</button><button class="nb b-ref" title="Обновить (F5)">${UI.refresh}</button>
        <div class="addr"></div><div class="srch">${ICON.search.replace('20', '14').replace('20', '14')}<input placeholder="Поиск"><button class="x hidden">×</button></div></div>
      <div class="ex-main"><div class="ex-nav"></div><div class="ex-content"></div></div>
      <div class="ex-status"></div></div>`;
    this.q = s => $(s, win.body);
    this.fv = new FileView({
      items: () => this.items(), mode: () => this.viewMode(), columns: () => this.columns(), sort: () => ({ key: this.sortKey, dir: this.sortDir }),
      open: n => this.openItem(n), ctx: (e, nodes) => this.ctx(e, nodes), onSel: () => this.renderStatus(), dropFolder: () => this.cwdFolder(),
      onSortClick: k => this.setSort(k, this.sortKey === k ? -this.sortDir : 1), focusView: () => this.fv.el.focus(),
      emptyText: () => this.search ? 'Ничего не найдено. Проверь запрос: для поиска по расширению введи, например, <b>*.log</b>' : (this.cwd === 'bin' ? 'Корзина пуста' : 'Эта папка пуста.')
    });
    this.q('.ex-content').appendChild(this.fv.el);
    this.q('.b-back').onclick = () => this.back();
    this.q('.b-fwd').onclick = () => this.fwd();
    this.q('.b-up').onclick = () => this.up();
    this.q('.b-ref').onclick = () => this.render();
    const si = this.q('.srch input'); let st;
    si.oninput = () => { clearTimeout(st); this.q('.srch .x').classList.toggle('hidden', !si.value); st = setTimeout(() => this.doSearch(si.value), 450); };
    si.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { clearTimeout(st); this.doSearch(si.value); } if (e.key === 'Escape') { si.value = ''; this.doSearch(''); } };
    this.q('.srch .x').onclick = () => { si.value = ''; this.q('.srch .x').classList.add('hidden'); this.doSearch(''); };
    this.q('.ex-content').addEventListener('contextmenu', e => { e.preventDefault(); if (this.cwd !== 'root') this.ctx(e, null); });
    this.q('.ex-content').addEventListener('mousedown', e => { if (e.target === this.q('.ex-content') && e.button === 0) this.fv.setSel([]); });
    this.q('.ex-content').addEventListener('dragover', e => { if (DragState && e.target === this.q('.ex-content') && this.cwdFolder()) e.preventDefault(); });
    this.q('.ex-content').addEventListener('drop', e => { if (DragState && e.target === this.q('.ex-content') && this.cwdFolder()) { e.preventDefault(); doDrop(e, VFS.get(this.cwdFolder())); } });
    const off = [Bus.on('fs', () => this.render()), Bus.on('settings', () => this.render()), Bus.on('clip', () => this.fv.render())];
    win.cleanup.push(() => off.forEach(f => f()));
    win.onKey = e => this.key(e);
    win.explorer = this;
    this.go(start || 'root');
  }
  cwdFolder() { if (this.search || this.cwd === 'root' || this.cwd === 'bin') return null; return this.cwd; }
  viewMode() { return this.cwd === 'bin' || this.search ? (this.mode === 'large' || this.mode === 'medium' ? 'details' : this.mode) : this.mode; }
  go(id, noHist) {
    if (typeof id === 'string' && /[:\\]/.test(id)) { const n = VFS.resolve(id); id = n ? n.id : 'root'; }
    const node = VFS.get(id);
    if (!node || (!VFS.attached(node)) || (node.type === 'file')) id = 'root';
    if (VFS.inBin(VFS.get(id)) && id !== 'bin') id = 'bin';
    this.cwd = id; this.search = null;
    const si = this.q('.srch input'); si.value = ''; this.q('.srch .x').classList.add('hidden');
    if (!noHist) { this.hist = this.hist.slice(0, this.hi + 1); this.hist.push(id); this.hi = this.hist.length - 1; }
    this.fv.sel = new Set(); this.fv.anchor = null;
    VFS.ancestors(id).forEach(a => this.expanded.add(a.id));
    Quest.visit(id);
    this.render();
    this.q('.ex-content').scrollTop = 0;
  }
  back() { if (this.search) { this.doSearch(''); return; } if (this.hi > 0) { this.hi--; this.go(this.hist[this.hi], true); } }
  fwd() { if (this.hi < this.hist.length - 1) { this.hi++; this.go(this.hist[this.hi], true); } }
  up() { const n = VFS.get(this.cwd); if (!n || n.type === 'root') return; if (n.type === 'bin') return this.go('root'); this.go(n.type === 'drive' ? 'root' : n.parent); }
  setSort(k, dir) { this.sortKey = k; this.sortDir = dir; Quest.mark('sorted', k); this.render(); }
  setMode(m) { this.mode = m; if (m === 'details') Quest.mark('misc', 'details:' + this.cwd); this.render(); }
  items() {
    if (this.search) return sortNodes(this.search.results.filter(n => VFS.get(n.id) && VFS.attached(n) && !VFS.inBin(n)), this.sortKey, this.sortDir);
    if (this.cwd === 'root') return [];
    let list = VFS.children(this.cwd);
    if (this.cwd !== 'bin') list = list.filter(visibleNode);
    return sortNodes(list, this.sortKey, this.sortDir);
  }
  columns() {
    if (this.cwd === 'bin' && !this.search) return [
      { key: 'name', label: 'Имя', cls: 'c-name' },
      { key: 'loc', label: 'Исходное расположение', cls: 'c-loc', get: n => n.del ? VFS.path(n.del.from) : '' },
      { key: 'deleted', label: 'Дата удаления', cls: 'c-date', get: n => n.del ? fmtDate(n.del.at) : '' },
      { key: 'size', label: 'Размер', cls: 'c-size', get: n => n.type === 'file' ? fmtSizeKB(n.size) : '' },
      { key: 'type', label: 'Тип', cls: 'c-type', get: typeName }];
    const cols = [
      { key: 'name', label: 'Имя', cls: 'c-name' },
      { key: 'date', label: 'Дата изменения', cls: 'c-date', get: n => fmtDate(n.modified) },
      { key: 'type', label: 'Тип', cls: 'c-type', get: typeName },
      { key: 'size', label: 'Размер', cls: 'c-size', get: n => n.type === 'file' ? fmtSizeKB(n.size) : '' }];
    if (this.search) cols.splice(1, 0, { key: 'loc', label: 'Папка', cls: 'c-loc', get: n => VFS.path(n.parent) });
    return cols;
  }
  title() {
    if (this.search) return `Результаты поиска в «${this.cwd === 'root' ? 'Этот компьютер' : VFS.displayName(VFS.get(this.cwd))}»`;
    const n = VFS.get(this.cwd); return n.type === 'root' ? 'Этот компьютер' : n.type === 'bin' ? 'Корзина' : VFS.displayName(n);
  }
  render() {
    if (!VFS.get(this.cwd) || (!VFS.attached(VFS.get(this.cwd)))) { this.cwd = 'root'; }
    else if (this.cwd !== 'bin' && VFS.inBin(VFS.get(this.cwd))) this.cwd = 'bin';
    const node = VFS.get(this.cwd);
    this.win.setTitle(this.title());
    this.win.setIcon(nodeIcon(this.search ? { type: 'virtual', virtual: true, icon: ICON.search } : node));
    this.q('.b-back').disabled = !(this.hi > 0 || this.search);
    this.q('.b-fwd').disabled = this.hi >= this.hist.length - 1;
    this.q('.b-up').disabled = node.type === 'root';
    this.q('.srch input').placeholder = 'Поиск: ' + (node.type === 'root' ? 'Этот компьютер' : node.type === 'bin' ? 'Корзина' : VFS.displayName(node));
    this.renderCmd(); this.renderAddr(); this.renderNav();
    const content = this.q('.ex-content');
    $$('.ex-root, .ex-banner', content).forEach(e => e.remove());
    if (this.cwd === 'root' && !this.search) { this.fv.el.style.display = 'none'; content.prepend(this.rootView()); }
    else {
      this.fv.el.style.display = '';
      if (this.mode === 'details' && !this.search) Quest.mark('misc', 'details:' + this.cwd);
      this.fv.render();
      if (this.cwd === 'bin' && !this.search && VFS.children('bin').length) content.prepend(h(`<div class="ex-banner blue">${UI.restore}<span>Файлы в корзине ещё не удалены окончательно. Выдели нужные и нажми «Восстановить» — они вернутся в <b>исходное расположение</b>.</span></div>`));
      if (node.type === 'folder' && /^c:\\(windows|program files)/i.test(VFS.path(node.id))) content.prepend(h(`<div class="ex-banner">${UI.eye}<span>Это системная папка. Смотреть можно, а изменять файлы здесь — нельзя: так Windows защищает себя от поломок.</span></div>`));
    }
    this.renderStatus();
  }
  rootView() {
    const drives = VFS.children('root');
    const v = h(`<div class="ex-root"><div class="ex-group">Папки</div><div class="qfold"></div><div class="ex-group">Устройства и диски</div><div class="drives"></div></div>`);
    QUICK.forEach(([nm, p]) => { const n = VFS.resolve(p); if (!n) return; const e = h(`<div class="qf"><span style="width:40px;height:40px">${nodeIcon(n)}</span><div>${esc(nm)}<small>${esc(VFS.path(n.id))}</small></div></div>`); e.ondblclick = () => this.go(n.id); e.onclick = () => { $$('.qf,.drv', v).forEach(x => x.classList.remove('sel')); e.classList.add('sel'); }; e.oncontextmenu = ev => { ev.preventDefault(); ev.stopPropagation(); this.ctx(ev, [n]); }; $('.qfold', v).appendChild(e); });
    drives.forEach(d => {
      const used = d.baseUsed + VFS.folderSize(d.id), free = d.capacity - used, pct = used / d.capacity * 100;
      const e = h(`<div class="drv"><span style="width:52px;height:52px">${nodeIcon(d)}</span><div><div class="dname">${esc(VFS.displayName(d))}</div><div class="dbar"><i class="${pct > 90 ? 'full' : ''}" style="width:${pct}%"></i></div><small>${fmtSize(free).replace(/,\d+/, m => m)} свободно из ${fmtSize(d.capacity)}</small></div></div>`);
      e.ondblclick = () => this.go(d.id);
      e.onclick = () => { $$('.qf,.drv', v).forEach(x => x.classList.remove('sel')); e.classList.add('sel'); this._rootSel = d.id; };
      e.oncontextmenu = ev => { ev.preventDefault(); ev.stopPropagation(); this.ctx(ev, [d]); };
      $('.drives', v).appendChild(e);
    });
    return v;
  }
  renderCmd() {
    const c = this.q('.ex-cmd'); const sel = this.fv.selNodes(); const inBin = this.cwd === 'bin' && !this.search;
    const folder = this.cwdFolder();
    const noSel = !sel.length || sel.some(n => n.virtual);
    if (inBin) {
      c.innerHTML = `<button class="cb c-empty">${UI.bin} Очистить корзину</button><button class="cb c-rest" ${noSel ? 'disabled' : ''}>${UI.restore} Восстановить выделенные объекты</button><button class="cb c-restall" ${VFS.children('bin').length ? '' : 'disabled'}>${UI.restore} Восстановить все объекты</button><span class="cb-sep"></span><button class="cb c-del" title="Удалить навсегда" ${noSel ? 'disabled' : ''}>${UI.del}</button><button class="cb c-props" title="Свойства" ${noSel ? 'disabled' : ''}>${UI.props}</button><span style="flex:1"></span><button class="cb c-sort">${UI.sort} Сортировать ${UI.down}</button><button class="cb c-view">${UI.view} Просмотреть ${UI.down}</button>`;
      $('.c-empty', c).onclick = () => FileOps.emptyBin();
      $('.c-rest', c).onclick = () => FileOps.restore(this.fv.selIds);
      $('.c-restall', c).onclick = () => FileOps.restore(VFS.children('bin').map(n => n.id));
      $('.c-del', c).onclick = () => FileOps.del(this.fv.selIds, true);
      $('.c-props', c).onclick = () => showProps(sel);
    } else {
      c.innerHTML = `<button class="cb c-new" ${folder ? '' : 'disabled'}>${UI.plus} Создать ${UI.down}</button><span class="cb-sep"></span>
        <button class="cb c-cut" title="Вырезать (Ctrl+X)" ${noSel ? 'disabled' : ''}>${UI.cut}</button><button class="cb c-copy" title="Копировать (Ctrl+C)" ${noSel ? 'disabled' : ''}>${UI.copy}</button><button class="cb c-paste" title="Вставить (Ctrl+V)" ${folder && Clip.mode ? '' : 'disabled'}>${UI.paste}</button><button class="cb c-ren" title="Переименовать (F2)" ${sel.length === 1 && !sel[0].virtual ? '' : 'disabled'}>${UI.rename}</button><button class="cb c-zip" title="Сжать в ZIP-файл" ${noSel || !folder ? 'disabled' : ''}>${UI.zip}</button><button class="cb c-del" title="Удалить (Delete)" ${noSel ? 'disabled' : ''}>${UI.del}</button>
        <span class="cb-sep"></span><button class="cb c-sort" ${this.cwd === 'root' ? 'disabled' : ''}>${UI.sort} Сортировать ${UI.down}</button><button class="cb c-view">${UI.view} Просмотреть ${UI.down}</button><span class="cb-sep"></span><button class="cb c-more" title="Подробнее">${UI.more}</button>`;
      $('.c-new', c).onclick = e => this.newMenu(e.currentTarget);
      $('.c-cut', c).onclick = () => FileOps.copy(this.fv.selIds, true);
      $('.c-copy', c).onclick = () => FileOps.copy(this.fv.selIds);
      $('.c-paste', c).onclick = () => FileOps.paste(folder);
      $('.c-ren', c).onclick = () => this.fv.startRename(sel[0].id);
      $('.c-zip', c).onclick = () => this.compress(this.fv.selIds);
      $('.c-del', c).onclick = () => FileOps.del(this.fv.selIds);
      $('.c-more', c).onclick = e => { const r = e.currentTarget.getBoundingClientRect(); Ctx.show(r.left - 150, r.bottom + 4, this.moreItems()); };
    }
    const sb = $('.c-sort', c); if (sb) sb.onclick = e => { const r = e.currentTarget.getBoundingClientRect(); Ctx.show(r.left, r.bottom + 4, this.sortItems()); };
    $('.c-view', c).onclick = e => { const r = e.currentTarget.getBoundingClientRect(); Ctx.show(r.left, r.bottom + 4, this.viewItems()); };
  }
  moreItems() {
    return [
      { t: 'Выделить всё', ic: UI.selall, sc: 'Ctrl+A', act: () => this.fv.setSel(this._all()) },
      { t: 'Снять выделение', act: () => this.fv.setSel([]) },
      { t: 'Обратить выделение', act: () => this.fv.setSel(this._all().filter(id => !this.fv.sel.has(id))) },
      { sep: true },
      { t: 'Свойства', ic: UI.props, act: () => { const s = this.fv.selNodes(); showProps(s.length ? s : [VFS.get(this.cwd)]); } },
      { t: 'Параметры', ic: ICON.settings, act: () => openFolderOptions() }];
  }
  _all() { return this.fv._items.map(n => n.id); }
  newMenu(btn) {
    const r = btn.getBoundingClientRect(); const f = this.cwdFolder(); if (!f) return;
    Ctx.show(r.left, r.bottom + 4, [
      { t: 'Папку', ic: UI.newf, sc: 'Ctrl+Shift+N', act: () => this.newFolder() },
      { sep: true },
      { t: 'Текстовый документ', ic: `<span style="width:16px;height:16px;display:block">${fileIcon('txt')}</span>`, act: () => this.newText() }]);
  }
  newFolder() { const f = this.cwdFolder(); if (!f) return; const n = FileOps.newFolder(f); if (n) setTimeout(() => this.fv.startRename(n.id), 30); }
  newText() { const f = this.cwdFolder(); if (!f) return; const n = FileOps.newTextFile(f); if (n) setTimeout(() => this.fv.startRename(n.id), 30); }
  compress(ids) { const f = this.cwdFolder(); if (!f || !ids.length) return; const n = FileOps.compress(ids, f); if (n) { Toast.show({ app: 'Проводник', title: 'Архив создан', text: `${n.name} — ${fmtSize(n.size)}. Сравни с размером исходных файлов!`, ic: fileIcon('zip'), silent: true }); setTimeout(() => this.fv.startRename(n.id), 30); } }
  sortItems() {
    const k = this.sortKey, cwdBin = this.cwd === 'bin';
    const it = [['name', 'Имя'], ['date', 'Дата изменения'], ['type', 'Тип'], ['size', 'Размер']];
    if (cwdBin) it.splice(1, 1, ['deleted', 'Дата удаления']);
    return [...it.map(([key, t]) => ({ t, chk: k === key, act: () => this.setSort(key, this.sortDir) })), { sep: true },
    { t: 'По возрастанию', chk: this.sortDir > 0, act: () => this.setSort(k, 1) }, { t: 'По убыванию', chk: this.sortDir < 0, act: () => this.setSort(k, -1) }];
  }
  viewItems() {
    return [
      { t: 'Крупные значки', chk: this.mode === 'large', act: () => this.setMode('large') },
      { t: 'Обычные значки', chk: this.mode === 'medium', act: () => this.setMode('medium') },
      { t: 'Список', chk: this.mode === 'list', act: () => this.setMode('list') },
      { t: 'Таблица', chk: this.mode === 'details', act: () => this.setMode('details') },
      { sep: true },
      { t: 'Показать', ic: UI.eye, sub: [
        { t: 'Расширения имён файлов', chk: S.settings.showExt, act: () => setSetting('showExt', !S.settings.showExt) },
        { t: 'Скрытые элементы', chk: S.settings.showHidden, act: () => setSetting('showHidden', !S.settings.showHidden) }] }];
  }
  renderAddr() {
    const a = this.q('.addr'); a.innerHTML = '';
    if (this.search) { a.innerHTML = `<span class="crumb">${ICON.search.replace(/20/g, '14')} Результаты поиска «${esc(this.search.q)}»</span><span class="fill"></span>`; }
    else {
      const chain = this.cwd === 'bin' ? [VFS.get('bin')] : VFS.ancestors(this.cwd);
      a.appendChild(h(`<span class="crumb" style="padding:0 2px"><span style="width:16px;height:16px;display:block">${nodeIcon(chain[chain.length - 1])}</span></span>`));
      chain.forEach((n, i) => {
        if (i) a.appendChild(h(`<span class="csep">›</span>`));
        const c = h(`<span class="crumb">${esc(n.type === 'root' ? 'Этот компьютер' : n.type === 'bin' ? 'Корзина' : VFS.displayName(n))}</span>`);
        c.onclick = e => { e.stopPropagation(); this.go(n.id); };
        a.appendChild(c);
      });
      a.appendChild(h('<span class="fill"></span>'));
    }
    a.onclick = e => { if (e.target.closest('.crumb') && !e.target.closest('.fill')) return; this.editAddr(); };
  }
  editAddr() {
    const a = this.q('.addr'); if ($('input', a)) return;
    const cur = this.cwd === 'root' ? 'Этот компьютер' : VFS.path(this.cwd);
    a.innerHTML = ''; const inp = h('<input spellcheck="false">'); inp.value = cur; a.appendChild(inp); inp.focus(); inp.select();
    Quest.mark('misc', 'addrbar');
    let done = false;
    const fin = async go => {
      if (done) return; done = true;
      if (go) {
        const v = inp.value.trim();
        const n = VFS.resolve(v, this.cwdFolder() || undefined);
        if (n && VFS.attached(n) && (visibleNode(n) || true)) {
          if (n.type === 'file') { this.renderAddr(); openNode(n); return; }
          Quest.mark('misc', 'addrtyped'); this.go(n.id); return;
        }
        if (v && v !== cur) { this.renderAddr(); await Dialog.error(`Windows не удаётся найти «${v}». Проверьте правильность написания имени и повторите попытку.`, { title: 'Проводник', note: '💡 Абсолютный путь начинается с буквы диска: <code>D:\\Папка\\Подпапка</code>. Части пути разделяются обратной косой чертой <b>\\</b>.' }); return; }
      }
      this.renderAddr();
    };
    inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') fin(true); if (e.key === 'Escape') fin(false); };
    inp.onblur = () => setTimeout(() => fin(false), 120);
  }
  renderNav() {
    const nav = this.q('.ex-nav'); nav.innerHTML = '';
    const row = (n, depth, label, icon, expandable) => {
      const r = h(`<div class="tn ${this.cwd === n.id && !this.search ? 'cur' : ''} ${n.hidden ? 'hid' : ''}" style="padding-left:${4 + depth * 14}px"><span class="tw">${expandable ? (this.expanded.has(n.id) ? '▼' : '▶') : ''}</span><span class="ti">${icon || nodeIcon(n)}</span><span class="tl">${esc(label || VFS.displayName(n))}</span></div>`);
      r.onclick = e => { if (e.target.closest('.tw') && expandable) { this.expanded.has(n.id) ? this.expanded.delete(n.id) : this.expanded.add(n.id); this.renderNav(); return; } this.go(n.id); };
      r.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); if (n.type === 'root') return; if (n.type === 'bin') return Ctx.show(e.clientX, e.clientY, [{ t: 'Открыть', act: () => this.go('bin') }, { t: 'Очистить корзину', ic: UI.bin, act: () => FileOps.emptyBin() }]); this.ctx(e, [n]); };
      if (VFS.isContainer(n) && n.type !== 'root') {
        r.addEventListener('dragover', e => { if (!DragState || !this.fv.canDrop(n)) return; e.preventDefault(); e.dataTransfer.dropEffect = dropMode(e, n) === 'copy' ? 'copy' : 'move'; r.classList.add('drop'); });
        r.addEventListener('dragleave', () => r.classList.remove('drop'));
        r.addEventListener('drop', e => { if (!DragState || !this.fv.canDrop(n)) return; e.preventDefault(); r.classList.remove('drop'); doDrop(e, n); });
      }
      nav.appendChild(r);
    };
    QUICK.forEach(([nm, p]) => { const n = VFS.resolve(p); if (n) row(n, 0, nm, `<span style="display:block;width:16px;height:16px">${folderIcon(n.kind)}</span>`, false); });
    nav.appendChild(h('<div class="nav-sep"></div>'));
    const tree = (n, depth) => {
      const kids = VFS.children(n.id).filter(c => c.type !== 'file' && visibleNode(c));
      row(n, depth, n.type === 'root' ? 'Этот компьютер' : null, null, kids.length > 0);
      if (this.expanded.has(n.id)) sortNodes(kids).forEach(k => tree(k, depth + 1));
    };
    tree(VFS.get('root'), 0);
    nav.appendChild(h('<div class="nav-sep"></div>'));
    row(VFS.get('bin'), 0, 'Корзина', null, false);
    const cur = $('.tn.cur', nav); if (cur) cur.scrollIntoView({ block: 'nearest' });
  }
  renderStatus() {
    const st = this.q('.ex-status');
    const items = this.cwd === 'root' && !this.search ? VFS.children('root') : this.fv._items || [];
    const sel = this.fv.selNodes();
    let s = `${items.length} ${plural(items.length, 'элемент', 'элемента', 'элементов')}`;
    if (sel.length) { const sz = sel.filter(n => n.type === 'file').reduce((a, n) => a + n.size, 0); s += `  &nbsp;|&nbsp;  Выбрано: ${sel.length}${sz ? ' · ' + fmtSize(sz) : ''}`; }
    st.innerHTML = `<span>${s}</span>${Clip.mode ? `<span style="color:#005fb8">В буфере: ${Clip.ids.length} (${Clip.mode === 'cut' ? 'вырезано' : 'скопировано'})</span>` : ''}<span class="sp"></span><button class="vb ${this.mode === 'details' ? 'on' : ''}" title="Таблица">${UI.props}</button><button class="vb ${this.mode === 'large' ? 'on' : ''}" title="Крупные значки">${UI.view}</button>`;
    const [b1, b2] = $$('.vb', st); b1.onclick = () => this.setMode('details'); b2.onclick = () => this.setMode('large');
    this.renderCmd();
  }
  doSearch(q) {
    q = q.trim();
    if (!q) { if (this.search) { this.search = null; this.render(); } return; }
    const scope = this.cwd === 'bin' ? 'bin' : this.cwd;
    let test;
    const ql = q.toLowerCase();
    if (/^\*?\.[\wа-яё0-9]+$/i.test(ql)) { const e = ql.replace(/^\*?\./, ''); test = n => n.type === 'file' && VFS.ext(n) === e; }
    else if (ql.includes('*') || ql.includes('?')) { const re = new RegExp('^' + ql.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i'); test = n => re.test(n.name); }
    else test = n => n.name.toLowerCase().includes(ql);
    const results = [];
    const walk = id => VFS.children(id).forEach(c => { if (scope !== 'bin' && !visibleNode(c)) return; if (test(c)) results.push(c); if (c.children) walk(c.id); });
    walk(scope);
    this.search = { q, results };
    S.flags.searches.push({ q, scope: scope === 'root' ? 'root' : VFS.path(scope), n: results.length, at: Date.now() });
    if (S.flags.searches.length > 50) S.flags.searches.shift();
    Quest.event('search', { q, scope, results });
    this.fv.sel = new Set();
    this.render();
  }
  openItem(n) {
    if (n.virtual) return n.open();
    if (VFS.inBin(n)) { showProps([n]); return; }
    if (VFS.isContainer(n)) return this.go(n.id);
    openNode(n);
  }
  ctx(e, nodes) {
    if (nodes && nodes.length) return this.win && itemContextMenu(e, nodes, this);
    const f = this.cwdFolder();
    if (this.cwd === 'bin' && !this.search) return Ctx.show(e.clientX, e.clientY, [
      ...this.viewSort(), { sep: true }, { t: 'Очистить корзину', ic: UI.bin, act: () => FileOps.emptyBin(), dis: !VFS.children('bin').length },
      { t: 'Восстановить все объекты', ic: UI.restore, act: () => FileOps.restore(VFS.children('bin').map(n => n.id)), dis: !VFS.children('bin').length }]);
    Ctx.show(e.clientX, e.clientY, [
      ...this.viewSort(),
      { t: 'Обновить', ic: UI.refresh, act: () => this.render() },
      { sep: true },
      { t: 'Вставить', ic: UI.paste, sc: 'Ctrl+V', dis: !f || !Clip.mode, act: () => FileOps.paste(f) },
      { t: Undo.stack.length ? 'Отменить: ' + Undo.stack[Undo.stack.length - 1].label.slice(0, 32) : 'Отменить', ic: UI.restore, sc: 'Ctrl+Z', dis: !Undo.stack.length, act: () => { Quest.hotkey('ctrl+z'); Undo.undo(); } },
      { sep: true },
      { t: 'Создать', ic: UI.plus, dis: !f, sub: [{ t: 'Папку', ic: UI.newf, act: () => this.newFolder() }, { t: 'Текстовый документ', ic: UI.newt, act: () => this.newText() }] },
      { sep: true },
      { t: 'Свойства', ic: UI.props, act: () => showProps([VFS.get(this.cwd)]) }]);
  }
  viewSort() { return [{ t: 'Вид', ic: UI.view, sub: this.viewItems() }, { t: 'Сортировка', ic: UI.sort, sub: this.sortItems() }]; }
  key(e) {
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const ids = this.fv.selIds, f = this.cwdFolder(), inBin = this.cwd === 'bin' && !this.search;
    if (this.cwd === 'root' && !this.search) { if (k === 'Enter' && this._rootSel) { this.go(this._rootSel); return true; } if (k === 'Backspace') { this.back(); return true; } return false; }
    if (ctrl && e.shiftKey && (k === 'N' || k === 'n' || k === 'Т' || k === 'т')) { Quest.hotkey('ctrl+shift+n'); this.newFolder(); return true; }
    if (ctrl && !e.shiftKey) {
      const c = e.code;
      if (c === 'KeyA') { Quest.hotkey('ctrl+a'); this.fv.setSel(this._all()); return true; }
      if (c === 'KeyC') { Quest.hotkey('ctrl+c'); if (!inBin) FileOps.copy(ids); return true; }
      if (c === 'KeyX') { Quest.hotkey('ctrl+x'); if (!inBin) FileOps.copy(ids, true); return true; }
      if (c === 'KeyV') { Quest.hotkey('ctrl+v'); if (f) FileOps.paste(f); return true; }
      if (c === 'KeyZ') { Quest.hotkey('ctrl+z'); Undo.undo(); return true; }
      if (c === 'KeyF' || c === 'KeyE') { this.q('.srch input').focus(); return true; }
    }
    if (k === 'F2') { Quest.hotkey('f2'); if (ids.length === 1 && !inBin) this.fv.startRename(ids[0]); return true; }
    if (k === 'Delete') { Quest.hotkey(e.shiftKey ? 'shift+delete' : 'delete'); if (ids.length) FileOps.del(ids, e.shiftKey); return true; }
    if (k === 'Enter') { const s = this.fv.selNodes(); if (s.length === 1) this.openItem(s[0]); else s.filter(n => n.type === 'file').forEach(n => openNode(n)); return true; }
    if (k === 'Backspace' || (e.altKey && k === 'ArrowLeft')) { this.back(); return true; }
    if (e.altKey && k === 'ArrowUp') { this.up(); return true; }
    if (e.altKey && k === 'ArrowRight') { this.fwd(); return true; }
    if (k === 'F5') { this.render(); return true; }
    if (k === 'Escape') { this.fv.setSel([]); return true; }
    if (/^(Arrow|Home|End)/.test(k)) { this.fv.moveFocus(k, e.shiftKey); return true; }
    return false;
  }
}

/* ---------- контекстное меню файла (общее для Проводника и рабочего стола) ---------- */
function itemContextMenu(e, nodes, view) {
  const n = nodes[0], multi = nodes.length > 1;
  if (n.virtual) return Ctx.show(e.clientX, e.clientY, n.ctx ? n.ctx() : [{ t: 'Открыть', act: () => n.open() }]);
  if (VFS.inBin(n)) return Ctx.show(e.clientX, e.clientY, [
    { t: 'Восстановить', ic: UI.restore, act: () => FileOps.restore(nodes.map(x => x.id)) },
    { sep: true }, { t: 'Вырезать', ic: UI.cut, dis: true }, { t: 'Удалить навсегда', ic: UI.del, act: () => FileOps.del(nodes.map(x => x.id), true) },
    { sep: true }, { t: 'Свойства', ic: UI.props, act: () => showProps(nodes) }]);
  const ids = nodes.map(x => x.id);
  const isDrive = n.type === 'drive';
  const e2 = VFS.ext(n);
  const items = [];
  items.push({ t: 'Открыть', ic: UI.open, act: () => view.openItem ? view.openItem(n) : openNode(n) });
  if (VFS.isContainer(n) && !multi) items.push({ t: 'Открыть в новом окне', ic: ICON.explorer, act: () => Apps.explorer.launch(n.id) });
  if (n.type === 'file' && !multi) {
    if (e2 === 'bat') items.push({ t: 'Изменить', ic: ICON.notepad, act: () => Apps.notepad.launch(n.id) });
    items.push({ t: 'Открыть с помощью', ic: UI.open, sub: openWithItems(n) });
  }
  if (n.type === 'file' && ARCH_FMTS.has(n.fmt) && ['zip', 'rar', '7z'].includes(e2) && !multi) items.push({ t: 'Извлечь всё...', ic: UI.extract, act: () => Arch.extractAllDialog(n) });
  items.push({ sep: true });
  if (!isDrive) items.push({ t: 'Сжать в ZIP-файл', ic: UI.zip, act: () => view.compress ? view.compress(ids) : null, dis: !view.compress });
  items.push({ t: 'Копировать как путь', ic: UI.copy, act: () => FileOps.copyPath(n), dis: multi });
  items.push({ sep: true });
  items.push({ t: 'Свойства', ic: UI.props, sc: 'Alt+Enter', act: () => showProps(nodes) });
  const top = isDrive ? null : [
    { t: 'Вырезать', ic: UI.cut, act: () => FileOps.copy(ids, true) },
    { t: 'Копировать', ic: UI.copy, act: () => FileOps.copy(ids) },
    { t: 'Переименовать', ic: UI.rename, dis: multi, act: () => view.fv.startRename(n.id) },
    { t: 'Удалить', ic: UI.del, act: () => FileOps.del(ids) }];
  if (VFS.isContainer(n) && Clip.mode && !multi) items.splice(1, 0, { t: 'Вставить', ic: UI.paste, act: () => FileOps.paste(n.id) });
  Ctx.show(e.clientX, e.clientY, items, top);
}

/* ============ РАБОЧИЙ СТОЛ ============ */
const Desktop = {
  init() {
    const host = {
      desktop: true,
      items: () => {
        const d = VFS.resolve(PATHS.DESKTOP);
        const sys = [
          { id: 'sys:pc', virtual: true, name: 'Этот компьютер', icon: ICON.pc, open: () => Apps.explorer.launch('root') },
          { id: 'sys:bin', virtual: true, name: 'Корзина', get icon() { return ICON.bin(VFS.children('bin').length > 0); }, open: () => Apps.explorer.launch('bin'), ctx: () => [{ t: 'Открыть', act: () => Apps.explorer.launch('bin') }, { t: 'Очистить корзину', ic: UI.bin, act: () => FileOps.emptyBin() }] },
          { id: 'sys:det', virtual: true, name: 'Расследование', icon: ICON.detective, open: () => Apps.detective.launch() },
          { id: 'sys:fmt', virtual: true, name: 'Справочник форматов', icon: ICON.formats, open: () => Apps.formats.launch() }
        ];
        return sys.concat(d ? sortNodes(VFS.children(d.id).filter(visibleNode)) : []);
      },
      mode: () => 'large', columns: () => [],
      open: n => n.virtual ? n.open() : (VFS.isContainer(n) ? Apps.explorer.launch(n.id) : openNode(n)),
      ctx: (e, nodes) => nodes ? itemContextMenu(e, nodes, this.view) : this.bgMenu(e),
      dropFolder: () => { const d = VFS.resolve(PATHS.DESKTOP); return d && d.id; },
      focusView: () => { }
    };
    this.fv = new FileView(host);
    this.view = { fv: this.fv, openItem: host.open, compress: ids => { const d = VFS.resolve(PATHS.DESKTOP); const n = FileOps.compress(ids, d.id); if (n) setTimeout(() => this.fv.startRename(n.id), 30); } };
    $('#desktop').appendChild(this.fv.el);
    $('#desktop').addEventListener('mousedown', e => { if (e.target.closest('.fi') == null && e.target.closest('.fv')) WM.blurAll(); if (e.target === $('#desktop')) { WM.blurAll(); this.fv.setSel([]); } });
    $('#desktop').addEventListener('contextmenu', e => { e.preventDefault(); if (e.target === $('#desktop')) this.bgMenu(e); });
    Bus.on('fs', () => this.fv.render()); Bus.on('settings', () => this.fv.render()); Bus.on('clip', () => this.fv.render());
    this.fv.render();
  },
  bgMenu(e) {
    const d = VFS.resolve(PATHS.DESKTOP);
    Ctx.show(e.clientX, e.clientY, [
      { t: 'Обновить', ic: UI.refresh, act: () => this.fv.render() },
      { sep: true },
      { t: 'Вставить', ic: UI.paste, dis: !Clip.mode, act: () => FileOps.paste(d.id) },
      { t: 'Отменить', ic: UI.restore, sc: 'Ctrl+Z', dis: !Undo.stack.length, act: () => { Quest.hotkey('ctrl+z'); Undo.undo(); } },
      { sep: true },
      { t: 'Создать', ic: UI.plus, sub: [
        { t: 'Папку', ic: UI.newf, act: () => { const n = FileOps.newFolder(d.id); if (n) setTimeout(() => this.fv.startRename(n.id), 30); } },
        { t: 'Текстовый документ', ic: UI.newt, act: () => { const n = FileOps.newTextFile(d.id); if (n) setTimeout(() => this.fv.startRename(n.id), 30); } }] },
      { sep: true },
      { t: 'Персонализация (сменить обои)', ic: UI.star, act: () => { S.settings.wallpaper = (S.settings.wallpaper + 1) % 4; applyWallpaper(); Store.save(); } },
      { t: 'Параметры папок', ic: ICON.settings, act: () => openFolderOptions() }]);
  },
  key(e) {
    const k = e.key, ctrl = e.ctrlKey || e.metaKey; const ids = this.fv.selIds.filter(id => !id.startsWith('sys:'));
    const d = VFS.resolve(PATHS.DESKTOP);
    if (ctrl && e.code === 'KeyA') { Quest.hotkey('ctrl+a'); this.fv.setSel(this.fv._items.map(n => n.id)); return true; }
    if (ctrl && e.code === 'KeyC') { Quest.hotkey('ctrl+c'); FileOps.copy(ids); return true; }
    if (ctrl && e.code === 'KeyX') { Quest.hotkey('ctrl+x'); FileOps.copy(ids, true); return true; }
    if (ctrl && e.code === 'KeyV') { Quest.hotkey('ctrl+v'); FileOps.paste(d.id); return true; }
    if (ctrl && e.code === 'KeyZ') { Quest.hotkey('ctrl+z'); Undo.undo(); return true; }
    if (k === 'F2') { Quest.hotkey('f2'); if (ids.length === 1) this.fv.startRename(ids[0]); return true; }
    if (k === 'Delete') { Quest.hotkey(e.shiftKey ? 'shift+delete' : 'delete'); if (ids.length) FileOps.del(ids, e.shiftKey); return true; }
    if (k === 'Enter') { this.fv.selNodes().forEach(n => this.view.openItem(n)); return true; }
    if (/^Arrow/.test(k)) { this.fv.moveFocus(k); return true; }
    return false;
  }
};
function applyWallpaper() { $('#wallpaper').className = 'wp' + (S.settings.wallpaper || 0); }
function setSetting(k, v) {
  S.settings[k] = v; Store.save(); Bus.emit('settings');
  Quest.event('setting', { k, v });
}
