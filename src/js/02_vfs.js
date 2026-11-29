/* ============ ВИРТУАЛЬНАЯ ФАЙЛОВАЯ СИСТЕМА ============
   Единое хранилище для всех приложений. Узел:
   { id, name, type:'root'|'drive'|'folder'|'file'|'bin', parent, children[],
     size, created, modified, accessed, hidden, system, readonly,
     fmt  – НАСТОЯЩИЙ формат содержимого (не зависит от расширения!),
     content – текст или объект (архив: {entries:[...]}), tag – стабильная метка для проверок,
     meta – доп. данные (art, synth, duration, version...), del – {from, at} для корзины }
*/
const TEXT_FMTS = new Set(['text', 'log', 'json', 'html', 'bat', 'ini', 'csv']);
const IMAGE_FMTS = new Set(['png', 'jpg', 'gif']);
const AUDIO_FMTS = new Set(['mp3', 'wav']);
const VIDEO_FMTS = new Set(['mp4']);
const ARCH_FMTS = new Set(['zip', 'rar', '7z']);
const RATIO = { // сжатое/исходное — зависит от СОДЕРЖИМОГО
  text: .32, log: .12, json: .22, html: .26, bat: .38, ini: .36, csv: .25, docx: .93, pdf: .87,
  png: .985, jpg: .993, gif: .97, mp3: .988, wav: .6, mp4: .996, exe: .47, dll: .5, zip: 1, rar: 1, '7z': 1, bin: .55, ttf: .6, sys: .55
};
const BAD_CHARS = /[\\/:*?"<>|]/;

const VFS = {
  n: {}, seq: 1, rec: null, _emitT: null,
  get(id) { return this.n[id]; },
  ext(node) { if (!node || node.type !== 'file') return ''; const i = node.name.lastIndexOf('.'); return i > 0 ? node.name.slice(i + 1).toLowerCase() : ''; },
  base(node) { const e = this.ext(node); return e ? node.name.slice(0, -(e.length + 1)) : node.name; },
  isContainer(node) { return node && (node.type === 'folder' || node.type === 'drive' || node.type === 'root' || node.type === 'bin'); },
  children(id) { const n = this.n[id]; return n && n.children ? n.children.map(c => this.n[c]).filter(Boolean) : []; },
  drive(node) { while (node && node.type !== 'drive') node = this.n[node.parent]; return node; },
  inBin(node) { while (node) { if (node.type === 'bin') return true; node = this.n[node.parent]; } return false; },
  isAncestor(a, b) { let x = this.n[b]; while (x) { if (x.id === a) return true; x = this.n[x.parent]; } return false; },
  ancestors(id) { const r = []; let x = this.n[id]; while (x) { r.unshift(x); x = this.n[x.parent]; } return r; },
  path(id) {
    const node = this.n[id]; if (!node) return '';
    if (node.type === 'root') return 'Этот компьютер';
    if (node.type === 'bin') return 'Корзина';
    if (this.inBin(node)) return 'Корзина\\' + node.name;
    const parts = []; let x = node;
    while (x && x.type !== 'root') { parts.unshift(x.type === 'drive' ? x.letter + ':' : x.name); x = this.n[x.parent]; }
    return parts.join('\\') + (node.type === 'drive' ? '\\' : '');
  },
  displayName(node) {
    if (!node) return '';
    if (node.type === 'drive') return `${node.label} (${node.letter}:)`;
    if (node.type === 'file' && !S.settings.showExt && FT_KNOWN.has(this.ext(node))) return this.base(node);
    return node.name;
  },
  normPath(p) { return String(p || '').trim().replace(/\//g, '\\').replace(/^"+|"+$/g, '').replace(/\\+$/, '').replace(/\\{2,}/g, '\\'); },
  resolve(p, from) {
    p = this.normPath(p);
    if (!p) return null;
    const low = p.toLowerCase();
    if (low === 'этот компьютер' || low === 'this pc' || low === 'компьютер') return this.n.root;
    if (low === 'корзина' || low === 'recycle bin') return this.n.bin;
    let cur, parts = p.split('\\');
    const m = /^([a-z]):$/i.exec(parts[0]);
    if (m) { cur = this.children('root').find(d => d.letter.toLowerCase() === m[1].toLowerCase()); parts = parts.slice(1); }
    else if (from) cur = this.n[from];
    else return null;
    for (const part of parts) {
      if (!cur) return null;
      if (part === '.' || part === '') continue;
      if (part === '..') { cur = cur.type === 'drive' ? cur : this.n[cur.parent]; continue; }
      cur = this.children(cur.id).find(c => c.name.toLowerCase() === part.toLowerCase());
    }
    return cur || null;
  },
  childByName(pid, name) { return this.children(pid).find(c => c.name.toLowerCase() === String(name).toLowerCase()); },
  folderSize(id) { const n = this.n[id]; if (!n) return 0; if (n.type === 'file') return n.size || 0; return this.children(id).reduce((s, c) => s + this.folderSize(c.id), 0); },
  countIn(id) { let f = 0, d = 0; const walk = x => this.children(x).forEach(c => { if (c.type === 'file') f++; else { d++; walk(c.id); } }); walk(id); return { files: f, folders: d }; },
  walk(id, fn) { this.children(id).forEach(c => { fn(c); if (c.children) this.walk(c.id, fn); }); },
  all() { return Object.values(this.n); },
  byTag(tag, includeBin) { return this.all().filter(x => x.tag === tag && (includeBin || !this.inBin(x)) && this.attached(x)); },
  attached(node) { let x = node; while (x) { if (x.type === 'root' || x.type === 'bin') return true; x = this.n[x.parent]; } return false; },
  isProtected(node) {
    if (!node) return true;
    if (node.type === 'drive' || node.type === 'root' || node.type === 'bin') return true;
    if (node.system) return true;
    const p = this.path(node.id).toLowerCase();
    return p.startsWith('c:\\windows') || p.startsWith('c:\\program files');
  },
  sizeOfContent(content) { return new TextEncoder().encode(String(content)).length; },

  /* ---------- примитивы с записью отмены ---------- */
  _undo(fn) { if (this.rec) this.rec.push(fn); },
  changed() { clearTimeout(this._emitT); this._emitT = setTimeout(() => { Bus.emit('fs'); Store.save(); }, 0); },
  _attach(id, pid, index) { const p = this.n[pid]; const node = this.n[id]; node.parent = pid; if (index == null || index < 0) p.children.push(id); else p.children.splice(index, 0, id); },
  _detach(id) { const node = this.n[id]; const p = this.n[node.parent]; if (p) p.children = p.children.filter(c => c !== id); node.parent = null; },
  touch(id) { const x = this.n[id]; if (x) x.modified = Date.now(); },
  create(pid, data) {
    const id = 'n' + (this.seq++);
    const now = Date.now();
    const node = Object.assign({ id, name: 'Новый', type: 'file', parent: null, created: now, modified: now, accessed: now, hidden: false, system: false, size: 0 }, data, { id });
    if (node.type !== 'file') node.children = node.children || [];
    this.n[id] = node; this._attach(id, pid);
    this.touch(pid);
    this._undo(() => this.purge(id, true));
    this.changed();
    return node;
  },
  rename(id, name) {
    const node = this.n[id]; const old = node.name;
    node.name = name; node.modified = node.modified; // имя меняется — дата изменения содержимого нет
    this._undo(() => { node.name = old; });
    this.changed();
  },
  move(id, pid, newName) {
    const node = this.n[id]; const oldP = node.parent, oldName = node.name;
    const idx = this.n[oldP].children.indexOf(id);
    this._detach(id); if (newName) node.name = newName; this._attach(id, pid);
    this.touch(pid); this.touch(oldP);
    this._undo(() => { this._detach(id); node.name = oldName; this._attach(id, oldP, idx); });
    this.changed();
    return node;
  },
  clone(id, pid, newName) {
    const src = this.n[id];
    const make = (s, parent, nm) => {
      const nid = 'n' + (this.seq++);
      const c = JSON.parse(JSON.stringify(Object.assign({}, s, { children: undefined })));
      Object.assign(c, { id: nid, parent: null, created: Date.now(), accessed: Date.now() });
      delete c.del; if (nm) c.name = nm;
      if (s.children) c.children = [];
      this.n[nid] = c; this._attach(nid, parent);
      if (s.children) s.children.forEach(ch => make(this.n[ch], nid));
      return c;
    };
    const c = make(src, pid, newName);
    this.touch(pid);
    this._undo(() => this.purge(c.id, true));
    this.changed();
    return c;
  },
  write(id, content) {
    const node = this.n[id]; const old = { c: node.content, s: node.size, m: node.modified };
    node.content = content; node.size = this.sizeOfContent(content); node.modified = Date.now();
    this._undo(() => { node.content = old.c; node.size = old.s; node.modified = old.m; });
    this.changed();
  },
  setAttr(id, attr, val) {
    const node = this.n[id]; const old = node[attr]; node[attr] = val;
    this._undo(() => { node[attr] = old; });
    this.changed();
  },
  trash(id) {
    const node = this.n[id]; const from = node.parent; const idx = this.n[from].children.indexOf(id);
    this._detach(id); node.del = { from, at: Date.now() }; this._attach(id, 'bin');
    this._undo(() => { this._detach(id); delete node.del; this._attach(id, from, idx); });
    this.changed();
  },
  restore(id) {
    const node = this.n[id]; const info = node.del; if (!info) return null;
    let dest = this.n[info.from];
    if (!dest || !this.attached(dest) || this.inBin(dest)) dest = this.n.root.children.map(c => this.n[c])[0];
    let nm = node.name;
    if (this.childByName(dest.id, nm)) nm = this.uniqueName(dest.id, nm);
    const oldName = node.name;
    this._detach(id); delete node.del; node.name = nm; this._attach(id, dest.id);
    this._undo(() => { this._detach(id); node.name = oldName; node.del = info; this._attach(id, 'bin'); });
    this.changed();
    return dest;
  },
  purge(id, silent) { // безвозвратно (без отмены, кроме "отложенного" режима)
    const node = this.n[id]; if (!node) return;
    const parent = node.parent;
    if (this.rec && !silent) { // делаем отменяемым: просто отцепляем
      const idx = this.n[parent] ? this.n[parent].children.indexOf(id) : -1;
      this._detach(id);
      this._undo(() => this._attach(id, parent, idx));
      this.changed(); return;
    }
    const kill = x => { const nd = this.n[x]; if (!nd) return; (nd.children || []).forEach(kill); delete this.n[x]; };
    if (this.n[parent]) this.n[parent].children = this.n[parent].children.filter(c => c !== id);
    kill(id); this.changed();
  },
  uniqueName(pid, name, style) {
    const isFile = name.lastIndexOf('.') > 0;
    const e = isFile ? name.slice(name.lastIndexOf('.')) : '';
    const b = isFile ? name.slice(0, name.lastIndexOf('.')) : name;
    if (!this.childByName(pid, name)) return name;
    if (style === 'copy') {
      let cand = `${b} - копия${e}`; let i = 2;
      while (this.childByName(pid, cand)) cand = `${b} - копия (${i++})${e}`;
      return cand;
    }
    let i = 2, cand;
    do { cand = `${b} (${i++})${e}`; } while (this.childByName(pid, cand));
    return cand;
  },
  validName(name) {
    if (!name || !name.trim()) return 'Имя не может быть пустым.';
    if (BAD_CHARS.test(name)) return 'Имя файла не должно содержать следующих знаков:\n\\ / : * ? " < > |';
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(name)) return 'Это имя зарезервировано системой Windows.';
    if (name.length > 120) return 'Слишком длинное имя.';
    return null;
  },

  /* ---------- архивы ---------- */
  exportTree(id) {
    const x = this.n[id];
    const o = { name: x.name, type: x.type === 'file' ? 'file' : 'folder', created: x.created, modified: x.modified };
    if (x.type === 'file') Object.assign(o, { size: x.size, fmt: x.fmt, content: x.content, tag: x.tag, meta: x.meta });
    else o.children = this.children(id).map(c => this.exportTree(c.id));
    return JSON.parse(JSON.stringify(o));
  },
  importTree(entry, pid, nameOverride) {
    const data = { name: nameOverride || entry.name, type: entry.type, created: Date.now(), modified: entry.modified || Date.now() };
    if (entry.type === 'file') Object.assign(data, { size: entry.size, fmt: entry.fmt, content: entry.content, tag: entry.tag, meta: entry.meta ? JSON.parse(JSON.stringify(entry.meta)) : undefined });
    const node = this.create(pid, data);
    (entry.children || []).forEach(ch => this.importTree(ch, node.id));
    return node;
  },
  packedSize(entry) {
    if (entry.type === 'file') return Math.max(40, Math.round((entry.size || 0) * (RATIO[entry.fmt] ?? .6)) + 46 + entry.name.length);
    return (entry.children || []).reduce((s, c) => s + this.packedSize(c), 0) + 46 + entry.name.length;
  },
  unpackedSize(entry) { return entry.type === 'file' ? (entry.size || 0) : (entry.children || []).reduce((s, c) => s + this.unpackedSize(c), 0); },
  entryHasTag(entries, tag) { return entries.some(e => e.tag === tag || (e.children && this.entryHasTag(e.children, tag))); },

  /* ---------- сохранение ---------- */
  dump() { return { n: this.n, seq: this.seq }; },
  load(d) { this.n = d.n; this.seq = d.seq; }
};

/* ---------- отмена действий (Ctrl+Z) ---------- */
const Undo = {
  stack: [],
  group(label, fn) {
    const prev = VFS.rec; VFS.rec = [];
    let res;
    try { res = fn(); } finally {
      const ops = VFS.rec; VFS.rec = prev;
      if (ops.length) { if (prev) prev.push(...ops); else { this.stack.push({ label, ops }); if (this.stack.length > 60) this.stack.shift(); } }
    }
    return res;
  },
  undo() {
    const g = this.stack.pop();
    if (!g) { Toast.show({ app: 'Проводник', title: 'Нечего отменять', text: 'Список последних действий пуст.', ic: ICON.explorer }); return false; }
    g.ops.slice().reverse().forEach(f => { try { f(); } catch (e) { console.error(e); } });
    VFS.changed();
    Toast.show({ app: 'Проводник', title: 'Действие отменено', text: g.label, ic: ICON.explorer });
    Bus.emit('undo', g);
    return true;
  },
  clear() { this.stack = []; }
};
