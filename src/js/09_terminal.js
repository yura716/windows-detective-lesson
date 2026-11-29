/* Учебная командная строка работает с теми же узлами, что и Проводник. */
const Terminal = {
  help: [
    'dir [папка или маска]   список объектов и точные размеры в байтах',
    'cd [путь]              перейти в папку или узнать текущий путь',
    'type файл              прочитать текстовый файл',
    'mkdir папка            создать одну папку',
    'copy файл назначение   скопировать файл в папку или под новым именем',
    'fc файл1 файл2         сравнить строки двух текстовых файлов',
    'fc файл1 файл2 > отчёт.txt   записать различия в новый текстовый файл',
    'cls                    очистить экран',
    'Пути с пробелами заключай в двойные кавычки. .. означает родительскую папку.'
  ].join('\n'),

  run(session, line) {
    if ((line.match(/"/g) || []).length % 2) throw Error('Закрой двойные кавычки в пути.');
    const words = (line.match(/(?:"[^"]*"|[^\s"]+)+/g) || []).map(s => s.replace(/"/g, ''));
    const cmd = (words.shift() || '').toLowerCase();
    let cwd = VFS.get(session.cwd);
    if (!cwd || !VFS.attached(cwd) || VFS.inBin(cwd)) cwd = P('D:');
    session.cwd = cwd.id;
    const [a, b] = words;
    const lookup = path => {
      const n = VFS.resolve(path, cwd.id);
      if (!n || !['file', 'folder', 'drive'].includes(n.type) || VFS.inBin(n)) throw Error('Путь не найден: ' + path);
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
    const count = (min, max = min) => {
      if (words.length < min || words.length > max) throw Error('Проверь аргументы. Справка: help. Пути с пробелами возьми в кавычки.');
    };
    const destination = (path, source) => {
      const clean = VFS.normPath(path);
      const i = clean.lastIndexOf('\\');
      const existing = VFS.resolve(clean, cwd.id);
      const useFolder = source && existing && existing.type !== 'file';
      const parent = folder(useFolder ? lookup(clean) : i < 0 ? cwd : lookup(clean.slice(0, i)));
      const name = useFolder ? source.name : clean.slice(i + 1);
      const invalid = VFS.validName(name);
      if (invalid || /[. ]$/.test(name)) throw Error(invalid || 'Имя не может заканчиваться точкой или пробелом.');
      if ((parent.type !== 'drive' && VFS.isProtected(parent)) || VFS.inBin(parent)) throw Error('Эта папка защищена.');
      if (VFS.childByName(parent.id, name)) throw Error('Уже существует: ' + name + '. Выбери другое имя.');
      return { parent, name };
    };
    switch (cmd) {
      case 'help': count(0); return this.help;
      case 'cls': count(0); return '';
      case 'cd': {
        count(0, 1);
        if (a) session.cwd = folder(lookup(a)).id;
        return VFS.path(session.cwd);
      }
      case 'dir': {
        count(0, 1);
        const spec = (a || '.').replace(/\//g, '\\');
        const i = spec.lastIndexOf('\\');
        const mask = /[*?]/.test(spec);
        const dir = folder(lookup(mask ? (i < 0 ? '.' : spec.slice(0, i)) : spec));
        // При отсутствии разделителя маска относится к текущей папке.
        const pattern = mask ? spec.slice(i + 1) : '*';
        const regex = filenamePattern(pattern);
        const list = VFS.children(dir.id).filter(n => (!n.hidden || S.settings.showHidden) && (!n.system || S.settings.showSystem) && regex.test(n.name));
        return [VFS.path(dir.id), ...list.map(n => (n.type === 'file' ? String(n.size) + ' Б' : '<ПАПКА>').padEnd(14) + n.name), 'Объектов: ' + list.length].join('\n');
      }
      case 'type': count(1); return readable(a);
      case 'mkdir': {
        count(1);
        const { parent, name } = destination(a);
        return VFS.path(Undo.group('Создание папки', () => VFS.create(parent.id, { type: 'folder', name, user: true })).id);
      }
      case 'copy': {
        count(2);
        const src = lookup(a);
        if (src.type !== 'file') throw Error('Выбери один файл для копирования.');
        const { parent, name } = destination(b, src);
        return VFS.path(Undo.group('Копирование файла', () => VFS.clone(src.id, parent.id, name)).id);
      }
      case 'fc': {
        if (words.length !== 2 && !(words.length === 4 && words[2] === '>')) throw Error('Формат: fc файл1 файл2 [> отчёт.txt]');
        const left = readable(a).split(/\r?\n/), right = readable(b).split(/\r?\n/), diff = [];
        for (let i = 0; i < Math.max(left.length, right.length); i++) {
          if (left[i] !== right[i]) diff.push('Строка ' + (i + 1) + '\n  < ' + (left[i] ?? '[конец файла]') + '\n  > ' + (right[i] ?? '[конец файла]'));
        }
        const result = diff.join('\n') || 'Тексты совпадают.';
        if (words.length === 2) return result;
        const { parent, name } = destination(words[3]);
        if (!name.toLowerCase().endsWith('.txt')) throw Error('Для отчёта укажи расширение .txt.');
        const report = Undo.group('Сохранение сравнения', () => VFS.create(parent.id, { name, type: 'file', fmt: 'text', content: result, size: VFS.sizeOfContent(result), user: true }));
        return VFS.path(report.id);
      }
      default: throw Error('Неизвестная команда. Введи help для справки.');
    }
  }
};

registerApp('terminal', {
  name: 'Терминал (CMD)', icon: ICON.console,
  launch(start) {
    const session = { cwd: start || P('D:').id };
    return WM.open({
      app: 'terminal', title: 'Терминал · учебная CMD', icon: ICON.console, w: 790, h: 500,
      body: b => {
        b.innerHTML = '<div class="term"><pre role="log" aria-live="polite"></pre><form><span class="term-prompt"></span><input aria-label="Введите команду" spellcheck="false" autocomplete="off"></form></div>';
        const output = $('pre', b), input = $('input', b), prompt = $('.term-prompt', b), form = $('form', b);
        output.textContent = 'Учебная CMD · help — список команд. Стрелки ↑ и ↓ — история.\n';
        const history = [];
        let pos = 0;
        const update = () => { prompt.textContent = VFS.path(session.cwd) + '>'; };
        form.onsubmit = e => {
          e.preventDefault();
          const line = input.value.trim();
          if (!line) return;
          history.push(line); pos = history.length;
          output.textContent += '\n' + prompt.textContent + ' ' + line + '\n';
          try {
            const result = Terminal.run(session, line);
            if (line.toLowerCase() === 'cls') output.textContent = '';
            else output.textContent += result + '\n';
          } catch (err) { output.textContent += err.message + '\n'; }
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
