const INTAKE_SAMPLES = ['B.log', 'До.ini', 'После.ini'];
const DIFF_REPORT = 'Строка 3\n  < reserve_kib=4\n  > reserve_kib=8';

function intakeSourceOK(name) {
  const file = P(Intake.path('Исходники', name));
  return file?.type === 'file' && file.content === LAB_FILES[name];
}
function intakeCopyOK(file, name) {
  const ext = name.split('.').pop();
  return file?.type === 'file' && file.fmt === ext && file.content === LAB_FILES[name];
}
function intakeDiffOK(file) {
  if (file?.fmt !== 'text') return false;
  const norm = s => String(s).split(/\r?\n/).map(line => line.trim()).join('\n').trim();
  return norm(file.content) === norm(DIFF_REPORT);
}

function archiveIssue() {
  const archive = P(Intake.path('Досье.zip'));
  if (archive?.fmt !== 'zip' || !Array.isArray(archive.content?.entries)) return 'Рядом с папкой Досье нужен файл Досье.zip.';
  const entries = archive.content.entries;
  if (entries.length !== 1 || entries[0].type !== 'folder' || entries[0].name.toLowerCase() !== 'досье') return 'Сожми саму папку Досье целиком.';
  const children = entries[0].children || [];
  const find = (list, name) => list.find(n => n.name.toLowerCase() === name.toLowerCase());
  const sheets = find(children, 'Листы')?.children || [];
  for (const sheet of Intake.allSheets) {
    const issues = Intake.issues(sheet, find(sheets, sheet.file));
    if (issues.length) return 'В архиве проверь ' + sheet.file + ', поле «' + issues[0][0] + '». После исправления собери архив заново.';
  }
  const evidence = find(children, 'Улики')?.children || [];
  for (const name of INTAKE_SAMPLES) {
    if (!intakeCopyOK(find(evidence, name), name)) return 'В архивной папке Улики проверь ' + name + '.';
    if (!intakeSourceOK(name)) return 'Верни исходный файл ' + name + ' в папку Исходники.';
  }
  if (!intakeDiffOK(find(evidence, 'Сравнение.txt'))) return 'В архивную папку Улики нужен текст сравнения двух профилей.';
  if (evidence.length !== 4 || sheets.length !== Intake.allSheets.length || children.length !== 2) return 'Проверь состав Досье: только Листы и Улики, без лишних экземпляров.';
  return '';
}

const terminalAction = { label: 'Открыть терминал в папке приёмки', run: () => Apps.terminal.launch(P(Intake.path())?.id) };
const evidencePath = name => Intake.path('Досье', 'Улики', name);
function sampleTask(id, title, prompt, names, hints) {
  return {
    id, title, desc: prompt, xp: 45, action: terminalAction, hints, solution: hints[2],
    check: () => names.every(n => intakeSourceOK(n) && intakeCopyOK(P(evidencePath(n)), n)),
    feedback: () => 'Подходящих копий с сохранённым оригиналом: ' + names.filter(n => intakeSourceOK(n) && intakeCopyOK(P(evidencePath(n)), n)).length + ' из ' + names.length + '.',
    solve: () => {
      const dest = SV.dir(Intake.path('Досье', 'Улики'));
      for (const name of names) {
        const src = P(Intake.path('Исходники', name)), prior = VFS.childByName(dest.id, name);
        if (prior) VFS.purge(prior.id);
        if (src) VFS.clone(src.id, dest.id, name);
      }
    }
  };
}

CHAPTERS.push(
  {
    title: 'Телеметрия ORION', intro: 'Игра запустилась. Для демонстрационного стенда осталась приёмка: инженер прислал параметры одного сеанса. Рассчитай, что поместится на карту и сколько займёт передача по радио.',
    skills: 'Биты и байты · объём изображения и звука · ёмкость и скорость передачи',
    tasks: MEASURE_SHEETS.map(sheet => Intake.sheetTask(sheet))
  },
  {
    title: 'Байты бортового журнала', intro: 'Оператор ищет пакет своего сеанса. В заявке числа десятичные, на индикаторе двоичные, а регистратор пишет шестнадцатеричные. Подготовь значения для отбора записи.',
    skills: 'Перевод между основаниями 2, 10 и 16 · разряды и флаги · контрольная сумма',
    tasks: RADIX_SHEETS.map(sheet => Intake.sheetTask(sheet))
  },
  {
    title: 'Приёмка и сдача досье', intro: 'Три пакета похожи, а после обновления на карте внезапно кончилось место. Найди нужный пакет, сравни два профиля и передай инженеру архив с доказательствами.',
    skills: 'Пути и маски в CMD · копирование · построчное сравнение · проверка архивного снимка',
    tasks: [
      {
        id: 'intake_folder', title: 'Подготовь каталог улик', lesson: 'terminal', xp: 30, action: { label: 'Пройти практикум по CMD', run: () => Apps.terminal.launch(null, true) },
        reference: terminalAction,
        desc: 'Если впервые видишь командную строку, начни с практикума. Для работы над делом нажми «Открыть терминал в папке приёмки». Введи <code>dir</code>, найди Досье и перейди туда через <code>cd</code>. Посмотри, где хранятся рабочие листы, затем создай рядом с ними папку <b>Улики</b>. Для следующего задания кнопка откроет новую консоль в папке приёмки.',
        check: () => P(Intake.path('Досье', 'Улики'))?.type === 'folder',
        hints: ['dir показывает содержимое текущей папки.', 'cd Досье переводит в папку с листами.', 'В папке приёмки выполни по одной команде: cd Досье, затем mkdir Улики.'],
        solution: 'cd Досье → mkdir Улики', solve: () => SV.dir(Intake.path('Досье', 'Улики'))
      },
      sampleTask('intake_packet', 'Отбери запись нужного сеанса',
        'Из папки приёмки перейди в <code>Исходники</code>. Найди журналы маской <code>dir *.log</code> и прочитай их через <code>type</code>. Сопоставь номер сеанса и контрольный байт с листами 08 и 09. Скопируй подходящий журнал в <code>Досье\\Улики</code> под исходным именем. В архив попадёт ровно один журнал.',
        ['B.log'], ['Одна запись относится к соседнему сеансу. У другой ошибка в контрольном байте.', 'В нужной записи session=4B и check=2E.', 'Из Исходников: copy B.log ..\\Досье\\Улики']),
      sampleTask('intake_profiles', 'Сохрани обе версии профиля',
        'В Исходниках есть настройки до и после обновления. Найди их маской <code>*.ini</code>. Скопируй обе версии в <code>Досье\\Улики</code> с исходными именами. У инженера должны остаться и оригиналы, и рабочие копии.',
        ['До.ini', 'После.ini'], ['Команда dir принимает маску имени.', 'Из Исходников путь к папке улик начинается с двух точек.', 'Из Исходников: copy До.ini ..\\Досье\\Улики и затем copy После.ini ..\\Досье\\Улики.']),
      {
        id: 'intake_diff', title: 'Зафиксируй различие в настройках', xp: 45, action: terminalAction,
        desc: 'Перейди в <code>Досье\\Улики</code>. Сравни рабочие копии командой <code>fc</code>, сначала старую версию, затем новую. Направь вывод в файл <code>Сравнение.txt</code> с помощью <code>&gt;</code>. Прочитай файл через <code>type</code> и найди номер изменившейся строки.',
        check: () => intakeDiffOK(P(evidencePath('Сравнение.txt'))),
        hints: ['fc сравнивает строки двух файлов по порядку.', 'После имён файлов поставь пробел, знак > и имя нового отчёта.', 'Из папки Улики: fc До.ini После.ini > Сравнение.txt'],
        solution: 'cd Досье\\Улики → fc До.ini После.ini > Сравнение.txt',
        solve: () => {
          const dest = SV.dir(Intake.path('Досье', 'Улики'));
          const node = P(evidencePath('Сравнение.txt')) || Intake.makeFile(dest, 'Сравнение.txt', 'text', '');
          VFS.write(node.id, DIFF_REPORT);
        }
      },
      Intake.sheetTask(LAB_DIAGNOSIS),
      {
        id: 'intake_zip', title: 'Передай досье на приёмку', xp: 100,
        get desc() { return 'В Проводнике открой <code>' + esc(Intake.path()) + '</code>. В папке Досье должны быть только Листы (десять заполненных листов) и Улики (журнал нужного сеанса, два профиля и Сравнение.txt). Сожми всю папку Досье в ZIP. Оставь <b>Досье.zip</b> рядом с ней. Приёмка читает файлы внутри архива.'; },
        action: { label: 'Открыть папку приёмки', run: () => Apps.explorer.launch(P(Intake.path())?.id) },
        check: () => !archiveIssue(), feedback: () => esc(archiveIssue()),
        hints: ['Открой Досье и сверь обе вложенные папки с заданием.', 'Вернись на уровень выше. Вызови контекстное меню самой папки Досье.', 'ПКМ по Досье → Сжать в ZIP-файл. Если исправляешь лист после сжатия, убери старый ZIP и сожми папку заново.'],
        solution: 'Сжать папку Досье с десятью заполненными листами и четырьмя уликами в Досье.zip рядом с исходной папкой.',
        solve: () => {
          const old = P(Intake.path('Досье.zip'));
          if (old) VFS.trash(old.id);
          FileOps.compress([P(Intake.path('Досье')).id], P(Intake.path()).id, 'Досье.zip');
        }
      }
    ]
  }
);
