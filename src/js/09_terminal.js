/* Подмножество CMD для виртуальной Windows. Все пути разрешает VFS. */
const CMD_HELP = {
  help: 'help [команда] — список команд или синтаксис одной команды',
  cd: 'cd [путь] — показать или сменить текущую папку. cd .. — на уровень вверх',
  dir: 'dir [/b] [путь или маска] — список файлов. /b оставляет только имена. * — любое число символов, ? — один символ',
  type: 'type файл — вывести текст файла',
  mkdir: 'mkdir путь — создать папку в существующем каталоге',
  copy: 'copy файл назначение — скопировать один файл в папку или под новым именем',
  ren: 'ren файл новое_имя — переименовать один файл в той же папке',
  move: 'move файл назначение — переместить один файл',
  del: 'del файл — в симуляторе отправить один файл в виртуальную Корзину',
  echo: 'echo текст — вывести строку. > файл.txt записывает вывод заново, >> файл.txt дописывает строку',
  findstr: 'findstr [/i] "текст" файл — выбрать строки с указанным фрагментом. /i игнорирует регистр',
  fc: 'fc файл1 файл2 — сравнить два текста по строкам. fc До.ini После.ini > отчёт.txt сохраняет различия',
  cls: 'cls — очистить экран. Файлы и текущая папка сохраняются'
};

const Terminal = {
  run(session, line) {
    if ((line.match(/"/g) || []).length % 2) throw Error('Закрой двойные кавычки в пути.');
    const tokens = line.match(/(?:"[^"]*"|[^\s">]+)+|>>?/g) || [];
    const cmd = (tokens.shift() || '').toLowerCase();
    let cwd = VFS.get(session.cwd);
    if (!cwd || !VFS.attached(cwd) || VFS.inBin(cwd)) cwd = P('D:');
    session.cwd = cwd.id;
    const unquote = s => s.replace(/"/g, '');
    const operator = tokens.findIndex(s => s === '>' || s === '>>');
    let outputName, append;
    if (operator >= 0) {
      if (!['cd', 'dir', 'type', 'echo', 'findstr', 'fc', 'help'].includes(cmd) || operator !== tokens.length - 2 || /^>+$/.test(tokens.at(-1))) {
        throw Error('Формат записи вывода: команда > отчёт.txt или команда >> отчёт.txt.');
      }
      outputName = unquote(tokens[operator + 1]); append = tokens[operator] === '>>';
      tokens.splice(operator);
    }
    const words = tokens.map(unquote);
    const pathOf = p => /^[\\/](?![\\/])/.test(p) ? VFS.drive(cwd).letter + ':' + p : p;
    const lookup = path => {
      const n = VFS.resolve(pathOf(path), cwd.id);
      if (!n || !['file', 'folder', 'drive'].includes(n.type) || VFS.inBin(n)) throw Error('Путь не найден: ' + path + '. Введи cd и dir, чтобы проверить расположение и имя.');
      return n;
    };
    const folder = n => {
      if (n.type === 'file') throw Error('Здесь нужна папка: ' + n.name);
      return n;
    };
    const readable = path => {
      const n = lookup(path);
      if (!TEXT_FMTS.has(n.fmt)) throw Error('Команда читает текстовые файлы.');
      return String(n.content ?? '');
    };
    const writable = n => {
      if (n.readonly || (n.type !== 'drive' && VFS.isProtected(n))) throw Error('Этот объект защищён от изменений.');
    };
    const count = (min, max = min) => {
      if (words.length < min || words.length > max) throw Error('Проверь аргументы. ' + CMD_HELP[cmd] + '. Пути с пробелами возьми в кавычки.');
    };
    const validateName = name => {
      const error = VFS.validName(name);
      if (error || /[. ]$/.test(name)) throw Error(error || 'Имя не может заканчиваться точкой или пробелом.');
    };
    const destination = (path, source, allowExisting = false) => {
      const clean = VFS.normPath(pathOf(path));
      const i = clean.lastIndexOf('\\');
      const existing = VFS.resolve(clean, cwd.id);
      const useFolder = source && existing && existing.type !== 'file';
      const parent = useFolder ? folder(lookup(clean)) : i < 0 ? cwd : folder(lookup(clean.slice(0, i)));
      const name = useFolder ? source.name : clean.slice(i + 1);
      validateName(name); writable(parent);
      const target = VFS.childByName(parent.id, name);
      if (target && !allowExisting) throw Error('Уже существует: ' + name + '. Проверь папку командой dir.');
      return { parent, name, target };
    };

    function execute() {
      const [a, b] = words;
      switch (cmd) {
        case 'help':
          count(0, 1);
          if (a) return Object.hasOwn(CMD_HELP, a.toLowerCase()) ? CMD_HELP[a.toLowerCase()] : 'Такой команды в учебной CMD нет.';
          return Object.values(CMD_HELP).join('\n');
        case 'cls': count(0); return '';
        case 'cd':
          if (a?.toLowerCase() === '/d') words.shift();
          count(0, 1);
          if (words.length) session.cwd = folder(lookup(words[0])).id;
          return VFS.path(session.cwd);
        case 'dir': {
          const bare = words[0]?.toLowerCase() === '/b';
          if (bare) words.shift();
          count(0, 1);
          const spec = pathOf(words[0] || '.').replace(/\//g, '\\');
          const i = spec.lastIndexOf('\\'), mask = /[*?]/.test(spec);
          const node = lookup(mask ? (i < 0 ? '.' : spec.slice(0, i)) : spec);
          const regex = filenamePattern(mask ? spec.slice(i + 1) : '*');
          const list = node.type === 'file' ? [node] : VFS.children(node.id).filter(n => (!n.hidden || S.settings.showHidden) && (!n.system || S.settings.showSystem) && regex.test(n.name));
          if (bare) return list.map(n => n.name).join('\n');
          return [VFS.path(node.id), ...list.map(n => (n.type === 'file' ? String(n.size) + ' Б' : '<ПАПКА>').padEnd(14) + n.name), 'Объектов: ' + list.length].join('\n');
        }
        case 'type': count(1); return readable(a);
        case 'echo': return words.join(' ');
        case 'mkdir': {
          count(1);
          const { parent, name } = destination(a);
          return VFS.path(Undo.group('Создание папки', () => VFS.create(parent.id, { type: 'folder', name, user: true })).id);
        }
        case 'copy': case 'move': case 'ren': case 'del': {
          count(cmd === 'del' ? 1 : 2);
          const src = lookup(a);
          if (src.type !== 'file') throw Error('Выбери один файл.');
          if (cmd !== 'copy') writable(src);
          if (cmd === 'del') {
            Undo.group('Удаление файла', () => VFS.trash(src.id)); return 'В Корзине: ' + src.name;
          }
          if (cmd === 'ren') {
            validateName(b);
            const other = VFS.childByName(src.parent, b);
            if (other && other.id !== src.id) throw Error('Уже существует: ' + b);
            Undo.group('Переименование файла', () => VFS.rename(src.id, b)); return VFS.path(src.id);
          }
          const { parent, name } = destination(b, src);
          if (cmd === 'move') return VFS.path(Undo.group('Перемещение файла', () => VFS.move(src.id, parent.id, name)).id);
          return VFS.path(Undo.group('Копирование файла', () => VFS.clone(src.id, parent.id, name)).id);
        }
        case 'findstr': {
          const fold = a?.toLowerCase() === '/i';
          if (fold) words.shift();
          count(2);
          const norm = s => fold ? s.toLowerCase() : s;
          return readable(words[1]).split(/\r?\n/).filter(s => norm(s).includes(norm(words[0]))).join('\n');
        }
        case 'fc': {
          count(2);
          const left = readable(a).split(/\r?\n/), right = readable(b).split(/\r?\n/), diff = [];
          for (let i = 0; i < Math.max(left.length, right.length); i++) {
            if (left[i] !== right[i]) diff.push('Строка ' + (i + 1) + '\n  < ' + (left[i] ?? '[конец файла]') + '\n  > ' + (right[i] ?? '[конец файла]'));
          }
          return diff.join('\n') || 'Тексты совпадают.';
        }
        default: throw Error('Неизвестная команда. Введи help для справки.');
      }
    }

    const result = execute();
    if (outputName === undefined) return result;
    const { parent, name, target } = destination(outputName, null, true);
    if (!name.toLowerCase().endsWith('.txt')) throw Error('Для текстового вывода укажи расширение .txt.');
    if (target) {
      writable(target);
      if (target.type !== 'file' || target.fmt !== 'text') throw Error('Для вывода нужен обычный текстовый файл.');
    }
    const prior = append && target ? String(target.content || '') : '';
    const content = prior + (prior && !prior.endsWith('\n') ? '\n' : '') + result;
    const report = Undo.group('Сохранение вывода', () => {
      if (target) { VFS.write(target.id, content); return target; }
      return VFS.create(parent.id, { name, type: 'file', fmt: 'text', content, size: VFS.sizeOfContent(content), user: true });
    });
    return VFS.path(report.id);
  }
};

registerApp('terminal', {
  name: 'Терминал (CMD)', icon: ICON.console,
  launch(start, learn = false) {
    const session = { cwd: start || P('D:').id };
    return WM.open({
      app: 'terminal', single: learn ? 'cmd-course' : undefined,
      title: learn ? 'Практикум по командной строке' : 'Терминал · учебная CMD',
      icon: ICON.console, w: learn ? 1020 : 790, h: learn ? 650 : 500,
      body: (b, w) => {
        if (learn) CmdCourse.resume(session);
        b.innerHTML = '<div class="cmd-layout"><div class="term"><pre role="log" aria-live="polite"></pre><form><span class="term-prompt"></span><input aria-label="Введите команду" spellcheck="false" autocomplete="off"></form></div></div>';
        const frame = $('.cmd-layout', b), output = $('pre', b), input = $('input', b), prompt = $('.term-prompt', b), form = $('form', b);
        const history = [];
        let pos = 0;
        const update = () => { prompt.textContent = VFS.path(session.cwd) + '>'; };
        const print = msg => { output.textContent += msg; output.scrollTop = output.scrollHeight; };
        if (learn) CmdCourse.mount(frame, session, w, () => { update(); input.focus(); }, print);
        else if (!start || !Quest.cur()) {
          const button = h('<button class="btn cmd-course-entry">Практикум по CMD с нуля →</button>');
          frame.prepend(button); button.onclick = () => Apps.terminal.launch(null, true);
        }
        print('Введи команду и нажми Enter. help — справка, ↑ и ↓ — история команд.\n');
        form.onsubmit = e => {
          e.preventDefault();
          const line = input.value.trim();
          if (!line) return;
          history.push(line); pos = history.length;
          print('\n' + prompt.textContent + ' ' + line + '\n');
          try {
            const result = Terminal.run(session, line);
            if (line.toLowerCase() === 'cls') output.textContent = '';
            else print((result || '(пустой вывод)') + '\n');
          } catch (err) { print(err.message + '\n'); }
          if (learn) CmdCourse.remember(session);
          update(); input.value = ''; output.scrollTop = output.scrollHeight;
        };
        input.onkeydown = e => {
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
          e.preventDefault(); pos = clamp(pos + (e.key === 'ArrowUp' ? -1 : 1), 0, history.length);
          input.value = history[pos] || '';
        };
        update(); input.focus();
      }
    });
  }
});
