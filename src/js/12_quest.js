/* ============ ДВИЖОК РАССЛЕДОВАНИЯ ============ */
const TASKS = [];
CHAPTERS.forEach((c, ci) => c.tasks.forEach(t => { t.ch = ci; TASKS.push(t); }));
const DIFF = {
  easy: { name: 'Новичок', cost: [2, 5, 10], mult: 1, desc: 'Подробные подсказки, проверки показывают, что осталось.' },
  normal: { name: 'Детектив', cost: [5, 10, 20], mult: 1.25, desc: 'Стандартный режим. ×1,25 опыта.' },
  expert: { name: 'Эксперт', cost: [10, 20, 40], mult: 1.5, desc: 'Подсказки дороже, финал без чек-листа. ×1,5 опыта.' }
};
const CLUE_ON_OPEN = { crash_report: 'c_crash', upd_err: 'c_errlog', draft: 'c_draft', max_note: 'c_note' };

const Quest = {
  attention: false, _t: null, _started: false,
  diff() { return DIFF[S.player.difficulty] || DIFF.normal; },
  cur() { return TASKS[S.progress.idx]; },
  curCh() { const t = this.cur(); return t ? t.ch : CHAPTERS.length - 1; },
  chTasks(ci) { return TASKS.filter(t => t.ch === ci); },
  isDone(id) { return !!S.progress.done[id]; },
  inboxTypesOpened() { return ['txt', 'docx', 'pdf', 'jpg', 'png', 'gif', 'mp3', 'wav', 'mp4', 'dll', 'zip', 'rar', '7z', 'json', 'html', 'bat', 'log', 'bak'].filter(e => S.flags.typesOpened[e]); },

  start() {
    this._started = true;
    S.progress.chShown = S.progress.chShown || {};
    ['fs', 'settings', 'mail', 'undo'].forEach(ev => Bus.on(ev, () => this.recheck()));
    Bus.on('undo', g => { S.flags.misc.undoUsed = true; if (/^Удаление/.test(g.label)) S.flags.misc.undoTrash = true; this.checkAch(); });
    ['old_news', 'old_lena', 'old_igor', 'old_dima'].forEach(id => Mail.deliver(id, true));
    for (let c = 1; c <= this.curCh(); c++) if (CHAPTERS[c].mail) Mail.deliver(CHAPTERS[c].mail, true);
    this.renderWidget();
    const t = this.cur();
    if (t && !S.progress.chShown[t.ch]) this.showChapter(t.ch);
    else { if (!S.mails.some(m => m.id === 'anna_intro')) Mail.deliver('anna_intro'); this.recheck(); }
  },

  /* ---------- проверка текущего задания ---------- */
  recheck() {
    if (!this._started) return;
    clearTimeout(this._t);
    this._t = setTimeout(() => this.evaluate(), 220);
  },
  evaluate() {
    const t = this.cur();
    if (t && (!t.kind || t.kind === 'state') && !this._overlay) {
      let ok = false; try { ok = !!t.check(); } catch (e) { console.error(e); }
      if (ok) { this.complete(t); return; }
    }
    this.checkSecrets(); this.checkAch();
    this.renderWidget();
    Bus.emit('quest-fb');
  },
  feedback(t) {
    const warn = this.sanity(t);
    if (warn) return { html: warn, warn: true };
    if (!t || !t.feedback) return null;
    try { const f = t.feedback(); return f ? { html: f } : null; } catch (e) { return null; }
  },
  sanity(t) {
    if (!t) return null;
    const chk = (path, tag, label) => {
      const n = VFS.byTag(tag)[0];
      if (n && VFS.path(n.id).toLowerCase() === path.toLowerCase()) return null;
      const b = VFS.byTag(tag, true).find(x => VFS.inBin(x) || !VFS.attached(x));
      if (b && VFS.inBin(b)) return `⚠️ Папка «${label}» оказалась в Корзине! Открой Корзину и восстанови её (или нажми Ctrl+Z в Проводнике).`;
      if (n) return `⚠️ Папка «${label}» сейчас находится по адресу <code>${esc(VFS.path(n.id))}</code>, а должна быть <code>${esc(path)}</code>. Верни её на место (Ctrl+Z или переименуй/перемести обратно).`;
      return null;
    };
    if (t.ch >= 0) { const w = chk(PATHS.ORION, 'orion_dir', 'ORION'); if (w) return w; }
    if (t.ch === 1) { const w = chk(PATHS.INBOX, 'inbox_dir', 'Входящие') || chk(PATHS.LAB, 'lab_dir', 'Лаборатория'); if (w) return w; }
    if (t.ch >= 3) { const w = chk(PATHS.BACKUP, 'backup_dir', 'Backup_ORION'); if (w) return w; }
    if (t.ch === 2) {
      if (!P(PATHS.TEMP)) {
        const b = VFS.children('bin').find(n => n.name === 'temp_update');
        if (b) return '⚠️ Папка temp_update в Корзине, а в ней — файлы проекта! Восстанови её из Корзины.';
      }
      const a = P(OR('Assets')); if (!a && t.id !== 'c3_temp' && t.id !== 'c3_list') return '⚠️ Папка ORION\\Assets пропала. Загляни в Корзину или нажми Ctrl+Z.';
    }
    return null;
  },
  isCritical(node) {
    const tags = new Set();
    const walk = n => { if (!n) return; if (n.tag && CRITICAL_TAGS.has(n.tag)) tags.add(n.tag); (n.children || []).forEach(id => walk(VFS.get(id))); };
    walk(node);
    return [...tags].some(tg => !VFS.byTag(tg, true).some(x => x.id !== node.id && !VFS.isAncestor(node.id, x.id)));
  },

  complete(t, auto, bulk) {
    if (this.isDone(t.id)) return;
    const hintsUsed = S.hints[t.id] || 0;
    S.progress.done[t.id] = { at: Date.now(), auto: !!auto, hints: hintsUsed };
    if (!auto) {
      const paid = S.progress.xpPaid || (S.progress.xpPaid = {});
      const xp = paid[t.id] ? 0 : Math.round(t.xp * this.diff().mult);
      if (xp) { paid[t.id] = 1; this.addXP(xp, null, true); }
      Snd.ok();
      Toast.show({ app: 'Расследование', kind: 'ok', ic: ICON.detective, title: '✓ ' + t.title, text: xp ? `Задание выполнено! +${xp} XP` : 'Задание выполнено повторно.', silent: true, onClick: () => Apps.detective.launch() });
    }
    if (t.clue) this.addClue(t.clue, bulk);
    S.progress.idx = TASKS.indexOf(t) + 1;
    Store.save();
    const next = this.cur();
    if (!bulk) {
      if (!next) {
        this.chapterDone(t.ch);
        Game.finale(); return;
      }
      if (next.ch !== t.ch) { this.chapterDone(t.ch); setTimeout(() => this.showChapter(next.ch, t.ch), 1200); }
      else setTimeout(() => this.activate(next), 600);
    }
    this.renderWidget(); Bus.emit('quest');
  },
  activate(t) {
    if (!t) return;
    this.attention = true; WM.renderTaskbar();
    const w = $('#widget-task'); if (w) { w.classList.remove('pulse'); void w.offsetWidth; w.classList.add('pulse'); }
    if (t.lesson && !S.lessonsSeen[t.lesson]) setTimeout(() => Lessons.open(t.lesson, () => this.recheck()), 300);
    this.renderWidget(); Bus.emit('quest');
    this.recheck();
  },
  chapterDone(ci) {
    const tasks = this.chTasks(ci);
    const noHints = tasks.every(t => !(S.hints[t.id] > 0) && !(S.progress.done[t.id] || {}).auto);
    const noErr = !S.errors.some(e => e.ch === ci);
    if (noHints) this.unlockAch('nohint');
    if (noErr && !tasks.some(t => (S.progress.done[t.id] || {}).auto)) this.unlockAch('flawless');
    S.progress.chDone = S.progress.chDone || {};
    S.progress.chDone[ci] = { at: Date.now(), noHints, noErr };
  },
  showChapter(ci, prevCi) {
    if (this._overlay) this._overlay.remove();
    const c = CHAPTERS[ci];
    const prev = prevCi != null ? `<div style="color:#7CFC9A;font-size:14px;margin-bottom:22px">✓ Глава ${prevCi + 1} «${esc(CHAPTERS[prevCi].title)}» завершена</div>` : '';
    const el = h(`<div class="chap-overlay"><div class="in">${prev}<div class="n">ГЛАВА ${ci + 1} ИЗ ${CHAPTERS.length}</div><h1>${esc(c.title)}</h1><p>${esc(c.intro)}</p><div class="goals">Чему научимся: ${esc(c.skills)}</div><div class="cont">Щёлкните, чтобы продолжить</div></div></div>`);
    $('#os').appendChild(el); this._overlay = el;
    Snd.startup();
    el.onclick = () => {
      el.remove(); this._overlay = null;
      S.progress.chShown[ci] = true; Store.save();
      if (ci === 0) Mail.deliver('anna_intro');
      else if (c.mail) Mail.deliver(c.mail);
      this.activate(this.cur());
    };
  },

  /* ---------- ответы на вопросы ---------- */
  answerInput(t, v) {
    const val = String(v || '').trim(); if (!val) return { ok: false, msg: 'Введите ответ.' };
    const norm = s => normPathAns(s).replace(/^"|"$/g, '').replace(/\\$/, '');
    const slashOk = !val.includes('/') || !t.answers.some(a => a.includes('\\'));
    if (slashOk && t.answers.some(a => norm(a) === norm(val))) { this.complete(t); return { ok: true }; }
    this.error(`«${t.title}»: ответ «${val}»`, 'answer');
    Snd.bad();
    return { ok: false, msg: t.wrong ? t.wrong(val) : 'Неверно. Попробуй ещё раз или возьми подсказку.' };
  },
  answerQuiz(t, i) {
    const o = t.options[i]; if (!o) return null;
    if (o.ok) { S.progress.answers[t.id] = i; this.complete(t); return { ok: true, msg: o.why }; }
    this.error(`«${t.title}»: выбран вариант «${o.t}»`, 'answer'); Snd.bad();
    return { ok: false, msg: o.why };
  },
  timelineItems() { return TIMELINE.filter(x => S.player.difficulty !== 'easy' || x.easy); },
  timelineOrder() {
    const items = this.timelineItems();
    let ord = S.progress.answers.timeline;
    if (!Array.isArray(ord) || ord.length !== items.length || !ord.every(id => items.some(x => x.id === id))) {
      ord = items.map(x => x.id);
      for (let k = 0; k < 40; k++) { const a = Math.floor(Math.random() * ord.length), b = Math.floor(Math.random() * ord.length);[ord[a], ord[b]] = [ord[b], ord[a]]; }
      if (ord.join() === items.map(x => x.id).join()) ord.reverse();
      S.progress.answers.timeline = ord;
    }
    return ord;
  },
  answerTimeline(t) {
    const right = this.timelineItems().map(x => x.id), ord = this.timelineOrder();
    const okN = ord.filter((id, i) => right[i] === id).length;
    if (okN === right.length) { this.complete(t); return { ok: true }; }
    this.error(`Хронология: на своих местах ${okN} из ${right.length}`, 'answer'); Snd.bad();
    return { ok: false, msg: `На своих местах <b>${okN} из ${right.length}</b> событий. Сверь время в журналах: updater_error.log, update_history.log, crash_report.txt, черновик письма.` };
  },

  /* ---------- подсказки, ошибки, опыт ---------- */
  hint(t, lvl) {
    const used = S.hints[t.id] || 0;
    if (lvl < used) return;
    const cost = this.diff().cost[lvl];
    S.hints[t.id] = lvl + 1;
    S.xp = Math.max(0, S.xp - cost);
    Shell.updateXP(); Store.save(); Bus.emit('quest');
  },
  error(msg, kind) {
    const t = this.cur();
    S.errors.push({ at: Date.now(), msg, kind: kind || 'other', task: t ? t.id : null, ch: t ? t.ch : null });
    if (S.errors.length > 300) S.errors.shift();
    Store.save();
  },
  addXP(n, reason, quiet) {
    const before = this.rank().name;
    S.xp = Math.max(0, S.xp + n);
    Shell.updateXP();
    if (reason && !quiet) Toast.show({ app: 'Расследование', kind: 'xp', ic: ICON.detective, title: `+${n} XP`, text: reason, silent: true });
    const after = this.rank().name;
    if (after !== before && n > 0) setTimeout(() => { Snd.ach(); Toast.show({ app: 'Расследование', kind: 'xp', ic: ICON.detective, title: '🎖 Новое звание!', text: `Теперь вы — ${after}`, silent: true }); }, 700);
    Store.save();
  },
  rank() {
    let i = 0; RANKS.forEach((r, k) => { if (S.xp >= r[0]) i = k; });
    const nx = RANKS[i + 1];
    return { name: RANKS[i][1], lvl: i, next: nx ? nx[0] : null, pct: nx ? Math.round((S.xp - RANKS[i][0]) / (nx[0] - RANKS[i][0]) * 100) : 100 };
  },

  /* ---------- события от приложений ---------- */
  visit(id) {
    if (!S.flags.visited[id]) { S.flags.visited[id] = true; Store.save(); }
    this.recheck();
  },
  mark(kind, key, val = true) {
    if (!S.flags[kind]) S.flags[kind] = {};
    S.flags[kind][key] = val; Store.save(); this.recheck();
  },
  hotkey(k) { if (!S.flags.hotkeys[k]) { S.flags.hotkeys[k] = true; Store.save(); this.checkAch(); } },
  event(type, d = {}) {
    const n = d.node;
    switch (type) {
      case 'open':
        if (n && CLUE_ON_OPEN[n.tag]) this.addClue(CLUE_ON_OPEN[n.tag]);
        if (n && n.tag === 'passwords') this.unlockAch('passwords');
        if (n && n.tag === 'dev_secret') this.unlockAch('dev');
        break;
      case 'view-image':
        if (n && n.tag === 'cat') { S.flags.misc.catViewed = true; this.unlockAch('cat'); }
        break;
      case 'mismatch':
        if (n && d.app === 'photos' && TEXT_FMTS.has(n.fmt)) S.flags.misc.txt2img = true;
        if (n) this.error(`Открыт файл с неподходящим содержимым: ${n.name}`, 'mismatch');
        break;
      case 'trash': {
        const lost = x => { const tags = []; const walk = n => { if (!n) return; if (n.tag && CRITICAL_TAGS.has(n.tag)) tags.push(n.tag); (n.children || []).forEach(id => walk(VFS.get(id))); }; walk(x); return tags.some(tg => !VFS.byTag(tg).length); };
        const crit = (d.ids || []).map(id => VFS.get(id)).filter(x => x && lost(x));
        if (crit.length) {
          this.error('Удалён в Корзину важный файл: ' + crit[0].name, 'delete');
          Toast.show({ app: 'Расследование', ic: ICON.warn, kind: 'info', title: 'Осторожно!', text: `«${crit[0].name}» — важный файл расследования. Верни его: Ctrl+Z или Корзина → Восстановить.`, silent: true });
        }
        break;
      }
      case 'search': if (/^\*\.\w+$/.test((d.q || '').trim())) this.unlockAch('search'); break;
      case 'setting': if (d.k === 'showHidden' && d.v) this.unlockAch('hidden'); break;
      case 'compress': S.flags.misc.compressed = true; this.unlockAch('archivist'); break;
      case 'run-exe': if (n && n.tag === 'orion_exe') S.flags.misc.orionTried = true; break;
    }
    Store.save();
    this.recheck();
  },
  secretEvent(k) {
    if (k === 'clock') { this.unlockAch('clock'); Toast.show({ app: 'Часы', title: 'Да-да, сейчас ' + fmtTime(Date.now()), text: 'Время не ускорится, если по нему часто щёлкать 🙂', ic: ICON.info }); }
    if (k === 'start_orion') this.unlockAch('stargazer');
    if (k === 'snake') { S.flags.misc.snake = true; this.unlockAch('snake'); }
    if (k === 'konami') { if (!S.ach.konami) { this.unlockAch('konami'); Toast.show({ app: 'NEXUS', title: '↑↑↓↓←→←→BA', text: 'Режим старой школы активирован: +30 жизней. Шутка. Но достижение — настоящее!', ic: ICON.orion, silent: true }); } }
    if (k === 'bsod') this.unlockAch('bsod');
    Store.save(); this.recheck();
  },
  addClue(id, silent) {
    if (!CLUES[id] || S.clues.includes(id)) return;
    S.clues.push(id); Store.save();
    if (!silent) {
      Snd.ding();
      Toast.show({ app: 'Доска улик', kind: 'info', ic: ICON.detective, title: '📌 Новая улика: ' + CLUES[id].t, text: CLUES[id].d, silent: true, onClick: () => Apps.detective.launch('board') });
    }
    Bus.emit('quest');
  },
  unlockAch(id) {
    if (S.ach[id]) return;
    const a = ACHIEVEMENTS.find(x => x.id === id); if (!a) return;
    S.ach[id] = Date.now();
    Snd.ach();
    Toast.show({ app: 'Достижение', kind: 'xp', ic: ICON.star || ICON.detective, title: `${a.em} ${a.t}`, text: a.d + ' · +15 XP', silent: true, onClick: () => Apps.detective.launch('ach') });
    this.addXP(15, null, true);
    Bus.emit('quest');
  },
  checkAch() {
    const f = S.flags;
    if (Object.keys(f.visited).length >= 1) this.unlockAch('first');
    if (Object.keys(f.visited).length >= 25) this.unlockAch('explorer');
    if (['ctrl+c', 'ctrl+x', 'ctrl+v', 'ctrl+a', 'ctrl+z', 'f2', 'delete'].every(k => f.hotkeys[k])) this.unlockAch('hotkeys');
    if (f.misc.undoUsed) this.unlockAch('undo');
    if (['name', 'date', 'type', 'size'].every(k => f.sorted[k])) this.unlockAch('sorter');
    if (Object.keys(f.labTypes).filter(k => k !== 'rle').length >= 5) this.unlockAch('scientist');
    if (Object.keys(S.formatsSeen).length >= 12) this.unlockAch('formats');
    const all = Object.keys(MAILS).filter(id => id !== 'final_max');
    if (all.every(id => S.mails.some(m => m.id === id)) && all.every(id => f.mailRead[id])) this.unlockAch('mail');
    if (SECRETS.every(s => S.secrets[s.id])) this.unlockAch('secrets');
    if ((S.orionScore || 0) >= 1500) this.unlockAch('pilot');
    if (S.finished) this.unlockAch('closed');
  },

  /* ---------- секретные задания ---------- */
  secretOpen(s) { return this.curCh() >= s.after || S.progress.idx >= TASKS.length; },
  checkSecrets() {
    SECRETS.forEach(s => {
      if (S.secrets[s.id] || !s.check || !this.secretOpen(s)) return;
      let ok = false; try { ok = s.check(); } catch (e) { }
      if (ok) this.secretDone(s);
    });
  },
  secretDone(s) {
    if (S.secrets[s.id]) return;
    S.secrets[s.id] = Date.now();
    Snd.ach();
    Toast.show({ app: 'Секретное задание', kind: 'xp', ic: ICON.detective, title: '🕶️ ' + s.title, text: 'Секретное задание выполнено! +40 XP', silent: true });
    this.addXP(40, null, true); this.checkAch(); Bus.emit('quest'); Store.save();
  },
  secretAnswer(s, v) {
    const norm = x => normPathAns(x).replace(/\\$/, '');
    if (s.answers.some(a => norm(a) === norm(v || ''))) { this.secretDone(s); return true; }
    Snd.bad(); return false;
  },

  /* ---------- виджет на рабочем столе ---------- */
  renderWidget() {
    const w = $('#widget-task'); if (!w || !S) return;
    const t = this.cur();
    const doneN = Object.keys(S.progress.done).length;
    const pct = Math.round(doneN / TASKS.length * 100);
    if (!t) {
      w.innerHTML = `<div class="wt-top"><span>🏆 Дело закрыто</span><button class="wt-min" title="Свернуть">–</button></div><div class="wt-title">${S.finished ? 'Проект ORION спасён!' : 'Запустите ORION!'}</div><div class="wt-fb">${S.finished ? 'Дополнительное задание · Практикум по терминалу' : 'Нажмите, чтобы открыть «Расследование»'}</div><div class="wt-bar"><i style="width:100%"></i></div>`;
    } else {
      const ct = this.chTasks(t.ch), k = ct.indexOf(t) + 1;
      const fb = this.feedback(t);
      const lessonPending = t.lesson && !S.lessonsSeen[t.lesson];
      const short = t.short || t.title;
      w.innerHTML = `<div class="wt-top"><span>Глава ${t.ch + 1} · задание ${k}/${ct.length}</span><button class="wt-min" title="Свернуть">–</button></div>
        <div class="wt-title">${esc(short)}</div>
        <div class="wt-fb" ${fb && fb.warn ? 'style="color:#b45309"' : ''}>${lessonPending ? '📘 Сначала короткий урок — нажмите, чтобы открыть' : fb ? fb.html.replace(/<ul[\s\S]*<\/ul>/, '') : 'Подробности и подсказки — в «Расследовании»'}</div>
        <div class="wt-bar"><i style="width:${pct}%"></i></div>`;
    }
    w.classList.toggle('mini', !!S.settings.widgetMini);
    $('.wt-min', w).onclick = e => { e.stopPropagation(); S.settings.widgetMini = !S.settings.widgetMini; Store.save(); this.renderWidget(); };
    w.onclick = () => { const tt = this.cur(); if (tt && tt.lesson && !S.lessonsSeen[tt.lesson]) Lessons.open(tt.lesson, () => this.recheck()); else Apps.detective.launch(tt ? undefined : 'task'); };
  }
};

/* ============ ПРИЛОЖЕНИЕ «РАССЛЕДОВАНИЕ» ============ */
registerApp('detective', {
  name: 'Расследование', icon: ICON.detective,
  launch(tab) {
    return WM.open({
      app: 'detective', single: 'detective', title: 'Расследование — DIGITAL DETECTIVE', icon: ICON.detective, w: 820, h: 640, minW: 600, minH: 420,
      onReuse: w => { if (tab) w.setTab(tab); },
      body: (b, w) => {
        let cur = tab || 'task', msg = null;
        Quest.attention = false; WM.renderTaskbar();
        const render = () => {
          const r = Quest.rank();
          const tabs = [['task', '🕵️ Задание'], ['board', '📌 Доска улик'], ['secrets', '🕶️ Секреты'], ['ach', '🏅 Достижения'], ['learn', '📚 Учебник']];
          const chPct = CHAPTERS.map((c, ci) => { const ts = Quest.chTasks(ci); return Math.round(ts.filter(t => Quest.isDone(t.id)).length / ts.length * 100); });
          b.innerHTML = `<div class="dt"><div class="dt-head"><div class="r1"><div style="width:38px;height:38px">${ICON.detective}</div><div class="logo">DIGITAL DETECTIVE<small>Дело №0427 · «Исчезнувшая игра» · агент ${esc(S.player.name)} · ${esc(Quest.diff().name)}</small></div>
            <div class="xpbox"><b>${S.xp}</b> XP · ${esc(r.name)}<div class="lvl"><i style="width:${r.pct}%"></i></div>${r.next ? `<small style="opacity:.7">до следующего звания: ${r.next - S.xp} XP</small>` : ''}</div></div>
            <div class="chaps">${chPct.map((p, i) => `<div class="cp" title="Глава ${i + 1}: ${esc(CHAPTERS[i].title)} — ${p}%"><i style="width:${p}%"></i></div>`).join('')}</div>
            <div class="dt-tabs">${tabs.map(([id, t]) => `<div class="t ${cur === id ? 'on' : ''}" data-t="${id}">${t}</div>`).join('')}</div></div>
            <div class="dt-body"></div></div>`;
          $$('.dt-tabs .t', b).forEach(e => e.onclick = () => { cur = e.dataset.t; msg = null; render(); });
          const body = $('.dt-body', b);
          ({ task: renderTask, board: renderBoard, secrets: renderSecrets, ach: renderAch, learn: renderLearn })[cur](body);
        };
        const renderTask = (body) => {
          const t = Quest.cur();
          if (!t) {
            body.innerHTML = `<div class="mcard" style="text-align:center"><div style="font-size:48px">🏆</div><h3>Все задания выполнены!</h3><div class="desc">${S.finished ? 'Проект ORION спасён, дело закрыто. Можно пересмотреть итоги или поохотиться за секретами и достижениями.' : 'Осталось запустить игру ORION.exe!'}</div>${S.finished ? '<button class="btn pri fin" style="margin-top:12px">Показать итоги расследования</button>' : ''}</div>`;
            if (S.finished) body.appendChild(CmdCourse.bonusCard());
            const f = $('.fin', body); if (f) f.onclick = () => Game.showFinal();
            return;
          }
          const ch = CHAPTERS[t.ch], ct = Quest.chTasks(t.ch);
          const used = S.hints[t.id] || 0, cost = Quest.diff().cost;
          const lessonPending = t.lesson && !S.lessonsSeen[t.lesson];
          let extra = '';
          if (t.kind === 'input') extra = `<div class="ansrow"><input class="inp ans" style="flex:1" placeholder="${esc(t.placeholder || 'Ваш ответ')}" value="${esc(S.progress.answers['draft_' + t.id] || '')}"><button class="btn pri go">Проверить</button></div>`;
          if (t.kind === 'quiz') extra = `<div class="quiz">${t.options.map((o, i) => `<button data-i="${i}">${esc(o.t)}</button>`).join('')}</div>`;
          if (t.kind === 'timeline') { const items = Quest.timelineItems(), ord = Quest.timelineOrder(); extra = `<ol class="timeline">${ord.map((id, i) => `<li draggable="true" data-id="${id}"><span class="n">${i + 1}</span><span>${esc(items.find(x => x.id === id).t)}</span><span class="ud"><button class="u" title="Выше">▲</button><button class="d" title="Ниже">▼</button></span></li>`).join('')}</ol><div class="ansrow"><button class="btn pri go">Проверить хронологию</button><span style="font-size:12px;color:#666;align-self:center">Сверху — самое раннее событие</span></div>`; }
          const fb = Quest.feedback(t);
          body.innerHTML = `<div class="mcard"><div class="ch">Глава ${t.ch + 1} · ${esc(ch.title)} · задание ${ct.indexOf(t) + 1} из ${ct.length}</div><h3>${esc(t.title)}</h3>
            <div class="desc">${t.desc}</div>
            ${lessonPending ? `<div class="fb">📘 Перед этим заданием — короткий урок «${esc(LESSONS[t.lesson].title)}». <button class="btn sm pri ls">Открыть урок</button></div>` : ''}
            ${t.action ? `<div class="task-actions"><button class="btn pri act">${esc(t.action.label)}</button>${t.reference ? `<button class="btn ref">${esc(t.reference.label)}</button>` : ''}</div>` : ''}
            ${extra}
            <div class="fb-slot">${msg ? `<div class="fb ${msg.ok ? '' : 'warn'}">${msg.html}</div>` : fb ? `<div class="fb ${fb.warn ? 'warn' : ''}">${fb.html}</div>` : ''}</div>
            <div class="hints"><span class="hl">Подсказки:</span>${[0, 1, 2].map(i => `<button class="btn sm hb" data-i="${i}" ${i > used ? 'disabled' : ''}>${i < used ? '✓ ' : ''}${['Намёк', 'Подробнее', 'Решение'][i]}${i >= used ? ` (−${cost[i]} XP)` : ''}</button>`).join('')}${t.lesson ? `<button class="btn sm ls2" style="margin-left:auto">📘 Урок</button>` : ''}</div>
            ${used ? t.hints.slice(0, used).map((x, i) => `<div class="hint-txt"><b>Подсказка ${i + 1}:</b> ${esc(x)}</div>`).join('') : ''}</div>
            <div class="mcard"><div class="ch">Задания главы</div><ul class="tlist">${ct.map(x => { const d = Quest.isDone(x.id), c = x === t; return `<li class="${d ? 'done' : c ? 'cur' : 'lock'}"><span class="st">${d ? '✓' : ''}</span><span>${esc(x.title)}</span><small>${d ? '+' + Math.round(x.xp * Quest.diff().mult) + ' XP' : c ? 'сейчас' : x.xp + ' XP'}</small></li>`; }).join('')}</ul></div>`;
          const ls = () => Lessons.open(t.lesson, () => { Quest.recheck(); render(); });
          if ($('.ls', body)) $('.ls', body).onclick = ls;
          if ($('.ls2', body)) $('.ls2', body).onclick = ls;
          if ($('.ref', body)) $('.ref', body).onclick = () => t.reference.run();
          if ($('.act', body)) $('.act', body).onclick = () => t.action.run();
          $$('.hb', body).forEach(e => e.onclick = async () => {
            const i = +e.dataset.i; if (i < used) return;
            const ok = await Dialog.confirm(`Открыть подсказку ${i + 1}? Будет списано ${cost[i]} XP.`, { title: 'Подсказка' });
            if (ok) { Quest.hint(t, i); }
          });
          if (t.kind === 'input') {
            const inp = $('.ans', body), go = () => { const r = Quest.answerInput(t, inp.value); msg = r.ok ? null : { ok: false, html: esc(r.msg) }; if (!r.ok) render(); };
            inp.oninput = () => { S.progress.answers['draft_' + t.id] = inp.value; };
            inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } e.stopPropagation(); };
            $('.go', body).onclick = go;
          }
          if (t.kind === 'quiz') $$('.quiz button', body).forEach(e => e.onclick = () => {
            const r = Quest.answerQuiz(t, +e.dataset.i);
            if (r.ok) { msg = null; Toast.show({ app: 'Расследование', kind: 'info', ic: ICON.detective, title: 'Правильно!', text: r.msg, silent: true, timeout: 9000 }); }
            else { e.classList.add('bad'); e.disabled = true; $('.fb-slot', body).innerHTML = `<div class="fb warn">❌ ${esc(r.msg)}</div>`; }
          });
          if (t.kind === 'timeline') {
            const ol = $('.timeline', body);
            const save = () => { S.progress.answers.timeline = $$('li', ol).map(li => li.dataset.id); Store.save(); $$('li .n', ol).forEach((n, i) => n.textContent = i + 1); };
            $$('li', ol).forEach(li => {
              $('.u', li).onclick = () => { if (li.previousElementSibling) ol.insertBefore(li, li.previousElementSibling); save(); };
              $('.d', li).onclick = () => { if (li.nextElementSibling) ol.insertBefore(li.nextElementSibling, li); save(); };
              li.ondragstart = e => { li.classList.add('dragging'); e.dataTransfer.setData('text/plain', li.dataset.id); };
              li.ondragend = () => { li.classList.remove('dragging'); save(); };
              li.ondragover = e => { e.preventDefault(); const dr = $('.dragging', ol); if (!dr || dr === li) return; const r = li.getBoundingClientRect(); ol.insertBefore(dr, e.clientY < r.top + r.height / 2 ? li : li.nextElementSibling); };
            });
            $('.go', body).onclick = () => { const r = Quest.answerTimeline(t); if (!r.ok) { msg = { ok: false, html: r.msg }; $('.fb-slot', body).innerHTML = `<div class="fb warn">${r.msg}</div>`; } };
          }
        };
        const renderBoard = (body) => {
          const ids = Object.keys(CLUES);
          const rot = i => ((i * 37) % 7) - 3;
          body.innerHTML = `<div class="board">${ids.map((id, i) => S.clues.includes(id) ? `<div class="clue" style="transform:rotate(${rot(i)}deg)"><b>${esc(CLUES[id].t)}</b>${esc(CLUES[id].d)}<small>Источник: ${esc(CLUES[id].src)}</small></div>` : `<div class="clue locked" style="transform:rotate(${rot(i)}deg)">?</div>`).join('')}</div>
            <p style="font-size:12px;color:#666;margin-top:10px">Найдено улик: <b>${S.clues.length} из ${ids.length}</b>. Улики появляются, когда ты находишь важные файлы, письма и делаешь выводы.</p>`;
        };
        const renderSecrets = (body) => {
          body.innerHTML = `<p style="font-size:13px;color:#555;margin-bottom:10px">Необязательные задания для самых внимательных. За каждое — <b>+40 XP</b>. Новые секреты открываются по ходу расследования.</p>` + SECRETS.map(s => {
            const open = Quest.secretOpen(s), done = S.secrets[s.id];
            if (!open) return `<div class="mcard" style="opacity:.55"><div class="ch">🔒 Секретное задание</div><h3>???</h3><div class="desc">Откроется в главе ${s.after + 1}.</div></div>`;
            return `<div class="mcard" data-s="${s.id}"><div class="ch">${done ? '✅ Выполнено' : '🕶️ Секретное задание'}</div><h3>${esc(s.title)}</h3><div class="desc">${s.desc}</div>
              ${!done && s.kind === 'input' ? `<div class="ansrow"><input class="inp" style="flex:1" placeholder="Ответ"><button class="btn pri sgo">Проверить</button></div>` : ''}
              ${!done ? `<details style="margin-top:8px;font-size:12.5px"><summary style="cursor:pointer;color:#1f4fa8">Намёк (бесплатно)</summary><div class="hint-txt">${esc(s.hint)}</div></details>` : ''}<div class="sfb"></div></div>`;
          }).join('');
          $$('.sgo', body).forEach(btn => {
            const card = btn.closest('.mcard'), s = SECRETS.find(x => x.id === card.dataset.s), inp = $('input', card);
            const go = () => { if (!Quest.secretAnswer(s, inp.value)) $('.sfb', card).innerHTML = '<div class="fb warn">Неверно. Прочитай скрипт внимательнее.</div>'; };
            btn.onclick = go; inp.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') go(); };
          });
        };
        const renderAch = (body) => {
          const n = Object.keys(S.ach).length;
          body.innerHTML = `<p style="font-size:13px;color:#555;margin-bottom:10px">Открыто: <b>${n} из ${ACHIEVEMENTS.length}</b>. За каждое достижение — +15 XP.</p><div class="achs">${ACHIEVEMENTS.map(a => `<div class="ach ${S.ach[a.id] ? '' : 'lock'}"><div class="em">${a.em}</div><div><b>${esc(a.t)}</b><small>${esc(a.d)}</small></div></div>`).join('')}</div>`;
        };
        const renderLearn = (body) => {
          body.innerHTML = `<p style="font-size:13px;color:#555;margin-bottom:10px">Все учебные модули NEXUS Academy. Их можно перечитывать в любой момент.</p><div class="lessons-list">${Object.entries(LESSONS).map(([id, L]) => `<div class="ls"><span class="em">${L.em}</span><div><b>${esc(L.title)}</b><small>${S.lessonsSeen[id] ? '✓ пройден' : 'откроется по ходу расследования'}</small></div><button class="btn sm" data-l="${id}">Открыть</button></div>`).join('')}</div>
            <div class="lessons-list"><div class="ls"><span class="em">📖</span><div><b>Справочник форматов</b><small>Карточки всех типов файлов: ${Object.keys(S.formatsSeen).length} открыто</small></div><button class="btn sm fmt">Открыть</button></div>
            <div class="ls"><span class="em">🧪</span><div><b>Лаборатория сжатия</b><small>Опыты с архивацией</small></div><button class="btn sm lab">Открыть</button></div></div>`;
          $$('[data-l]', body).forEach(e => e.onclick = () => Lessons.open(e.dataset.l, () => render()));
          $('.fmt', body).onclick = () => Apps.formats.launch(); $('.lab', body).onclick = () => Apps.lab.launch();
        };
        w.setTab = tb => { cur = tb; msg = null; render(); };
        render();
        w.cleanup.push(Bus.on('quest', () => { msg = null; render(); }));
        w.cleanup.push(Bus.on('quest-fb', () => {
          if (cur !== 'task' || msg) return;
          const bonus = $('.cmd-bonus', b);
          if (bonus) { CmdCourse.updateBonusCard(bonus); return; }
          const slot = $('.fb-slot', b); const t = Quest.cur(); if (!slot || !t) return;
          const fb = Quest.feedback(t); slot.innerHTML = fb ? `<div class="fb ${fb.warn ? 'warn' : ''}">${fb.html}</div>` : '';
        }));
      }
    });
  }
});
