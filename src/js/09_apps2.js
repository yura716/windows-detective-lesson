/* ============ ПРОВОДНИК (регистрация) ============ */
registerApp('explorer', {
  name: 'Проводник', icon: ICON.explorer,
  launch(start) {
    return WM.open({ app: 'explorer', title: 'Проводник', icon: ICON.explorer, w: 980, h: 600, minW: 560, minH: 320, mica: true, body: (b, w) => new Explorer(w, start) });
  }
});

/* ============ АРХИВАТОР NexArc ============ */
const Arch = {
  findEntry(entries, path) { let list = entries, cur = null; for (const p of path) { cur = list.find(e => e.name === p && e.type === 'folder'); if (!cur) return null; list = cur.children; } return list; },
  countFiles(entries) { return entries.reduce((s, e) => s + (e.type === 'file' ? 1 : this.countFiles(e.children || [])), 0); },
  mkdirp(path) {
    const p = VFS.normPath(path); const parts = p.split('\\');
    const m = /^([a-z]):$/i.exec(parts[0]); if (!m) return null;
    let cur = VFS.children('root').find(d => d.letter.toLowerCase() === m[1].toLowerCase()); if (!cur) return null;
    for (const part of parts.slice(1)) {
      if (!part) continue;
      let nx = VFS.childByName(cur.id, part);
      if (nx && nx.type === 'file') return null;
      if (!nx) { if (VFS.isProtected(cur) && cur.type !== 'drive') return { denied: cur }; if (VFS.validName(part)) return null; nx = VFS.create(cur.id, { name: part, type: 'folder', user: true }); }
      cur = nx;
    }
    return cur;
  },
  async importEntries(entries, destId, state) {
    const out = [];
    for (const en of entries) {
      const ex = VFS.childByName(destId, en.name);
      if (ex && ex.type === 'folder' && en.type === 'folder') { out.push(ex); await this.importEntries(en.children || [], ex.id, state); continue; }
      let name = en.name;
      if (ex) {
        let v = state.all;
        if (!v) {
          v = await Dialog.show({ title: 'Извлечение', icon: 'question', w: 540, head: `Файл «${en.name}» уже существует`, html: `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:6px;font-size:12px"><div><b>Из архива</b><br>Изменён: ${fmtDate(en.modified)}<br>Размер: ${fmtSize(VFS.unpackedSize(en))}</div><div><b>На диске</b><br>Изменён: ${fmtDate(ex.modified)}<br>Размер: ${fmtSize(VFS.folderSize(ex.id))}</div></div>`, buttons: [{ t: 'Заменить', v: 'replace', pri: true }, { t: 'Пропустить', v: 'skip' }, { t: 'Сохранить оба', v: 'both' }, { t: 'Заменить все', v: 'replace!' }], cancel: 'skip' });
          if (v === 'replace!') { state.all = 'replace'; v = 'replace'; }
        }
        if (v === 'skip') continue;
        if (v === 'both') name = VFS.uniqueName(destId, en.name);
        if (v === 'replace') VFS.purge(ex.id);
      }
      out.push(VFS.importTree(en, destId, name));
    }
    return out;
  },
  async extractTo(archNode, entries, destPath, opts = {}) {
    let dest = VFS.resolve(destPath);
    if (dest && !VFS.isContainer(dest)) { await Dialog.error('Указанный путь ведёт к файлу, а не к папке.', { title: 'NexArc' }); return null; }
    if (dest && dest.type === 'root') { await Dialog.error('Нельзя распаковать прямо в «Этот компьютер». Укажите диск и папку, например D:\\Restore', { title: 'NexArc' }); return null; }
    let created = false;
    const vrec = VFS.rec; VFS.rec = [];
    try {
      if (!dest) {
        const probe = VFS.normPath(destPath);
        if (!/^[a-z]:/i.test(probe) || !VFS.resolve(probe.slice(0, 2))) { VFS.rec = vrec; await Dialog.error(`Путь не найден: «${destPath}».\nАбсолютный путь должен начинаться с буквы диска, например D:\\Restore`, { title: 'NexArc' }); return null; }
        dest = this.mkdirp(probe); created = true;
        if (!dest || dest.denied) { const d = dest && dest.denied; VFS.rec = vrec; if (d) FileOps.denyAdmin(d, 'распаковать файлы в'); else await Dialog.error('Не удалось создать папку: ' + destPath, { title: 'NexArc' }); return null; }
      }
      if (VFS.isProtected(dest) && dest.type !== 'drive') { const ops = VFS.rec; VFS.rec = vrec; ops.reverse().forEach(f => f()); FileOps.denyAdmin(dest, 'распаковать файлы в'); return null; }
      const res = await this.importEntries(entries, dest.id, {});
      const ops = VFS.rec; VFS.rec = vrec;
      if (ops.length) Undo.stack.push({ label: 'Извлечение из архива', ops });
      Snd.ok();
      Toast.show({ app: 'NexArc', title: `Извлечено: ${this.countFiles(entries)} ${plural(this.countFiles(entries), 'файл', 'файла', 'файлов')}`, text: `${created ? 'Создана папка и р' : 'Р'}аспаковано в ${VFS.path(dest.id)}. Нажмите, чтобы открыть.`, ic: ICON.archiver, onClick: () => Apps.explorer.launch(dest.id), silent: true });
      Quest.event('extract', { arch: archNode, dest, nodes: res });
      if (opts.show) Apps.explorer.launch(dest.id);
      return res;
    } catch (e) { VFS.rec = vrec; console.error(e); return null; }
  },
  async extractAllDialog(node) {
    if (!ARCH_FMTS.has(node.fmt)) return Dialog.error('Не удаётся открыть файл как архив. Возможно, у него неправильное расширение.', { title: 'NexArc' });
    const def = VFS.path(node.parent) + '\\' + VFS.base(node);
    const r = await Dialog.show({ title: 'Извлечь всё', icon: ICON.archiver, head: 'Выберите папку назначения и извлеките файлы', text: 'Файлы будут извлечены в эту папку (если её нет — она будет создана):', input: { value: def }, note: '💡 Можно вписать любой абсолютный путь, например <code>D:\\Restore</code>', buttons: [{ t: 'Извлечь', v: 'ok', pri: true }, { t: 'Отмена', v: 'no' }], cancel: 'no', w: 520 });
    if (r.v !== 'ok' || !r.value.trim()) return;
    Quest.event('extract-all', { arch: node });
    return this.extractTo(node, node.content.entries, r.value.trim(), { show: true });
  }
};
registerApp('archiver', {
  name: 'Архиватор NexArc', icon: ICON.archiver,
  launch(id) {
    let node = id ? VFS.get(id) : null; let path = []; let sel = new Set();
    return WM.open({
      app: 'archiver', title: 'NexArc', icon: ICON.archiver, w: 860, h: 540, minW: 560,
      body: (b, w) => {
        const render = () => {
          if (node && !VFS.get(node.id)) node = null;
          w.setTitle((node ? node.name + ' — ' : '') + 'Архиватор NexArc');
          const valid = node && ARCH_FMTS.has(node.fmt) && node.content && node.content.entries;
          const list = valid ? this_list() : [];
          function this_list() { return Arch.findEntry(node.content.entries, path) || []; }
          b.innerHTML = `<div class="ar"><div class="ar-tools">
              <button class="cb t-up" ${valid && path.length ? '' : 'disabled'}><span style="font-size:20px">⬆</span>Вверх</button>
              <button class="cb t-all" ${valid ? '' : 'disabled'}>${UI.extract.replace(/16/g, 22)}Извлечь всё</button>
              <button class="cb t-sel" ${valid && sel.size ? '' : 'disabled'}>${UI.extract.replace(/16/g, 22)}Извлечь<br>выбранное</button>
              <button class="cb t-test" ${valid ? '' : 'disabled'}>${UI.check.replace(/16/g, 22)}Проверить</button>
              <button class="cb t-info" ${valid ? '' : 'disabled'}>${UI.props.replace(/16/g, 22)}Информация</button>
              <span class="cb-sep" style="height:44px;align-self:center"></span>
              <button class="cb t-add">${UI.zip.replace(/16/g, 22)}Создать<br>архив</button>
              <button class="cb t-lab"><span style="width:22px;height:22px">${ICON.lab}</span>Лаборатория<br>сжатия</button></div>
            ${valid ? `<div class="ar-path"><div class="addr"><span class="crumb">${esc(node.name)}</span>${path.map(p => `<span class="csep">›</span><span class="crumb">${esc(p)}</span>`).join('')}</div></div>
            <div class="ar-list"><table><thead><tr><th>Имя</th><th>Размер</th><th>Сжатый</th><th>Сжатие</th><th>Изменён</th></tr></thead><tbody>${list.map((e, i) => { const u = VFS.unpackedSize(e), p = VFS.packedSize(e); const r = u ? Math.round((1 - p / u) * 100) : 0; return `<tr data-i="${i}" class="${sel.has(i) ? 'sel' : ''}"><td><span style="width:18px;height:18px;display:inline-block">${e.type === 'folder' ? folderIcon('', !e.children.length) : fileIcon(e.name.split('.').pop().toLowerCase())}</span>${esc(e.name)}</td><td>${e.type === 'file' ? fmtSize(u) : fmtSize(u)}</td><td>${fmtSize(p)}</td><td><span class="ratio"><i style="width:${clamp(r, 0, 100)}%"></i></span>${clamp(r, 0, 100)}%</td><td>${fmtDate(e.modified)}</td></tr>`; }).join('')}</tbody></table>${!list.length ? '<div class="ar-welcome">Папка архива пуста</div>' : ''}</div>
            <div class="ar-info"><span>Архив: ${esc(node.name)}</span><span>Размер архива: ${fmtSize(node.size)}</span><span>Файлов внутри: ${Arch.countFiles(node.content.entries)}</span><span>Распакованный размер: ${fmtSize(node.content.entries.reduce((s, e) => s + VFS.unpackedSize(e), 0))}</span></div>`
              : `<div class="ar-list"><div class="ar-welcome">${node ? `<div style="font-size:48px">📦❌</div><h3 style="margin:10px 0">Не удаётся открыть «${esc(node.name)}» как архив</h3><p>Внутри этого файла нет архива. Скорее всего, у него просто изменили расширение.</p>` : `<div style="width:72px;height:72px;margin:0 auto 12px">${ICON.archiver}</div><h3>Архиватор NexArc</h3><p>Чтобы открыть архив, дважды щёлкните по файлу <b>.zip</b>, <b>.rar</b> или <b>.7z</b> в Проводнике.</p><p>Чтобы <b>создать</b> архив: выделите файлы в Проводнике → правая кнопка → <b>«Сжать в ZIP-файл»</b>.</p>`}</div></div>`}</div>`;
          if (node && !valid && !w._mm) { w._mm = 1; Quest.event('mismatch', { node, app: 'archiver' }); }
          if (valid && !w._viewed) { w._viewed = 1; S.flags.archOpened[node.tag || node.id] = true; Quest.event('arch-open', { node }); }
          $('.t-lab', b).onclick = () => Apps.lab.launch();
          $('.t-add', b).onclick = () => Dialog.alert('Создать архив проще всего в Проводнике:\n\n1. Выделите файлы или папку.\n2. Нажмите правую кнопку мыши.\n3. Выберите «Сжать в ZIP-файл».\n\nРядом появится архив — его сразу можно переименовать.', { title: 'Создание архива', icon: 'info' });
          if (!valid) return;
          $('.t-up', b).onclick = () => { path.pop(); sel.clear(); render(); };
          $$('.ar-path .crumb', b).forEach((c, i) => c.onclick = () => { path = path.slice(0, i); sel.clear(); render(); });
          $$('tbody tr', b).forEach(tr => {
            const i = +tr.dataset.i, e = list[i];
            tr.onclick = ev => { if (ev.ctrlKey || ev.metaKey) sel.has(i) ? sel.delete(i) : sel.add(i); else sel = new Set([i]); render(); };
            tr.ondblclick = async () => {
              if (e.type === 'folder') { path.push(e.name); sel.clear(); render(); return; }
              const tmp = Arch.mkdirp('C:\\Users\\Max\\AppData\\Local\\Temp\\NexArc');
              const ex = VFS.childByName(tmp.id, e.name); if (ex) VFS.purge(ex.id, true);
              const nn = VFS.importTree(e, tmp.id);
              openNode(nn);
            };
            tr.oncontextmenu = ev => { ev.preventDefault(); if (!sel.has(i)) { sel = new Set([i]); render(); } Ctx.show(ev.clientX, ev.clientY, [{ t: 'Открыть', act: () => tr.ondblclick() }, { t: 'Извлечь выбранное...', ic: UI.extract, act: () => $('.t-sel', b).click() }]); };
          });
          $('.t-all', b).onclick = () => Arch.extractAllDialog(node);
          $('.t-sel', b).onclick = async () => {
            const ents = [...sel].map(i => list[i]).filter(Boolean); if (!ents.length) return;
            const r = await Dialog.show({ title: 'Извлечь', icon: ICON.archiver, w: 540, head: `Извлечь ${ents.length === 1 ? '«' + ents[0].name + '»' : ents.length + ' объекта(ов)'}`, text: 'Папка назначения (полный путь):', input: { value: VFS.path(node.parent) }, note: '💡 Скопируй путь нужной папки из адресной строки Проводника и вставь сюда (Ctrl+V). Если папки нет — она будет создана.', buttons: [{ t: 'Извлечь', v: 'ok', pri: true }, { t: 'Отмена', v: 'no' }], cancel: 'no' });
            if (r.v !== 'ok' || !r.value.trim()) return;
            await Arch.extractTo(node, ents, r.value.trim());
          };
          $('.t-test', b).onclick = () => { const cnt = Arch.countFiles(node.content.entries); Quest.event('arch-test', { node }); Dialog.show({ title: 'Проверка архива', icon: cnt <= 1 ? 'warn' : 'info', head: cnt <= 1 ? 'Ошибок нет, но архив почти пуст' : 'Ошибок не найдено', text: `Проверено файлов: ${cnt}\nКонтрольные суммы совпадают.`, note: cnt <= 1 ? 'В архиве всего один файл. Для резервной копии проекта это подозрительно мало!' : '' }); };
          $('.t-info', b).onclick = () => {
            const u = node.content.entries.reduce((s, e) => s + VFS.unpackedSize(e), 0);
            Quest.event('arch-info', { node });
            Dialog.show({ title: 'Информация об архиве', icon: ICON.archiver, w: 480, html: `<table style="font-size:13px;border-collapse:collapse;width:100%">${[['Архив', node.name], ['Формат', node.fmt.toUpperCase()], ['Создан', fmtDate(node.created)], ['Изменён', fmtDate(node.modified)], ['Файлов', Arch.countFiles(node.content.entries)], ['Исходный размер', fmtSize(u, true)], ['Размер архива', fmtSize(node.size, true)], ['Сжатие', u ? Math.round((1 - node.size / u) * 100) + '%' : '—'], ['Метод', node.fmt === '7z' ? 'LZMA2' : node.fmt === 'rar' ? 'RAR5' : 'Deflate']].map(([a, v]) => `<tr><td style="padding:4px 10px 4px 0;color:#555">${a}</td><td style="padding:4px 0">${esc(v)}</td></tr>`).join('')}</table>` });
          };
        };
        render();
        const off = Bus.on('fs', () => { if (node && !VFS.get(node.id)) render(); }); w.cleanup.push(off);
      }
    });
  }
});

/* ============ СВОЙСТВА ============ */
function showProps(nodes) {
  nodes = (nodes || []).filter(n => n && !n.virtual);
  if (!nodes.length) return;
  const n = nodes[0], multi = nodes.length > 1;
  nodes.forEach(x => { S.flags.props[x.id] = true; if (x.tag) S.flags.props['tag:' + x.tag] = true; });
  Quest.event('props', { nodes });
  const title = multi ? 'Свойства: несколько объектов' : `Свойства: ${n.type === 'root' ? 'Этот компьютер' : n.type === 'bin' ? 'Корзина' : VFS.displayName(n)}`;
  WM.open({
    title, icon: nodeIcon(n), w: 420, h: n.type === 'drive' ? 560 : 540, resizable: false, noMax: true, app: 'props', mica: true,
    body: (b, w) => {
      const row = (a, v) => `<div class="pp-row"><span>${a}</span><span>${v}</span></div>`;
      let html = '';
      if (multi) {
        const sz = nodes.reduce((s, x) => s + VFS.folderSize(x.id), 0);
        html = `<div class="pp-head"><span style="width:36px;height:36px">${fileIcon('')}</span><b>${nodes.length} ${plural(nodes.length, 'объект', 'объекта', 'объектов')}</b></div><div class="pp-sep"></div>${row('Тип:', 'Разные типы')}${row('Расположение:', esc(VFS.path(n.parent)))}${row('Размер:', fmtSize(sz, true))}`;
      } else if (n.type === 'root' || n.type === 'bin') {
        html = `<div class="pp-head"><span style="width:36px;height:36px">${nodeIcon(n)}</span><b>${n.type === 'root' ? 'NEXUS-DEV-07' : 'Корзина'}</b></div><div class="pp-sep"></div>${n.type === 'root' ? row('Процессор:', 'Intel Core i7-13700') + row('ОЗУ:', '32 ГБ') + row('Система:', 'Windows 11 Pro (учебная копия)') : row('Объектов:', VFS.children('bin').length) + row('Размер:', fmtSize(VFS.folderSize('bin'), true))}`;
      } else if (n.type === 'drive') {
        const used = n.baseUsed + VFS.folderSize(n.id), free = n.capacity - used, pct = used / n.capacity * 100;
        html = `<div class="pp-head"><span style="width:36px;height:36px">${nodeIcon(n)}</span><input class="inp" value="${esc(n.label)}" readonly></div><div class="pp-sep"></div>${row('Тип:', 'Локальный диск')}${row('Файловая система:', 'NTFS')}<div class="pp-sep"></div>
          ${row('<i style="display:inline-block;width:10px;height:10px;background:#26a0da"></i> Занято:', fmtSize(used, true))}${row('<i style="display:inline-block;width:10px;height:10px;background:#ccc"></i> Свободно:', fmtSize(free, true))}<div class="pp-sep"></div>${row('Ёмкость:', fmtSize(n.capacity, true))}
          <div class="pie" style="background:conic-gradient(#26a0da 0 ${pct}%,#d6d6d6 ${pct}% 100%)"></div><div class="legend"><span>Диск ${n.letter}:</span></div>
          <div class="dlg-note" style="margin-top:10px">📏 1 КБ = 1024 байта · 1 МБ = 1024 КБ · 1 ГБ = 1024 МБ. Поэтому в «гигабайте» Windows не ровно миллиард байт, а ${fmtNum(GB)}.</div>`;
      } else {
        const e = VFS.ext(n), isF = n.type === 'file';
        const cnt = !isF ? VFS.countIn(n.id) : null;
        html = `<div class="pp-head"><span style="width:36px;height:36px">${nodeIcon(n)}</span><input class="inp p-name" value="${esc(n.name)}" ${VFS.isProtected(n) || VFS.inBin(n) ? 'readonly' : ''}></div><div class="pp-sep"></div>
          ${row('Тип файла:', esc(typeName(n)) + (isF && e ? ` (.${esc(e)})` : ''))}
          ${isF ? row('Приложение:', `<b>${esc(appNameFor(n))}</b>`) : ''}
          ${row('Расположение:', esc(VFS.inBin(n) ? 'Корзина (исходно: ' + VFS.path(n.del.from) + ')' : VFS.path(n.parent)))}
          ${row('Размер:', fmtSize(VFS.folderSize(n.id), true))}
          ${isF ? row('На диске:', fmtSize(Math.ceil(Math.max(1, n.size) / 4096) * 4096, true)) : row('Содержит:', `Файлов: ${cnt.files}; папок: ${cnt.folders}`)}
          <div class="pp-sep"></div>
          ${row('Создан:', fmtDate(n.created))}${row('Изменён:', fmtDate(n.modified))}${isF ? row('Открыт:', fmtDate(n.accessed || n.modified)) : ''}${n.del ? row('Удалён:', fmtDate(n.del.at)) : ''}
          <div class="pp-sep"></div>
          <div class="pp-row"><span>Атрибуты:</span><span><label class="chk"><input type="checkbox" class="a-ro" ${n.readonly ? 'checked' : ''}> Только чтение</label><label class="chk"><input type="checkbox" class="a-h" ${n.hidden ? 'checked' : ''} ${VFS.isProtected(n) || VFS.inBin(n) ? 'disabled' : ''}> Скрытый</label></span></div>
          ${n.hidden ? '<div class="dlg-note">👻 Этот объект <b>скрытый</b>. Его видно, только если в Проводнике включён показ скрытых элементов.</div>' : ''}`;
      }
      b.innerHTML = `<div class="props"><div class="tabs"><div class="tab on">Общие</div></div><div class="pp">${html}</div><div class="pp-foot"><button class="btn pri ok">ОК</button><button class="btn cn">Отмена</button><button class="btn ap">Применить</button></div></div>`;
      const apply = async () => {
        if (multi || n.type !== 'file' && n.type !== 'folder') return true;
        const nm = $('.p-name', b), hid = $('.a-h', b), ro = $('.a-ro', b);
        if (hid && !hid.disabled && hid.checked !== !!n.hidden) { Undo.group(hid.checked ? 'Скрытие' : 'Показ', () => VFS.setAttr(n.id, 'hidden', hid.checked)); Quest.event('attr', { node: n, hidden: hid.checked }); }
        if (ro && ro.checked !== !!n.readonly) Undo.group('Атрибут', () => VFS.setAttr(n.id, 'readonly', ro.checked));
        if (nm && !nm.readOnly && nm.value !== n.name) { const ok = await FileOps.rename(n, S.settings.showExt || n.type !== 'file' || !FT_KNOWN.has(VFS.ext(n)) ? nm.value : nm.value.replace(new RegExp('\\.' + VFS.ext(n) + '$', 'i'), '')); if (!ok) return false; }
        return true;
      };
      $('.ok', b).onclick = async () => { if (await apply()) w.close(); };
      $('.cn', b).onclick = () => w.close();
      $('.ap', b).onclick = () => apply();
      w.acceptTyping = true;
      w.onKey = e => { if (e.key === 'Escape') { w.close(); return true; } if (e.key === 'Enter') { $('.ok', b).click(); return true; } return false; };
    }
  });
}

/* ============ ПАРАМЕТРЫ ПАПОК ============ */
function openFolderOptions() {
  Quest.mark('misc', 'folderOptions');
  Quest.event('folder-options');
  WM.open({
    title: 'Параметры папок', icon: ICON.settings, w: 460, h: 560, resizable: false, noMax: true, single: 'folderopts', app: 'props', mica: true,
    body: (b, w) => {
      let tab = 'view';
      const st = Object.assign({}, S.settings);
      const render = () => {
        b.innerHTML = `<div class="props"><div class="tabs"><div class="tab ${tab === 'gen' ? 'on' : ''}" data-t="gen">Общие</div><div class="tab ${tab === 'view' ? 'on' : ''}" data-t="view">Вид</div></div><div class="pp">
          ${tab === 'gen' ? `<div class="fo-group"><h4>Конфиденциальность</h4><label class="chk"><input type="checkbox" class="o-rec" ${st.noRecent ? '' : 'checked'}> Показывать недавно открытые файлы в меню «Пуск»</label><button class="btn sm o-clr" style="margin-top:6px">Очистить журнал</button></div>
            <div class="fo-group"><h4>Заголовок окна</h4><label class="chk"><input type="checkbox" class="o-full" ${st.fullPath ? 'checked' : ''}> Отображать полный путь в заголовке окна</label></div>
            <div class="dlg-note">Полный путь в заголовке помогает всегда понимать, где ты находишься — например <code>D:\\NexusGames\\Projects</code>.</div>`
          : `<div class="fo-group"><h4>Дополнительные параметры:</h4><div class="fo-tree">
            <div style="font-weight:600;padding:2px 0">📁 Файлы и папки</div>
            <div class="sub">
              <div style="padding:4px 0">Скрытые файлы и папки</div>
              <div class="sub"><label class="chk"><input type="radio" name="hid" class="o-h0" ${st.showHidden ? '' : 'checked'}> Не показывать скрытые файлы, папки и диски</label><label class="chk"><input type="radio" name="hid" class="o-h1" ${st.showHidden ? 'checked' : ''}> Показывать скрытые файлы, папки и диски</label></div>
              <label class="chk"><input type="checkbox" class="o-ext" ${st.showExt ? '' : 'checked'}> Скрывать расширения для зарегистрированных типов файлов</label>
              <label class="chk"><input type="checkbox" class="o-sys" ${st.showSystem ? '' : 'checked'}> Скрывать защищённые системные файлы (рекомендуется)</label>
              <label class="chk"><input type="checkbox" class="o-full2" ${st.fullPath ? 'checked' : ''}> Отображать полный путь в заголовке окна</label>
            </div></div></div>
            <div class="dlg-note">🔎 <b>Скрытые</b> файлы существуют, но Проводник их не рисует. <b>Расширение</b> — часть имени после точки (<code>.txt</code>, <code>.png</code>). Изменения применятся после нажатия «Применить» или «ОК».</div>`}
          </div><div class="pp-foot"><button class="btn pri ok">ОК</button><button class="btn cn">Отмена</button><button class="btn ap">Применить</button></div></div>`;
        $$('.tab', b).forEach(t => t.onclick = () => { tab = t.dataset.t; render(); });
        const bind = (sel, fn) => { const e = $(sel, b); if (e) e.onchange = () => fn(e); };
        bind('.o-h0', () => st.showHidden = false); bind('.o-h1', () => st.showHidden = true);
        bind('.o-ext', e => st.showExt = !e.checked);
        bind('.o-sys', async e => {
          if (!e.checked) {
            const ok = await Dialog.show({ title: 'Предупреждение', icon: 'warn', text: 'Вы решили показывать защищённые системные файлы (файлы с атрибутами «Системный» и «Скрытый»). Эти файлы необходимы для запуска и работы Windows. Их удаление или изменение может привести к неработоспособности компьютера.\n\nВы действительно хотите показывать эти файлы?', buttons: [{ t: 'Да', v: true }, { t: 'Нет', v: false, pri: true }], cancel: false });
            if (!ok) { e.checked = true; return; }
          }
          st.showSystem = !e.checked;
        });
        bind('.o-full', e => st.fullPath = e.checked); bind('.o-full2', e => st.fullPath = e.checked);
        bind('.o-rec', e => st.noRecent = !e.checked);
        const clr = $('.o-clr', b); if (clr) clr.onclick = () => { S.recent = []; Store.save(); Toast.show({ app: 'Проводник', title: 'Журнал очищен', text: 'Список недавних файлов пуст.', ic: ICON.explorer, silent: true }); };
        $('.ok', b).onclick = () => { apply(); w.close(); };
        $('.cn', b).onclick = () => w.close();
        $('.ap', b).onclick = () => apply();
      };
      const apply = () => { ['showHidden', 'showExt', 'showSystem', 'fullPath', 'noRecent'].forEach(k => { if (!!S.settings[k] !== !!st[k]) setSetting(k, !!st[k]); }); if (st.noRecent) S.recent = []; };
      render();
    }
  });
}

/* ============ ПОЧТА ============ */
const Mail = {
  unread() { return S ? S.mails.filter(m => !S.flags.mailRead[m.id]).length : 0; },
  deliver(id, silent) {
    if (!MAILS[id] || S.mails.some(m => m.id === id)) return;
    const mail = MAILS[id];
    S.mails.push({ id, at: mail.time ? T(mail.time) : Date.now() });
    Store.save(); Bus.emit('mail'); WM.renderTaskbar();
    if (!silent) {
      const p = PEOPLE[mail.from];
      Toast.show({ app: 'Почта', title: `${p.name}`, text: mail.subj, ic: ICON.mail, onClick: () => Apps.mail.launch(id), kind: 'info' });
      $$('.tbi[data-app="mail"]').forEach(x => { x.classList.remove('attn'); void x.offsetWidth; x.classList.add('attn'); });
    }
  },
  read(id) {
    if (S.flags.mailRead[id]) return;
    S.flags.mailRead[id] = true;
    const m = MAILS[id]; if (m && m.clue) Quest.addClue(m.clue);
    Store.save(); Bus.emit('mail'); WM.renderTaskbar(); Quest.event('mail-read', { id });
  }
};
registerApp('mail', {
  name: 'Почта', icon: ICON.mail,
  launch(openId) {
    return WM.open({
      app: 'mail', single: 'mail', title: 'Почта — Outlook', icon: ICON.mail, w: 1000, h: 620, minW: 700,
      onReuse: w => { if (openId) w.select(openId); },
      body: (b, w) => {
        let cur = openId || null, folder = 'in';
        const render = () => {
          const list = S.mails.slice().sort((a, c) => c.at - a.at);
          if (!cur && list.length) cur = list[0].id;
          const m = cur && MAILS[cur]; const p = m && PEOPLE[m.from];
          const at = cur && (S.mails.find(x => x.id === cur) || {}).at;
          b.innerHTML = `<div class="ml"><div class="ml-side"><div class="acc">${esc(S.player.name)}<div style="font-weight:400;font-size:11px;color:#666">detective@nexus.games</div></div>
            <div class="fld ${folder === 'in' ? 'on' : ''}" data-f="in">📥 Входящие <span>${Mail.unread() || ''}</span></div><div class="fld ${folder === 'sent' ? 'on' : ''}" data-f="sent">📤 Отправленные</div><div class="fld ${folder === 'drafts' ? 'on' : ''}" data-f="drafts">📝 Черновики</div></div>
            <div class="ml-list">${folder !== 'in' ? '<div style="padding:30px;color:#888;text-align:center">Здесь пусто</div>' : list.map(x => { const mm = MAILS[x.id], pp = PEOPLE[mm.from]; const body = typeof mm.body === 'function' ? mm.body(S.player.name) : mm.body; return `<div class="ml-it ${x.id === cur ? 'on' : ''} ${S.flags.mailRead[x.id] ? '' : 'unread'}" data-id="${x.id}"><div class="row1"><span class="from">${esc(pp.name)}</span><span class="tm">${fmtDate(x.at).slice(0, 10) === fmtDate(Date.now()).slice(0, 10) ? fmtTime(x.at) : fmtDate(x.at).slice(0, 5)}</span></div><div class="subj">${esc(mm.subj)}</div><div class="prev">${esc(body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 80))}</div></div>`; }).join('')}</div>
            <div class="ml-read">${m && folder === 'in' ? `<h2>${esc(m.subj)}</h2><div class="ml-hdr"><div class="ml-ava" style="background:${p.color}">${esc(p.name[0])}</div><div><b>${esc(p.name)}</b> &lt;${esc(p.mail)}&gt;<small>${esc(p.role)} · ${fmtDate(at)}</small><small>Кому: ${esc(S.player.name)}</small></div></div>
              <div class="ml-body">${typeof m.body === 'function' ? m.body(S.player.name) : m.body}</div>
              ${m.att ? `<div class="ml-att">${m.att.map((a, i) => `<div class="att"><span style="width:32px;height:32px">${fileIcon(a.name.split('.').pop())}</span><div>${esc(a.name)}<small>${fmtSize(a.size)}</small></div><button class="btn sm sv" data-i="${i}">Сохранить</button></div>`).join('')}</div>` : ''}`
              : '<div style="color:#888;text-align:center;margin-top:80px">Выберите письмо</div>'}</div></div>`;
          if (cur && folder === 'in') Mail.read(cur);
          $$('.ml-it', b).forEach(e => e.onclick = () => { cur = e.dataset.id; render(); });
          $$('.fld', b).forEach(e => e.onclick = () => { folder = e.dataset.f; render(); });
          $$('.sv', b).forEach(e => e.onclick = () => {
            const a = m.att[+e.dataset.i]; const dl = VFS.resolve(PATHS.DOWNLOADS);
            const nm = VFS.uniqueName(dl.id, a.name);
            const nn = Undo.group('Сохранение вложения', () => VFS.create(dl.id, { name: nm, type: 'file', fmt: a.fmt, size: a.size, content: a.content, tag: 'memo' }));
            Toast.show({ app: 'Почта', title: 'Вложение сохранено', text: `${nm} → ${PATHS.DOWNLOADS}. Нажмите, чтобы открыть папку.`, ic: ICON.mail, onClick: () => Apps.explorer.launch(dl.id), silent: true });
            Quest.event('attachment', { node: nn });
          });
        };
        w.select = id => { cur = id; folder = 'in'; render(); };
        render();
        const off = Bus.on('mail', () => { const sc = $('.ml-read', b) ? $('.ml-read', b).scrollTop : 0; render(); const r = $('.ml-read', b); if (r) r.scrollTop = sc; }); w.cleanup.push(off);
      }
    });
  }
});

/* ============ СПРАВОЧНИК ФОРМАТОВ ============ */
const FORMAT_INFO = {
  txt: { name: 'Текстовый документ', short: 'Простой текст без оформления. Открывается Блокнотом.', desc: 'Хранит только буквы, цифры и символы — без шрифтов, картинок и таблиц. Поэтому TXT маленький и открывается где угодно.', app: 'Блокнот', ex: 'readme.txt, заметки', tags: ['g:сжимается отлично'] },
  docx: { name: 'Документ Word', short: 'Документ с оформлением: шрифты, таблицы, картинки.', desc: 'Внутри DOCX — на самом деле ZIP-архив с XML-файлами! Поэтому он умеет хранить оформление, но в Блокноте выглядит как «каша».', app: 'Microsoft Word / NexWord', ex: 'договор.docx, отчёт.docx', tags: ['уже сжат внутри'] },
  pdf: { name: 'Документ PDF', short: 'Электронный документ, который везде выглядит одинаково.', desc: 'PDF «замораживает» вид страницы: шрифты, картинки, разметку. Идеален для договоров, счетов и инструкций — их удобно читать и печатать.', app: 'Браузер, Acrobat Reader', ex: 'счёт.pdf, инструкция.pdf', tags: [] },
  png: { name: 'Изображение PNG', short: 'Картинка без потери качества, умеет прозрачность.', desc: 'Сжимает изображение без потерь: каждый пиксель сохраняется точно. Подходит для логотипов, иконок, скриншотов, игровых спрайтов.', app: 'Фотографии', ex: 'logo.png, hero_ship.png', tags: ['прозрачность'] },
  jpg: { name: 'Изображение JPG', short: 'Фотографии: маленький размер, небольшая потеря качества.', desc: 'Выбрасывает детали, которые глаз почти не замечает. Благодаря этому фото занимает в 5–10 раз меньше места. Для фотографий и фонов.', app: 'Фотографии', ex: 'photo.jpg, nebula_bg.jpg', tags: ['уже сжат'] },
  gif: { name: 'Изображение GIF', short: 'Простая анимация (до 256 цветов).', desc: 'Старый формат, который умеет хранить несколько кадров — получается анимация. Мемы, иконки загрузки, взрывы в играх.', app: 'Фотографии, браузер', ex: 'explosion.gif', tags: ['анимация'] },
  mp3: { name: 'Аудио MP3', short: 'Сжатая музыка — маленький размер.', desc: 'Убирает звуки, которые человек почти не слышит. Песня в MP3 весит ~3–5 МБ вместо ~40 МБ. Для музыки и подкастов.', app: 'Медиаплеер', ex: 'main_theme.mp3', tags: ['уже сжат'] },
  wav: { name: 'Аудио WAV', short: 'Несжатый звук — максимальное качество.', desc: 'Хранит звуковую волну без потерь и сжатия. Файлы большие, зато звук мгновенно готов к воспроизведению. В играх — для коротких эффектов (выстрел, шаги).', app: 'Медиаплеер', ex: 'laser.wav', tags: ['g:сжимается неплохо'] },
  mp4: { name: 'Видео MP4', short: 'Видео со звуком.', desc: 'Контейнер, в котором лежат видеодорожка и звук, уже сильно сжатые. Трейлеры, записи экрана, фильмы.', app: 'Медиаплеер', ex: 'trailer.mp4', tags: ['уже сжат', 'большой размер'] },
  exe: { name: 'Программа EXE', short: 'Исполняемый файл — программа, которую можно запустить.', desc: 'Содержит машинный код, который выполняет процессор. Двойной щелчок — запуск. Именно поэтому EXE опасны: вирус тоже может быть EXE-файлом.', app: 'Windows (запуск)', ex: 'ORION.exe, setup.exe', tags: ['d:осторожно!'] },
  dll: { name: 'Библиотека DLL', short: 'Набор функций для программ. Сама не запускается.', desc: 'Dynamic Link Library. Программы загружают DLL, чтобы не писать одно и то же заново. Если нужной DLL нет — программа выдаёт ошибку «отсутствует файл .dll».', app: 'Используется программами', ex: 'orion_core.dll', tags: ['d:не удалять'] },
  zip: { name: 'Архив ZIP', short: 'Много файлов, упакованных и сжатых в один.', desc: 'Самый распространённый архив. Windows умеет создавать и открывать ZIP без дополнительных программ.', app: 'Архиватор, Проводник', ex: 'backup.zip', tags: ['архив'] },
  rar: { name: 'Архив RAR', short: 'Архив популярного формата WinRAR.', desc: 'Сжимает немного лучше ZIP, умеет делить архив на части. Формат закрытый: создавать RAR может только WinRAR, а распаковывать — многие архиваторы.', app: 'WinRAR, NexArc', ex: 'music_pack.rar', tags: ['архив'] },
  '7z': { name: 'Архив 7Z', short: 'Архив с очень сильным сжатием.', desc: 'Открытый формат программы 7-Zip. Обычно сжимает лучше ZIP и RAR, но работает чуть медленнее.', app: '7-Zip, NexArc', ex: 'textures.7z', tags: ['архив', 'g:лучшее сжатие'] },
  json: { name: 'Данные JSON', short: 'Структурированные данные: «ключ: значение».', desc: 'Текстовый формат для хранения настроек и данных: {"volume": 0.8}. Его легко читает и человек, и программа. Одна пропущенная скобка — и файл «сломан».', app: 'Блокнот, редактор кода', ex: 'game_settings.json', tags: ['g:сжимается отлично', 'текст'] },
  html: { name: 'Веб-страница HTML', short: 'Текст с тегами, который браузер превращает в страницу.', desc: 'HyperText Markup Language. Внутри — обычный текст с тегами вроде <h1>. Браузер показывает оформленную страницу, Блокнот — исходный код.', app: 'Браузер', ex: 'index.html', tags: ['текст'] },
  bat: { name: 'Командный сценарий BAT', short: 'Список команд, которые Windows выполнит по очереди.', desc: 'Текстовый файл с командами для командной строки. Двойной щелчок — выполнить. Перед запуском незнакомого BAT открой его в Блокноте (ПКМ → Изменить) и прочитай!', app: 'Командная строка (cmd)', ex: 'backup.bat', tags: ['d:осторожно!', 'текст'] },
  log: { name: 'Журнал LOG', short: 'Журнал событий программы.', desc: 'Программы записывают сюда, что и когда они делали: «02:03 ОШИБКА...». Для детектива — главный источник улик! В журналах много повторов, поэтому они отлично сжимаются.', app: 'Блокнот', ex: 'updater.log', tags: ['g:сжимается в 5–10 раз', 'текст'] },
  bak: { name: 'Резервная копия BAK', short: 'Резервная копия какого-то файла.', desc: 'BAK — от слова backup. Это просто копия файла, внутри может быть что угодно: текст, настройки, база данных. Windows не знает, чем её открыть, — поэтому спрашивает.', app: 'Нет (зависит от содержимого)', ex: 'project_db.bak', tags: [] },
  ini: { name: 'Настройки INI', short: 'Текстовый файл настроек программы.', desc: 'Старый простой формат: [Раздел] и строки Ключ=Значение. Опечатка в INI может сломать программу!', app: 'Блокнот', ex: 'settings.ini', tags: ['текст'] },
  tmp: { name: 'Временный файл TMP', short: 'Временные данные программы.', desc: 'Программы создают TMP во время работы и должны удалять их после. Если остались — обычно это мусор.', app: '—', ex: '~upd_4F2A.tmp', tags: [] },
  sys: { name: 'Системный файл SYS', short: 'Драйверы и служебные файлы Windows.', desc: 'Например, pagefile.sys — файл подкачки (продолжение оперативной памяти на диске). Трогать нельзя!', app: 'Windows', ex: 'pagefile.sys', tags: ['d:не трогать'] }
};
registerApp('formats', {
  name: 'Справочник форматов', icon: ICON.formats,
  launch(focus) {
    return WM.open({
      app: 'formats', single: 'formats', title: 'Справочник форматов файлов', icon: ICON.formats, w: 900, h: 620,
      onReuse: w => w.focusExt && w.focusExt(focus),
      body: (b, w) => {
        const render = () => {
          const seen = Object.keys(FORMAT_INFO).filter(e => S.formatsSeen[e]).length;
          b.innerHTML = `<div class="fg"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><div><b style="font-size:16px">Карточки форматов</b><div style="font-size:12px;color:#666">Открыто на практике: ${seen} из ${Object.keys(FORMAT_INFO).length}. Карточка «оживает», когда ты сам открываешь файл такого типа.</div></div></div>
            <div class="fg-grid">${Object.entries(FORMAT_INFO).map(([e, f]) => `<div class="fcard ${S.formatsSeen[e] ? '' : 'unseen'}" data-e="${e}">${S.formatsSeen[e] && Date.now() - S.formatsSeen[e] < 600000 ? '<span class="new">НОВОЕ</span>' : ''}<div class="top"><span class="ic">${fileIcon(e)}</span><div><b>.${e.toUpperCase()}</b><small>${esc(f.name)}</small></div></div><p>${esc(f.desc)}</p><div class="tags"><span>🖱 ${esc(f.app)}</span><span>📄 ${esc(f.ex)}</span>${f.tags.map(t => t.startsWith('d:') ? `<span class="d">${esc(t.slice(2))}</span>` : t.startsWith('g:') ? `<span class="g">${esc(t.slice(2))}</span>` : `<span>${esc(t)}</span>`).join('')}</div></div>`).join('')}</div></div>`;
        };
        w.focusExt = e => { if (!e) return; const c = $(`.fcard[data-e="${e}"]`, b); if (c) { c.scrollIntoView({ block: 'center' }); c.style.boxShadow = '0 0 0 3px #4cc2ff'; setTimeout(() => c.style.boxShadow = '', 1800); } };
        render(); setTimeout(() => w.focusExt(focus), 100);
        Quest.event('formats-open');
      }
    });
  }
});

/* ============ ЛАБОРАТОРИЯ СЖАТИЯ ============ */
function rle(s) { const out = []; for (let i = 0; i < s.length;) { let j = i; while (j < s.length && s[j] === s[i]) j++; out.push([s[i], j - i]); i = j; } return out; }
registerApp('lab', {
  name: 'Лаборатория сжатия', icon: ICON.lab,
  launch() {
    return WM.open({
      app: 'lab', single: 'lab', title: 'Лаборатория сжатия', icon: ICON.lab, w: 900, h: 640,
      body: (b, w) => {
        const colors = {}; const col = ch => colors[ch] || (colors[ch] = `hsl(${(Object.keys(colors).length * 67) % 360} 65% 50%)`);
        const SAMPLES = [['server.log', 'log', 524288], ['team_photo.jpg', 'jpg', 2411724], ['door_creak.wav', 'wav', 1258291], ['gameplay_teaser.mp4', 'mp4', 18874368], ['old_sprites.zip', 'zip', 3145728]]
          .map(([name, fmt, size], i) => ({ id: 'sample' + i, name, fmt, size, type: 'file' }));
        const fam = n => TEXT_FMTS.has(n.fmt) ? 'text' : IMAGE_FMTS.has(n.fmt) ? 'image' : AUDIO_FMTS.has(n.fmt) ? (n.fmt === 'wav' ? 'wav' : 'audio') : VIDEO_FMTS.has(n.fmt) ? 'video' : ARCH_FMTS.has(n.fmt) ? 'archive' : n.fmt;
        const files = () => {
          const inbox = VFS.resolve(PATHS.INBOX);
          const own = inbox ? VFS.children(inbox.id).filter(n => n.type === 'file') : [];
          return new Set(own.map(fam)).size >= 4 ? own : own.concat(SAMPLES.filter(s => !own.some(n => n.name === s.name)));
        };
        const getFile = id => VFS.get(id) || SAMPLES.find(s => s.id === id);
        b.innerHTML = `<div class="lab">
          <div class="card"><h3>🧪 Опыт 1. Как работает сжатие: повторы</h3><p>Архиватор ищет <b>повторяющиеся</b> куски и записывает их короче. Простейший способ — «RLE»: вместо <code>AAAAAA</code> пишем <code>6A</code>. Впиши свой текст или выбери пример:</p>
            <div style="display:flex;gap:6px;margin-top:8px"><button class="btn sm" data-p="AAAAAABBBBBBBBCCCCCCCCCCDD">Много повторов</button><button class="btn sm" data-p="ПРИВЕТ, ДЕТЕКТИВ!">Обычный текст</button><button class="btn sm" data-p="Q7xP2kZ9mW4vR8tY">Случайные символы</button></div>
            <input class="rle-in" value="AAAAAABBBBBBBBCCCCCCCCCCDD"><div class="cells c-in"></div><div class="rle-out"></div><div class="ratio-row r1"></div></div>
          <div class="card"><h3>🖼️ Опыт 2. Почему картинки сжимаются по-разному</h3><p>Слева — логотип с большими одноцветными областями, справа — «фотография» с шумом. Считаем, сколько записей RLE нужно для каждой (по строкам пикселей):</p><div class="pix"></div></div>
          <div class="card"><h3>📦 Опыт 3. Сожми настоящие файлы</h3><p>Файлы из папки <code>Входящие</code>. Нажми «Сжать» у файлов разных типов и сравни результат. Обрати внимание: <b>важно не расширение, а то, что внутри файла</b>.</p><div class="lab-files"></div></div>
        </div>`;
        const inp = $('.rle-in', b);
        const upd = () => {
          const s = inp.value.slice(0, 60); const r = rle(s);
          $('.c-in', b).innerHTML = [...s].map(ch => `<span style="background:${col(ch)}">${esc(ch)}</span>`).join('');
          const enc = r.map(([c, n]) => `${n > 1 ? n : ''}${c}`).join('');
          const encLen = r.reduce((a, [, n]) => a + (n > 1 ? String(n).length : 0) + 1, 0);
          $('.rle-out', b).innerHTML = `Сжато: ${esc(enc)}`;
          const k = s.length ? encLen / s.length : 1;
          $('.r1', b).innerHTML = `<div class="bars"><div class="b" style="width:100%;background:#94a3b8"></div><div class="b" style="width:${Math.min(100, k * 100)}%;background:${k < 1 ? '#16a34a' : '#dc2626'}"></div></div><div style="width:240px">Было ${s.length} символов → стало ${encLen}.<br><b>${k < .7 ? 'Отлично сжалось!' : k < 1 ? 'Немного сжалось.' : 'Не сжалось — повторов нет!'}</b></div>`;
        };
        inp.oninput = upd; $$('[data-p]', b).forEach(x => x.onclick = () => { inp.value = x.dataset.p; upd(); Quest.mark('labTypes', 'rle'); });
        upd();
        const logo = [], noise = []; let sd = 5;
        for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const inStar = Math.abs(x - 7.5) + Math.abs(y - 7.5) < 6; logo.push(inStar ? '#ffd166' : '#1b1464'); sd = (sd * 9301 + 49297) % 233280; const v = Math.floor(sd / 233280 * 5); noise.push(['#7a8b99', '#6b7a88', '#8b9aa8', '#5c6b79', '#94a3b1'][v]); }
        const rowsRuns = px => { let c = 0; for (let y = 0; y < 16; y++) c += rle(px.slice(y * 16, y * 16 + 16)).length; return c; };
        const lr = rowsRuns(logo), nr = rowsRuns(noise);
        $('.pix', b).innerHTML = [[logo, lr, 'Логотип (PNG-подобный)'], [noise, nr, 'Фото с шумом']].map(([px, r, t]) => `<div><div class="pg">${px.map(c => `<i style="background:${c}"></i>`).join('')}</div><div class="cap"><b>${t}</b><br>256 пикселей → ${r} записей<br>${r < 100 ? '✅ сжимается хорошо' : '❌ почти не сжимается'}</div></div>`).join('') + `<div style="flex:1;min-width:220px;font-size:12.5px;line-height:1.55;color:#333">Поэтому <b>JPG, MP3, MP4</b> внутри архива почти не уменьшаются: они <b>уже сжаты</b> своими способами, повторов в них не осталось. А <b>текст, журналы, JSON, WAV</b> — сжимаются хорошо.</div>`;
        const renderFiles = () => {
          $('.lab-files', b).innerHTML = files().map(n => `<div class="lab-file" data-id="${n.id}"><span class="ic">${fileIcon(VFS.ext(n))}</span><div class="i"><b>${esc(n.name)}</b>${fmtSize(n.size)}<div class="lab-res"></div></div><button class="btn sm">Сжать</button></div>`).join('') || '<p>Папка «Входящие» пуста.</p>';
          $$('.lab-file', b).forEach(el => {
            $('button', el).onclick = async () => {
              const n = getFile(el.dataset.id); if (!n) return; const ratio = RATIO[n.fmt] ?? .6; const res = $('.lab-res', el);
              res.innerHTML = '<div class="b" style="height:8px;width:0;background:#4cc2ff;border-radius:3px;transition:width .7s"></div>';
              await sleep(30); $('.b', res).style.width = '100%'; await sleep(750);
              const pct = Math.round((1 - ratio) * 100);
              res.innerHTML = `<div style="display:flex;gap:4px;align-items:center"><div style="height:8px;width:${Math.max(3, ratio * 100)}px;background:${pct > 30 ? '#16a34a' : '#f59e0b'};border-radius:3px"></div> ${fmtSize(Math.round(n.size * ratio))} (−${pct}%)</div><div style="color:#555">${pct > 50 ? 'Много повторов — сжался отлично.' : pct > 20 ? 'Сжался заметно.' : pct > 5 ? 'Сжался слабо.' : 'Уже сжат — почти не уменьшился.'}</div>`;
              Quest.mark('labTypes', fam(n));
              Quest.event('lab', { node: n, fam: fam(n) });
            };
          });
        };
        renderFiles();
      }
    });
  }
});

/* ============ СОРТИРОВЩИК УЛИК ============ */
const SORT_BINS = [
  { id: 'doc', t: 'Документы', em: '📄', ext: ['txt', 'docx', 'pdf'], why: 'Документы хранят текст для чтения: простой (TXT), оформленный (DOCX) или «замороженный» (PDF).' },
  { id: 'img', t: 'Изображения', em: '🖼️', ext: ['png', 'jpg', 'gif'], why: 'PNG, JPG и GIF — картинки. Их открывает приложение «Фотографии».' },
  { id: 'aud', t: 'Звук', em: '🎵', ext: ['mp3', 'wav'], why: 'MP3 и WAV — аудиофайлы, их проигрывает медиаплеер.' },
  { id: 'vid', t: 'Видео', em: '🎬', ext: ['mp4'], why: 'MP4 — видео со звуком.' },
  { id: 'prog', t: 'Программы и сценарии', em: '⚙️', ext: ['exe', 'dll', 'bat'], why: 'EXE — программа, DLL — библиотека для программ, BAT — список команд. Всё это «исполняемое» — запускать с осторожностью!' },
  { id: 'arc', t: 'Архивы', em: '📦', ext: ['zip', 'rar', '7z'], why: 'ZIP, RAR, 7Z — архивы: много файлов, сжатых в один.' },
  { id: 'data', t: 'Данные и веб', em: '🧩', ext: ['json', 'html'], why: 'JSON хранит структурированные данные (настройки, таблицы рекордов), HTML — веб-страницы.' },
  { id: 'svc', t: 'Журналы и копии', em: '🗂️', ext: ['log', 'bak'], why: 'LOG — журнал событий программы, BAK — резервная копия файла.' }
];
registerApp('sorter', {
  name: 'Сортировщик улик', icon: ICON.sorter, start: false,
  launch() {
    return WM.open({
      app: 'sorter', single: 'sorter', title: 'Сортировщик улик — определи тип файла', icon: ICON.sorter, w: 960, h: 600, minW: 700,
      body: (b) => {
        const inbox = VFS.resolve(PATHS.INBOX);
        const pool = (inbox ? VFS.children(inbox.id) : []).filter(n => n.type === 'file' && SORT_BINS.some(x => x.ext.includes(VFS.ext(n)))).map(n => ({ name: n.name, ext: VFS.ext(n) }));
        const placed = {}; let selected = null, wrong = 0;
        const render = (msg, cls) => {
          b.innerHTML = `<div class="sg"><div class="sg-pool">${pool.filter(p => !placed[p.name]).map(p => `<div class="sg-chip ${selected === p.name ? 'sel' : ''}" draggable="true" data-n="${esc(p.name)}"><span class="ic">${fileIcon(p.ext)}</span>${esc(p.name)}</div>`).join('') || '<b style="color:#0f7b0f">Все файлы разложены! 🎉</b>'}</div>
            <div class="sg-bins">${SORT_BINS.map(bn => `<div class="sg-bin" data-b="${bn.id}"><h4>${bn.em} ${bn.t}</h4>${pool.filter(p => placed[p.name] === bn.id).map(p => `<div class="sg-chip"><span class="ic">${fileIcon(p.ext)}</span>${esc(p.name)}</div>`).join('')}</div>`).join('')}</div>
            <div class="sg-msg ${cls || ''}">${msg || 'Перетащи каждый файл в подходящую категорию (или щёлкни по файлу, а потом по категории). Смотри на <b>расширение</b> — буквы после точки.'}</div></div>`;
          $$('.sg-chip[draggable]', b).forEach(c => { c.ondragstart = e => { e.dataTransfer.setData('text/plain', c.dataset.n); }; c.onclick = () => { selected = c.dataset.n; render(msg, cls); }; });
          $$('.sg-bin', b).forEach(bin => {
            bin.ondragover = e => { e.preventDefault(); bin.classList.add('over'); };
            bin.ondragleave = () => bin.classList.remove('over');
            bin.ondrop = e => { e.preventDefault(); drop(e.dataTransfer.getData('text/plain'), bin.dataset.b); };
            bin.onclick = () => { if (selected) drop(selected, bin.dataset.b); };
          });
        };
        const drop = (name, binId) => {
          const p = pool.find(x => x.name === name); if (!p || placed[name]) return;
          const bn = SORT_BINS.find(x => x.id === binId), right = SORT_BINS.find(x => x.ext.includes(p.ext));
          selected = null;
          if (bn === right) {
            placed[name] = binId; Snd.click();
            const left = pool.filter(x => !placed[x.name]).length;
            if (!left) { Snd.ok(); Quest.mark('misc', 'sortGame'); Quest.mark('misc', 'sortGameWrong', wrong); render(`✅ Готово! Ошибок: ${wrong}. ${right.why}`, 'ok'); return; }
            render(`✅ Верно! <b>.${p.ext}</b> → «${bn.t}». ${right.why}`, 'ok');
          } else {
            wrong++; Snd.bad(); Quest.error(`Сортировщик: .${p.ext} положен в «${bn.t}»`, 'sort');
            render(`❌ Не совсем. <b>${esc(name)}</b> — это не «${bn.t}». Подсказка: ${right.why}`, 'bad');
          }
        };
        render();
      }
    });
  }
});
