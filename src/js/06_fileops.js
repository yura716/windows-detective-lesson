/* ============ ТИПЫ ФАЙЛОВ, ИКОНКИ УЗЛОВ ============ */
const TYPE_NAMES = {
  txt: 'Текстовый документ', log: 'Файл журнала (LOG)', ini: 'Параметры конфигурации', docx: 'Документ Microsoft Word', pdf: 'Документ PDF',
  png: 'Файл PNG', jpg: 'Файл JPG', jpeg: 'Файл JPEG', gif: 'Файл GIF', bmp: 'Точечный рисунок', mp3: 'Звук в формате MP3', wav: 'Звук в формате WAVE', mp4: 'Видео MP4',
  exe: 'Приложение', dll: 'Расширение приложения', bat: 'Пакетный файл Windows', zip: 'Сжатая ZIP-папка', rar: 'Архив WinRAR', '7z': 'Архив 7Z',
  json: 'Файл JSON', html: 'Документ HTML', sys: 'Системный файл', ttf: 'Файл шрифта TrueType', bak: 'Файл BAK', tmp: 'Файл TMP', dat: 'Файл DAT'
};
function typeName(n) {
  if (!n) return '';
  if (n.type === 'folder') return 'Папка с файлами';
  if (n.type === 'drive') return 'Локальный диск';
  if (n.type !== 'file') return '';
  const e = VFS.ext(n);
  return TYPE_NAMES[e] || (e ? 'Файл «' + e.toUpperCase() + '»' : 'Файл');
}
function isRealImage(n) { const e = VFS.ext(n); return IMAGE_FMTS.has(n.fmt) && ['png', 'jpg', 'jpeg', 'gif', 'bmp'].includes(e) && n.meta && n.meta.art; }
function nodeIcon(n, big) {
  if (!n) return '';
  if (n.virtual) return n.icon;
  if (n.type === 'root') return ICON.pc;
  if (n.type === 'bin') return ICON.bin(n.children.length > 0);
  if (n.type === 'drive') return ICON.drive(n.letter === 'C');
  if (n.type === 'folder') return folderIcon(n.kind, n.children.length === 0);
  if (big && isRealImage(n)) return `<span style="display:block;width:100%;height:70%;margin-top:15%;border:1px solid #ddd;box-shadow:0 1px 3px rgba(0,0,0,.2);background:#fff;overflow:hidden">${artSVG(n.meta.art, '100%', '100%')}</span>`;
  return fileIcon(VFS.ext(n));
}
function visibleNode(n) {
  if (!n.hidden) return true;
  if (!S.settings.showHidden) return false;
  if (n.system && !S.settings.showSystem) return false;
  return true;
}
function sortNodes(list, key = 'name', dir = 1) {
  const cmpName = (a, b) => a.name.localeCompare(b.name, 'ru', { numeric: true, sensitivity: 'base' });
  const val = {
    name: (a, b) => cmpName(a, b),
    date: (a, b) => (a.modified - b.modified) || cmpName(a, b),
    type: (a, b) => typeName(a).localeCompare(typeName(b), 'ru') || cmpName(a, b),
    size: (a, b) => ((a.type === 'file' ? a.size : -1) - (b.type === 'file' ? b.size : -1)) || cmpName(a, b),
    deleted: (a, b) => ((a.del && a.del.at) - (b.del && b.del.at)) || cmpName(a, b)
  }[key] || cmpName;
  return list.slice().sort((a, b) => {
    const fa = a.type !== 'file', fb = b.type !== 'file';
    if (fa !== fb) return fa ? -1 : 1;
    return val(a, b) * dir;
  });
}
function copyToSystemClipboard(text) {
  try { if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text); return; } } catch (e) { }
  const ta = h('<textarea style="position:fixed;left:-999px;top:0"></textarea>'); ta.value = text; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (e) { } ta.remove();
}

/* ============ БУФЕР ОБМЕНА И ОПЕРАЦИИ С ФАЙЛАМИ ============ */
const Clip = { mode: null, ids: [] };
const FileOps = {
  denyAdmin(node, action = 'изменить') {
    Quest.error(`Попытка ${action} системный объект: ${node ? node.name : ''}`, 'system');
    const isWin = node && VFS.path(node.id).toLowerCase().startsWith('c:\\windows');
    if (isWin) { this._sysTries = (this._sysTries || 0) + 1; if (this._sysTries === 3) { Game.bsod(); return; } }
    Dialog.show({
      title: 'Отказано в доступе', icon: 'shield', head: 'Нужно разрешение администратора',
      text: `Чтобы ${action} «${node ? node.name : 'этот объект'}», нужны права администратора.`,
      note: '🛡️ <b>Зачем такая защита?</b> Папки <b>Windows</b> и <b>Program Files</b> содержат системные файлы и установленные программы. Если удалить или переименовать что-то оттуда, Windows или программа могут перестать работать. Поэтому система не даёт трогать их «просто так».',
      buttons: [{ t: 'Понятно', v: 'ok', pri: true }]
    });
  },
  copy(ids, cut) {
    ids = ids.filter(id => { const n = VFS.get(id); return n && !n.virtual && n.type !== 'drive' && !VFS.inBin(n); });
    if (!ids.length) return;
    if (cut) { const p = ids.map(VFS.get.bind(VFS)).find(n => VFS.isProtected(n)); if (p) return this.denyAdmin(p, 'переместить'); }
    Clip.mode = cut ? 'cut' : 'copy'; Clip.ids = ids;
    Bus.emit('clip');
    Quest.event(cut ? 'cut' : 'copy', { ids });
  },
  async paste(destId) {
    if (!Clip.mode || !Clip.ids.length) return;
    const ids = Clip.ids.filter(id => VFS.get(id) && VFS.attached(VFS.get(id)));
    const mode = Clip.mode === 'cut' ? 'move' : 'copy';
    const res = await this.transfer(ids, destId, mode);
    if (mode === 'move' && res) { Clip.mode = null; Clip.ids = []; Bus.emit('clip'); }
    return res;
  },
  async transfer(ids, destId, mode, quiet) {
    const dest = VFS.get(destId);
    if (!dest || !VFS.isContainer(dest) || dest.type === 'root' || dest.type === 'bin') return null;
    if (VFS.isProtected(dest) && dest.type !== 'drive') { this.denyAdmin(dest, 'изменить содержимое папки'); return null; }
    const plan = [];
    for (const id of ids) {
      const node = VFS.get(id); if (!node || VFS.inBin(node)) continue;
      if (mode === 'move' && node.parent === destId) continue;
      if (VFS.isContainer(node) && (id === destId || VFS.isAncestor(id, destId))) {
        await Dialog.error('Конечная папка является подпапкой исходной папки.\nНельзя переместить или скопировать папку внутрь самой себя.', { title: 'Прервано' });
        continue;
      }
      if (mode === 'move' && VFS.isProtected(node)) { this.denyAdmin(node, 'переместить'); continue; }
      let name = node.name, replace = null;
      if (mode === 'copy' && node.parent === destId) name = VFS.uniqueName(destId, name, 'copy');
      else {
        const ex = VFS.childByName(destId, name);
        if (ex && ex.id !== id) {
          const v = await Dialog.show({
            title: mode === 'copy' ? 'Копирование' : 'Перемещение', icon: 'question', w: 520,
            head: `В папке назначения уже есть ${ex.type === 'file' ? 'файл' : 'папка'} «${name}»`,
            html: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px;font-size:12px"><div><b>Новый</b><br>Изменён: ${fmtDate(node.modified)}<br>Размер: ${fmtSize(VFS.folderSize(node.id))}</div><div><b>Существующий</b><br>Изменён: ${fmtDate(ex.modified)}<br>Размер: ${fmtSize(VFS.folderSize(ex.id))}</div></div>`,
            buttons: [{ t: 'Заменить', v: 'replace', pri: true }, { t: 'Пропустить', v: 'skip' }, { t: 'Сохранить оба', v: 'both' }], cancel: 'skip'
          });
          if (v === 'skip') continue;
          if (v === 'both') name = VFS.uniqueName(destId, name);
          if (v === 'replace') replace = ex;
        }
      }
      plan.push({ node, name, replace });
    }
    if (!plan.length) return null;
    const out = Undo.group(mode === 'copy' ? `Копирование (${plan.length})` : `Перемещение (${plan.length})`, () => plan.map(p => {
      if (p.replace) VFS.purge(p.replace.id);
      return mode === 'copy' ? VFS.clone(p.node.id, destId, p.name) : VFS.move(p.node.id, destId, p.name !== p.node.name ? p.name : null);
    }));
    Quest.event(mode === 'copy' ? 'pasted-copy' : 'pasted-move', { ids: out.map(n => n.id), dest: destId });
    if (!quiet && mode === 'copy' && plan.length) Snd.click();
    return out;
  },
  async del(ids, permanent) {
    const nodes = ids.map(id => VFS.get(id)).filter(n => n && !n.virtual);
    if (!nodes.length) return;
    const prot = nodes.find(n => VFS.isProtected(n) && !VFS.inBin(n));
    if (prot) return this.denyAdmin(prot, 'удалить');
    const inBin = nodes.every(n => VFS.inBin(n));
    if (inBin || permanent) {
      const crit = nodes.filter(n => Quest.isCritical(n));
      if (crit.length) {
        Quest.error('Попытка удалить навсегда важный файл: ' + crit[0].name, 'delete');
        await Dialog.show({ title: 'Удаление', icon: 'shield', head: 'Эти данные нельзя уничтожить',
          text: `«${crit[0].name}»${crit.length > 1 ? ` и ещё ${crit.length - 1}` : ''} — улика или часть проекта ORION. Детектив никогда не уничтожает доказательства!`,
          note: inBin ? 'Объект останется в Корзине. Его можно восстановить.' : 'Вместо безвозвратного удаления объект будет перемещён в Корзину.', buttons: [{ t: 'Понятно', v: 1, pri: true }] });
        const rest = nodes.filter(n => !crit.includes(n));
        if (!inBin) { Undo.group(`Удаление (${crit.length})`, () => crit.forEach(n => VFS.trash(n.id))); Snd.trash(); Quest.event('trash', { ids: crit.map(n => n.id) }); }
        if (!rest.length) return;
        return this.del(rest.map(n => n.id), permanent);
      }
      const ok = await Dialog.show({
        title: 'Удаление', icon: 'warn', head: nodes.length === 1 ? `Удалить «${nodes[0].name}» навсегда?` : `Удалить безвозвратно ${nodes.length} ${plural(nodes.length, 'объект', 'объекта', 'объектов')}?`,
        text: 'Этот объект не попадёт в корзину. Восстановить его будет невозможно.',
        buttons: [{ t: 'Да', v: true, pri: true }, { t: 'Нет', v: false }], cancel: false
      });
      if (!ok) return;
      nodes.forEach(n => VFS.purge(n.id, true));
      Quest.event('purge', { nodes });
      Snd.trash();
      return;
    }
    Undo.group(`Удаление (${nodes.length})`, () => nodes.forEach(n => VFS.trash(n.id)));
    Snd.trash();
    Quest.event('trash', { ids: nodes.map(n => n.id) });
  },
  restore(ids) {
    const dests = [];
    Undo.group('Восстановление из корзины', () => ids.forEach(id => { const n = VFS.get(id); if (n && n.del) dests.push(VFS.restore(id)); }));
    if (dests.length) {
      Snd.ok();
      Toast.show({ app: 'Корзина', title: `Восстановлено: ${dests.length}`, text: 'Файлы вернулись туда, откуда были удалены.', ic: ICON.bin(false), silent: true });
      Quest.event('restore', { ids });
    }
  },
  async emptyBin() {
    const all = VFS.children('bin'); if (!all.length) return;
    const ok = await Dialog.show({ title: 'Удаление нескольких элементов', icon: 'warn', head: `Удалить безвозвратно все объекты (${all.length})?`, text: 'Восстановить их потом будет невозможно — даже детективу.', buttons: [{ t: 'Да', v: true, pri: true }, { t: 'Нет', v: false }], cancel: false });
    if (!ok) return;
    const items = all.filter(n => !Quest.isCritical(n));
    if (items.length < all.length) {
      Quest.error('Попытка очистить корзину с уликами', 'delete');
      Toast.show({ app: 'Корзина', title: 'Улики сохранены', text: `${all.length - items.length} ${plural(all.length - items.length, 'объект оставлен', 'объекта оставлены', 'объектов оставлены')} в Корзине: это доказательства или файлы проекта.`, ic: ICON.shield, kind: 'info' });
    }
    if (!items.length) return;
    Quest.event('purge', { nodes: items });
    items.forEach(n => VFS.purge(n.id, true));
    Snd.trash();
  },
  async rename(node, input) {
    let name = String(input).replace(/[\s.]+$/, '').replace(/^\s+/, '');
    const extHidden = node.type === 'file' && !S.settings.showExt && FT_KNOWN.has(VFS.ext(node));
    if (extHidden && name) name = name + '.' + VFS.ext(node);
    if (name === node.name) return true;
    const err = VFS.validName(name);
    if (err) { Quest.error('Недопустимое имя файла: ' + input, 'name'); await Dialog.error(err, { title: 'Переименование' }); return false; }
    const ex = VFS.childByName(node.parent, name);
    if (ex && ex.id !== node.id) { await Dialog.error(`В этой папке уже есть объект с именем «${name}».\nУкажите другое имя.`, { title: 'Переименование' }); return false; }
    if (node.type === 'file') {
      const oldE = VFS.ext(node), dot = name.lastIndexOf('.'), newE = dot > 0 ? name.slice(dot + 1).toLowerCase() : '';
      if (oldE !== newE) {
        const ok = await Dialog.show({ title: 'Переименование', icon: 'warn', text: 'Если изменить расширение имени файла, этот файл может оказаться недоступным.\n\nВы действительно хотите изменить его?', note: `Было: <b>.${esc(oldE || '—')}</b> → станет: <b>.${esc(newE || '—')}</b>. Помни: расширение — это только подпись. Содержимое файла от переименования не меняется!`, buttons: [{ t: 'Да', v: true, pri: true }, { t: 'Нет', v: false }], cancel: false });
        if (!ok) return true;
      }
    }
    if (VFS.isProtected(node)) { this.denyAdmin(node, 'переименовать'); return true; }
    const old = node.name;
    Undo.group(`Переименование «${old}» → «${name}»`, () => VFS.rename(node.id, name));
    Quest.event('rename', { node, old });
    return true;
  },
  newFolder(destId) {
    const dest = VFS.get(destId); if (!dest) return null;
    if (VFS.isProtected(dest) && dest.type !== 'drive') { this.denyAdmin(dest, 'создать папку в'); return null; }
    const n = Undo.group('Создание папки', () => VFS.create(destId, { name: VFS.uniqueName(destId, 'Новая папка'), type: 'folder', user: true }));
    Quest.event('mkdir', { node: n });
    return n;
  },
  newTextFile(destId) {
    const dest = VFS.get(destId); if (!dest) return null;
    if (VFS.isProtected(dest) && dest.type !== 'drive') { this.denyAdmin(dest, 'создать файл в'); return null; }
    const n = Undo.group('Создание файла', () => VFS.create(destId, { name: VFS.uniqueName(destId, 'Новый текстовый документ.txt'), type: 'file', fmt: 'text', content: '', size: 0, user: true }));
    Quest.event('mkfile', { node: n });
    return n;
  },
  compress(ids, destId, name, fmt = 'zip') {
    const nodes = ids.map(id => VFS.get(id)).filter(n => n && !n.virtual && n.type !== 'drive');
    if (!nodes.length) return null;
    const dest = VFS.get(destId);
    if (VFS.isProtected(dest) && dest.type !== 'drive') { this.denyAdmin(dest, 'создать архив в'); return null; }
    const entries = nodes.map(n => VFS.exportTree(n.id));
    const k = fmt === '7z' ? .86 : 1;
    const size = Math.round(entries.reduce((s, e) => s + VFS.packedSize(e), 0) * k) + 98;
    name = name || ((nodes.length === 1 ? VFS.base(nodes[0]) || nodes[0].name : VFS.get(nodes[0].parent).name || 'Архив') + '.' + fmt);
    name = VFS.uniqueName(destId, name);
    const n = Undo.group('Создание архива', () => VFS.create(destId, { name, type: 'file', fmt, size, content: { entries }, meta: { userMade: true }, user: true }));
    Quest.event('compress', { node: n });
    return n;
  },
  copyPath(node) {
    const p = '"' + VFS.path(node.id) + '"';
    copyToSystemClipboard(VFS.path(node.id));
    Toast.show({ app: 'Проводник', title: 'Путь скопирован', text: p + ' — теперь его можно вставить (Ctrl+V) в любое текстовое поле.', ic: ICON.explorer, silent: true });
    Quest.event('copypath', { node });
  }
};
