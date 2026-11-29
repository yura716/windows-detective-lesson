/* ============ УЧЕБНЫЕ МОДУЛИ «NEXUS Academy» ============
   Каждый модуль: объяснение → интерактивная демонстрация → переход к практике */
const LESSONS = {
  files: {
    title: 'Файлы и папки', em: '📁', pages: [
      { h: 'Что такое файл', html: `<p>Всё, что хранится в компьютере — фото, песни, игры, документы — хранится в <b>файлах</b>.</p><div class="box"><b>Файл</b> — это именованный набор данных на диске. У каждого файла есть <b>имя</b>, <b>размер</b>, <b>дата создания и изменения</b> и <b>содержимое</b>.</div><p>Если представить компьютер как огромный архив с документами, то файл — это отдельный лист или книга, а <b>папка</b> — коробка, в которую их складывают. В коробке могут лежать и другие коробки — так получается <b>вложенность</b>.</p><div class="fdemo"><div class="f"><div class="ic">${folderIcon()}</div>Папка<br><small>контейнер</small></div><div class="f"><div class="ic">${fileIcon('txt')}</div>notes.txt<br><small>текст</small></div><div class="f"><div class="ic">${fileIcon('png')}</div>logo.png<br><small>картинка</small></div><div class="f"><div class="ic">${fileIcon('exe')}</div>game.exe<br><small>программа</small></div></div>` },
      { h: 'Демонстрация: путешествие по папкам', html: `<p>Пощёлкай по папкам — увидишь, как устроена <b>иерархия</b> (дерево) каталогов. По файлу — увидишь его «паспорт».</p><div class="demo"><div class="demo-h">Интерактивная модель</div><div class="mini-tree" id="lt-tree"></div><div class="pathout" id="lt-out">Щёлкни по любому элементу</div></div>`, mount: el => {
        const tree = { n: 'D:', k: [{ n: 'NexusGames', k: [{ n: 'Projects', k: [{ n: 'ORION', k: [{ n: 'Docs', k: [{ n: 'design_doc.docx', f: '184 КБ · документ Word' }] }, { n: 'orion_trailer.mp4', f: '186 МБ · видео' }] }] }, { n: 'Shared', k: [{ n: 'meeting_notes.txt', f: '1 КБ · текст' }] }] }] };
        const box = $('#lt-tree', el), out = $('#lt-out', el);
        const draw = (node, depth, path) => { const p = path ? path + '\\' + node.n : node.n; const line = h(`<div style="padding-left:${depth * 22}px"><span class="n">${node.k ? '📁' : '📄'} ${esc(node.n)}</span></div>`); box.appendChild(line); $('.n', line).onclick = () => { $$('.n', box).forEach(x => x.classList.remove('on')); $('.n', line).classList.add('on'); out.innerHTML = node.k ? `Папка «${esc(node.n)}» — внутри: ${node.k.length} ${plural(node.k.length, 'объект', 'объекта', 'объектов')}<br>Путь: ${esc(p)}` : `Файл «${esc(node.n)}» — ${esc(node.f)}<br>Путь: ${esc(p)}`; }; (node.k || []).forEach(c => draw(c, depth + 1, p)); };
        draw(tree, 0, '');
      } },
      { h: 'Файл или папка?', html: `<table><tr><th></th><th>Файл</th><th>Папка</th></tr><tr><td>Что хранит</td><td>Данные (текст, звук, код…)</td><td>Другие файлы и папки</td></tr><tr><td>Чем открывается</td><td>Программой (Блокнот, Фотографии…)</td><td>Проводником</td></tr><tr><td>Размер</td><td>Свой собственный</td><td>Сумма всего, что внутри</td></tr><tr><td>Расширение</td><td>Есть: <code>.txt</code>, <code>.png</code></td><td>Нет</td></tr></table><div class="box">🕵️ <b>Практика:</b> открой <b>Проводник</b> — жёлтую папку на панели задач — и перейди в «Этот компьютер».</div>` }
    ]
  },
  sizes: {
    title: 'Диски и размеры файлов', em: '💽', pages: [
      { h: 'Локальные диски', html: `<p>Файлы хранятся на <b>накопителях</b> — жёстких дисках (HDD) и SSD. Windows даёт каждому разделу <b>букву</b>:</p><ul><li><b>C:</b> — системный диск. Здесь живут Windows, программы и папки пользователей.</li><li><b>D:</b> — обычно диск для данных: проекты, фото, видео.</li></ul><p>Буквы A: и B: исторически занимали дисководы для дискет, поэтому жёсткие диски начинаются с C:.</p><div class="box">Если открыть <b>свойства диска</b>, Windows покажет, сколько места занято и сколько свободно.</div>` },
      { h: 'Единицы измерения', html: `<table><tr><th>Единица</th><th>Сколько это</th><th>Пример</th></tr><tr><td>1 байт</td><td>8 бит</td><td>один символ ASCII</td></tr><tr><td>1 КиБ (в Проводнике «КБ»)</td><td>1024 байта</td><td>полстраницы текста</td></tr><tr><td>1 МиБ (в Проводнике «МБ»)</td><td>1024 КиБ</td><td>фото в соцсети, минута MP3</td></tr><tr><td>1 ГиБ (в Проводнике «ГБ»)</td><td>1024 МиБ</td><td>фильм, большая игра — десятки ГБ</td></tr><tr><td>1 ТиБ (в Проводнике «ТБ»)</td><td>1024 ГиБ</td><td>целый жёсткий диск</td></tr></table>
        <div class="demo"><div class="demo-h">Переводчик единиц</div><div style="display:flex;gap:8px;align-items:center"><input class="inp" id="lz-v" type="number" value="3" style="width:120px"><select class="inp" id="lz-u" style="width:110px"><option value="0">байт</option><option value="1">КБ</option><option value="2" selected>МБ</option><option value="3">ГБ</option></select></div><div class="sz-scale" id="lz-out"></div></div>`, mount: el => {
        const upd = () => { const v = +$('#lz-v', el).value || 0, u = +$('#lz-u', el).value; const b = v * Math.pow(1024, u); $('#lz-out', el).innerHTML = ['байт', 'КБ', 'МБ', 'ГБ'].map((n, i) => { const x = b / Math.pow(1024, i); return `<div class="row"><b style="width:50px">${n}</b><span>${x >= 1e6 ? fmtNum(x) : (Math.round(x * 1000) / 1000).toString().replace('.', ',')}</span></div>`; }).join(''); };
        $('#lz-v', el).oninput = upd; $('#lz-u', el).onchange = upd; upd();
      } },
      { h: 'Сравни на глаз', html: `<p>Выбери файлы для сравнения. Самый большой из выбранных занимает всю шкалу. Файл вдвое меньше займёт половину той же длины.</p><div class="demo"><div class="size-choices" id="lz-btn"></div><div class="sz-scale" id="lz-bars" aria-live="polite"></div></div><div class="box">Если маленькая полоска тоньше пикселя, смотри подпись с размером. Убери крупные файлы, чтобы рассмотреть мелкие. Затем открой свойства виртуального диска D:.</div>`, mount: el => {
        const items = [['Буква ASCII', 1], ['СМС', 140], ['Страница текста', 2000], ['Фото', 3 * MB], ['Песня MP3', 5 * MB], ['Трейлер ORION', 186 * MB], ['Фильм', 2 * GB], ['Игра', 60 * GB]];
        const shown = new Set([1, 7]);
        const bars = $('#lz-bars', el);
        function draw() {
          const selected = items.filter((_, i) => shown.has(i));
          if (!selected.length) { bars.textContent = 'Выбери хотя бы один файл.'; return; }
          const max = Math.max(...selected.map(item => item[1]));
          bars.innerHTML = selected.map(([name, bytes]) => `<div class="size-row"><span>${name}</span><div class="size-track"><i style="width:${bytes / max * 100}%"></i></div><span>${fmtSize(bytes)}</span></div>`).join('') + `<div class="size-row size-axis"><span></span><div><span>0</span><span>${fmtSize(max)}</span></div></div>`;
        }
        items.forEach(([name], i) => {
          const button = h(`<button class="btn sm" aria-pressed="${shown.has(i)}">${name}</button>`);
          button.onclick = () => {
            if (shown.has(i)) shown.delete(i); else shown.add(i);
            button.setAttribute('aria-pressed', String(shown.has(i))); draw();
          };
          $('#lz-btn', el).appendChild(button);
        });
        draw();
      } }
    ]
  },
  paths: {
    title: 'Пути: адреса файлов', em: '🧭', pages: [
      { h: 'Абсолютный путь', html: `<p>У каждого файла есть адрес — <b>путь</b>. Он показывает, через какие папки надо пройти, чтобы до него добраться.</p><div class="pathout"><span style="color:#fbbf24">D:</span>\\<span style="color:#93c5fd">NexusGames</span>\\<span style="color:#c4b5fd">Projects</span>\\<span style="color:#86efac">ORION</span></div><p style="margin-top:10px"><b>Абсолютный путь</b> начинается с буквы диска и ведёт от самого «корня». Он одинаково работает откуда угодно — как полный почтовый адрес: страна, город, улица, дом.</p><div class="box">В Windows части пути разделяются обратной чертой <b>\\</b> (бэкслеш). Щёлкни по пустому месту в адресной строке Проводника — увидишь путь текстом и сможешь его скопировать.</div>` },
      { h: 'Демонстрация: абсолютный и относительный путь', html: `<p>1) Щёлкни по элементу — увидишь его <b>абсолютный</b> путь.<br>2) Нажми «Я здесь», чтобы сделать папку текущей, и щёлкни по другому элементу — увидишь <b>относительный</b> путь от текущей папки.</p><div class="demo"><div class="mini-tree" id="lp-tree"></div><div style="margin-top:8px"><button class="btn sm" id="lp-here">📍 Я здесь (сделать текущей)</button> <span id="lp-cur" style="font-size:12px;color:#555"></span></div><div class="pathout" id="lp-out">…</div></div>`, mount: el => {
        const T0 = ['D:', ['NexusGames', ['Projects', ['ORION', ['Build', 'ORION.exe'], ['Assets', ['Images', 'logo.png']], ['Docs', 'design_doc.docx']]], ['Shared', ['Входящие']]]];
        const box = $('#lp-tree', el); let sel = null, here = null;
        const draw = (node, depth, parts) => { const name = Array.isArray(node) ? node[0] : node; const kids = Array.isArray(node) ? node.slice(1) : []; const p = parts.concat(name); const line = h(`<div style="padding-left:${depth * 22}px"><span class="n">${kids.length || !name.includes('.') ? '📁' : '📄'} ${esc(name)}</span></div>`); box.appendChild(line); const span = $('.n', line); span.onclick = () => { $$('.n', box).forEach(x => x.classList.remove('on')); span.classList.add('on'); sel = p; show(); }; kids.forEach(k => draw(k, depth + 1, p)); };
        const show = () => { if (!sel) return; let s = `Абсолютный: <b>${esc(sel.join('\\'))}</b>`; if (here) { let i = 0; while (i < here.length && i < sel.length && here[i] === sel[i]) i++; const rel = [...Array(here.length - i).fill('..'), ...sel.slice(i)].join('\\') || '.'; s += `<br>Относительный от «${esc(here[here.length - 1])}»: <b style="color:#fbbf24">${esc(rel)}</b>`; } $('#lp-out', el).innerHTML = s; };
        draw(T0, 0, []);
        $('#lp-here', el).onclick = () => { if (!sel || sel[sel.length - 1].includes('.')) { $('#lp-cur', el).textContent = 'Сначала выбери папку'; return; } here = sel; $('#lp-cur', el).textContent = 'Текущая папка: ' + here.join('\\'); show(); };
      } },
      { h: 'Правила относительных путей', html: `<ul><li><code>.</code> — текущая папка;</li><li><code>..</code> — подняться на один уровень вверх (в родительскую папку);</li><li><code>Docs\\design_doc.docx</code> — «зайди в Docs, возьми файл».</li></ul><p>Где это нужно? Например, игра <b>ORION.exe</b> ищет картинки по относительному пути <code>..\\Assets\\Images\\logo.png</code> — от своей папки Build. Поэтому <b>важно, чтобы файлы лежали точно на своих местах</b>: игра не будет искать их по всему диску!</p><div class="box">🕵️ <b>Практика:</b> впиши в задании абсолютный путь к папке ORION.</div>` }
    ]
  },
  ext: {
    title: 'Расширения файлов', em: '🏷️', pages: [
      { h: 'Имя + расширение', html: `<p>Полное имя файла состоит из двух частей:</p><div class="pathout" style="font-size:16px"><span style="color:#93c5fd">design_doc</span><span style="color:#fbbf24">.docx</span></div><p style="margin-top:10px"><b>Расширение</b> — буквы после последней точки. Оно подсказывает Windows, <b>какой это тип файла</b> и <b>какой программой его открыть</b>.</p><table><tr><th>Расширение</th><th>Тип</th><th>Программа</th></tr><tr><td>.txt</td><td>текст</td><td>Блокнот</td></tr><tr><td>.png .jpg .gif</td><td>изображение</td><td>Фотографии</td></tr><tr><td>.mp3 .wav .mp4</td><td>звук / видео</td><td>Медиаплеер</td></tr><tr><td>.exe</td><td>программа</td><td>запускается сама</td></tr><tr><td>.zip .rar .7z</td><td>архив</td><td>Архиватор</td></tr></table>` },
      { h: 'Почему Windows прячет расширения — и чем это опасно', html: `<p>По умолчанию Windows <b>скрывает</b> расширения известных типов, чтобы имена выглядели проще. Но этим пользуются мошенники! Включи переключатель и посмотри на «фото котика»:</p><div class="demo"><label class="chk"><input type="checkbox" id="le-sw"> Показывать расширения имён файлов</label><div class="fdemo" id="le-files" style="margin-top:10px"></div><div id="le-msg" style="margin-top:8px;font-size:13px"></div></div>`, mount: el => {
        const files = [['отчёт', 'docx'], ['логотип', 'png'], ['фото_котика.jpg', 'exe'], ['музыка', 'mp3']];
        const draw = () => { const on = $('#le-sw', el).checked; $('#le-files', el).innerHTML = files.map(([b, e]) => `<div class="f"><div class="ic">${e === 'exe' ? fileIcon('jpg') : fileIcon(e)}</div>${esc(on ? b + '.' + e : b)}</div>`).join(''); $('#le-msg', el).innerHTML = on ? '😱 «фото_котика.jpg» на самом деле — <b>программа .exe</b>! Злоумышленник нарисовал ей иконку картинки. Запустишь — может оказаться вирус.' : 'Все файлы выглядят безобидно… Включи расширения.'; };
        $('#le-sw', el).onchange = draw; draw();
      } },
      { h: 'Расширение — это только подпись', html: `<p>Поменяй расширение у файла <b>notes.txt</b> и посмотри, что изменится:</p><div class="demo"><div style="display:flex;gap:16px;align-items:center"><div class="fdemo"><div class="f" style="width:120px"><div class="ic" id="lx-ic"></div><span id="lx-nm"></span></div></div><div><select class="inp" id="lx-sel" style="width:160px"><option>txt</option><option>png</option><option>mp3</option><option>exe</option><option>docx</option></select><div style="font-size:12px;margin-top:6px">Программа: <b id="lx-app"></b></div></div></div><div style="margin-top:10px;font-size:12px">Содержимое файла:</div><div class="bytes" id="lx-bytes"></div><div id="lx-msg" style="margin-top:8px;font-size:13px"></div></div><div class="box">🕵️ <b>Практика:</b> включи в Проводнике <b>«Просмотреть → Показать → Расширения имён файлов»</b>.</div>`, mount: el => {
        const apps = { txt: 'Блокнот', png: 'Фотографии', mp3: 'Медиаплеер', exe: 'запуск программы', docx: 'Word' };
        const upd = () => { const e = $('#lx-sel', el).value; $('#lx-ic', el).innerHTML = fileIcon(e); $('#lx-nm', el).textContent = 'notes.' + e; $('#lx-app', el).textContent = apps[e]; $('#lx-bytes', el).textContent = 'Купить корм коту. Позвонить маме.  (' + hexDump('Купить корм', 12) + ' …)'; $('#lx-msg', el).innerHTML = e === 'txt' ? 'Всё совпадает: внутри текст, открывается Блокнотом.' : `Иконка и программа поменялись, а <b>содержимое — нет!</b> ${apps[e]} попытается открыть текст и выдаст ошибку.`; };
        $('#lx-sel', el).onchange = upd; upd();
      } }
    ]
  },
  inside: {
    title: 'Взгляд внутрь файла', em: '🔬', pages: [
      { h: 'Почему test.png не стал картинкой', html: `<p>Программы не верят имени на слово. Открывая файл, они смотрят на первые байты — <b>сигнатуру</b> («магические байты»). У каждого формата она своя:</p><table><tr><th>Формат</th><th>Первые байты</th></tr><tr><td>PNG</td><td><code>89 50 4E 47</code> (‰PNG)</td></tr><tr><td>JPG</td><td><code>FF D8 FF</code></td></tr><tr><td>ZIP и DOCX</td><td><code>50 4B</code> (PK)</td></tr><tr><td>EXE и DLL</td><td><code>4D 5A</code> (MZ)</td></tr></table><div class="demo"><div class="demo-h">Сравнение</div><div style="font-size:12px;margin-bottom:4px">Настоящий PNG:</div><div class="bytes"><span class="sig">89 50 4E 47</span> 0D 0A 1A 0A 00 00 00 0D 49 48 44 52 …</div><div style="font-size:12px;margin:8px 0 4px">Твой test.png:</div><div class="bytes" id="li-b"></div></div>`, mount: el => {
        const lab = VFS.resolve(PATHS.LAB); const f = lab && VFS.children(lab.id).find(n => TEXT_FMTS.has(n.fmt) && n.user);
        const txt = f ? (f.content || 'текст') : 'Привет!';
        $('#li-b', el).innerHTML = `<span class="sig" style="color:#f87171">${hexDump(txt, 4)}</span> ${hexDump(txt, 16).split(' ').slice(4).join(' ')} … → это буквы «${esc(txt.slice(0, 20))}», а не картинка!`;
      } },
      { h: 'Как же тогда превратить файл в другой формат?', html: `<p>Чтобы получить настоящую картинку из текста или PNG из JPG, нужна <b>конвертация</b> — программа должна <b>переписать содержимое</b> по правилам нового формата:</p><ul><li>в графическом редакторе: «Файл → Сохранить как → PNG»;</li><li>в Word: «Сохранить как → PDF»;</li><li>специальными программами-конвертерами (аудио, видео).</li></ul><div class="box">🧠 <b>Запомни:</b> переименование меняет только <b>подпись</b>. Конвертация меняет <b>содержимое</b>. Поэтому, если файл «сломался» после смены расширения, — просто верни старое расширение: данные никуда не делись.</div>` }
    ]
  },
  copymove: {
    title: 'Копирование и перемещение', em: '📋', pages: [
      { h: 'Буфер обмена', html: `<p>Когда ты нажимаешь <kbd>Ctrl</kbd>+<kbd>C</kbd> или <kbd>Ctrl</kbd>+<kbd>X</kbd>, Windows запоминает выбранные файлы в <b>буфере обмена</b> — невидимом «кармане». <kbd>Ctrl</kbd>+<kbd>V</kbd> достаёт их в текущую папку.</p><table><tr><th></th><th>Копировать <kbd>Ctrl</kbd>+<kbd>C</kbd></th><th>Вырезать <kbd>Ctrl</kbd>+<kbd>X</kbd></th></tr><tr><td>Что остаётся в старой папке</td><td>оригинал</td><td>ничего</td></tr><tr><td>Что появится в новой</td><td>копия (двойник)</td><td>сам файл</td></tr><tr><td>Итог</td><td>файлов стало два</td><td>файл переехал</td></tr></table>` },
      { h: 'Демонстрация', html: `<p>Выбери файл в левой папке, нажми «Копировать» или «Вырезать», затем «Вставить». Сравни результат!</p><div class="demo"><div class="cm-demo"><div class="fold" id="cm-a"><h5>📁 temp_update</h5></div><div class="fold" id="cm-b"><h5>📁 Images</h5></div></div><div class="cm-ctrl"><button class="btn sm" data-a="copy">📄 Копировать (Ctrl+C)</button><button class="btn sm" data-a="cut">✂️ Вырезать (Ctrl+X)</button><button class="btn sm pri" data-a="paste">📋 Вставить в Images (Ctrl+V)</button><button class="btn sm" data-a="undo">↶ Отменить (Ctrl+Z)</button><button class="btn sm" data-a="reset">Сначала</button></div><div class="clip" id="cm-clip">Буфер обмена пуст</div></div>`, mount: el => {
        const init = () => ({ a: ['asteroid.png', 'nebula_bg.jpg', 'laser.wav'], b: [], sel: null, clip: null, hist: [] });
        let st = init();
        const draw = () => {
          $('#cm-a', el).innerHTML = '<h5>📁 temp_update</h5>' + st.a.map(f => `<span class="chip ${st.sel === f ? 'selc' : ''} ${st.clip && st.clip.mode === 'cut' && st.clip.f === f ? 'ghost' : ''}" data-f="${f}">${f}</span>`).join('');
          $('#cm-b', el).innerHTML = '<h5>📁 Images</h5>' + st.b.map(f => `<span class="chip">${f}</span>`).join('');
          $('#cm-clip', el).textContent = st.clip ? `В буфере: ${st.clip.f} (${st.clip.mode === 'cut' ? 'вырезан — исчезнет после вставки' : 'скопирован'})` : 'Буфер обмена пуст';
          $$('#cm-a .chip', el).forEach(c => c.onclick = () => { st.sel = c.dataset.f; draw(); });
        };
        $$('[data-a]', el).forEach(bt => bt.onclick = () => {
          const a = bt.dataset.a;
          if (a === 'reset') st = init();
          if ((a === 'copy' || a === 'cut') && st.sel) st.clip = { f: st.sel, mode: a };
          if (a === 'paste' && st.clip) { st.hist.push(JSON.stringify({ a: st.a, b: st.b })); let nm = st.clip.f; if (st.b.includes(nm)) nm = nm.replace('.', ' - копия.'); st.b.push(nm); if (st.clip.mode === 'cut') { st.a = st.a.filter(x => x !== st.clip.f); st.clip = null; st.sel = null; } }
          if (a === 'undo' && st.hist.length) { const p = JSON.parse(st.hist.pop()); st.a = p.a; st.b = p.b; }
          draw();
        });
        draw();
      } },
      { h: 'Полезные приёмы', html: `<ul><li><b>Выделить несколько:</b> <kbd>Ctrl</kbd>+щелчок по каждому файлу; <kbd>Shift</kbd>+щелчок — диапазон; или обведи файлы рамкой мышью. <kbd>Ctrl</kbd>+<kbd>A</kbd> — всё сразу.</li><li><b>Перетаскивание мышью:</b> на тот же диск — <b>перемещает</b>, на другой диск — <b>копирует</b>! Удерживай <kbd>Shift</kbd>, чтобы переместить, или <kbd>Ctrl</kbd>, чтобы скопировать.</li><li><b>Переименование:</b> <kbd>F2</kbd>. В имени нельзя использовать знаки <code>\\ / : * ? " &lt; &gt; |</code>.</li><li><b>Ошибся?</b> <kbd>Ctrl</kbd>+<kbd>Z</kbd> отменяет последнее действие в Проводнике.</li></ul><div class="box">🕵️ <b>Практика:</b> разложи файлы проекта по папкам, как требует манифест.</div>` }
    ]
  },
  hidden: {
    title: 'Скрытые и системные файлы', em: '👻', pages: [
      { h: 'Невидимые файлы', html: `<p>У каждого файла и папки есть <b>атрибуты</b> — особые пометки. Одна из них — <b>«Скрытый»</b>. Скрытый файл существует, занимает место, но Проводник его не показывает.</p><p><b>Зачем?</b></p><ul><li>Чтобы пользователь случайно не удалил важные данные. Например, папка <code>AppData</code> хранит настройки всех программ.</li><li>Чтобы не мешать: служебные файлы вроде <code>desktop.ini</code> не нужны человеку.</li></ul><div class="box">⚠️ Скрытый — <b>не значит защищённый</b>. Любой может включить показ скрытых файлов. Для настоящей защиты используют пароли и шифрование.</div>` },
      { h: 'Как их увидеть', html: `<p>Два способа:</p><ol><li>Проводник → <b>Просмотреть → Показать → Скрытые элементы</b>.</li><li>Проводник → <b>⋯ → Параметры</b> → вкладка <b>«Вид»</b> → «Показывать скрытые файлы, папки и диски».</li></ol><p>Скрытые элементы выглядят <span style="opacity:.5">полупрозрачными</span>.</p><p>Там же есть флажок <b>«Скрывать защищённые системные файлы»</b>. Это файлы, без которых Windows не запустится (например, <code>pagefile.sys</code>). Их лучше не показывать и <b>никогда</b> не трогать без понимания.</p><div class="box">🕵️ <b>Практика:</b> открой «Параметры папок» и найди тайник Макса.</div>` }
    ]
  },
  archives: {
    title: 'Архивы и сжатие данных', em: '📦', pages: [
      { h: 'Что такое архив', html: `<p><b>Архив</b> — один файл, внутри которого упаковано много файлов и папок, как вещи в чемодане. Обычно они ещё и <b>сжаты</b> — занимают меньше места.</p><table><tr><th></th><th>Папка</th><th>Архив (.zip .rar .7z)</th></tr><tr><td>Что это</td><td>контейнер в файловой системе</td><td>один файл</td></tr><tr><td>Размер</td><td>как сумма файлов</td><td>обычно меньше</td></tr><tr><td>Изменить файл внутри</td><td>сразу</td><td>сначала <b>извлечь</b></td></tr><tr><td>Отправить по почте</td><td>нельзя целиком</td><td>легко</td></tr></table><p><b>Зачем архивы:</b> передавать много файлов одним, экономить место, делать <b>резервные копии</b>.</p>` },
      { h: 'Как работает сжатие', html: `<p>Архиватор ищет <b>повторы</b> и записывает их короче. Пример: <code>ААААААББББ</code> → <code>6А4Б</code>. Сжатие в архивах <b>без потерь</b>: после распаковки всё возвращается байт в байт.</p><div class="demo"><div class="demo-h">Попробуй</div><input class="inp" id="la-in" value="ЗЗЗЗЗЗВЁЁЁЁЁЗДДДДДДА"><div class="pathout" id="la-out"></div></div><p>А вот <b>JPG, MP3, MP4</b> уже сжаты при создании (причём <b>с потерями</b> — часть деталей выброшена навсегда). Повторов в них почти не осталось, поэтому архиватор их почти не уменьшает.</p>`, mount: el => { const upd = () => { const s = $('#la-in', el).value; const r = rle(s); const enc = r.map(([c, n]) => (n > 1 ? n : '') + c).join(''); $('#la-out', el).innerHTML = `${esc(enc)}<br><span style="color:#93c5fd">${s.length} → ${enc.length} символов</span>`; }; $('#la-in', el).oninput = upd; upd(); } },
      { h: 'Резервные копии', html: `<ul><li><b>Бэкап</b> (backup) — копия важных данных на случай беды.</li><li>Хорошая привычка — давать архивам имена с датой: <code>project_2026-11-26.zip</code>. Так легко понять, какая копия новее.</li><li><b>Перед восстановлением сравни версии:</b> дату (до или после сбоя?), размер (не подозрительно ли маленький?) и содержимое (всё ли на месте?).</li><li>Храни копии в разных местах: на другом диске, в облаке.</li></ul><div class="box">🕵️ <b>Практика:</b> сравни три архива Макса и найди правильный.</div>` }
    ]
  },
  recycle: {
    title: 'Корзина и журналы событий', em: '🗑️', pages: [
      { h: 'Корзина — не мусоропровод', html: `<p>Когда ты нажимаешь <kbd>Delete</kbd>, файл не исчезает, а перемещается в <b>Корзину</b>. Там Windows помнит:</p><ul><li><b>исходное расположение</b> — откуда файл удалён;</li><li><b>дату удаления</b>.</li></ul><p>Кнопка <b>«Восстановить»</b> возвращает файл точно на прежнее место. А вот <kbd>Shift</kbd>+<kbd>Delete</kbd> или «Очистить корзину» удаляют <b>навсегда</b>.</p><div class="box">🕵️ Детективы обожают корзины: люди и программы часто «удаляют» улики, забывая, что их можно вернуть.</div>` },
      { h: 'Журналы событий (.log)', html: `<p>Многие программы ведут <b>журнал</b>: записывают каждое своё действие со временем.</p><div class="bytes">[2026-11-27 02:03:12] ОШИБКА: путь назначения не найден</div><p style="margin-top:8px">Формат времени <code>ГГГГ-ММ-ДД ЧЧ:ММ:СС</code> удобен тем, что события легко упорядочить. Сравнивая время в журналах с <b>датами изменения</b> файлов, можно восстановить точную хронологию происшествия.</p>` }
    ]
  },
  search: {
    title: 'Поиск файлов', em: '🔍', pages: [
      { h: 'Поиск в Проводнике', html: `<p>Поле <b>«Поиск»</b> справа вверху ищет в <b>текущей папке и во всех её подпапках</b>. Поэтому, чтобы искать по всему диску, сначала открой сам диск.</p><table><tr><th>Запрос</th><th>Что найдёт</th></tr><tr><td><code>settings</code></td><td>все файлы, в имени которых есть «settings»</td></tr><tr><td><code>*.log</code></td><td>все файлы с расширением .log</td></tr><tr><td><code>level?.json</code></td><td>level1.json, level2.json… (<code>?</code> — один любой символ)</td></tr></table><p>Звёздочка <code>*</code> означает «любые символы». Результаты можно сортировать, открывать, копировать — как обычные файлы.</p><div class="box">🕵️ <b>Практика:</b> найди все журналы <code>*.log</code> на диске C:.</div>` }
    ]
  }
};
const Lessons = {
  open(id, onDone) {
    const L = LESSONS[id]; if (!L) { onDone && onDone(); return; }
    let page = 0;
    const firstTime = !S.lessonsSeen[id];
    const win = WM.open({
      app: 'lesson', title: `NEXUS Academy — ${L.title}`, icon: ICON.teacher, w: 760, h: 600, minW: 520,
      body: (b, w) => {
        const render = () => {
          const pg = L.pages[page];
          b.innerHTML = `<div class="ls-win"><div class="ls-top"><small>Учебный модуль · ${L.em}</small><h2>${esc(L.title)}</h2><div class="ls-dots">${L.pages.map((_, i) => `<i class="${i <= page ? 'on' : ''}"></i>`).join('')}</div></div>
            <div class="ls-body"><h3>${esc(pg.h)}</h3>${pg.html}</div>
            <div class="ls-foot"><button class="btn prev" ${page ? '' : 'disabled'}>← Назад</button><span style="font-size:12px;color:#666">${page + 1} / ${L.pages.length}</span><button class="btn pri next">${page < L.pages.length - 1 ? 'Далее →' : 'К практике ✓'}</button></div></div>`;
          if (pg.mount) try { pg.mount(b); } catch (e) { console.error(e); }
          $('.prev', b).onclick = () => { page--; render(); };
          $('.next', b).onclick = () => { if (page < L.pages.length - 1) { page++; render(); } else finish(); };
        };
        w.onKey = e => { if (e.key === 'ArrowRight' && page < L.pages.length - 1) { page++; render(); return true; } if (e.key === 'ArrowLeft' && page) { page--; render(); return true; } return false; };
        render();
      },
      onClose: () => finish(true)
    });
    let done = false;
    const finish = (fromClose) => {
      if (done) return; done = true;
      if (!S.lessonsSeen[id]) { S.lessonsSeen[id] = Date.now(); if (firstTime) Quest.addXP(10, 'Учебный модуль: ' + L.title); }
      if (!fromClose) win.close(true);
      Store.save(); onDone && onDone();
    };
    return win;
  }
};
