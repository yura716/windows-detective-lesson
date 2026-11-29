// Собирает все модули из src/ в один автономный index.html
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, 'src');
const read = f => fs.readFileSync(path.join(src, f), 'utf8');

const css = fs.readdirSync(path.join(src, 'css')).filter(f => f.endsWith('.css')).sort()
  .map(f => `/* ==== ${f} ==== */\n` + read('css/' + f)).join('\n');
const js = fs.readdirSync(path.join(src, 'js')).filter(f => f.endsWith('.js')).sort()
  .map(f => `// ==== ${f} ====\n` + read('js/' + f)).join('\n');

const html = read('template.html')
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => js);

fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('index.html:', (html.length / 1024).toFixed(1), 'KB');
