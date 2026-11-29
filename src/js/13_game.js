/* ============ ФИНАЛ: МАНИФЕСТ, ЗАПУСК ORION, ИТОГИ ============ */
const MANIFEST = [
  ['Build\\ORION.exe', ['orion_exe']],
  ['Build\\orion_core.dll', ['core_v10']],
  ['Assets\\Images\\hero_ship.png', ['img_ship']],
  ['Assets\\Images\\asteroid.png', ['img_asteroid']],
  ['Assets\\Images\\nebula_bg.jpg', ['img_nebula']],
  ['Assets\\Images\\explosion.gif', ['img_explosion']],
  ['Assets\\Images\\logo.png', ['img_logo']],
  ['Assets\\Audio\\laser.wav', ['snd_laser']],
  ['Assets\\Audio\\engine_loop.wav', ['snd_engine']],
  ['Assets\\Audio\\main_theme.mp3', ['snd_theme']],
  ['Config\\game_settings.json', ['settings_good']],
  ['Config\\keybinds.json', ['keybinds', 'keybinds_bk']],
  ['Levels\\level1.json', ['lvl1']],
  ['Levels\\level2.json', ['lvl2']],
  ['Levels\\level3.json', ['lvl3']],
  ['Docs\\design_doc.docx', ['design_doc']],
  ['Docs\\story.docx', ['story']],
  ['Docs\\asset_list.txt', ['asset_list']]
];
const WRONG_WHY = {
  core_v08: 'это старая версия 0.8 — нужна 1.0 из архива от 26.11',
  settings_bad: 'файл повреждён (обрыв записи при обновлении) — нужна рабочая версия из архива',
  settings_old: 'это старые настройки версии 0.8',
  theme_dup: 'это дубликат, а не оригинал'
};

const Game = {
  manifest() {
    const base = P(PATHS.ORION);
    const items = MANIFEST.map(([rel, tags]) => {
      const n = base ? P(OR(rel)) : null;
      if (!n) {
        const dir = rel.split('\\').slice(0, -1).join('\\');
        const fname = rel.split('\\').pop();
        const near = base && P(OR(dir)) ? kids(OR(dir)).find(c => tags.includes(c.tag)) : null;
        return { label: rel, ok: false, why: near ? `файл есть, но называется «${near.name}»` : (dir && base && !P(OR(dir)) ? `нет папки ${dir}` : 'файл не найден'), fname };
      }
      if (n.type !== 'file') return { label: rel, ok: false, why: 'это папка, а нужен файл' };
      if (!tags.includes(n.tag)) return { label: rel, ok: false, why: WRONG_WHY[n.tag] || 'содержимое файла не подходит (неправильный файл)' };
      return { label: rel, ok: true };
    });
    const extra = [];
    if (base) VFS.walk(base.id, x => { if (x.type === 'file' && (/\.tmp$/i.test(x.name) || x.tag === 'theme_dup')) extra.push(x); });
    items.push({ label: 'Нет временных файлов и дубликатов', ok: !extra.length, why: extra.length ? 'лишнее: ' + extra.map(x => VFS.path(x.id).slice(PATHS.ORION.length + 1)).join(', ') : '' });
    return { ok: !!base && items.every(i => i.ok), items };
  },
  solveManifest() {
    ['c3_dirs', 'c3_img', 'c3_aud', 'c3_rename', 'c3_config', 'c3_docs', 'c5_dll'].forEach(id => { const t = TASKS.find(x => x.id === id); try { t.solve(); } catch (e) { console.error(e); } });
    SV.extract('bk1126', ['Levels'], PATHS.ORION);
    SV.extract('bk1126', ['Config', 'game_settings.json'], OR('Config'));
    if (!tagIn(OR('Config'), 'keybinds') && !tagIn(OR('Config'), 'keybinds_bk')) SV.extract('bk1126', ['Config', 'keybinds.json'], OR('Config'));
    const base = P(PATHS.ORION); const junk = [];
    VFS.walk(base.id, x => { if (x.type === 'file' && (/\.tmp$/i.test(x.name) || x.tag === 'theme_dup')) junk.push(x.id); });
    junk.forEach(id => VFS.trash(id));
    VFS.changed();
  },
  async checkBuildConsole(out, pause) {
    S.flags.misc.checkRun = true;
    await out('ORION Build Checker v1.0 — сверка с Docs\\asset_list.txt', 'y', 200);
    await out('');
    const m = this.manifest();
    if (!P(PATHS.ORION)) { await out('ОШИБКА: папка проекта не найдена: ' + PATHS.ORION, 'bad'); return pause(); }
    for (const it of m.items) await out(it.ok ? `[OK]  ${it.label}` : `[НЕТ] ${it.label} — ${it.why}`, it.ok ? 'ok' : 'bad', 90);
    await out('');
    const okN = m.items.filter(i => i.ok).length;
    if (m.ok) { await out(`Итог: ${okN} из ${m.items.length}. ПРОЕКТ СООТВЕТСТВУЕТ МАНИФЕСТУ!`, 'ok', 100); await out('Можно делать резервную копию и запускать игру.', 'ok'); }
    else await out(`Итог: ${okN} из ${m.items.length}. Исправьте строки с пометкой [НЕТ] и запустите проверку снова.`, 'y');
    Quest.recheck();
    return pause();
  },
  backupEntries() {
    return ['Build', 'Levels', 'Config'].map(d => P(OR(d))).filter(Boolean).map(n => VFS.exportTree(n.id));
  },
  makeBackup() {
    const dir = Arch.mkdirp(PATHS.BACKUP); if (!dir || dir.denied) return null;
    const name = `ORION_backup_${todayISO()}.zip`;
    const entries = this.backupEntries();
    const size = entries.reduce((s, e) => s + VFS.packedSize(e), 0) + 98;
    return Undo.group('Резервная копия', () => {
      const ex = VFS.childByName(dir.id, name); if (ex) VFS.purge(ex.id);
      if (!dir.hidden) VFS.setAttr(dir.id, 'hidden', true);
      return VFS.create(dir.id, { name, type: 'file', fmt: 'zip', size, content: { entries }, meta: { userMade: true, script: true }, user: true });
    });
  },
  async backupScript(out) {
    await out('Ежевечерний бэкап проекта ORION (Макс)', 'c', 200);
    if (!P(OR('Levels'))) {
      await out('ОШИБКА: папка Levels не найдена. Бэкап отменён,', 'bad');
      await out('чтобы не испортить старые копии!', 'bad');
      await out('');
      await out('💡 Скрипт Макса проверяет проект перед архивированием. Сначала восстанови папку Levels.', 'y');
      return;
    }
    await out('Архивирую Build, Levels, Config...', '', 400);
    const n = this.makeBackup();
    if (!n) { await out('ОШИБКА: не удалось создать архив.', 'bad'); return; }
    await out(`nexarc: создан ${PATHS.BACKUP}\\${n.name} (${fmtSize(n.size)})`, 'ok', 300);
    await out('attrib +h "D:\\Backup_ORION"', 'c', 150);
    await out('Готово!', 'ok');
    Quest.event('compress', { node: n });
  },
  backupOk() {
    const dir = P(PATHS.BACKUP);
    const today = todayISO();
    const need = [['core_v10', 'orion_core.dll 1.0'], ['lvl3', 'Levels\\level3.json'], ['settings_good', 'рабочий game_settings.json']];
    const fresh = VFS.all().filter(n => n.type === 'file' && ARCH_FMTS.has(n.fmt) && n.meta && n.meta.userMade && VFS.attached(n) && !VFS.inBin(n));
    const inDir = dir ? fresh.filter(n => n.parent === dir.id) : [];
    const good = inDir.find(n => n.name.toLowerCase() === `orion_backup_${today}.zip` && n.fmt === 'zip');
    if (good) {
      const miss = need.filter(([tg]) => !VFS.entryHasTag(good.content.entries, tg));
      if (!miss.length) return { ok: true, msg: 'Архив на месте!' };
      return { ok: false, msg: `Архив ${esc(good.name)} найден, но в нём нет: ${miss.map(x => x[1]).join(', ')}. Сначала полностью восстанови проект, потом сделай копию заново.` };
    }
    if (inDir.length) return { ok: false, msg: `В Backup_ORION есть твой архив «${esc(inDir[0].name)}», но имя должно быть <b>ORION_backup_${today}.zip</b> (переименуй: F2).` };
    const elsewhere = fresh.find(n => need.some(([tg]) => VFS.entryHasTag(n.content.entries, tg)));
    if (elsewhere) return { ok: false, msg: `Архив «${esc(elsewhere.name)}» лежит в <code>${esc(VFS.path(elsewhere.parent))}</code>. Перемести его в D:\\Backup_ORION и переименуй в ORION_backup_${today}.zip.` };
    return { ok: false, msg: 'Свежей резервной копии пока нет.' };
  },

  /* ---------- запуск игры ---------- */
  launchOrion(n) {
    const dll = VFS.children(n.parent).find(c => c.name.toLowerCase() === 'orion_core.dll');
    const fail = () => { S.flags.misc.orionFail = true; Store.save(); Quest.recheck(); };
    if (!dll) {
      fail(); Snd.error();
      return Dialog.show({ title: 'ORION.exe — системная ошибка', icon: 'error', w: 520, text: 'Не удаётся продолжить выполнение кода, поскольку система не обнаружила orion_core.dll. Для устранения этой проблемы попробуйте переустановить программу.', note: '🕵️ <b>DLL</b> — библиотека с кодом, которым пользуется программа. ORION.exe ищет orion_core.dll в своей папке и без неё не может работать.' });
    }
    if (dll.fmt !== 'dll') { fail(); Snd.error(); return Dialog.error('orion_core.dll не предназначен для выполнения в Windows или содержит ошибку.\nКод ошибки: 0xc000012f', { title: 'ORION.exe — неверный образ', note: 'Внутри файла не библиотека. Имя правильное, а содержимое — нет!' }); }
    if (dll.tag === 'core_v08') { fail(); Snd.error(); return Dialog.show({ title: 'ORION.exe — точка входа не найдена', icon: 'error', w: 540, text: 'Точка входа в процедуру orion_render_v10 не найдена в библиотеке DLL D:\\NexusGames\\Projects\\ORION\\Build\\orion_core.dll.', note: 'Игра версии 1.0 не работает со старым движком 0.8. Нужен orion_core.dll из более нового архива.' }); }
    if (VFS.path(n.parent).toLowerCase() !== OR('Build').toLowerCase()) { fail(); return Dialog.error('Не найдены ресурсы игры (..\\Assets, ..\\Levels).\nORION.exe должен запускаться из папки проекта ORION\\Build.', { title: 'ORION' }); }
    const m = this.manifest();
    if (!m.ok) {
      fail(); Snd.error();
      const bad = m.items.filter(i => !i.ok);
      return Dialog.show({ title: 'ORION — ошибка загрузки', icon: 'error', w: 560, head: 'Не удалось загрузить ресурсы игры',
        html: `<ul style="margin:6px 0 0 18px;font-size:12.5px;line-height:1.6">${bad.slice(0, 6).map(i => `<li><code>${esc(i.label)}</code> — ${esc(i.why)}</li>`).join('')}${bad.length > 6 ? `<li>…и ещё ${bad.length - 6}</li>` : ''}</ul>`,
        note: 'Сверься с манифестом Docs\\asset_list.txt. Полную проверку делает check_build.bat.' });
    }
    S.flags.misc.orionLaunched = true; Store.save(); Quest.recheck();
    Apps.orion.launch();
  },

  finale(score) {
    S.orionScore = Math.max(S.orionScore || 0, score || 0);
    if (Quest.cur()) { Store.save(); Apps.detective.launch(); return; }
    const first = !S.finished;
    S.finished = true; if (first) S.finishedAt = Date.now();
    Quest.checkAch(); Store.saveNow();
    Quest.renderWidget(); Bus.emit('quest');
    if (first) setTimeout(() => Mail.deliver('final_max'), 1500);
    this.showFinal();
  },
  showFinal() {
    const old = $('.final'); if (old) old.remove();
    const hints = Object.values(S.hints).reduce((s, v) => s + v, 0);
    const done = Object.keys(S.progress.done).length;
    const el = h(`<div class="final"><div class="in">
      <div style="letter-spacing:.4em;color:#4cc2ff;font-size:13px;font-weight:700">NEXUS GAMES · ДЕЛО №0427</div>
      <h1>ПРОЕКТ ORION СПАСЁН</h1><div class="stamp">ДЕЛО ЗАКРЫТО</div>
      <p style="opacity:.85">Агент <b>${esc(S.player.name)}</b> · звание «${esc(Quest.rank().name)}» · уровень «${esc(Quest.diff().name)}»</p>
      <div class="grid"><div><b>${S.xp}</b><small>опыт (XP)</small></div><div><b>${done}/${TASKS.length}</b><small>заданий</small></div><div><b>${S.clues.length}/${Object.keys(CLUES).length}</b><small>улик</small></div><div><b>${fmtDur(S.playMs).replace(/ \d+ с$/, '')}</b><small>время</small></div>
      <div><b>${hints}</b><small>подсказок</small></div><div><b>${S.errors.length}</b><small>ошибок исправлено</small></div><div><b>${Object.keys(S.ach).length}/${ACHIEVEMENTS.length}</b><small>достижений</small></div><div><b>${Object.keys(S.secrets).length}/${SECRETS.length}</b><small>секретов</small></div></div>
      <div class="story"><b>Что произошло на самом деле.</b> Вечером 26.11 Максим сделал резервную копию проекта и заметил, что новый NexusUpdater 2.3 ведёт себя странно. В 23:10 апдейтер на его компьютере обновился, и в настройках исказился путь: <code>Project</code> вместо <code>Projects</code>. Ночью в 02:00 программа не нашла папку проекта, свалила ресурсы во временную папку, удалила движок и уровни, а журнал ошибки отправила в Корзину. Вы нашли улики, восстановили проект из правильного бэкапа и сделали новую резервную копию.${S.orionScore ? ` Рекорд в ORION: <b>${S.orionScore}</b> очков.` : ''}</div>
      <div class="story"><b>Чему вы научились:</b> файлы и папки, диски и пути, размеры (Б, КБ, МБ, ГБ), расширения и сопоставление программ, копирование, перемещение, переименование и удаление, Корзина, горячие клавиши, поиск, скрытые и системные файлы, архивы и сжатие, резервное копирование, расчёт объёма и скорости, двоичная и шестнадцатеричная запись, работа в командной строке.</div>
      <div class="achl">${ACHIEVEMENTS.filter(a => S.ach[a.id]).map(a => `<span>${a.em} ${esc(a.t)}</span>`).join('')}</div>
      <button class="btn pri back" style="height:38px;padding:0 22px">Вернуться на рабочий стол</button> <button class="btn again" style="height:38px;padding:0 22px">Начать заново</button>
      </div></div>`);
    if (S.finished && !Quest.cur()) $('.grid', el).before(CmdCourse.bonusCard(() => el.remove()));
    $('#os').appendChild(el);
    Snd.startup();
    $('.back', el).onclick = () => el.remove();
    $('.again', el).onclick = () => this.confirmRestart();
  },
  async confirmRestart() {
    const ok = await Dialog.confirm('Начать расследование заново? Весь прогресс, опыт и изменения в файлах будут удалены.', { title: 'Перезапуск', yes: 'Начать заново', no: 'Отмена' });
    if (!ok) return;
    this.hardReset();
  },
  hardReset() { S = null; Store.clear(); location.reload(); },
  bsod() {
    Quest.secretEvent('bsod');
    const el = h(`<div class="bsod"><div class="sad">:(</div><div>На вашем ПК возникла проблема, и его необходимо перезагрузить. Мы лишь собираем некоторые сведения об ошибке, а затем будет автоматически выполнена перезагрузка.</div><div style="margin-top:24px"><span class="pc">0</span>% завершено</div><div style="margin-top:40px;font-size:14px;opacity:.85">Код остановки: STUDENT_TOUCHED_SYSTEM32<br><br>Шутка! 😄 Это пасхалка. Настоящая Windows не упадёт от одной попытки, но удаление системных файлов действительно может привести к синему экрану.</div></div>`);
    document.body.appendChild(el);
    let p = 0; const iv = setInterval(() => { p = Math.min(100, p + 7 + Math.floor(Math.random() * 9)); $('.pc', el).textContent = p; if (p >= 100) { clearInterval(iv); setTimeout(() => { el.remove(); Snd.startup(); }, 900); } }, 380);
  }
};

/* ============ ИГРА ORION ============ */
const artImg = (art, w, h) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(artSVG(art, w, h).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"').replace('xmlns="http://www.w3.org/2000/svg" xmlns="http://www.w3.org/2000/svg"', 'xmlns="http://www.w3.org/2000/svg"')); return i; };
registerApp('orion', {
  name: 'ORION', icon: ICON.orion, start: false,
  launch() {
    return WM.open({
      app: 'orion', single: 'orion', title: 'ORION v1.0 — NEXUS GAMES', icon: ICON.orion, w: 960, h: 640, minW: 640, minH: 440,
      body: (b, w) => {
        b.innerHTML = `<div class="orion"><canvas></canvas><div class="ov"><div><h1>ORION</h1><p>Проект восстановлен — все ресурсы на месте!<br><b>← →</b> или <b>A D</b> — полёт, <b>Пробел</b> — огонь, <b>Esc</b> — пауза.<br>Три уровня из папки Levels. В конце — босс «Пожиратель звёзд».</p><button class="btn pri st" style="height:40px;padding:0 30px;font-size:15px">▶ Начать миссию</button></div></div></div>`;
        const cv = $('canvas', b), cx = cv.getContext('2d'), ov = $('.ov', b);
        const img = { bg: artImg('nebula', 960, 540) };
        const FONT = '"Segoe UI", system-ui, -apple-system, Arial, sans-serif';
        const rock = r => { const n = 9 + (Math.random() * 4 | 0); return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, d = r * (.75 + Math.random() * .3); return [Math.cos(a) * d, Math.sin(a) * d]; }); };
        const drawRock = a => {
          cx.save(); cx.translate(a.x, a.y); cx.rotate(a.rot);
          const g = cx.createRadialGradient(-a.r * .3, -a.r * .3, a.r * .1, 0, 0, a.r); g.addColorStop(0, '#b8aa98'); g.addColorStop(1, '#4d4339');
          cx.fillStyle = g; cx.strokeStyle = '#2b241e'; cx.lineWidth = 2; cx.beginPath(); a.pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.closePath(); cx.fill(); cx.stroke();
          cx.fillStyle = 'rgba(40,32,25,.45)'; [[.3, -.2, .22], [-.35, .25, .16], [.1, .4, .12]].forEach(([x, y, s]) => { cx.beginPath(); cx.arc(x * a.r, y * a.r, s * a.r, 0, 7); cx.fill(); });
          cx.restore();
        };
        const drawShip = (x, y) => {
          cx.save(); cx.translate(x, y);
          const fl = 10 + Math.random() * 8; const g = cx.createLinearGradient(0, 18, 0, 18 + fl); g.addColorStop(0, '#ffd166'); g.addColorStop(1, 'rgba(255,80,0,0)');
          cx.fillStyle = g; cx.beginPath(); cx.moveTo(-7, 16); cx.lineTo(0, 18 + fl * 1.6); cx.lineTo(7, 16); cx.fill();
          cx.fillStyle = '#1f4fa8'; cx.beginPath(); cx.moveTo(0, -28); cx.lineTo(-26, 18); cx.lineTo(-8, 12); cx.lineTo(0, 18); cx.lineTo(8, 12); cx.lineTo(26, 18); cx.closePath(); cx.fill();
          cx.fillStyle = '#4cc2ff'; cx.beginPath(); cx.moveTo(0, -28); cx.lineTo(-9, 8); cx.lineTo(9, 8); cx.closePath(); cx.fill();
          cx.fillStyle = '#e6f7ff'; cx.beginPath(); cx.ellipse(0, -6, 3.5, 7, 0, 0, 7); cx.fill();
          cx.restore();
        };
        const LV = [1, 2, 3].map(k => { const n = P(OR('Levels', `level${k}.json`)); try { return JSON.parse(n.content); } catch (e) { return { level: k, name: 'Уровень ' + k, asteroids: 20 + k * 10, speed: 1 + k * .4 }; } });
        LV.forEach(l => { l.goal = Math.max(8, Math.ceil((l.asteroids || 25) * .6)); });
        let W = 0, H = 0, st = null, keys = {}, raf = 0, last = 0, running = false, paused = false;
        const fit = () => { const r = cv.getBoundingClientRect(); W = cv.width = Math.max(320, r.width | 0); H = cv.height = Math.max(240, r.height | 0); };
        const reset = () => { st = { x: W / 2, lives: 3, score: 0, lvl: 0, killed: 0, ast: [], shots: [], bshots: [], parts: [], cd: 0, spawn: 0, boss: null, inv: 0, banner: 3, won: false, over: false, stars: Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 2 + .3 })) }; };
        const boom = (x, y, c, n = 14) => { for (let i = 0; i < n; i++) st.parts.push({ x, y, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6, l: 40 + Math.random() * 20, c }); };
        const end = (won) => {
          running = false; st.over = true;
          if (won) Snd.ach(); else Snd.bad();
          S.orionScore = Math.max(S.orionScore || 0, st.score); Quest.checkAch(); Store.save();
          ov.style.display = 'grid';
          ov.innerHTML = `<div><h1>${won ? 'ПОБЕДА' : 'КОРАБЛЬ ПОТЕРЯН'}</h1><p>${won ? 'Пожиратель звёзд повержен, звезда спасена!' : 'Не беда — презентацию это не испортит.'}<br>Счёт: <b>${st.score}</b> · рекорд: <b>${S.orionScore}</b></p>
            <button class="btn again" style="height:38px;padding:0 20px">↻ Ещё раз</button> <button class="btn pri fin" style="height:38px;padding:0 22px">${Quest.cur() ? 'Продолжить расследование →' : 'Итоги расследования'}</button></div>`;
          $('.again', ov).onclick = start;
          $('.fin', ov).onclick = () => { w.close(); Game.finale(st.score); };
        };
        const start = () => { fit(); reset(); ov.style.display = 'none'; running = true; paused = false; last = performance.now(); Snd.tone(392, .5, 'triangle', .05); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
        const loop = (now) => {
          if (!running) return;
          raf = requestAnimationFrame(loop);
          const dt = Math.min(2.5, (now - last) / 16.67); last = now;
          if (paused || WM.activeId !== w.id) { draw(true); return; }
          step(dt); draw();
        };
        const step = (dt) => {
          const L = LV[st.lvl] || LV[2], sp = (L.speed || 1.5);
          if (keys.left) st.x -= 7 * dt; if (keys.right) st.x += 7 * dt;
          st.x = clamp(st.x, 30, W - 30);
          st.cd -= dt; if (keys.fire && st.cd <= 0) { st.shots.push({ x: st.x, y: H - 70 }); st.cd = 9; Snd.tone(1400, .08, 'square', .02, 0, 500); }
          st.banner -= dt / 60; st.inv -= dt;
          st.stars.forEach(s => { s.y += s.s * dt * 1.2; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
          const target = L.goal;
          if (!st.boss) {
            st.spawn -= dt;
            if (st.spawn <= 0 && st.killed < target) { const r = 18 + Math.random() * 26; st.ast.push({ x: r + Math.random() * (W - 2 * r), y: -r, r, pts: rock(r), vy: (1.2 + Math.random() * 1.4) * sp, vx: (Math.random() - .5) * 1.2, rot: Math.random() * 6, hp: r > 34 ? 2 : 1 }); st.spawn = Math.max(14, 46 - st.lvl * 12) / sp; }
            if (st.killed >= target && !st.ast.length) {
              if (st.lvl < 2) { st.lvl++; st.killed = 0; st.banner = 3; Snd.ok(); }
              else { st.boss = { x: W / 2, y: -80, hp: 60, max: 60, t: 0 }; st.banner = 3; Snd.tone(110, 1.2, 'sawtooth', .05, 0, 55); }
            }
          } else {
            const bo = st.boss; bo.t += dt; bo.y = Math.min(110, bo.y + 1.2 * dt); bo.x = W / 2 + Math.sin(bo.t / 50) * (W / 2 - 120);
            if (Math.floor(bo.t) % 38 === 0 && Math.floor(bo.t - dt) % 38 !== 0) for (let a = -2; a <= 2; a++) st.bshots.push({ x: bo.x, y: bo.y + 40, vx: a * 1.3, vy: 4 });
          }
          st.shots.forEach(s => s.y -= 11 * dt); st.shots = st.shots.filter(s => s.y > -20 && !s.dead);
          st.bshots.forEach(s => { s.x += s.vx * dt; s.y += s.vy * dt; }); st.bshots = st.bshots.filter(s => s.y < H + 20 && !s.dead);
          st.ast.forEach(a => { a.y += a.vy * dt; a.x += a.vx * dt; a.rot += .02 * dt; });
          st.ast.forEach(a => st.shots.forEach(s => { if (!s.dead && !a.dead && Math.hypot(a.x - s.x, a.y - s.y) < a.r) { s.dead = true; if (--a.hp <= 0) { a.dead = true; st.killed++; st.score += Math.round(a.r * 2); boom(a.x, a.y, '#ffb347'); Snd.tone(120, .25, 'sawtooth', .04, 0, 40); } else boom(s.x, s.y, '#ccc', 5); } }));
          if (st.boss) st.shots.forEach(s => { if (!s.dead && Math.abs(s.x - st.boss.x) < 90 && Math.abs(s.y - st.boss.y) < 50) { s.dead = true; st.boss.hp--; st.score += 10; boom(s.x, s.y, '#c084fc', 4); if (st.boss.hp <= 0) { boom(st.boss.x, st.boss.y, '#ff4d6d', 80); st.score += 1000; st.boss = null; st.won = true; setTimeout(() => end(true), 900); } } });
          const hit = (x, y, r) => Math.hypot(x - st.x, y - (H - 50)) < r + 22;
          if (st.inv <= 0) {
            const a = st.ast.find(a => !a.dead && hit(a.x, a.y, a.r)), s = st.bshots.find(s => hit(s.x, s.y, 4));
            if (a || s) { if (a) a.dead = true; if (s) s.dead = true; st.lives--; st.inv = 90; boom(st.x, H - 50, '#4cc2ff', 30); Snd.bad(); if (st.lives <= 0) end(false); }
          }
          st.ast.forEach(a => { if (!a.dead && a.y >= H + 60) { a.dead = true; st.killed++; } });
          st.ast = st.ast.filter(a => !a.dead);
          st.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; }); st.parts = st.parts.filter(p => p.l > 0);
        };
        const draw = (dim) => {
          cx.fillStyle = '#02030a'; cx.fillRect(0, 0, W, H);
          if (img.bg.complete) { cx.globalAlpha = .55; cx.drawImage(img.bg, 0, 0, W, H); cx.globalAlpha = 1; }
          cx.fillStyle = '#fff'; st.stars.forEach(s => { cx.globalAlpha = s.s / 2.3; cx.fillRect(s.x, s.y, s.s, s.s); }); cx.globalAlpha = 1;
          st.ast.forEach(drawRock);
          if (st.boss) { const bo = st.boss; cx.save(); cx.translate(bo.x, bo.y); const g = cx.createRadialGradient(0, 0, 10, 0, 0, 90); g.addColorStop(0, '#ff4d6d'); g.addColorStop(.5, '#6d1b7b'); g.addColorStop(1, 'rgba(20,0,40,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(0, 0, 90, 0, 7); cx.fill(); cx.fillStyle = '#ffd166'; cx.beginPath(); cx.arc(0, 0, 18 + Math.sin(bo.t / 6) * 4, 0, 7); cx.fill(); cx.restore();
            cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fillRect(W / 2 - 150, 14, 300, 8); cx.fillStyle = '#ff4d6d'; cx.fillRect(W / 2 - 150, 14, 300 * bo.hp / bo.max, 8); cx.fillStyle = '#fff'; cx.font = '12px ' + FONT; cx.textAlign = 'center'; cx.fillText('ПОЖИРАТЕЛЬ ЗВЁЗД', W / 2, 38); }
          cx.fillStyle = '#7df9ff'; st.shots.forEach(s => cx.fillRect(s.x - 2, s.y - 10, 4, 14));
          cx.fillStyle = '#ff6b9a'; st.bshots.forEach(s => { cx.beginPath(); cx.arc(s.x, s.y, 5, 0, 7); cx.fill(); });
          st.parts.forEach(p => { cx.globalAlpha = Math.max(0, p.l / 60); cx.fillStyle = p.c; cx.fillRect(p.x, p.y, 3, 3); }); cx.globalAlpha = 1;
          if (!st.over && (st.inv <= 0 || Math.floor(st.inv / 6) % 2)) drawShip(st.x, H - 50);
          cx.textAlign = 'left'; cx.fillStyle = '#fff'; cx.font = '600 14px ' + FONT;
          cx.fillText(`Счёт: ${st.score}`, 14, 24); cx.fillText('❤'.repeat(Math.max(0, st.lives)), 14, 46);
          const L = LV[st.lvl] || {}; cx.textAlign = 'right'; cx.fillText(st.boss ? 'БОСС' : `Уровень ${st.lvl + 1}: ${L.name || ''} · ${st.killed}/${L.goal || ''}`, W - 14, 24);
          if (running && st.banner > 0) { cx.textAlign = 'center'; cx.globalAlpha = Math.min(1, st.banner); cx.font = '700 34px ' + FONT; cx.fillText(st.boss || st.lvl === 2 && st.killed >= (L.goal || 0) ? 'ПОЖИРАТЕЛЬ ЗВЁЗД' : `УРОВЕНЬ ${st.lvl + 1}`, W / 2, H / 2 - 10); cx.font = '16px ' + FONT; cx.fillText(st.boss ? 'Финальная битва!' : (L.name || ''), W / 2, H / 2 + 20); cx.globalAlpha = 1; }
          if (dim && running) { cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(0, 0, W, H); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.font = '600 22px ' + FONT; cx.fillText(paused ? 'ПАУЗА — нажмите Esc' : 'ПАУЗА — щёлкните по окну игры', W / 2, H / 2); }
        };
        const map = e => ({ ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'fire', ArrowUp: 'fire' }[e.code]);
        const kd = e => { if (WM.activeId !== w.id) return; const k = map(e); if (k) { keys[k] = true; e.preventDefault(); } if (e.code === 'Escape' && running) { paused = !paused; e.preventDefault(); } };
        const ku = e => { const k = map(e); if (k) keys[k] = false; };
        window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
        w.onKey = () => true;
        w.cleanup.push(() => { running = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); });
        w.cleanup.push(Bus.on('winresize', x => { if (x === w) setTimeout(fit, 30); }));
        $('.st', b).onclick = start;
        setTimeout(() => { fit(); reset(); draw(); }, 50);
      }
    });
  }
});

/* ============ ПАНЕЛЬ ПРЕПОДАВАТЕЛЯ ============ */
const TEACHER_PIN = '4321';
const Teacher = {
  unlocked: false,
  async open() {
    if (!this.unlocked) {
      const r = await Dialog.show({ title: 'Панель преподавателя', icon: 'shield', head: 'Введите PIN-код преподавателя', input: { type: 'password', ph: 'PIN' }, note: 'PIN по умолчанию указан в инструкции к уроку.', buttons: [{ t: 'Войти', v: 'ok', pri: true }, { t: 'Отмена', v: null }], cancel: null });
      if (!r || r.v !== 'ok') return;
      if (String(r.value).trim() !== TEACHER_PIN) { Snd.error(); return Dialog.error('Неверный PIN-код.', { title: 'Панель преподавателя' }); }
      this.unlocked = true;
    }
    Apps.teacher.launch();
  },
  solveTask(t, bulk) {
    try { t.solve && t.solve(); } catch (e) { console.error('solve', t.id, e); }
    if (t.clue) Quest.addClue(t.clue, true);
    VFS.changed();
    Quest.complete(t, true, bulk);
  },
  jump(ci) {
    const first = TASKS.findIndex(t => t.ch === ci);
    if (first < S.progress.idx) {
      TASKS.slice(first).forEach(t => delete S.progress.done[t.id]);
      S.progress.idx = first;
    } else {
      while (S.progress.idx < first) this.solveTask(TASKS[S.progress.idx], true);
    }
    for (let c = 1; c <= ci; c++) if (CHAPTERS[c].mail) Mail.deliver(CHAPTERS[c].mail, true);
    Mail.deliver('anna_intro', true);
    S.progress.chShown[ci] = false;
    Store.saveNow();
    Bus.emit('quest'); Quest.renderWidget();
    Quest.showChapter(ci);
  },
  rewindTo(i) {
    TASKS.slice(i).forEach(t => delete S.progress.done[t.id]);
    S.progress.idx = i;
    if (TASKS[i].kind === 'timeline') delete S.progress.answers.timeline;
    Store.saveNow(); Bus.emit('quest'); Quest.activate(TASKS[i]);
  },
  report() {
    const L = [];
    L.push('ОТЧЁТ: DIGITAL DETECTIVE — дело об исчезнувшей игре');
    L.push(`Ученик: ${S.player.name} · уровень: ${Quest.diff().name} · дата: ${fmtDate(Date.now())}`);
    L.push(`Время в игре: ${fmtDur(S.playMs)} · XP: ${S.xp} · звание: ${Quest.rank().name}`);
    L.push('Практикум по CMD: ' + CmdCourse.status() + ' из ' + CMD_STEPS.length + ' упражнений');
    L.push(`Заданий: ${Object.keys(S.progress.done).length}/${TASKS.length} · подсказок: ${Object.values(S.hints).reduce((s, v) => s + v, 0)} · ошибок: ${S.errors.length}`);
    L.push(`Улик: ${S.clues.length}/${Object.keys(CLUES).length} · достижений: ${Object.keys(S.ach).length}/${ACHIEVEMENTS.length} · секретов: ${Object.keys(S.secrets).length}/${SECRETS.length}`);
    L.push('');
    CHAPTERS.forEach((c, ci) => {
      L.push(`ГЛАВА ${ci + 1}. ${c.title}`);
      Quest.chTasks(ci).forEach(t => { const d = S.progress.done[t.id]; const errs = S.errors.filter(e => e.task === t.id).length; L.push(`  [${d ? (d.auto ? 'A' : '✓') : ' '}] ${t.title}${S.hints[t.id] ? ` · подсказок: ${S.hints[t.id]}` : ''}${errs ? ` · ошибок: ${errs}` : ''}`); });
    });
    L.push(''); L.push('ОШИБКИ:'); S.errors.forEach(e => L.push(`  ${fmtDate(e.at)} — ${e.msg}`));
    return L.join('\n');
  }
};
registerApp('teacher', {
  name: 'Панель преподавателя', icon: ICON.teacher,
  launch() {
    if (!Teacher.unlocked) return Teacher.open();
    return WM.open({
      app: 'teacher', single: 'teacher', title: 'Панель преподавателя', icon: ICON.teacher, w: 1000, h: 680, minW: 720,
      body: (b, w) => {
        const open = {};
        const render = () => {
          const done = Object.keys(S.progress.done).length, cur = Quest.cur();
          const hints = Object.values(S.hints).reduce((s, v) => s + v, 0);
          b.innerHTML = `<div class="tp"><div class="tp-head"><div class="st"><b>${esc(S.player.name)}</b><small>ученик · ${esc(Quest.diff().name)}</small></div><div class="st"><b>${done}/${TASKS.length}</b><small>заданий</small></div><div class="st"><b>${cur ? 'Гл. ' + (cur.ch + 1) : 'финал'}</b><small>${cur ? esc(cur.title) : 'все задания выполнены'}</small></div><div class="st"><b>${S.xp}</b><small>XP · ${esc(Quest.rank().name)}</small></div><div class="st"><b>${hints}</b><small>подсказок</small></div><div class="st"><b>${S.errors.length}</b><small>ошибок</small></div><div class="st"><b>${fmtDur(S.playMs).replace(/ \d+ с$/, '')}</b><small>в игре</small></div></div>
            <div class="tp-body">
              <div class="sec"><h3>Управление</h3><div class="jump"><span style="font-size:12px;align-self:center">Перейти к главе:</span>${CHAPTERS.map((c, i) => `<button class="btn sm jp" data-c="${i}" title="${esc(c.title)}">${i + 1}. ${esc(c.title)}</button>`).join('')}</div>
                <div class="jump" style="margin-top:8px"><button class="btn sm pri solve" ${cur ? '' : 'disabled'}>✔ Засчитать текущее задание</button><button class="btn sm rep">⬇ Скачать отчёт (.txt)</button><button class="btn sm fin">🏁 Экран итогов</button>
                <label style="font-size:12px;display:flex;gap:6px;align-items:center">Сложность: <select class="inp df" style="height:26px">${Object.entries(DIFF).map(([k, d]) => `<option value="${k}" ${S.player.difficulty === k ? 'selected' : ''}>${d.name}</option>`).join('')}</select></label>
                <button class="btn sm reset" style="margin-left:auto;color:#c42b1c">⟲ Полный сброс</button></div>
                <p style="font-size:11.5px;color:#777;margin-top:8px">Переход к главе вперёд автоматически выполняет все предыдущие задания (включая файловые операции). Переход назад сбрасывает отметки, но не возвращает файлы. Секретное слово из пасхалки разработчиков: <b>КОМЕТА</b>.</p></div>
              <div class="sec"><h3>План занятия на 90 минут</h3><p>0–30 мин · расследование и восстановление ORION (главы 1–7).<br>30–55 мин · расчёты по паспорту стенда (глава 8).<br>55–70 мин · расшифровка пакета (глава 9).<br>70–90 мин · работа в CMD, проверка архива и разбор причины отказа (глава 10).</p><p>После сдачи досье предложите дополнительный практикум по CMD с экрана итогов. Ориентир — ещё 25–35 минут. По виртуальным файлам выполнено ${CmdCourse.status()} из ${CMD_STEPS.length} упражнений.</p></div>
              <div class="sec"><h3>Задания</h3><table><tr><th>#</th><th>Задание</th><th>Статус</th><th>Подсказки</th><th>Ошибки</th><th></th></tr>
              ${CHAPTERS.map((c, ci) => `<tr class="chrow"><td colspan="6">Глава ${ci + 1}. ${esc(c.title)}</td></tr>` + Quest.chTasks(ci).map(t => { const i = TASKS.indexOf(t), d = S.progress.done[t.id]; const errs = S.errors.filter(e => e.task === t.id).length; return `<tr><td>${i + 1}</td><td>${esc(t.title)}${open[t.id] ? `<div class="sol"><b>Решение:</b> ${esc(t.solution || '')}</div>` : ''}</td><td class="${d ? (d.auto ? 's-auto' : 's-done') : t === cur ? 's-cur' : ''}">${d ? (d.auto ? 'засчитано' : '✓ ' + fmtTime(d.at)) : t === cur ? '▶ сейчас' : '—'}</td><td>${S.hints[t.id] || 0}/3</td><td>${errs || ''}</td><td style="white-space:nowrap"><button class="btn sm so" data-id="${t.id}">${open[t.id] ? 'Скрыть' : 'Решение'}</button> <button class="btn sm rw" data-i="${i}" title="Сделать это задание текущим">↩</button></td></tr>`; }).join('')).join('')}</table></div>
              <div class="sec"><h3>Журнал ошибок (${S.errors.length})</h3><div class="errs">${S.errors.slice().reverse().slice(0, 80).map(e => `<div>${fmtDate(e.at)} · ${e.ch != null ? 'гл. ' + (e.ch + 1) + ' · ' : ''}${esc(e.msg)}</div>`).join('') || '<i>Ошибок нет</i>'}</div></div>
            </div></div>`;
          $$('.jp', b).forEach(e => e.onclick = async () => { const ci = +e.dataset.c; if (await Dialog.confirm(`Перейти к главе ${ci + 1} «${CHAPTERS[ci].title}»?`, { title: 'Переход' })) { Teacher.jump(ci); render(); } });
          $('.solve', b).onclick = () => { const t = Quest.cur(); if (t) { Teacher.solveTask(t); render(); } };
          $('.rep', b).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Teacher.report()], { type: 'text/plain;charset=utf-8' })); a.download = `отчёт_${S.player.name}_${todayISO()}.txt`; a.click(); };
          $('.fin', b).onclick = () => Game.showFinal();
          $('.df', b).onchange = e => { S.player.difficulty = e.target.value; Store.save(); Bus.emit('quest'); render(); };
          $('.reset', b).onclick = async () => { if (await Dialog.confirm('Полностью сбросить игру? Прогресс ученика будет удалён.', { title: 'Полный сброс', yes: 'Сбросить' })) Game.hardReset(); };
          $$('.so', b).forEach(e => e.onclick = () => { open[e.dataset.id] = !open[e.dataset.id]; render(); });
          $$('.rw', b).forEach(e => e.onclick = async () => { const i = +e.dataset.i; if (await Dialog.confirm(`Сделать текущим задание «${TASKS[i].title}»? Отметки о последующих заданиях будут сняты.`, { title: 'Вернуть к заданию' })) { Teacher.rewindTo(i); render(); } });
        };
        render();
        w.cleanup.push(Bus.on('quest', () => { const sc = $('.tp-body', b) ? $('.tp-body', b).scrollTop : 0; render(); const tb = $('.tp-body', b); if (tb) tb.scrollTop = sc; }));
      }
    });
  }
});
