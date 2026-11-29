/* ============ ОТКРЫТИЕ ФАЙЛОВ: СОПОСТАВЛЕНИЕ РАСШИРЕНИЙ ============ */
const ASSOC = {
  txt: 'notepad', log: 'notepad', ini: 'notepad', json: 'notepad', csv: 'notepad',
  png: 'photos', jpg: 'photos', jpeg: 'photos', gif: 'photos', bmp: 'photos',
  mp3: 'media', wav: 'media', mp4: 'media', docx: 'word', pdf: 'pdf', html: 'browser',
  zip: 'archiver', rar: 'archiver', '7z': 'archiver', exe: 'run', bat: 'bat', dll: 'nolaunch', sys: 'nolaunch', ttf: 'nolaunch'
};
const APP_NAMES = { notepad: 'Блокнот', photos: 'Фотографии', media: 'Медиаплеер', word: 'NexWord (документы)', pdf: 'Просмотр PDF', browser: 'Браузер Edge', archiver: 'Архиватор NexArc', run: 'Запуск программы', bat: 'Командный процессор Windows', nolaunch: 'Используется программами' };
function appNameFor(n) { const a = ASSOC[VFS.ext(n)]; return a ? APP_NAMES[a] : 'Не выбрано (Windows спросит)'; }
function openWithItems(n) {
  return ['notepad', 'photos', 'media', 'word', 'pdf', 'browser', 'archiver'].map(a => ({ t: APP_NAMES[a], ic: Apps[a === 'pdf' ? 'pdfv' : a] ? Apps[a === 'pdf' ? 'pdfv' : a].icon : '', act: () => openNode(n, a) }));
}
function trackOpen(n, app) {
  S.recent = [n.id, ...(S.recent || []).filter(x => x !== n.id)].slice(0, 12);
  n.accessed = Date.now();
  const e = VFS.ext(n);
  if (e) S.flags.typesOpened[e] = true;
  if (n.tag) S.flags.openedTags[n.tag] = true;
  if (e && FORMAT_INFO[e] && !S.formatsSeen[e]) {
    S.formatsSeen[e] = Date.now();
    Toast.show({ app: 'Справочник форматов', title: `Новая карточка: .${e.toUpperCase()}`, text: FORMAT_INFO[e].short, ic: ICON.formats, onClick: () => Apps.formats.launch(e), silent: true });
  }
  Quest.event('open', { node: n, app });
  Store.save();
}
async function openNode(n, appOverride) {
  if (!n) return;
  if (VFS.isContainer(n)) return Apps.explorer.launch(n.id);
  const e = VFS.ext(n);
  let app = appOverride || ASSOC[e];
  if (!app) {
    app = await openWithDialog(n);
    if (!app) return;
  }
  trackOpen(n, app);
  switch (app) {
    case 'notepad': return Apps.notepad.launch(n.id);
    case 'photos': return Apps.photos.launch(n.id);
    case 'media': return Apps.media.launch(n.id);
    case 'word': return Apps.word.launch(n.id);
    case 'pdf': return Apps.pdfv.launch(n.id);
    case 'browser': return Apps.browser.launch(n.id);
    case 'archiver': return Apps.archiver.launch(n.id);
    case 'run': return runExe(n);
    case 'bat': return runBat(n);
    case 'nolaunch': return noLaunch(n);
  }
}
function openWithDialog(n) {
  return new Promise(resolve => {
    let chosen = 'notepad';
    const list = ['notepad', 'photos', 'media', 'word', 'browser', 'archiver'];
    const win = WM.open({
      title: 'Открыть с помощью', modal: true, w: 440, h: 470, resizable: false, icon: ICON.explorer,
      body: b => {
        b.innerHTML = `<div class="dlg-body" style="flex-direction:column;gap:8px;flex:1"><b class="h" style="font-size:15px">Как вы хотите открыть этот файл?</b><div style="font-size:12.5px;color:#444">Windows не знает расширение <b>.${esc(VFS.ext(n) || '(нет)')}</b> — для него не назначена программа. Выберите сами:</div>
          <div class="ow" style="display:flex;flex-direction:column;gap:2px;margin-top:6px">${list.map(a => `<div class="tn" data-a="${a}" style="height:38px;padding:0 10px;gap:10px"><span style="width:24px;height:24px">${Apps[a].icon}</span>${APP_NAMES[a]}</div>`).join('')}</div>
          <div class="dlg-note">💡 Файл <b>.${esc(VFS.ext(n) || '?')}</b> может содержать что угодно. Если не знаешь, что внутри — попробуй <b>Блокнот</b>: он покажет содержимое любого файла как текст.</div></div>
          <div class="dlg-foot"><button class="btn pri ok">ОК</button><button class="btn cn">Отмена</button></div>`;
        const rows = $$('.tn', b); const pick = r => { rows.forEach(x => x.classList.remove('cur')); r.classList.add('cur'); chosen = r.dataset.a; };
        rows.forEach(r => { r.onclick = () => pick(r); r.ondblclick = () => { pick(r); done(chosen); }; }); pick(rows[0]);
        $('.ok', b).onclick = () => done(chosen); $('.cn', b).onclick = () => done(null);
      }
    });
    let fin = false; const done = v => { if (fin) return; fin = true; win.close(true); resolve(v); };
    win.opt.beforeClose = async () => { done(null); return false; };
    win.onKey = e => { if (e.key === 'Escape') { done(null); return true; } if (e.key === 'Enter') { done(chosen); return true; } return false; };
  });
}
function noLaunch(n) {
  const e = VFS.ext(n);
  Quest.event('dll-open', { node: n });
  Dialog.show({
    title: n.name, icon: 'info', head: e === 'dll' ? 'Это библиотека, а не программа' : e === 'ttf' ? 'Это файл шрифта' : 'Это системный файл',
    text: e === 'dll' ? `«${n.name}» нельзя запустить двойным щелчком.` : `«${n.name}» не открывается напрямую.`,
    note: e === 'dll' ? '📚 <b>DLL</b> (Dynamic Link Library — динамическая библиотека) — это набор готовых функций, которыми пользуются программы. Например, <b>ORION.exe</b> при запуске загружает <b>orion_core.dll</b> — «движок» игры. Сама по себе DLL ничего не делает, как двигатель без машины.' : e === 'ttf' ? 'Шрифт используется программами для отображения текста. Его устанавливают в систему, а не «запускают».' : 'Системные файлы нужны Windows для работы. Их не открывают и не изменяют вручную.'
  });
}
function binaryGarbage(n, len = 1400) {
  const sig = { png: '‰PNG\r\n\u001a\n\u0000\u0000\u0000\rIHDR\u0000\u0000\u0007€', jpg: 'ÿØÿà\u0000\u0010JFIF\u0000\u0001\u0001\u0000\u0000H', gif: 'GIF89a\u0090\u0001,\u0001÷\u0000', mp3: 'ID3\u0003\u0000\u0000\u0000\u0000\u001fvTIT2', wav: 'RIFF$ñ\u0002\u0000WAVEfmt \u0010\u0000', mp4: '\u0000\u0000\u0000\u0018ftypisom\u0000\u0000\u0002\u0000isomiso2', exe: 'MZ\u0090\u0000\u0003\u0000\u0000\u0000\u0004\u0000\u0000\u0000ÿÿ\u0000\u0000¸\u0000 This program cannot be run in DOS mode.\r\r\n$\u0000PE\u0000\u0000L\u0001', dll: 'MZ\u0090\u0000\u0003\u0000 This program cannot be run in DOS mode.\r\n$PE\u0000\u0000d†', sys: 'MZ\u0090\u0000\u0003\u0000PE', zip: 'PK\u0003\u0004\u0014\u0000\u0000\u0000\b\u0000', docx: 'PK\u0003\u0004\u0014\u0000\u0006\u0000\b\u0000[Content_Types].xml ¢\u0004(  word/document.xml ', rar: 'Rar!\u001a\u0007\u0001\u0000', '7z': "7z¼¯'\u001c\u0000\u0004", pdf: '%PDF-1.7\n%âãÏÓ\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Length 5422 /Filter /FlateDecode >>\nstream\n', ttf: '\u0000\u0001\u0000\u0000\u0000\u0012\u0001\u0000\u0000\u0004 GDEF', bin: '\u0000\u0000\u0000\u0000' };
  let s = sig[n.fmt] || '';
  let seed = [...n.name].reduce((a, c) => a + c.charCodeAt(0), 7);
  const pool = 'ÿØ†Ž¶¤Ë¿ÆüÃ¬ÐÑ§©®±µ»¼½¾ÀÁÂÄÅÇÈÉÊÌÍÎÏÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþ\u0000\u0000\u0000\u0001\u0002\u0003\u0004\u0010\u0012';
  while (s.length < len) { seed = (seed * 9301 + 49297) % 233280; const r = seed / 233280; s += r < .1 ? '\n' : r < .2 ? ' ' : pool[Math.floor(r * pool.length)]; }
  return s.replace(/\u0000/g, '\u2400').replace(/[\u0001-\u0008\u000b\u000c\u000e-\u001f]/g, '·');
}
function hexDump(str, count = 16) {
  const bytes = [...new TextEncoder().encode(str)].slice(0, count);
  return bytes.map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
}
function sigBytes(fmt) {
  return { png: '89 50 4E 47 0D 0A 1A 0A', jpg: 'FF D8 FF E0', gif: '47 49 46 38 39 61', zip: '50 4B 03 04', docx: '50 4B 03 04', exe: '4D 5A', dll: '4D 5A', pdf: '25 50 44 46', mp3: '49 44 33', wav: '52 49 46 46', mp4: '00 00 00 18 66 74 79 70', rar: '52 61 72 21', '7z': '37 7A BC AF 27 1C' }[fmt] || null;
}

/* ============ БЛОКНОТ ============ */
registerApp('notepad', {
  name: 'Блокнот', icon: ICON.notepad,
  launch(id) {
    const node = id ? VFS.get(id) : null;
    const isText = !node || TEXT_FMTS.has(node.fmt);
    const ro = node && (!isText || VFS.isProtected(node));
    let fileId = node ? node.id : null, dirty = false, wrap = false;
    const win = WM.open({
      app: 'notepad', title: '', icon: ICON.notepad, w: 760, h: 520,
      body: (b, w) => {
        b.innerHTML = `<div class="np"><div class="menubar"><div class="mb m-file">Файл</div><div class="mb m-edit">Правка</div><div class="mb m-fmt">Формат</div><div class="mb m-help">Справка</div></div>
          ${node && !isText ? `<div class="np-warn">${ICON.warn.replace('100%', '18').replace('100%', '18')}<span>Это <b>не текстовый файл</b> (${esc(typeName(node))}). Блокнот показывает его байты как буквы — получается «каша». Только посмотреть, сохранять нельзя.</span></div>` : ''}
          ${node && isText && VFS.isProtected(node) ? `<div class="np-warn">🛡️ Системный файл — только для чтения.</div>` : ''}
          <textarea spellcheck="false" ${ro ? 'readonly' : ''} class="${!isText && node ? 'bin' : ''}"></textarea>
          <div class="statusbar"><span class="pos">Стр 1, стлб 1</span><span class="sp"></span><span class="len"></span><span>Windows (CRLF)</span><span>UTF-8</span></div></div>`;
        const ta = $('textarea', b);
        ta.value = node ? (isText ? (node.content || '') : binaryGarbage(node)) : '';
        const upd = () => { w.setTitle(`${dirty ? '*' : ''}${fileId ? VFS.get(fileId).name : 'Безымянный'} — Блокнот`); const pre = ta.value.slice(0, ta.selectionStart).split('\n'); $('.pos', b).textContent = `Стр ${pre.length}, стлб ${pre[pre.length - 1].length + 1}`; $('.len', b).textContent = `${ta.value.length} симв.`; };
        ta.oninput = () => { dirty = true; upd(); };
        ta.onkeyup = ta.onclick = upd;
        upd();
        setTimeout(() => ta.focus(), 50);
        const save = async (asNew) => {
          if (ro) { Dialog.error(!isText ? 'Этот файл не является текстовым — сохранять его из Блокнота нельзя, иначе он испортится.' : 'Нет доступа: файл системный.', { title: 'Блокнот' }); return false; }
          let f = fileId && VFS.get(fileId);
          if (!f || asNew || !VFS.attached(f) || VFS.inBin(f)) {
            const r = await Dialog.show({ title: 'Сохранение', icon: 'question', head: 'Сохранить как', text: 'Введите полный путь к файлу:', input: { value: (f ? VFS.path(f.parent) : PATHS.DOCS) + '\\' + (f ? f.name : 'Новый текстовый документ.txt') }, note: 'Формат: <code>Диск:\\Папка\\имя.txt</code>. Расширение .txt Блокнот <b>не</b> добавит сам — пиши его явно.', buttons: [{ t: 'Сохранить', v: 'ok', pri: true }, { t: 'Отмена', v: 'no' }], cancel: 'no' });
            if (r.v !== 'ok') return false;
            const p = VFS.normPath(r.value); const i = p.lastIndexOf('\\');
            const dir = VFS.resolve(p.slice(0, i)); const nm = p.slice(i + 1);
            if (!dir || !VFS.isContainer(dir) || dir.type === 'root') { await Dialog.error('Папка не найдена: ' + p.slice(0, i), { title: 'Блокнот' }); return false; }
            if (VFS.isProtected(dir) && dir.type !== 'drive') { FileOps.denyAdmin(dir, 'сохранить файл в'); return false; }
            const err = VFS.validName(nm); if (err) { await Dialog.error(err, { title: 'Блокнот' }); return false; }
            const ex = VFS.childByName(dir.id, nm);
            if (ex) { const ok = await Dialog.confirm(`«${nm}» уже существует. Заменить?`, { title: 'Подтвердить сохранение' }); if (!ok) return false; Undo.group('Сохранение', () => VFS.write(ex.id, ta.value)); fileId = ex.id; }
            else { const nn = Undo.group('Сохранение', () => VFS.create(dir.id, { name: nm, type: 'file', fmt: 'text', content: ta.value, size: VFS.sizeOfContent(ta.value), user: true })); fileId = nn.id; }
          } else {
            if (VFS.isProtected(f)) { FileOps.denyAdmin(f, 'изменить'); return false; }
            Undo.group('Изменение файла', () => VFS.write(f.id, ta.value));
          }
          dirty = false; upd(); Quest.event('save', { node: VFS.get(fileId) });
          return true;
        };
        w.save = save;
        w.acceptTyping = true;
        w.onKey = e => { if ((e.ctrlKey || e.metaKey) && e.code === 'KeyS') { save(e.shiftKey); return true; } return false; };
        $('.m-file', b).onclick = e => { const r = e.target.getBoundingClientRect(); Ctx.show(r.left, r.bottom, [{ t: 'Создать', sc: 'Ctrl+N', act: () => Apps.notepad.launch() }, { t: 'Сохранить', sc: 'Ctrl+S', act: () => save() }, { t: 'Сохранить как...', sc: 'Ctrl+Shift+S', act: () => save(true) }, { sep: true }, { t: 'Свойства файла', dis: !fileId, act: () => showProps([VFS.get(fileId)]) }, { sep: true }, { t: 'Выход', act: () => w.close() }]); };
        $('.m-edit', b).onclick = e => { const r = e.target.getBoundingClientRect(); Ctx.show(r.left, r.bottom, [{ t: 'Выделить всё', sc: 'Ctrl+A', act: () => { ta.focus(); ta.select(); } }, { t: 'Время и дата', sc: 'F5', dis: ro, act: () => { const s = ta.selectionStart; ta.setRangeText(fmtDate(Date.now()), s, ta.selectionEnd, 'end'); dirty = true; upd(); } }]); };
        $('.m-fmt', b).onclick = e => { const r = e.target.getBoundingClientRect(); Ctx.show(r.left, r.bottom, [{ t: 'Перенос по словам', chk: wrap, act: () => { wrap = !wrap; ta.classList.toggle('wrap', wrap); } }]); };
        $('.m-help', b).onclick = () => Dialog.alert('Блокнот — простой редактор ТЕКСТА. Он не умеет жирный шрифт, картинки и таблицы — зато открывает любой текстовый файл: .txt, .log, .json, .ini, .bat, .html.\n\nЕсли открыть в нём картинку или программу, увидишь «кашу» — это байты, которые не являются текстом.', { title: 'О Блокноте' });
      },
      beforeClose: async () => {
        if (!dirty || ro) return true;
        const v = await Dialog.show({ title: 'Блокнот', icon: 'warn', text: `Сохранить изменения в файле «${fileId ? VFS.get(fileId).name : 'Безымянный'}»?`, buttons: [{ t: 'Сохранить', v: 's', pri: true }, { t: 'Не сохранять', v: 'n' }, { t: 'Отмена', v: 'c' }], cancel: 'c' });
        if (v === 'c') return false; if (v === 's') return await win.save();
        return true;
      }
    });
    return win;
  }
});

/* ============ ФОТОГРАФИИ ============ */
registerApp('photos', {
  name: 'Фотографии', icon: ICON.photos,
  launch(id) {
    let node = VFS.get(id); let zoom = 1, rot = 0;
    return WM.open({
      app: 'photos', title: 'Фотографии', icon: ICON.photos, w: 820, h: 560, minW: 420,
      body: (b, w) => {
        const render = () => {
          const ok = node && IMAGE_FMTS.has(node.fmt) && node.meta && node.meta.art;
          w.setTitle((node ? node.name : '') + ' — Фотографии');
          const siblings = node && VFS.get(node.parent) ? sortNodes(VFS.children(node.parent).filter(x => x.type === 'file' && ['png', 'jpg', 'jpeg', 'gif', 'bmp'].includes(VFS.ext(x)) && visibleNode(x))) : [];
          const idx = siblings.findIndex(x => x.id === node.id);
          b.innerHTML = `<div class="ph"><div class="ph-top"><span class="fname">${esc(node ? node.name : '')}</span>
            <button class="cb zo" title="Уменьшить">−</button><button class="cb zi" title="Увеличить">+</button><button class="cb rt" title="Повернуть">⟳</button><button class="cb pr" title="Свойства" style="color:#fff">ⓘ</button></div>
            <div class="ph-stage">${ok ? `<div class="img" style="transform:scale(${zoom}) rotate(${rot}deg)">${artSVG(node.meta.art, 560, 350)}</div>` : `<div class="ph-err"><div class="big">🖼️❌</div><h3>Похоже, этот формат файла не поддерживается</h3><p>«${esc(node ? node.name : '')}» называется как картинка, но внутри у него не изображение.</p><p style="margin-top:10px">Расширение <b>.${esc(VFS.ext(node))}</b> — это только подпись. Приложение заглянуло внутрь, не нашло там данных картинки и сдалось.</p></div>`}
            ${siblings.length > 1 ? '<button class="ph-nav" style="left:10px">‹</button><button class="ph-nav" style="right:10px">›</button>' : ''}</div>
            <div class="ph-info">${ok ? `<span>${node.meta.w || 1920} × ${node.meta.h || 1080} пикс.</span>` : ''}<span>${fmtSize(node.size)}</span><span>${esc(typeName(node))}</span>${siblings.length > 1 ? `<span style="margin-left:auto">${idx + 1} из ${siblings.length}</span>` : ''}</div></div>`;
          $('.zo', b).onclick = () => { zoom = Math.max(.25, zoom - .25); render(); };
          $('.zi', b).onclick = () => { zoom = Math.min(3, zoom + .25); render(); };
          $('.rt', b).onclick = () => { rot = (rot + 90) % 360; render(); };
          $('.pr', b).onclick = () => showProps([node]);
          const navs = $$('.ph-nav', b);
          if (navs.length) { navs[0].onclick = () => { node = siblings[(idx - 1 + siblings.length) % siblings.length]; zoom = 1; rot = 0; trackOpen(node, 'photos'); render(); }; navs[1].onclick = () => { node = siblings[(idx + 1) % siblings.length]; zoom = 1; rot = 0; trackOpen(node, 'photos'); render(); }; }
          if (announced !== node.id) {
            announced = node.id;
            if (!ok) { Snd.error(); Quest.event('mismatch', { node, app: 'photos' }); }
            else Quest.event('view-image', { node });
          }
        };
        let announced = null;
        render();
        w.onKey = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = $$('.ph-nav', b)[e.key === 'ArrowRight' ? 1 : 0]; n && n.click(); return true; } return false; };
        const off = Bus.on('fs', () => { if (!VFS.get(node.id) || !VFS.attached(node)) return; render(); }); w.cleanup.push(off);
      }
    });
  }
});

/* ============ СИНТЕЗАТОР ЗВУКОВ (содержимое аудиофайлов) ============ */
const Synth = {
  start(kind, ac, out) {
    const nodes = [], timers = [];
    const osc = (type, f, g = .1, t0 = 0, dur) => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.value = f; gn.gain.value = g; o.connect(gn).connect(out); o.start(ac.currentTime + t0); if (dur) o.stop(ac.currentTime + t0 + dur); nodes.push(o); return { o, gn }; };
    const noise = (g = .05, fr = 800) => { const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = fr; const gn = ac.createGain(); gn.gain.value = g; s.connect(f).connect(gn).connect(out); s.start(); nodes.push(s); return { s, f, gn }; };
    const note = (f, t, d, type = 'triangle', g = .12) => { const o = ac.createOscillator(), gn = ac.createGain(); o.type = type; o.frequency.value = f; const t0 = ac.currentTime + t; gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(g, t0 + .02); gn.gain.exponentialRampToValueAtTime(.001, t0 + d); o.connect(gn).connect(out); o.start(t0); o.stop(t0 + d + .05); };
    const seq = (notes, step, type, g) => { let i = 0; const tick = () => { const f = notes[i % notes.length]; if (f) note(f, 0, step * 1.8, type, g); i++; }; tick(); timers.push(setInterval(tick, step * 1000)); };
    switch (kind) {
      case 'laser': { const { o } = osc('square', 1800, .08, 0, .35); o.frequency.exponentialRampToValueAtTime(180, ac.currentTime + .33); break; }
      case 'engine': { const n = noise(.12, 300); const { o } = osc('sawtooth', 55, .06); const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 3; lg.gain.value = 120; l.connect(lg).connect(n.f.frequency); l.start(); nodes.push(l); void o; break; }
      case 'theme': { seq([220, 277, 330, 440, 330, 277, 247, 330, 196, 247, 294, 392, 294, 247, 220, 0], .22, 'triangle', .1); seq([110, 0, 0, 0, 98, 0, 0, 0, 82, 0, 0, 0, 98, 0, 0, 0], .22, 'sine', .14); break; }
      case 'lofi': { seq([262, 330, 392, 494, 0, 392, 330, 0], .45, 'sine', .07); noise(.015, 4000); break; }
      case 'pad': { [130.8, 164.8, 196, 246.9].forEach(f => { osc('sawtooth', f, .025); osc('sawtooth', f * 1.006, .025); }); break; }
      case 'voice': { const tick = () => { const f = 140 + Math.random() * 120; note(f, 0, .12 + Math.random() * .15, 'sawtooth', .04); }; timers.push(setInterval(() => { if (Math.random() > .25) tick(); }, 170)); break; }
      case 'creak': { const { o } = osc('sawtooth', 90, .05); o.frequency.setValueAtTime(90, ac.currentTime); o.frequency.linearRampToValueAtTime(220, ac.currentTime + 1.2); o.frequency.linearRampToValueAtTime(70, ac.currentTime + 2.4); break; }
      default: osc('sine', 440, .05);
    }
    return () => { timers.forEach(clearInterval); nodes.forEach(n => { try { n.stop(); } catch (e) { } }); };
  }
};
const VIDEO = {
  draw(kind, ctx, w, hh, t) {
    ctx.fillStyle = '#05061a'; ctx.fillRect(0, 0, w, hh);
    if (kind === 'sea') {
      const g = ctx.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#ff9a6b'); g.addColorStop(.5, '#ffd1a1'); g.addColorStop(.5, '#1b6ca8'); g.addColorStop(1, '#0b3a5e'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, hh);
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(w * .7, hh * .45, 30, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 8; i++) { ctx.beginPath(); for (let x = 0; x < w; x += 8) ctx.lineTo(x, hh * .55 + i * 18 + Math.sin(x / 30 + t * 2 + i) * 4); ctx.stroke(); }
      return;
    }
    for (let i = 0; i < 120; i++) { const sx = (i * 97 % w), sy = ((i * 53 + t * (40 + i % 5 * 30)) % hh); ctx.fillStyle = `rgba(255,255,255,${.3 + (i % 5) / 7})`; ctx.fillRect(sx, sy, 2, 2); }
    const cx = w / 2 + Math.sin(t * 1.3) * w * .25, cy = hh * .72;
    ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = '#cfd8ea'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(16, 16); ctx.lineTo(-16, 16); ctx.fill(); ctx.fillStyle = '#ffb03a'; ctx.beginPath(); ctx.moveTo(-6, 16); ctx.lineTo(0, 28 + Math.random() * 8); ctx.lineTo(6, 16); ctx.fill(); ctx.restore();
    if (kind === 'teaser') {
      for (let i = 0; i < 5; i++) { const ax = (i * 173 + 60) % w, ay = ((t * 60 + i * 90) % (hh + 60)) - 30; ctx.fillStyle = '#6d6259'; ctx.beginPath(); ctx.arc(ax, ay, 14 + i % 3 * 5, 0, 7); ctx.fill(); }
      if (Math.floor(t * 4) % 2) { ctx.fillStyle = '#ff4d6d'; ctx.fillRect(cx - 1, cy - 80, 3, 50); }
      ctx.fillStyle = '#4cc2ff'; ctx.font = '14px Consolas'; ctx.fillText('SCORE ' + String(Math.floor(t * 130)).padStart(6, '0'), 14, 22);
    } else {
      const a = clamp((t - 2) / 2, 0, 1);
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(w / 9)}px Arial Black, Arial`; ctx.textAlign = 'center';
      const g = ctx.createLinearGradient(w * .3, 0, w * .7, 0); g.addColorStop(0, '#4cc2ff'); g.addColorStop(1, '#c084fc'); ctx.fillStyle = g;
      ctx.fillText('ORION', w / 2, hh * .4); ctx.font = '14px Arial'; ctx.fillStyle = '#cfd8ff'; ctx.fillText('NEXUS GAMES · 30.11.2026', w / 2, hh * .4 + 30); ctx.globalAlpha = 1; ctx.textAlign = 'left';
    }
  }
};

/* ============ МЕДИАПЛЕЕР ============ */
registerApp('media', {
  name: 'Медиаплеер', icon: ICON.media,
  launch(id) {
    const node = VFS.get(id);
    const isVideo = node && VIDEO_FMTS.has(node.fmt), isAudio = node && AUDIO_FMTS.has(node.fmt);
    return WM.open({
      app: 'media', title: (node ? node.name : '') + ' — Медиаплеер', icon: ICON.media, w: 680, h: isVideo ? 500 : 460, minW: 420,
      body: (b, w) => {
        if (!isVideo && !isAudio) {
          b.innerHTML = `<div class="mp"><div class="mp-stage"><div class="ph-err"><div class="big">🎵❌</div><h3>Не удаётся воспроизвести файл</h3><p>«${esc(node.name)}» — внутри нет ни звука, ни видео. Скорее всего, у файла неправильное расширение.</p></div></div></div>`;
          Snd.error(); Quest.event('mismatch', { node, app: 'media' }); return;
        }
        const dur = (node.meta && node.meta.dur) || 10;
        b.innerHTML = `<div class="mp"><div class="mp-stage"><canvas></canvas>${isAudio ? `<div class="mp-meta"><b>${esc(VFS.base(node))}</b><small>${esc(typeName(node))} · ${fmtSize(node.size)}</small></div>` : ''}</div>
          ${node.meta && node.meta.transcript ? `<div class="mp-trans"><b>Расшифровка:</b><br>${esc(node.meta.transcript).replace(/\n/g, '<br>')}</div>` : ''}
          <div class="mp-ctrl"><div class="mp-seek"><span class="cur">0:00</span><div class="tr"><i style="width:0"></i></div><span>${Math.floor(dur / 60)}:${pad(Math.floor(dur % 60))}</span></div>
          <div class="mp-btns"><button class="rw" title="В начало">⏮</button><button class="play" title="Воспроизвести">▶</button><button class="st" title="Стоп">⏹</button></div></div></div>`;
        const cv = $('canvas', b), ctx = cv.getContext('2d');
        let playing = false, t = 0, last = 0, stop = null, raf = 0, an = null, data = null, gain = null;
        const ac = Snd.ac();
        const fmtT = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
        const start = () => {
          if (!ac) return;
          gain = ac.createGain(); gain.gain.value = S.settings.sound ? .9 : 0; an = ac.createAnalyser(); an.fftSize = 64; data = new Uint8Array(an.frequencyBinCount);
          gain.connect(an); an.connect(ac.destination);
          const kind = isVideo ? (node.meta.video === 'trailer' ? 'theme' : node.meta.video === 'sea' ? 'pad' : 'engine') : node.meta.synth;
          stop = Synth.start(kind, ac, gain);
        };
        const halt = () => { if (stop) stop(); stop = null; if (gain) try { gain.disconnect(); } catch (e) { } };
        const loop = ts => {
          const W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W) { cv.width = W; cv.height = H; }
          if (playing) { t += (ts - last) / 1000; if (t >= dur) { t = dur; toggle(false); } }
          last = ts;
          if (isVideo) VIDEO.draw(node.meta.video, ctx, W, H, t);
          else {
            ctx.clearRect(0, 0, W, H);
            const g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 1.5); g.addColorStop(0, 'rgba(120,90,255,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
            if (an && playing) an.getByteFrequencyData(data);
            const n = 32, bw = W / n * .6;
            for (let i = 0; i < n; i++) { const v = an && playing ? data[i] / 255 : .05 + .03 * Math.sin(i + ts / 400); const bh = Math.max(4, v * H * .55); ctx.fillStyle = `hsl(${200 + i * 4} 90% ${55 + v * 20}%)`; ctx.fillRect(i * W / n + (W / n - bw) / 2, H * .62 - bh, bw, bh); }
          }
          $('.tr i', b).style.width = (t / dur * 100) + '%'; $('.cur', b).textContent = fmtT(t);
          raf = requestAnimationFrame(loop);
        };
        const toggle = (on) => { playing = on ?? !playing; $('.play', b).textContent = playing ? '⏸' : '▶'; if (playing) { if (t >= dur) t = 0; start(); Quest.event('play', { node }); } else halt(); };
        $('.play', b).onclick = () => toggle();
        $('.st', b).onclick = () => { toggle(false); t = 0; };
        $('.rw', b).onclick = () => { t = 0; };
        $('.tr', b).onclick = e => { const r = e.currentTarget.getBoundingClientRect(); t = (e.clientX - r.left) / r.width * dur; };
        raf = requestAnimationFrame(ts => { last = ts; loop(ts); });
        w.cleanup.push(() => { cancelAnimationFrame(raf); halt(); });
        w.onKey = e => { if (e.code === 'Space') { toggle(); return true; } return false; };
        setTimeout(() => toggle(true), 300);
      }
    });
  }
});

/* ============ ДОКУМЕНТЫ (DOCX / PDF) ============ */
registerApp('word', {
  name: 'NexWord', icon: ICON.word, start: false,
  launch(id) {
    const node = VFS.get(id);
    return WM.open({
      app: 'word', title: node.name + ' — NexWord', icon: ICON.word, w: 820, h: 600,
      body: b => {
        let html;
        if (node.fmt === 'docx') html = node.content || '<p>(пустой документ)</p>';
        else if (TEXT_FMTS.has(node.fmt)) html = `<p class="muted">Документ открыт как простой текст — без оформления.</p><pre style="white-space:pre-wrap;font-family:inherit">${esc(node.content || '')}</pre>`;
        else { html = `<h2 style="color:#c42b1c">Невозможно открыть документ</h2><p>NexWord обнаружил в файле «${esc(node.name)}» нечитаемое содержимое. Это не документ Word.</p>`; Quest.event('mismatch', { node, app: 'word' }); }
        b.innerHTML = `<div class="doc"><div class="doc-ribbon word"><b>NexWord</b> · ${esc(node.name)}<span class="ro">Только чтение</span></div><div class="doc-scroll"><div class="page">${html}</div></div></div>`;
      }
    });
  }
});
registerApp('pdfv', {
  name: 'Просмотр PDF', icon: ICON.pdf, start: false,
  launch(id) {
    const node = VFS.get(id);
    return WM.open({
      app: 'pdfv', title: node.name + ' — Просмотр PDF', icon: ICON.pdf, w: 820, h: 600,
      body: b => {
        let html;
        if (node.fmt === 'pdf') html = node.content || '';
        else { html = `<h2 style="color:#c42b1c">Не удалось загрузить PDF-документ</h2><p>Файл «${esc(node.name)}» повреждён или не является PDF.</p>`; Quest.event('mismatch', { node, app: 'pdf' }); }
        b.innerHTML = `<div class="doc"><div class="doc-ribbon pdf">${ICON.pdf.replace('100%', '18').replace('100%', '18')} ${esc(node.name)}<span class="ro">PDF · ${fmtSize(node.size)}</span></div><div class="doc-scroll pdf"><div class="page">${html}</div></div></div>`;
      }
    });
  }
});

/* ============ БРАУЗЕР ============ */
registerApp('browser', {
  name: 'Браузер Edge', icon: ICON.browser, start: false,
  launch(id) {
    const node = VFS.get(id);
    return WM.open({
      app: 'browser', title: node.name + ' — Edge', icon: ICON.browser, w: 900, h: 620,
      body: b => {
        b.innerHTML = `<div class="br"><div class="br-bar"><button class="nb">${UI.back}</button><button class="nb">${UI.refresh}</button><div class="br-url">🔒 file:///${esc(VFS.path(node.id).replace(/\\/g, '/'))}</div></div><iframe sandbox="allow-scripts"></iframe></div>`;
        const fr = $('iframe', b);
        let doc;
        if (node.fmt === 'html') doc = node.content;
        else if (TEXT_FMTS.has(node.fmt)) doc = `<pre style="font-family:Consolas,monospace;white-space:pre-wrap;padding:12px">${esc(node.content || '')}</pre>`;
        else if (node.fmt === 'pdf') doc = `<div style="font-family:Arial;padding:30px;max-width:700px;margin:auto">${node.content}</div>`;
        else if (IMAGE_FMTS.has(node.fmt)) doc = `<body style="margin:0;background:#222;display:grid;place-items:center;height:100vh">${artSVG(node.meta.art, 640, 400)}</body>`;
        else doc = `<body style="font-family:Arial;padding:40px;color:#444"><h2>Не удаётся отобразить файл</h2><p>Браузер не умеет показывать «${esc(node.name)}».</p></body>`;
        fr.srcdoc = doc;
        $$('.nb', b)[1].onclick = () => { fr.srcdoc = doc; };
        if (node.tag === 'snake') Quest.secretEvent('snake');
      }
    });
  }
});

/* ============ КОНСОЛЬ (выполнение .bat) ============ */
function openConsole(title, run) {
  return WM.open({
    app: 'console', title, icon: ICON.console, w: 720, h: 420,
    body: async (b, w) => {
      b.innerHTML = '<div class="con"></div>';
      const con = $('.con', b); let closed = false; w.cleanup.push(() => closed = true);
      const out = async (s, cls, delay = 60) => { if (closed) return; const line = h(`<div class="${cls || ''}"></div>`); line.textContent = s; con.appendChild(line); con.scrollTop = con.scrollHeight; await sleep(delay); };
      const pause = () => new Promise(res => { if (closed) return res(); con.appendChild(h('<div>Для продолжения нажмите любую клавишу . . . <span class="cur"></span></div>')); con.scrollTop = con.scrollHeight; w.onKey = () => { w.onKey = null; res(); return true; }; con.onclick = () => { con.onclick = null; w.onKey = null; res(); }; });
      await run(out, pause, w);
      if (!closed) { await out(''); await out('Процесс завершён. Окно можно закрыть.', 'c', 0); }
    }
  });
}
function runBat(n) {
  Quest.event('run-bat', { node: n });
  const script = n.meta && n.meta.script;
  openConsole(`C:\\Windows\\System32\\cmd.exe — ${n.name}`, async (out, pause) => {
    await out(`Microsoft Windows [Version 10.0.26100]`, '', 20);
    await out(`${VFS.path(n.parent)}> ${n.name}`, 'y', 200);
    if (script === 'check') return Game.checkBuildConsole(out, pause);
    if (script === 'backup') return Game.backupScript(out);
    if (script === 'cleanup') {
      const tmp = VFS.resolve('C:\\Users\\Max\\AppData\\Local\\Temp');
      const files = tmp ? VFS.children(tmp.id).filter(x => /\.tmp$/i.test(x.name)) : [];
      for (const f of files) { await out(`Удалён: ${f.name}`, '', 120); VFS.purge(f.id, true); }
      await out(files.length ? 'Временные файлы удалены.' : 'Временных файлов не найдено.', 'ok');
      return;
    }
    if (script === 'buildall') { await out('Компиляция ORION...', '', 500); await out('Компиляция KRAKEN...', '', 500); await out('Сборка завершена.', 'ok'); return pause(); }
    const lines = String(n.content || '').split(/\r?\n/); let echo = true;
    for (let raw of lines) {
      const l = raw.trim(); if (!l) continue;
      const cmd = l.replace(/^@/, '').split(/\s+/)[0].toLowerCase();
      if (echo && !l.startsWith('@')) await out(`> ${l}`, 'c', 80);
      if (cmd === 'echo') { const rest = l.replace(/^@?echo\s?/i, ''); if (/^off$/i.test(rest)) echo = false; else if (/^on$/i.test(rest)) echo = true; else await out(rest || '(эхо включено)'); }
      else if (cmd === 'rem' || cmd === '::' || cmd === 'title' || cmd === 'cls') { }
      else if (cmd === 'pause') await pause();
      else await out(`«${cmd}» не является внутренней или внешней командой (учебная консоль понимает echo, rem, pause).`, 'bad');
    }
  });
}
function runExe(n) {
  Quest.event('run-exe', { node: n });
  if (n.fmt !== 'exe') {
    Quest.event('mismatch', { node: n, app: 'exe' });
    return Dialog.show({ title: n.name, icon: 'error', head: 'Это приложение не может быть запущено на вашем ПК', text: `Windows не может выполнить «${n.name}».`, note: 'Файл назван как программа (.exe), но внутри у него нет машинного кода. Переименование не превращает текст или картинку в программу!' });
  }
  const app = n.meta && n.meta.app;
  switch (app) {
    case 'orion': return Game.launchOrion(n);
    case 'archiver': return Apps.archiver.launch();
    case 'notepad': return Apps.notepad.launch();
    case 'explorer': return Apps.explorer.launch();
    case 'cmd': return openConsole('Командная строка', async (out) => { await out('Microsoft Windows [Version 10.0.26100]', '', 20); await out('(c) Корпорация Майкрософт (Microsoft Corporation). Все права защищены.', '', 20); await out(''); await out('Командная строка (CMD) — тема следующего урока!', 'y'); await out('В ней компьютером управляют текстовыми командами: dir, cd, copy, del...', 'c'); });
    case 'calc': return Dialog.alert('Калькулятор недоступен в учебной копии компьютера.', { title: 'Калькулятор' });
    case 'updater': return Dialog.show({ title: 'NexusUpdater 2.3', icon: 'warn', head: 'Последнее обновление завершено с ошибками', text: 'Код ошибки: 0x80070003 (путь не найден).\nПовторный запуск отключён администратором.', note: '🕵️ Детектив не перезапускает подозрительную программу, пока не выяснил, почему она сломалась.' });
    case 'setup': case 'installer': return Dialog.show({ title: 'Контроль учётных записей', icon: 'shield', head: 'Разрешить этому приложению вносить изменения на вашем устройстве?', text: `${n.name}\nИздатель: неизвестен`, note: '⚠️ <b>EXE</b> — это программа: она может делать с компьютером что угодно. Запускай только файлы из надёжных источников. В учебной копии установка отключена.', buttons: [{ t: 'Нет', v: 'n', pri: true }, { t: 'Да', v: 'y' }] }).then(v => { if (v === 'y') Dialog.alert('Установка отключена в учебной копии компьютера.', { title: 'Установщик' }); });
    case 'proto': return Dialog.error('ORION Prototype v0.1\n\nОшибка: устаревшая версия DirectX. Прототип 2025 года больше не поддерживается.', { title: 'proto_v01.exe' });
    default: return Dialog.alert(`Программа «${n.name}» запущена и сразу завершила работу.`, { title: n.name });
  }
}
