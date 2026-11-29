/* Каждый шаг оставляет проверяемый результат в отдельной виртуальной папке. */
const CMD_IN = 'Входящие\\Смена 2';
const CMD_OUT = 'Моя смена';
const CMD_LOG = '08:10 OK питание\n08:12 WARN датчик\n08:13 OK связь\n08:15 WARN память';
const CMD_WARN = '08:12 WARN датчик\n08:15 WARN память';
const CMD_SAMPLES = {
  [CMD_IN + '\\Заявка оператора.txt']: 'Смена 2. Для разбора нужен полный журнал датчика Туман. По описи это scan2.log. Сохрани исходное имя и оставь оригинал на месте.',
  [CMD_IN + '\\scan1.log']: '08:10 OK свет',
  [CMD_IN + '\\scan2.log']: CMD_LOG,
  [CMD_IN + '\\scan12.log']: 'Архив прошлого месяца.',
  'Черновики\\заметка.tmp': 'Резервный канал исправен.',
  'Черновики\\дубликат.tmp': 'Пробная запись. Можно удалить.',
  'Профили\\до.ini': 'station=Orion\nlimit=40\nmode=auto',
  'Профили\\после.ini': 'station=Orion\nlimit=64\nmode=auto',
  'Самостоятельная\\Заявка.txt': 'Заказ 17. Собери папку Выдача в корне практикума. Приложи полный журнал сеанса K7 с исходным именем. В сбои.txt сохрани только строки ERROR из этого журнала. В правка.txt сохрани сравнение штатного профиля (база.ini) с профилем сеанса K7. Имена файлов сеансов указаны в описи.',
  'Самостоятельная\\Опись.txt': 'Сеанс K3: север.log, север.ini\nСеанс K7: юг.log, юг.ini',
  'Самостоятельная\\север.log': '11:00 ERROR лампа\n11:01 OK лампа',
  'Самостоятельная\\юг.log': '12:00 OK тест\n12:01 ERROR буфер\n12:02 OK повтор\n12:03 ERROR таймер',
  'Самостоятельная\\база.ini': 'port=2\nbuffer=16',
  'Самостоятельная\\север.ini': 'port=4\nbuffer=16',
  'Самостоятельная\\юг.ini': 'port=2\nbuffer=32'
};

// Проверки возвращают описание первого недостающего результата.
const CmdCourse = {
  root() { return VFS.get(S.cmdCourse?.root); },
  node(path) { return VFS.resolve(path, this.root()?.id); },
  text(path, expected) {
    const n = this.node(path);
    return n?.type === 'file' && TEXT_FMTS.has(n.fmt) && typeof n.content === 'string' && n.content.replace(/\r\n/g, '\n').trimEnd() === expected;
  },
  resume(session) {
    let root = this.root();
    if (!root || !VFS.attached(root) || VFS.inBin(root)) {
      const d = P('D:');
      root = VFS.create(d.id, { type: 'folder', name: VFS.uniqueName(d.id, 'Школа CMD'), user: true });
      S.cmdCourse = { root: root.id, step: 0, cwd: root.id, samples: {} };
      for (const [path, content] of Object.entries(CMD_SAMPLES)) {
        const parts = path.split('\\'), name = parts.pop();
        const parent = Arch.mkdirp(pj(VFS.path(root.id), ...parts));
        const ext = name.split('.').pop();
        const n = Intake.makeFile(parent, name, ['ini', 'log'].includes(ext) ? ext : 'text', content);
        S.cmdCourse.samples[path] = n.id;
      }
      Store.save();
    }
    const cwd = VFS.get(S.cmdCourse.cwd);
    session.cwd = cwd && VFS.attached(cwd) && !VFS.inBin(cwd) ? cwd.id : root.id;
  },
  remember(session) { S.cmdCourse.cwd = session.cwd; Store.save(); },
  status() {
    if (!this.root() || !VFS.attached(this.root()) || VFS.inBin(this.root())) return 0;
    return CMD_STEPS.filter(step => !step.issue()).length;
  },
  bonusCard(onOpen) {
    const card = h(`<section class="cmd-bonus"><div><h3>Дополнительное задание · Практикум по терминалу</h3><p>${CMD_STEPS.length} упражнений по CMD. Научись находить файлы, отбирать строки журнала и сравнивать настройки двух версий.</p><small></small></div><button class="btn pri"></button></section>`);
    this.updateBonusCard(card);
    $('button', card).onclick = () => { if (onOpen) onOpen(); Apps.terminal.launch(null, true); };
    return card;
  },
  updateBonusCard(card) {
    const done = this.status(), total = CMD_STEPS.length;
    const started = this.root() && VFS.attached(this.root()) && !VFS.inBin(this.root());
    $('small', card).textContent = done === total ? `Практикум пройден · ${done} из ${total}` : `Выполнено ${done} из ${total}`;
    $('button', card).textContent = done === total ? 'Открыть пройденный практикум' : started ? 'Продолжить практикум' : 'Начать практикум';
  },
  mount(frame, session, win, focus, print) {
    const side = h('<aside class="cmd-guide"><div class="cmd-guide-head"><b>Практикум по CMD</b><span class="cmd-progress"></span></div><label>Упражнение <select aria-label="Выбрать упражнение"></select></label><div class="cmd-instruction"></div><p class="cmd-feedback" aria-live="polite"></p><div class="cmd-guide-actions"><button class="btn sm cmd-home">В корень практикума</button><button class="btn sm pri cmd-next"></button></div><details class="cmd-retry"><summary>Повторить курс</summary><p>Новая попытка создаст отдельную папку с исходными образцами. Предыдущие файлы останутся на диске.</p><button class="btn sm cmd-fresh">Начать новую попытку</button></details></aside>');
    frame.classList.add('learning'); frame.prepend(side);
    const state = S.cmdCourse, select = $('select', side);
    let index = clamp(state.step || 0, 0, CMD_STEPS.length - 1);
    const home = () => { session.cwd = this.root().id; this.remember(session); focus(); };
    const go = i => { index = state.step = i; home(); draw(); print('\nУпражнение ' + (i + 1) + '. ' + CMD_STEPS[i].title + '\n'); };
    const refresh = () => {
      const issues = CMD_STEPS.map(step => step.issue());
      const solved = issues.filter(issue => !issue).length;
      $('.cmd-progress', side).textContent = solved + ' / ' + CMD_STEPS.length;
      CMD_STEPS.forEach((step, i) => {
        const opt = select.options[i];
        opt.textContent = (issues[i] ? '' : '✓ ') + (i + 1) + '. ' + step.title;
      });
      const done = !issues[index], last = index === CMD_STEPS.length - 1;
      const fb = $('.cmd-feedback', side);
      fb.textContent = solved === CMD_STEPS.length ? 'Курс пройден. Все результаты проверены по виртуальным файлам.' : done ? '✓ Результат проверен.' : issues[index];
      fb.classList.toggle('ok', done);
      const next = $('.cmd-next', side);
      next.disabled = !done;
      next.textContent = last ? (solved === CMD_STEPS.length ? (Quest.cur() ? 'К делу ORION →' : 'К итогам расследования →') : 'К пропущенному шагу →') : 'Дальше →';
    };
    const draw = () => {
      const s = CMD_STEPS[index];
      $('.cmd-instruction', side).innerHTML = '<h3>' + esc(s.title) + '</h3><p>' + s.teach + '</p><h4>Попробуй сам</h4><p>' + s.task + '</p><details><summary>Подсказка</summary><p>' + esc(s.hint) + '</p></details><details><summary>Разбор по командам</summary><p>Начни в корне практикума. Вводи по одной строке.</p><pre>' + esc(s.solution.join('\n')) + '</pre></details>';
      select.value = String(index); refresh();
    };
    CMD_STEPS.forEach((_, i) => { select.add(new Option('', String(i))); });
    select.onchange = () => go(Number(select.value));
    $('.cmd-home', side).onclick = home;
    $('.cmd-fresh', side).onclick = async () => {
      if (!await Dialog.confirm('Начать практикум с первого упражнения в новой папке?', { title: 'Новая попытка' })) return;
      await win.close(true);
      delete S.cmdCourse;
      Apps.terminal.launch(null, true);
    };
    $('.cmd-next', side).onclick = () => {
      if (CMD_STEPS[index].issue()) { refresh(); return; }
      if (index < CMD_STEPS.length - 1) go(index + 1);
      else {
        const missing = CMD_STEPS.findIndex(s => s.issue());
        if (missing >= 0) go(missing);
        else { win.close(); if (S.finished && !Quest.cur()) Game.showFinal(); else Apps.detective.launch('task'); }
      }
    };
    win.cleanup.push(Bus.on('fs', refresh));
    draw();
  }
};

const CMD_STEPS = [
  {
    title: 'Первая команда',
    teach: 'Терминал принимает команды с клавиатуры. В приглашении слева от <code>&gt;</code> указан диск и открытая папка. Вводи только текст команды справа и нажимай Enter. Введи <code>help</code>, затем <code>dir</code>. Строки с пометкой &lt;ПАПКА&gt; обозначают каталоги. Первое слово строки — команда; после пробела идут её аргументы. Например, в <code>help dir</code> команда help получает имя dir и показывает справку по нему.',
    task: 'Подготовь рабочую папку <b>Моя смена</b> рядом с Входящими. Команда <code>mkdir "Моя смена"</code> создаст её. Ещё раз введи dir и найди новую строку. Можно открыть Проводник и увидеть ту же папку.',
    hint: 'Если в имени есть пробел, заключи всё имя в двойные кавычки. Команда help mkdir напомнит синтаксис.',
    solution: ['help mkdir', 'dir', 'mkdir "Моя смена"', 'dir'],
    issue: () => CmdCourse.node(CMD_OUT)?.type === 'folder' ? '' : 'Нужна папка Моя смена в корне практикума.'
  },
  {
    title: 'Путь и текущая папка',
    teach: '<code>cd Входящие</code> переносит на уровень ниже. <code>cd ..</code> поднимает на один уровень, <code>cd</code> без аргумента печатает полный путь. Абсолютный путь начинается с буквы диска. Относительный отсчитывается от папки в приглашении.',
    task: 'Перейди во <b>Входящие → Смена 2</b> и проверь приглашение. Внутри сохрани свой полный адрес командой <code>cd &gt; адрес.txt</code>. Знак &gt; направляет ответ команды в файл. Прочитай его через <code>type адрес.txt</code>, затем попробуй подняться на уровень.',
    hint: 'Каждый новый шаг начинается в корне практикума. Если потерялся, нажми «В корень практикума».',
    solution: ['cd Входящие', 'dir', 'cd "Смена 2"', 'cd > адрес.txt', 'type адрес.txt', 'cd ..'],
    issue: () => CmdCourse.text(pj(CMD_IN, 'адрес.txt'), VFS.path(CmdCourse.node(CMD_IN)?.id)) ? '' : 'В Смена 2 нужен адрес.txt с полным путём именно этой папки.'
  },
  {
    title: 'Найди файлы по маске',
    teach: '<code>dir *.log</code> показывает журналы. Звёздочка заменяет любое число символов, а <code>?</code> ровно один. Ключ <code>/b</code> оставляет в выводе только имена. Сравни <code>dir scan*.log</code> и <code>dir scan?.log</code> внутри Смена 2.',
    task: 'Сохрани в <b>Моя смена\\список.txt</b> имена журналов, у которых между scan и точкой ровно один символ. Нужны только имена, по одному на строку.',
    hint: 'Можно передать команде dir относительный путь с маской в конце и сразу отправить вывод в рабочую папку.',
    solution: ['dir /b "Входящие\\Смена 2\\scan?.log" > "Моя смена\\список.txt"'],
    issue() {
      const n = CmdCourse.node(pj(CMD_OUT, 'список.txt'));
      const list = String(n?.content || '').trim().toLowerCase().split(/\r?\n/).sort();
      return n?.fmt === 'text' && list.join('\n') === 'scan1.log\nscan2.log' ? '' : 'Проверь маску и /b. В списке нужны два имени и ни одной строки с размером.';
    }
  },
  {
    title: 'Прочитай заявку и сделай копию',
    teach: '<code>type "имя файла.txt"</code> выводит содержимое. У <code>copy</code> два аргумента: что копировать и куда положить копию. Если назначение — существующая папка, файл сохраняет имя.',
    task: 'Прочитай <b>Заявка оператора.txt</b> в Смена 2. По ней выбери нужный журнал и скопируй в Моя смена. Оба экземпляра должны содержать полный журнал.',
    hint: 'Из Смена 2 до корня практикума два уровня. Путь к рабочей папке оттуда начинается с ..\\..\\.',
    solution: ['cd "Входящие\\Смена 2"', 'type "Заявка оператора.txt"', 'copy scan2.log "..\\..\\Моя смена"'],
    issue: () => CmdCourse.text(pj(CMD_IN, 'scan2.log'), CMD_LOG) && CmdCourse.text(pj(CMD_OUT, 'scan2.log'), CMD_LOG) ? '' : 'Сверь заявку и проверь содержимое исходного журнала и копии.'
  },
  {
    title: 'Переименуй и перемести',
    teach: '<code>ren</code> меняет имя в пределах папки. Второй аргумент — только новое имя. <code>move</code> переносит файл, поэтому в исходной папке он исчезает. Стрелка ↑ возвращает прошлую команду для исправления.',
    task: 'В Черновиках есть <b>заметка.tmp</b>. Дай ей имя <b>канал.txt</b> и перенеси саму заметку в Моя смена. Проверь обе папки командой dir.',
    hint: 'Зайди в Черновики. После ren используй новое имя в команде move.',
    solution: ['cd Черновики', 'ren заметка.tmp канал.txt', 'move канал.txt "..\\Моя смена"', 'dir', 'dir "..\\Моя смена"'],
    issue: () => CmdCourse.node(pj(CMD_OUT, 'канал.txt'))?.id === S.cmdCourse.samples['Черновики\\заметка.tmp'] && CmdCourse.text(pj(CMD_OUT, 'канал.txt'), 'Резервный канал исправен.') ? '' : 'Исходная заметка должна оказаться в Моя смена под именем канал.txt.'
  },
  {
    title: 'Запиши две строки',
    teach: '<code>echo текст</code> выводит строку. Один знак <code>&gt;</code> записывает вывод заново, два знака <code>&gt;&gt;</code> добавляют его в конец. Попробуй сначала вывести фразу на экран.',
    task: 'В Моя смена создай <b>дежурство.txt</b>. В первой строке напиши <b>Смена открыта</b>, во второй — <b>Канал проверен</b>. Прочитай результат через type. Если осталась одна строка, восстанови первую и проверь оператор второй команды.',
    hint: 'Сначала создай первую строку через >, затем добавь вторую через >>.',
    solution: ['cd "Моя смена"', 'echo Смена открыта > дежурство.txt', 'echo Канал проверен >> дежурство.txt', 'type дежурство.txt'],
    issue: () => CmdCourse.text(pj(CMD_OUT, 'дежурство.txt'), 'Смена открыта\nКанал проверен') ? '' : 'В дежурство.txt нужны две строки в указанном порядке.'
  },
  {
    title: 'Выбери строки журнала',
    teach: 'Маска dir ищет имена файлов. <code>findstr</code> ищет текст внутри файла и выводит целые строки с совпадением. Попробуй <code>findstr /i "ok" scan2.log</code> в рабочей папке. Ключ /i позволяет искать без учёта регистра.',
    task: 'Из рабочей копии журнала отбери все предупреждения WARN. Сохрани строки целиком с временем, в исходном порядке, в <b>Моя смена\\сигналы.txt</b>.',
    hint: 'Сначала проверь фильтр на экране. Нажми ↑ и добавь перенаправление в сигналы.txt.',
    solution: ['cd "Моя смена"', 'findstr /i "warn" scan2.log', 'findstr /i "warn" scan2.log > сигналы.txt'],
    issue: () => CmdCourse.text(pj(CMD_OUT, 'сигналы.txt'), CMD_WARN) ? '' : 'В сигналы.txt должны быть обе строки WARN с отметками времени.'
  },
  {
    title: 'Сравни настройки',
    teach: '<code>fc</code> сравнивает два текста по строкам. Слева от различия (&lt;) стоит строка первого файла, справа (&gt;) — второго. Номер строки помогает инженеру найти изменение.',
    task: 'В папке Профили сравни <b>до.ini</b> с <b>после.ini</b>. Сохрани результат в <b>Моя смена\\различие.txt</b>. Прочитай, какой предел изменился и каким он стал.',
    hint: 'Порядок аргументов определяет направление сравнения: сначала старый профиль, затем новый.',
    solution: ['cd Профили', 'fc до.ini после.ini', 'fc до.ini после.ini > "..\\Моя смена\\различие.txt"'],
    issue: () => CmdCourse.text(pj(CMD_OUT, 'различие.txt'), 'Строка 2\n  < limit=40\n  > limit=64') ? '' : 'Нужен протокол сравнения старого профиля с новым.'
  },
  {
    title: 'Исправь ошибку в пути',
    teach: 'Если CMD пишет «Путь не найден», посмотри на приглашение, введи <code>cd</code> и <code>dir</code>. Затем проверь имя и кавычки. Для опыта попробуй <code>type Черновик\\дубликат.tmp</code> и найди опечатку по списку папок.',
    task: 'Прочитай временную запись <b>дубликат.tmp</b> в Черновиках. Удали её командой <code>del</code>. В учебной CMD файл перемещается в виртуальную Корзину. Сверься с dir, что убран нужный файл.',
    hint: 'Папка называется Черновики. del принимает путь к одному файлу.',
    solution: ['dir', 'dir Черновики', 'type Черновики\\дубликат.tmp', 'del Черновики\\дубликат.tmp', 'dir Черновики'],
    issue() {
      const n = VFS.get(S.cmdCourse.samples['Черновики\\дубликат.tmp']);
      return !n || VFS.inBin(n) ? '' : 'Временная запись ещё на диске. Проверь путь перед удалением.';
    }
  },
  {
    title: 'Самостоятельная смена',
    teach: 'Инженер передал новый заказ с двумя сеансами. Требования находятся в материалах дела. Спланируй порядок команд и перед сдачей прочитай созданные отчёты.',
    task: 'Открой <b>Самостоятельная\\Заявка.txt</b> и опись рядом с ней. Собери папку Выдача по заявке. Проверка сверяет выбранный журнал, строки сбоев и изменение профиля.',
    hint: 'Начни с type и dir. Сопоставь код сеанса с двумя именами из описи; фильтру и сравнению нужны разные исходники.',
    solution: ['type Самостоятельная\\Заявка.txt', 'type Самостоятельная\\Опись.txt', 'mkdir Выдача', 'cd Самостоятельная', 'copy юг.log ..\\Выдача', 'findstr ERROR юг.log > ..\\Выдача\\сбои.txt', 'fc база.ini юг.ini > ..\\Выдача\\правка.txt'],
    issue() {
      if (!CmdCourse.text('Выдача\\юг.log', CMD_SAMPLES['Самостоятельная\\юг.log']) || !CmdCourse.text('Самостоятельная\\юг.log', CMD_SAMPLES['Самостоятельная\\юг.log'])) return 'Проверь исходник и копию журнала требуемого сеанса.';
      if (!CmdCourse.text('Выдача\\сбои.txt', '12:01 ERROR буфер\n12:03 ERROR таймер')) return 'Проверь состав строк в сбои.txt.';
      if (!CmdCourse.text('Выдача\\правка.txt', 'Строка 2\n  < buffer=16\n  > buffer=32')) return 'Проверь пару профилей и порядок сравнения в правка.txt.';
      return VFS.children(CmdCourse.node('Выдача').id).length === 3 ? '' : 'Оставь в Выдаче только три файла из заявки.';
    }
  }
];
