/* ============ НАЧАЛЬНОЕ СОДЕРЖИМОЕ КОМПЬЮТЕРА ============ */
const FT_KNOWN = new Set(['txt', 'log', 'ini', 'docx', 'pdf', 'png', 'jpg', 'jpeg', 'gif', 'mp3', 'wav', 'mp4', 'exe', 'dll', 'bat', 'zip', 'rar', '7z', 'json', 'html', 'sys', 'ttf']);
const PATHS = {
  ORION: 'D:\\NexusGames\\Projects\\ORION',
  TEMP: 'C:\\Users\\Max\\Downloads\\temp_update',
  INBOX: 'D:\\NexusGames\\Shared\\Входящие',
  LAB: 'D:\\NexusGames\\Shared\\Лаборатория',
  BACKUP: 'D:\\Backup_ORION',
  DESKTOP: 'C:\\Users\\Max\\Desktop',
  DOWNLOADS: 'C:\\Users\\Max\\Downloads',
  DOCS: 'C:\\Users\\Max\\Documents'
};
const MB = 1024 * 1024, KB = 1024, GB = 1024 * MB;

/* ---------- тексты файлов ---------- */
const TXT = {
  tasks: `ЗАДАЧИ НА НЕДЕЛЮ (Макс)
==========================
[x] Доделать 3-й уровень ORION («Сердце звезды»)
[x] 26.11 вечером — бэкап проекта (скрипт backup.bat)
[ ] Проверить новый NexusUpdater 2.3 — на тестовой машине
    он вёл себя странно, писал «путь не найден»!
[ ] Презентация ORION — 30.11, 12:00
[ ] Купить корм Барсику`,
  passwords: `Ха! Попался :)

Настоящие пароли никогда не хранят в обычном текстовом файле
на рабочем столе или в «Документах»: любой, кто сядет за этот
компьютер, сможет их прочитать.

Для паролей существуют менеджеры паролей — они хранят данные
в зашифрованном виде.

                       — Игорь, системный администратор NEXUS`,
  hotkeys: `ГОРЯЧИЕ КЛАВИШИ WINDOWS — ШПАРГАЛКА
====================================
Ctrl + C          — копировать
Ctrl + X          — вырезать
Ctrl + V          — вставить
Ctrl + A          — выделить всё
Ctrl + Z          — отменить последнее действие
F2                — переименовать
Delete            — удалить (в корзину)
Shift + Delete    — удалить навсегда (осторожно!)
Ctrl + Shift + N  — новая папка
Enter             — открыть выделенное
Backspace         — вернуться назад
Ctrl + клик       — выделять файлы по одному
Shift + клик      — выделить диапазон файлов`,
  backupBat: `@echo off
rem ===== Ежевечерний бэкап проекта ORION (Макс) =====
set SRC=D:\\NexusGames\\Projects\\ORION
set DST=D:\\Backup_ORION
set NAME=ORION_backup_%date%.zip

if not exist "%SRC%\\Levels" (
  echo ОШИБКА: папка Levels не найдена. Бэкап отменён,
  echo чтобы не испортить старые копии!
  exit /b 1
)
echo Архивирую Build, Levels, Config...
nexarc a "%DST%\\%NAME%" "%SRC%\\Build" "%SRC%\\Levels" "%SRC%\\Config"
rem прячем папку с бэкапами, чтобы её случайно не удалили
attrib +h "%DST%"
echo Готово!`,
  cleanupBat: `@echo off
rem Очистка временных файлов пользователя
del /q "%LOCALAPPDATA%\\Temp\\*.tmp"
echo Временные файлы удалены.`,
  buildAllBat: `@echo off
rem Сборка всех проектов NEXUS (учебный пример)
echo Компиляция ORION...
echo Компиляция KRAKEN...
echo Сборка завершена.
pause`,
  checkBat: `@echo off
title ORION Build Checker
rem Проверяет, что структура проекта совпадает с манифестом
rem Docs\\asset_list.txt. Ничего не изменяет — только читает.
echo Проверка структуры проекта ORION...
for %%F in (Build\\ORION.exe Build\\orion_core.dll Assets\\Images\\hero_ship.png ...) do (
  if exist "%%F" (echo [OK] %%F) else (echo [НЕТ] %%F)
)
pause`,
  orionReadme: `ORION — космический шутер от NEXUS GAMES
========================================
Версия: 1.0 (релиз-кандидат)
Презентация: 30.11.2026

Структура проекта описана в файле Docs\\asset_list.txt
Перед сборкой запускайте check_build.bat`,
  assetList: `ПРОЕКТ ORION — СТРУКТУРА ПАПОК (манифест сборки v1.0)
=====================================================
Правила:
 • Имена файлов — латиницей, без пробелов, в нижнем регистре.
 • Каждый тип ресурсов лежит в своей папке.
 • Временных файлов (*.tmp) в проекте быть не должно.

ORION\\
├── Build\\
│   ├── ORION.exe            — сама игра
│   └── orion_core.dll       — игровой движок (версия 1.0!)
├── Assets\\
│   ├── Images\\
│   │   ├── hero_ship.png    — корабль игрока
│   │   ├── asteroid.png
│   │   ├── nebula_bg.jpg    — фон
│   │   ├── explosion.gif
│   │   └── logo.png         — логотип игры
│   └── Audio\\
│       ├── laser.wav
│       ├── engine_loop.wav
│       └── main_theme.mp3
├── Config\\
│   ├── game_settings.json   — рабочая версия 1.0
│   └── keybinds.json
├── Levels\\
│   ├── level1.json
│   ├── level2.json
│   └── level3.json
└── Docs\\
    ├── design_doc.docx
    ├── story.docx
    └── asset_list.txt       — этот файл

Проверка: запустите ORION\\check_build.bat`,
  readmeAssets: `Ассеты ORION v1.0 — от Лены (графика) и Димы (звук)

Картинки:
  hero ship final FINAL.png — корабль игрока. Да, имя ужасное,
                              переименуйте по манифесту :)
  Безымянный.png            — это НОВЫЙ ЛОГОТИП игры! Не успела
                              переименовать — нужно имя logo.png
  asteroid.png, nebula_bg.jpg, explosion.gif — готовы

Звуки (Дима): laser.wav, engine_loop.wav, main_theme.mp3
«main_theme - копия.mp3» — случайный дубликат, его можно удалить.`,
  settingsBad: `{
  "game": "ORION",
  "version": "1.0",
  "resolution": [1920, 1080],
  "fullscreen": true,
  "volume": { "music": 0.8, "sfx": `,
  settingsGood: `{
  "game": "ORION",
  "version": "1.0",
  "resolution": [1920, 1080],
  "fullscreen": true,
  "volume": { "music": 0.8, "sfx": 1.0 },
  "difficulty": "normal",
  "start_level": "level1.json"
}`,
  settingsOld: `{
  "game": "ORION",
  "version": "0.8",
  "resolution": [1280, 720],
  "levels": 2
}`,
  keybinds: `{
  "move_left": "A",
  "move_right": "D",
  "fire": "Space",
  "pause": "Esc"
}`,
  level: (n, name, a, boss) => `{
  "level": ${n},
  "name": "${name}",
  "asteroids": ${a},
  "speed": ${1 + n * 0.4},
  "boss": ${boss ? '"Пожиратель звёзд"' : 'null'}
}`,
  version10: '1.0.0-rc',
  version08: '0.8.0',
  updIni: `; ======================================
; NexusUpdater 2.3 — файл настроек
; ======================================
[General]
Version=2.3.0
Schedule=Daily 02:00

[Paths]
Source=\\\\nexus-srv\\updates\\orion
Destination=D:\\NexusGames\\Project\\ORION\\Assets
Fallback=C:\\Users\\Max\\Downloads\\temp_update
BackupPath=D:\\Backup_ORION

[Options]
CleanupLogs=true   ; удалять журнал ошибок после работы`,
  updHistory: `[2026-11-06 02:00:04] NexusUpdater 2.2.1: патч 1.0.1 → D:\\NexusGames\\Projects\\ORION\\Assets ... OK
[2026-11-13 02:00:03] NexusUpdater 2.2.1: патч 1.0.2 → D:\\NexusGames\\Projects\\ORION\\Assets ... OK
[2026-11-20 02:00:05] NexusUpdater 2.2.1: патч 1.0.3 → D:\\NexusGames\\Projects\\ORION\\Assets ... OK
[2026-11-26 23:10:41] Программа обновлена до версии 2.3.0. Настройки перенесены автоматически.
[2026-11-27 02:00:01] NexusUpdater 2.3.0: патч 1.0.4 ... ЗАВЕРШЕНО С ОШИБКАМИ (подробности в updater_error.log)`,
  updErr: `[2026-11-27 02:00:01] NexusUpdater 2.3.0 — запуск по расписанию
[2026-11-27 02:00:02] Чтение настроек: C:\\Program Files\\NexusUpdater\\settings.ini
[2026-11-27 02:00:03] Источник: \\\\nexus-srv\\updates\\orion\\patch_1.0.4
[2026-11-27 02:00:05] Загрузка патча... 100% (48,2 МБ)
[2026-11-27 02:03:12] ОШИБКА: путь назначения не найден:
                      D:\\NexusGames\\Project\\ORION\\Assets
[2026-11-27 02:03:12] ПРЕДУПРЕЖДЕНИЕ: включён аварийный режим
[2026-11-27 02:04:40] Ресурсы перемещены во временную папку:
                      C:\\Users\\Max\\Downloads\\temp_update
[2026-11-27 02:04:41] ОШИБКА: game_settings.json записан не полностью (обрыв записи)
[2026-11-27 02:04:43] Удалён НАВСЕГДА: D:\\NexusGames\\Projects\\ORION\\Build\\orion_core.dll
                      (замена новой версией не удалась)
[2026-11-27 02:04:44] Удалена папка: D:\\NexusGames\\Projects\\ORION\\Levels
[2026-11-27 02:05:02] Страховочная копия: D:\\Backup_ORION\\ORION_backup_2026-11-27_auto.zip
[2026-11-27 02:05:03] ОШИБКА: исходные папки пусты — в архив попал только журнал
[2026-11-27 02:05:04] Очистка (CleanupLogs=true): журнал ошибок перемещён в корзину
[2026-11-27 02:05:05] Обновление завершено с ошибками (код 0x80070003 — путь не найден)`,
  crash: `=========== ORION CRASH REPORT ===========
Время:       27.11.2026 09:15:22
Программа:   D:\\NexusGames\\Projects\\ORION\\Build\\ORION.exe
Ошибка:      Не удалось загрузить библиотеку orion_core.dll
             (файл не найден)
Также:       папка Assets пуста; файлы уровней (Levels) не найдены
Совет:       восстановите файлы из резервной копии
==========================================`,
  draft: `Игорь, привет!

Поставил себе на тестовую машину новый NexusUpdater 2.3.
Он почему-то пишет в лог «путь назначения не найден».
Подозреваю, что при переходе на 2.3 в settings.ini слетел
путь к проекту. Глянь, пожалуйста, ДО ночного запуска!

Бэкап проекта на всякий случай сделал сегодня в 18:40 —
лежит там же, где всегда (D:\\Backup_ORION, папка скрытая).

— Макс
(черновик, 26.11.2026 19:10 — решил лучше позвонить)`,
  maxNote: `Если ты это читаешь — значит, что-то пошло не так :)

Здесь лежат резервные копии проекта ORION, которые делает
мой скрипт C:\\Users\\Max\\Documents\\Скрипты\\backup.bat.
Папку я скрыл, чтобы её случайно не удалили при уборке.

Архивы называются по дате: ORION_backup_ГГГГ-ММ-ДД.zip
В бэкап попадает код (Build), уровни (Levels) и настройки (Config).
Графику и звуки не копирую — они большие, оригиналы у Лены и Димы.

Совет: перед восстановлением сравни архивы —
дату, размер и содержимое. Самый новый — не всегда самый правильный!

                                                    — Макс`,
  autoErr: `[2026-11-27 02:05:02] NexusUpdater: создание страховочной копии
[2026-11-27 02:05:03] ОШИБКА: папки Build, Levels, Config пусты или не найдены
[2026-11-27 02:05:03] В архив добавлен только этот журнал.`,
  meeting: `ПЛАНЁРКА 25.11.2026
Присутствовали: Анна, Игорь, Лена, Дима, Макс

1. Презентация ORION — 30.11. Отвечает: Анна.
2. Третий уровень готов (Макс). Ассеты — Лена, звук — Дима.
3. Игорь: в ночь на 27.11 ставим NexusUpdater 2.3 и патч 1.0.4.
4. Проект KRAKEN — заморожен до января.`,
  devSecret: `★ ТЫ НАШЁЛ ПАСХАЛКУ РАЗРАБОТЧИКОВ! ★

Эту записку видят только те, кто включил показ скрытых файлов
и добрался до папки AppData. Настоящие компьютерные детективы
так и работают — заглядывают туда, куда другие не смотрят.

Папка AppData хранит настройки программ каждого пользователя.
Она скрыта, потому что обычному пользователю там делать нечего.

Секретное слово команды NEXUS: «КОМЕТА».
Скажи его преподавателю :)`,
  lofiNote: `Плейлист для работы:
- lofi_coding.mp3
- synthwave mix`,
  invoiceTxt: '',
  protoNotes: `Прототип ORION, 2025 год.
Тут всё старое, не трогать — только для истории.`,
  krakenNotes: `KRAKEN — подводный хоррор. Заморожен до января.`,
  nexarcReadme: `NexArc 3.1 — архиватор
Поддерживаемые форматы: ZIP, 7Z (создание и распаковка), RAR (только распаковка).
RAR — закрытый формат: создавать такие архивы может только WinRAR.`,
  winIni: `; for 16-bit app support
[fonts]
[extensions]
[mci extensions]
[files]
[Mail]
MAPI=1`,
  hosts: `# Copyright (c) Microsoft Corp.
# Это системный файл. Не изменяйте его без необходимости.
127.0.0.1       localhost`,
  launcherJson: `{
  "user": "max.orlov",
  "last_project": "D:\\\\NexusGames\\\\Projects\\\\ORION",
  "theme": "dark",
  "autosave_minutes": 5
}`,
  emptyNote: ''
};
function serverLog() {
  const lines = [];
  for (let i = 0; i < 40; i++) {
    const m = pad(10 + (i % 50)), s = pad((i * 7) % 60);
    lines.push(`[2026-11-26 14:${m}:${s}] INFO  Сервер лидеров: запрос /leaderboard — 200 OK (${12 + i % 5} мс)`);
    if (i % 6 === 5) lines.push(`[2026-11-26 14:${m}:${s}] INFO  Подключено игроков: ${100 + i}`);
  }
  return lines.join('\n') + '\n... (ещё 31 800 похожих строк — поэтому .log так хорошо сжимается)';
}
const DOCS_HTML = {
  design: `<h1>ORION — дизайн-документ</h1><p class="muted">NEXUS GAMES · версия 1.0 · автор: Максим Орлов</p>
<h2>1. Идея</h2><p>ORION — динамичный космический шутер. Игрок управляет кораблём «Орион» и пробивается через пояс астероидов к сердцу умирающей звезды.</p>
<h2>2. Уровни</h2><table><tr><th>№</th><th>Название</th><th>Файл</th></tr><tr><td>1</td><td>Пояс астероидов</td><td>level1.json</td></tr><tr><td>2</td><td>Туманность Ориона</td><td>level2.json</td></tr><tr><td>3</td><td>Сердце звезды (босс)</td><td>level3.json</td></tr></table>
<h2>3. Технологии</h2><ul><li><b>ORION.exe</b> — запускаемая программа игры.</li><li><b>orion_core.dll</b> — библиотека-движок: физика, графика, звук. Без неё ORION.exe не запустится.</li><li>Настройки и уровни хранятся в формате <b>JSON</b>, чтобы их легко было править.</li></ul>
<h2>4. Ресурсы</h2><p>Изображения — PNG (с прозрачностью) и JPG (фон). Анимация взрыва — GIF. Короткие звуки — WAV, музыка — MP3.</p>`,
  story: `<h1>ORION — сюжет</h1><p class="muted">Сценарий · Лена Соколова</p><p>2387 год. Звезда Бетельгейзе вот-вот взорвётся. Пилот Ева Морган на корабле «Орион» должна доставить к звезде стабилизатор ядра — единственный шанс спасти колонии.</p><p>На пути — пояс астероидов, коварная туманность и Пожиратель звёзд, древний механизм, питающийся энергией светил.</p><h2>Финал</h2><p>Ева успевает. Звезда стабилизируется, а в эфире звучит главная тема — <i>main_theme.mp3</i>.</p>`,
  report: `<h1>Отчёт за октябрь</h1><p class="muted">Максим Орлов · ведущий разработчик</p><h2>Сделано</h2><ul><li>Физика столкновений астероидов</li><li>Уровень 2 «Туманность Ориона»</li><li>Система сохранений</li></ul><h2>План на ноябрь</h2><ul><li>Уровень 3 и босс</li><li>Подготовка к презентации</li></ul>`,
  contract: `<h1>Договор № 47/2026 (черновик)</h1><p>г. Москва · 18.11.2026</p><p>ООО «НЕКСУС ГЕЙМС» и издатель «StarPlay» заключили настоящий договор о выпуске игры ORION...</p><p><b>Почему это DOCX, а не TXT?</b> В документе есть заголовки, жирный текст, таблицы и разметка страниц — обычный текстовый файл такого не умеет.</p><table><tr><th>Этап</th><th>Срок</th></tr><tr><td>Презентация</td><td>30.11.2026</td></tr><tr><td>Релиз</td><td>15.02.2027</td></tr></table>`,
  press: `<h1>ПРЕСС-РЕЛИЗ</h1><p class="muted">Для немедленного распространения · NEXUS GAMES</p><p><b>NEXUS GAMES представит космический шутер ORION 30 ноября 2026 года.</b></p><p>PDF — формат, который выглядит одинаково на любом компьютере и телефоне. Поэтому договоры, счета и пресс-релизы рассылают именно в PDF: их удобно читать и печатать, но сложно случайно изменить.</p>`,
  contractPdf: `<h1>Трудовой договор</h1><p>Работник: Орлов Максим Андреевич</p><p>Должность: ведущий разработчик игр</p><p class="muted">Страница 1 из 6</p><span class="stamp">ПОДПИСАНО</span>`,
  invoice: `<h1>Счёт № 1182</h1><p>Покупатель: NEXUS GAMES</p><table><tr><th>Позиция</th><th>Сумма</th></tr><tr><td>Лицензия NexArc Pro (5 мест)</td><td>12 500 ₽</td></tr><tr><td>Итого</td><td><b>12 500 ₽</b></td></tr></table>`,
  kraken: `<h1>KRAKEN — питч</h1><p>Подводный хоррор. Заморожен до января 2027.</p>`,
  vacation: `<h1>График отпусков 2026</h1><table><tr><th>Сотрудник</th><th>Даты</th></tr><tr><td>Макс Орлов</td><td>01.12 – 14.12</td></tr><tr><td>Лена Соколова</td><td>20.12 – 31.12</td></tr></table>`,
  memo: `<h1>Памятка цифрового детектива</h1><p class="muted">NEXUS GAMES · служба безопасности</p><h2>Правила расследования</h2><ol><li>Ничего не удаляй без необходимости — улики могут понадобиться.</li><li>Обращай внимание на <b>даты изменения</b> файлов: они рассказывают, что и когда произошло.</li><li>Читай <b>журналы (.log)</b> — программы записывают туда свои действия.</li><li>Не запускай незнакомые <b>.exe</b> и <b>.bat</b> — сначала разберись, что они делают.</li><li>Помни про <b>Ctrl+Z</b>: большинство действий в Проводнике можно отменить.</li></ol>`
};
const HTML_PAGES = {
  landing: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:Arial;background:#070b1f;color:#fff;text-align:center}header{padding:60px 20px;background:radial-gradient(circle at 50% 100%,#5b2be0,#070b1f)}h1{font-size:64px;letter-spacing:14px;margin:0;background:linear-gradient(90deg,#4cc2ff,#c084fc);-webkit-background-clip:text;color:transparent}a{display:inline-block;margin-top:20px;padding:12px 30px;border-radius:30px;background:#4cc2ff;color:#06122e;font-weight:700;text-decoration:none}section{padding:30px;max-width:640px;margin:auto;line-height:1.6;color:#cfd8ff}code{background:#1b1f3a;padding:2px 6px;border-radius:4px}</style></head><body><header><h1>ORION</h1><p>Космический шутер от NEXUS GAMES · 30.11.2026</p><a href="#" onclick="this.textContent='Скоро!';return false">Предзаказ</a></header><section><p>Эта страница — файл <code>landing_page.html</code>. HTML — язык разметки веб-страниц. Браузер читает текст с тегами вроде <code>&lt;h1&gt;</code> и превращает его в оформленную страницу.</p><p>Открой этот же файл в Блокноте (ПКМ → Открыть с помощью → Блокнот) и увидишь «исходный код».</p></section></body></html>`,
  team: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:Arial;margin:0;background:#f4f6fb}h1{background:#0b1f4a;color:#fff;margin:0;padding:24px}div.c{display:flex;gap:14px;padding:20px;flex-wrap:wrap}div.p{background:#fff;border-radius:10px;padding:16px;width:180px;box-shadow:0 2px 6px rgba(0,0,0,.1)}b{display:block;font-size:16px}</style></head><body><h1>Команда NEXUS GAMES</h1><div class="c"><div class="p"><b>Анна Ветрова</b>Директор</div><div class="p"><b>Максим Орлов</b>Ведущий разработчик</div><div class="p"><b>Игорь Ким</b>Системный администратор</div><div class="p"><b>Лена Соколова</b>Художник</div><div class="p"><b>Дима Петров</b>Звукорежиссёр</div></div></body></html>`,
  snake: `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;background:#0b1020;color:#9fffb0;font-family:Consolas,monospace;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh}canvas{background:#050812;border:2px solid #2f6;box-shadow:0 0 30px #2f64}p{margin:8px}</style></head><body><p>СЕКРЕТНАЯ ЗМЕЙКА МАКСА · стрелки — управление</p><canvas id="c" width="320" height="320"></canvas><p id="s">Счёт: 0</p><script>
const c=document.getElementById('c').getContext('2d');let sn=[{x:8,y:8}],d={x:1,y:0},f={x:12,y:8},sc=0,dead=false;
document.addEventListener('keydown',e=>{const k={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(k&&(k[0]!==-d.x||k[1]!==-d.y)){d={x:k[0],y:k[1]};e.preventDefault();}if(dead&&e.key===' '){sn=[{x:8,y:8}];d={x:1,y:0};sc=0;dead=false;}});
setInterval(()=>{if(dead)return;const h={x:(sn[0].x+d.x+16)%16,y:(sn[0].y+d.y+16)%16};if(sn.some(p=>p.x===h.x&&p.y===h.y)){dead=true;document.getElementById('s').textContent='Конец игры! Счёт: '+sc+' (пробел — заново)';return;}sn.unshift(h);if(h.x===f.x&&h.y===f.y){sc++;f={x:Math.floor(Math.random()*16),y:Math.floor(Math.random()*16)};document.getElementById('s').textContent='Счёт: '+sc;}else sn.pop();c.fillStyle='#050812';c.fillRect(0,0,320,320);c.fillStyle='#ff4d6d';c.fillRect(f.x*20+3,f.y*20+3,14,14);c.fillStyle='#2f6';sn.forEach(p=>c.fillRect(p.x*20+1,p.y*20+1,18,18));},120);
<\/script></body></html>`
};

/* ---------- построение дерева ---------- */
function buildFS() {
  VFS.n = {}; VFS.seq = 1;
  VFS.n.root = { id: 'root', type: 'root', name: 'Этот компьютер', children: [], parent: null };
  VFS.n.bin = { id: 'bin', type: 'bin', name: 'Корзина', children: [], parent: null };
  const mkNode = (pid, o) => {
    const id = o.id || ('n' + (VFS.seq++));
    const mod = o.d ? T(o.d) : T('2026-10-15 12:00');
    const node = { id, name: o.name, type: o.type, parent: pid, created: o.c ? T(o.c) : mod, modified: mod, accessed: mod, hidden: !!o.hidden, system: !!o.system };
    ['fmt', 'tag', 'meta', 'kind', 'letter', 'label', 'capacity', 'baseUsed', 'readonly'].forEach(k => { if (o[k] !== undefined) node[k] = o[k]; });
    if (o.type === 'file') {
      node.content = o.content !== undefined ? o.content : null;
      node.size = o.size !== undefined ? o.size : (typeof o.content === 'string' ? VFS.sizeOfContent(o.content) : 0);
    } else node.children = [];
    VFS.n[id] = node;
    if (pid) VFS.n[pid].children.push(id);
    (o.kids || []).forEach(k => mkNode(id, k));
    if (o.del) { node.del = { from: o.del.from, at: T(o.del.at) }; }
    return node;
  };
  const D = (name, o = {}, kids = []) => Object.assign({ name, type: 'folder', kids }, o);
  const F = (name, fmt, o = {}) => Object.assign({ name, type: 'file', fmt }, o);
  const txt = (name, content, o = {}) => F(name, 'text', Object.assign({ content }, o));
  const img = (name, fmt, art, size, o = {}) => F(name, fmt, Object.assign({ size, meta: { art, w: 1920, h: 1080 } }, o));
  const aud = (name, fmt, synth, sec, o = {}) => F(name, fmt, Object.assign({ size: Math.round(sec * (fmt === 'wav' ? 176400 : 24000)), meta: { synth, dur: sec } }, o));
  const arch = (name, fmt, entries, o = {}) => {
    const packed = entries.reduce((s, e) => s + VFS.packedSize(e), 0) + 98;
    return F(name, fmt, Object.assign({ size: packed, content: { entries } }, o));
  };
  const E = (name, fmt, o = {}) => Object.assign({ name, type: 'file', fmt, modified: o.d ? T(o.d) : T('2026-11-10 12:00') }, o, o.content !== undefined && o.size === undefined && typeof o.content === 'string' ? { size: VFS.sizeOfContent(o.content) } : {});
  const ED = (name, kids, d = '2026-11-10 12:00') => ({ name, type: 'folder', modified: T(d), children: kids });

  // ---- содержимое резервных копий ----
  const bk1112 = [
    ED('Build', [E('orion_core.dll', 'dll', { size: 4.1 * MB, tag: 'core_v08', meta: { version: '0.8' }, d: '2026-11-12 18:30' })], '2026-11-12 18:30'),
    ED('Levels', [E('level1.json', 'json', { content: TXT.level(1, 'Пояс астероидов', 20), tag: 'lvl1', d: '2026-11-02 15:00' }), E('level2.json', 'json', { content: TXT.level(2, 'Туманность Ориона', 35), tag: 'lvl2', d: '2026-11-10 17:20' })], '2026-11-10 17:20'),
    ED('Config', [E('game_settings.json', 'json', { content: TXT.settingsOld, tag: 'settings_old', d: '2026-11-05 11:00' })], '2026-11-05 11:00'),
    E('version.txt', 'text', { content: TXT.version08, tag: 'ver08', d: '2026-11-12 18:30' })
  ];
  const bk1126 = [
    ED('Build', [E('orion_core.dll', 'dll', { size: 4.6 * MB, tag: 'core_v10', meta: { version: '1.0' }, d: '2026-11-26 18:12' })], '2026-11-26 18:12'),
    ED('Levels', [E('level1.json', 'json', { content: TXT.level(1, 'Пояс астероидов', 24), tag: 'lvl1', d: '2026-11-20 15:00' }), E('level2.json', 'json', { content: TXT.level(2, 'Туманность Ориона', 38), tag: 'lvl2', d: '2026-11-21 17:20' }), E('level3.json', 'json', { content: TXT.level(3, 'Сердце звезды', 50, true), tag: 'lvl3', d: '2026-11-25 22:40' })], '2026-11-25 22:40'),
    ED('Config', [E('game_settings.json', 'json', { content: TXT.settingsGood, tag: 'settings_good', d: '2026-11-24 10:05' }), E('keybinds.json', 'json', { content: TXT.keybinds, tag: 'keybinds_bk', d: '2026-11-18 10:00' })], '2026-11-24 10:05'),
    E('version.txt', 'text', { content: TXT.version10, tag: 'ver10', d: '2026-11-26 18:12' })
  ];
  const bk1127 = [E('error.log', 'log', { content: TXT.autoErr, tag: 'auto_err', d: '2026-11-27 02:05' })];

  const root = [
    { id: 'C', name: 'C:', type: 'drive', letter: 'C', label: 'Локальный диск', capacity: 237 * GB, baseUsed: 141.6 * GB, kids: [
      D('Program Files', { d: '2026-11-26 23:10', system: false }, [
        D('NexArc', { d: '2026-03-02 10:00' }, [
          F('nexarc.exe', 'exe', { size: 3.2 * MB, meta: { app: 'archiver' }, d: '2026-03-02 10:00' }),
          F('nexarc_core.dll', 'dll', { size: 1.4 * MB, d: '2026-03-02 10:00' }),
          txt('readme.txt', TXT.nexarcReadme, { d: '2026-03-02 10:00' })]),
        D('NexusUpdater', { d: '2026-11-27 02:05' }, [
          F('NexusUpdater.exe', 'exe', { size: 5.8 * MB, meta: { app: 'updater' }, d: '2026-11-26 23:10' }),
          F('updater_core.dll', 'dll', { size: 2.2 * MB, d: '2026-11-26 23:10' }),
          F('settings.ini', 'ini', { content: TXT.updIni, tag: 'upd_ini', d: '2026-11-26 23:10' }),
          F('update_history.log', 'log', { content: TXT.updHistory, tag: 'upd_hist', d: '2026-11-27 02:05' })])
      ]),
      D('Users', { d: '2026-01-10 09:00' }, [
        D('Max', { d: '2026-11-27 02:04' }, [
          D('Desktop', { kind: 'desktop', d: '2026-11-25 20:00' }, [
            txt('Задачи на неделю.txt', TXT.tasks, { d: '2026-11-26 18:45', tag: 'tasks' }),
            img('Фото команды.jpg', 'jpg', 'team', 2.8 * MB, { d: '2026-09-14 16:20' }),
            D('Мемы', { d: '2026-11-03 13:00' }, [
              img('когда_билд_собрался.gif', 'gif', 'meme', 860 * KB, { d: '2026-11-03 13:00' }),
              img('работает_не_трогай.png', 'png', 'meme2', 240 * KB, { d: '2026-10-21 19:00' })]),
            F('desktop.ini', 'ini', { content: '[.ShellClassInfo]\nLocalizedResourceName=@%SystemRoot%\\system32\\shell32.dll,-21769', hidden: true, system: true, d: '2026-01-10 09:00' })
          ]),
          D('Documents', { kind: 'documents', d: '2026-11-26 19:20' }, [
            F('Отчёт за октябрь.docx', 'docx', { size: 48 * KB, content: DOCS_HTML.report, d: '2026-11-01 10:30' }),
            txt('Пароли НЕ ОТКРЫВАТЬ.txt', TXT.passwords, { tag: 'passwords', d: '2026-10-02 12:00' }),
            F('Трудовой договор.pdf', 'pdf', { size: 312 * KB, content: DOCS_HTML.contractPdf, d: '2026-01-10 11:00' }),
            D('Скрипты', { d: '2026-11-20 21:00' }, [
              F('backup.bat', 'bat', { content: TXT.backupBat, tag: 'backup_bat', meta: { script: 'backup' }, d: '2026-11-20 21:00' }),
              F('cleanup.bat', 'bat', { content: TXT.cleanupBat, meta: { script: 'cleanup' }, d: '2026-10-11 18:00' })]),
            D('Учёба', { d: '2026-09-01 10:00' }, [txt('Шпаргалка — горячие клавиши.txt', TXT.hotkeys, { tag: 'hotkeys_txt', d: '2026-09-01 10:00' })])
          ]),
          D('Downloads', { kind: 'downloads', d: '2026-11-27 02:04' }, [
            D('temp_update', { d: '2026-11-27 02:04', c: '2026-11-27 02:04' }, [
              img('hero ship final FINAL.png', 'png', 'ship', 1.9 * MB, { tag: 'img_ship', d: '2026-11-24 15:30' }),
              img('asteroid.png', 'png', 'asteroid', 640 * KB, { tag: 'img_asteroid', d: '2026-11-22 12:10' }),
              img('nebula_bg.jpg', 'jpg', 'nebula', 3.4 * MB, { tag: 'img_nebula', d: '2026-11-23 18:00' }),
              img('explosion.gif', 'gif', 'explosion', 1.1 * MB, { tag: 'img_explosion', d: '2026-11-21 11:45' }),
              img('Безымянный.png', 'png', 'logo', 420 * KB, { tag: 'img_logo', d: '2026-11-25 17:05' }),
              aud('laser.wav', 'wav', 'laser', 0.7, { tag: 'snd_laser', d: '2026-11-26 12:00' }),
              aud('engine_loop.wav', 'wav', 'engine', 4, { tag: 'snd_engine', d: '2026-11-19 14:00' }),
              aud('main_theme.mp3', 'mp3', 'theme', 134, { tag: 'snd_theme', d: '2026-11-26 12:30' }),
              aud('main_theme - копия.mp3', 'mp3', 'theme', 134, { tag: 'theme_dup', d: '2026-11-26 12:30' }),
              F('game_settings.json', 'json', { content: TXT.settingsBad, tag: 'settings_bad', d: '2026-11-27 02:04' }),
              F('keybinds.json', 'json', { content: TXT.keybinds, tag: 'keybinds', d: '2026-11-18 10:00' }),
              F('story.docx', 'docx', { size: 36 * KB, content: DOCS_HTML.story, tag: 'story', d: '2026-11-15 13:00' }),
              txt('readme_assets.txt', TXT.readmeAssets, { tag: 'readme_assets', d: '2026-11-25 17:10' }),
              F('~upd_7781.tmp', 'bin', { size: 12 * KB, d: '2026-11-27 02:04' })
            ]),
            F('cat.dat', 'jpg', { size: 2.2 * MB, tag: 'cat', meta: { art: 'cat', w: 1600, h: 1200 }, d: '2026-11-12 20:10' }),
            F('setup_nexarc.exe', 'exe', { size: 18.6 * MB, meta: { app: 'setup' }, d: '2026-03-02 09:50' }),
            arch('music_pack.rar', 'rar', [E('synth_pad.wav', 'wav', { size: 2.1 * MB, meta: { synth: 'pad', dur: 12 } }), E('drums_loop.wav', 'wav', { size: 1.7 * MB, meta: { synth: 'engine', dur: 8 } })], { d: '2026-10-30 21:00' }),
            F('invoice_2026.pdf', 'pdf', { size: 96 * KB, content: DOCS_HTML.invoice, d: '2026-11-11 09:00' }),
            arch('font_pack.7z', '7z', [E('Orbitron.ttf', 'ttf', { size: 120 * KB }), E('Exo2.ttf', 'ttf', { size: 210 * KB })], { d: '2026-08-14 12:00' })
          ]),
          D('Pictures', { kind: 'pictures', d: '2026-11-24 18:40' }, [
            D('Screenshots', { d: '2026-11-24 18:40' }, [
              img('screenshot_2026-11-20_14-02.png', 'png', 'screenshot', 1.2 * MB, { d: '2026-11-20 14:02' }),
              img('screenshot_2026-11-24_18-40.png', 'png', 'screenshot2', 980 * KB, { d: '2026-11-24 18:40' })]),
            img('concept_city.jpg', 'jpg', 'city', 4.1 * MB, { d: '2026-10-05 11:00' }),
            img('wallpaper_orion.png', 'png', 'wallorion', 5.3 * MB, { d: '2026-11-01 09:00' })
          ]),
          D('Music', { kind: 'music', d: '2026-10-10 10:00' }, [aud('lofi_coding.mp3', 'mp3', 'lofi', 185, { d: '2026-10-10 10:00' })]),
          D('Videos', { kind: 'videos', d: '2026-11-18 17:00' }, [F('запись_экрана_демо.mp4', 'mp4', { size: 64 * MB, meta: { video: 'teaser', dur: 42 }, d: '2026-11-18 17:00' })]),
          D('AppData', { hidden: true, d: '2026-11-27 02:04' }, [
            D('Roaming', { d: '2026-11-20 10:00' }, [
              D('NexusGames', { d: '2026-11-20 10:00' }, [F('launcher.json', 'json', { content: TXT.launcherJson, d: '2026-11-26 18:50' })]),
              txt('dev_secret.txt', TXT.devSecret, { tag: 'dev_secret', d: '2026-06-01 12:00' })]),
            D('Local', { d: '2026-11-27 02:04' }, [D('Temp', { d: '2026-11-27 02:04' }, [F('~DF3A21.tmp', 'bin', { size: 64 * KB, d: '2026-11-27 02:04' }), F('~DF3A22.tmp', 'bin', { size: 128 * KB, d: '2026-11-27 02:04' })])])
          ]),
          F('NTUSER.DAT', 'bin', { size: 3.5 * MB, hidden: true, system: true, d: '2026-11-27 09:00' })
        ])
      ]),
      D('Windows', { d: '2026-11-12 03:00' }, [
        D('System32', { d: '2026-11-12 03:00' }, [
          F('kernel32.dll', 'dll', { size: 760 * KB, system: true, d: '2026-11-12 03:00' }),
          F('user32.dll', 'dll', { size: 1.6 * MB, system: true, d: '2026-11-12 03:00' }),
          F('notepad.exe', 'exe', { size: 360 * KB, meta: { app: 'notepad' }, d: '2026-11-12 03:00' }),
          F('cmd.exe', 'exe', { size: 320 * KB, meta: { app: 'cmd' }, d: '2026-11-12 03:00' }),
          F('calc.exe', 'exe', { size: 28 * KB, meta: { app: 'calc' }, d: '2026-11-12 03:00' }),
          D('drivers', { d: '2026-11-12 03:00' }, [F('disk.sys', 'sys', { size: 110 * KB, system: true, d: '2026-11-12 03:00' }), D('etc', {}, [F('hosts', 'text', { content: TXT.hosts, system: true, d: '2026-05-01 10:00' })])])
        ]),
        D('Fonts', { d: '2026-05-01 10:00' }, [F('segoeui.ttf', 'ttf', { size: 980 * KB, d: '2026-05-01 10:00' })]),
        F('explorer.exe', 'exe', { size: 5.1 * MB, meta: { app: 'explorer' }, d: '2026-11-12 03:00' }),
        F('win.ini', 'ini', { content: TXT.winIni, d: '2026-05-01 10:00' })
      ]),
      F('pagefile.sys', 'sys', { size: 8 * GB, hidden: true, system: true, tag: 'pagefile', d: '2026-11-29 08:00' })
    ] },
    { id: 'D', name: 'D:', type: 'drive', letter: 'D', label: 'Данные', capacity: 931 * GB, baseUsed: 508 * GB, kids: [
      D('Backup_ORION', { hidden: true, tag: 'backup_dir', d: '2026-11-27 02:05', c: '2026-06-10 21:00' }, [
        arch('ORION_backup_2026-11-12.zip', 'zip', bk1112, { tag: 'bk1112', d: '2026-11-12 18:40', c: '2026-11-12 18:40' }),
        arch('ORION_backup_2026-11-26.zip', 'zip', bk1126, { tag: 'bk1126', d: '2026-11-26 18:40', c: '2026-11-26 18:40' }),
        arch('ORION_backup_2026-11-27_auto.zip', 'zip', bk1127, { tag: 'bk1127', d: '2026-11-27 02:05', c: '2026-11-27 02:05' }),
        txt('ЧИТАЙ_МЕНЯ.txt', TXT.maxNote, { tag: 'max_note', d: '2026-06-10 21:05' })
      ]),
      D('NexusGames', { d: '2026-11-20 10:00' }, [
        D('Projects', { d: '2026-11-27 02:04' }, [
          D('ORION', { tag: 'orion_dir', d: '2026-11-27 02:04', c: '2026-09-01 10:00' }, [
            D('Build', { d: '2026-11-27 02:04' }, [
              F('ORION.exe', 'exe', { size: 12.4 * MB, tag: 'orion_exe', meta: { app: 'orion' }, d: '2026-11-26 18:10' }),
              F('~upd_4F2A.tmp', 'bin', { size: 18 * KB, tag: 'tmp_build', d: '2026-11-27 02:04' })]),
            D('Docs', { d: '2026-11-20 12:00' }, [
              F('design_doc.docx', 'docx', { size: 184 * KB, content: DOCS_HTML.design, tag: 'design_doc', d: '2026-11-20 12:00' }),
              txt('asset_list.txt', TXT.assetList, { tag: 'asset_list', d: '2026-11-20 12:00' })]),
            D('Assets', { tag: 'assets_dir', d: '2026-11-27 02:04' }, []),
            F('orion_trailer.mp4', 'mp4', { size: 186 * MB, tag: 'trailer', meta: { video: 'trailer', dur: 95 }, d: '2026-11-25 19:30' }),
            txt('README.txt', TXT.orionReadme, { d: '2026-11-20 12:00' }),
            F('check_build.bat', 'bat', { content: TXT.checkBat, tag: 'check_bat', meta: { script: 'check' }, d: '2026-11-20 12:00' }),
            txt('version.txt', TXT.version10, { d: '2026-11-26 18:10' })
          ]),
          D('ORION_prototype', { d: '2025-04-12 15:00' }, [
            F('proto_v01.exe', 'exe', { size: 6.2 * MB, meta: { app: 'proto' }, d: '2025-04-12 15:00' }),
            txt('notes_2025.txt', TXT.protoNotes, { d: '2025-04-12 15:00' }),
            F('proto_level.json', 'json', { content: TXT.level(0, 'Тестовый', 5), d: '2025-04-10 15:00' })]),
          D('Kraken', { d: '2026-08-20 15:00' }, [
            F('kraken_pitch.pdf', 'pdf', { size: 2.4 * MB, content: DOCS_HTML.kraken, d: '2026-08-20 15:00' }),
            img('kraken_logo.png', 'png', 'kraken', 380 * KB, { d: '2026-08-18 15:00' }),
            aud('kraken_music_demo.mp3', 'mp3', 'pad', 96, { d: '2026-08-19 15:00' }),
            txt('notes.txt', TXT.krakenNotes, { d: '2026-08-20 15:00' })])
        ]),
        D('Shared', { d: '2026-11-25 18:00' }, [
          D('Входящие', { tag: 'inbox_dir', d: '2026-11-26 17:00' }, [
            txt('meeting_notes.txt', TXT.meeting, { d: '2026-11-25 18:00' }),
            F('contract_draft.docx', 'docx', { size: 64 * KB, content: DOCS_HTML.contract, d: '2026-11-18 16:00' }),
            F('press_release.pdf', 'pdf', { size: 540 * KB, content: DOCS_HTML.press, d: '2026-11-24 12:00' }),
            img('team_photo.jpg', 'jpg', 'team', 3.1 * MB, { d: '2026-09-14 16:20' }),
            img('ui_mockup.png', 'png', 'ui', 870 * KB, { d: '2026-11-10 13:00' }),
            img('loading_spinner.gif', 'gif', 'spinner', 96 * KB, { d: '2026-11-08 10:00' }),
            aud('interview.mp3', 'mp3', 'voice', 312, { meta: { synth: 'voice', dur: 312, transcript: 'Журналист: Расскажите про ORION.\nМакс: Это шутер про пилота, который спасает звезду. Мы делали его полтора года...\nЖурналист: Что было самым сложным?\nМакс: Третий уровень и босс. И, честно говоря, вовремя делать бэкапы :)' }, d: '2026-11-22 15:00' }),
            aud('door_creak.wav', 'wav', 'creak', 2.5, { d: '2026-08-19 15:00' }),
            F('gameplay_teaser.mp4', 'mp4', { size: 48 * MB, meta: { video: 'teaser', dur: 30 }, tag: 'teaser', d: '2026-11-23 20:00' }),
            F('installer_tool.exe', 'exe', { size: 9.7 * MB, meta: { app: 'installer' }, d: '2026-10-01 10:00' }),
            F('physics.dll', 'dll', { size: 2.9 * MB, d: '2026-11-05 10:00' }),
            arch('old_sprites.zip', 'zip', [E('sprite_1.png', 'png', { size: 220 * KB, meta: { art: 'sprite:1' } }), E('sprite_2.png', 'png', { size: 240 * KB, meta: { art: 'sprite:2' } }), E('sprite_3.png', 'png', { size: 210 * KB, meta: { art: 'sprite:3' } })], { d: '2026-07-01 10:00' }),
            arch('sound_samples.rar', 'rar', [E('click.wav', 'wav', { size: 90 * KB, meta: { synth: 'laser', dur: .5 } }), E('whoosh.wav', 'wav', { size: 260 * KB, meta: { synth: 'creak', dur: 1.5 } })], { d: '2026-07-11 10:00' }),
            arch('textures.7z', '7z', [E('metal.jpg', 'jpg', { size: 1.4 * MB, meta: { art: 'texture:1' } }), E('rock.jpg', 'jpg', { size: 1.6 * MB, meta: { art: 'texture:3' } })], { d: '2026-07-21 10:00' }),
            F('leaderboard.json', 'json', { content: '{\n  "top": [\n    { "player": "StarFox", "score": 98200 },\n    { "player": "Nebula_K", "score": 87450 },\n    { "player": "max.orlov", "score": 1337 }\n  ]\n}', tag: 'leaderboard', d: '2026-11-26 14:50' }),
            F('landing_page.html', 'html', { content: HTML_PAGES.landing, d: '2026-11-24 12:30' }),
            F('build_all.bat', 'bat', { content: TXT.buildAllBat, meta: { script: 'buildall' }, d: '2026-10-11 18:00' }),
            F('server.log', 'log', { content: serverLog(), size: 2.4 * MB, tag: 'server_log', d: '2026-11-26 17:00' }),
            F('project_db.bak', 'json', { content: '{\n  "tasks": [\n    { "id": 1, "title": "Уровень 3", "done": true },\n    { "id": 2, "title": "Логотип", "done": true },\n    { "id": 3, "title": "Проверить апдейтер 2.3", "done": false }\n  ]\n}', tag: 'projdb', d: '2026-11-26 17:00' })
          ]),
          D('Лаборатория', { tag: 'lab_dir', d: '2026-11-20 10:00' }, [])
        ]),
        D('Company', { d: '2026-09-01 10:00' }, [
          F('team.html', 'html', { content: HTML_PAGES.team, d: '2026-09-01 10:00' }),
          img('logo_nexus.png', 'png', 'nexus', 160 * KB, { d: '2026-02-01 10:00' }),
          F('График отпусков.pdf', 'pdf', { size: 120 * KB, content: DOCS_HTML.vacation, d: '2026-10-01 10:00' })])
      ]),
      D('Видео', { d: '2026-09-02 10:00' }, [
        F('отпуск_сочи_2025.mp4', 'mp4', { size: 2.1 * GB, tag: 'big_video', meta: { video: 'sea', dur: 1260 }, d: '2025-08-20 19:00' }),
        F('день_рождения_Барсика.mp4', 'mp4', { size: 820 * MB, meta: { video: 'sea', dur: 400 }, d: '2026-05-14 19:00' })]),
      D('Музыка для стримов', { d: '2026-07-02 10:00' }, [aud('synthwave_mix.mp3', 'mp3', 'lofi', 3600, { d: '2026-07-02 10:00' })])
    ] }
  ];
  root.forEach(d => mkNode('root', d));
  // корзина
  const binItems = [
    [txt('crash_report.txt', TXT.crash, { tag: 'crash_report', d: '2026-11-27 09:15' }), 'D:\\NexusGames\\Projects\\ORION\\Build', '2026-11-27 09:30'],
    [F('updater_error.log', 'log', { content: TXT.updErr, tag: 'upd_err', d: '2026-11-27 02:05' }), 'C:\\Program Files\\NexusUpdater', '2026-11-27 02:05'],
    [txt('черновик_письма.txt', TXT.draft, { tag: 'draft', d: '2026-11-26 19:10' }), 'C:\\Users\\Max\\Documents', '2026-11-26 19:20'],
    [img('старый_логотип.png', 'png', 'oldlogo', 150 * KB, { d: '2025-12-01 10:00' }), 'C:\\Users\\Max\\Pictures', '2026-11-20 11:00'],
    [F('секрет.html', 'html', { content: HTML_PAGES.snake, tag: 'snake', d: '2026-11-14 22:00' }), 'C:\\Users\\Max\\Desktop', '2026-11-15 09:00'],
    [txt('Новый текстовый документ.txt', '', { d: '2026-11-18 10:00' }), 'C:\\Users\\Max\\Desktop', '2026-11-18 10:01']
  ];
  binItems.forEach(([spec, from, at]) => { const node = mkNode('bin', spec); node.del = { from: VFS.resolve(from).id, at: T(at) }; });
}

/* ---------- письма ---------- */
const PEOPLE = {
  anna: { name: 'Анна Ветрова', role: 'Директор NEXUS GAMES', color: '#e8590c', mail: 'anna.vetrova@nexus.games' },
  igor: { name: 'Игорь Ким', role: 'Системный администратор', color: '#0b7285', mail: 'igor.kim@nexus.games' },
  lena: { name: 'Лена Соколова', role: 'Художник', color: '#9c36b5', mail: 'lena.sokolova@nexus.games' },
  dima: { name: 'Дима Петров', role: 'Звукорежиссёр', color: '#3b5bdb', mail: 'dima.petrov@nexus.games' },
  max: { name: 'Максим Орлов', role: 'Ведущий разработчик', color: '#f08c00', mail: 'max.orlov@nexus.games' },
  news: { name: 'NEXUS GAMES', role: 'Рассылка', color: '#1d2433', mail: 'news@nexus.games' }
};
const MAILS = {
  old_news: { from: 'news', time: '2026-11-20 10:00', subj: 'Корпоратив 28 ноября 🎉', body: `<p>Друзья!</p><p>28 ноября празднуем день рождения студии. Будет пицца, турнир по ORION (если Макс успеет починить билд 😄) и караоке.</p>` },
  old_lena: { from: 'lena', time: '2026-11-24 18:20', subj: 'Ассеты для ORION v1.0', body: `<p>Макс, привет!</p><p>Закинула финальные картинки для третьего уровня. Новый логотип пока лежит как «Безымянный.png» — не успела переименовать, потом поправим.</p><p>Лена</p>` },
  old_igor: { from: 'igor', time: '2026-11-25 16:02', subj: 'Ночное обновление NexusUpdater', clue: 'c_update_mail', body: `<p>Коллеги, добрый день.</p><p>В ночь на <b>27.11 в 02:00</b> на всех рабочих машинах автоматически запустится <b>NexusUpdater 2.3</b> и поставит патч 1.0.4 для ORION.</p><p>Ничего делать не нужно, компьютеры можно не выключать.</p><p>— Игорь Ким, сисадмин</p>` },
  old_dima: { from: 'dima', time: '2026-11-26 12:40', subj: 'Звуки — финал', body: `<p>Макс, перезалил laser.wav (стал короче и звонче) и финальную версию main_theme.mp3. Всё в общей папке.</p><p>Дима 🎧</p>` },
  anna_intro: {
    from: 'anna', subj: 'СРОЧНО: пропал проект ORION', att: [{ name: 'Памятка_детектива.pdf', fmt: 'pdf', size: 210 * KB, content: DOCS_HTML.memo }],
    body: n => `<p>Здравствуйте, ${esc(n)}!</p><p>Спасибо, что так быстро откликнулись. У нас беда: через три дня презентация нашей новой игры <b>ORION</b>, а этой ночью часть файлов проекта исчезла, и игра перестала запускаться. Наш ведущий разработчик Максим Орлов в командировке без связи.</p><p>Мы сделали для вас <b>виртуальную копию его рабочего компьютера</b>. Здесь можно делать что угодно — настоящие файлы не пострадают.</p><p>Ваша задача:</p><ul><li>изучить компьютер Максима и найти проект ORION;</li><li>понять, что случилось с файлами;</li><li>восстановить проект, чтобы игра снова запустилась.</li></ul><div class="tip">💡 Задания и улики будут появляться в приложении <b>«Расследование»</b> (значок с лупой на панели задач). Если застрянете — там есть подсказки.</div><p>Во вложении — памятка детектива. Нажмите «Сохранить», и она окажется в папке «Загрузки».</p><p>С надеждой,<br>Анна Ветрова, директор NEXUS GAMES</p>`
  },
  c2_lena: { from: 'lena', subj: 'Разбери «Входящие», пожалуйста', body: `<p>Привет! Я Лена, художник ORION.</p><p>В общей папке <code>D:\\NexusGames\\Shared\\Входящие</code> у нас настоящая свалка: документы, картинки, звуки, программы, архивы — всё вперемешку. Где-то там могут быть файлы проекта.</p><p>Секрет в <b>расширении</b> — это буквы после последней точки в имени файла: <code>photo.<b>jpg</b></code>, <code>notes.<b>txt</b></code>. По расширению Windows понимает, что это за файл и какой программой его открыть.</p><div class="tip">⚠️ Windows по умолчанию <b>прячет</b> расширения! Чтобы их увидеть, в Проводнике нажми <b>«Просмотреть» → «Показать» → «Расширения имён файлов»</b>.</div><p>Лена 🎨</p>` },
  c3_igor: { from: 'igor', subj: 'Нашёл, куда делись ассеты!', body: `<p>Привет, это Игорь (сисадмин).</p><p>Посмотрел на сервере: ночное обновление почему-то свалило графику, звуки и настройки ORION в папку <code>C:\\Users\\Max\\Downloads\\temp_update</code>. Всё вперемешку, имена кривые.</p><p>Нужно разложить файлы по правильным папкам проекта — правила описаны в манифесте <code>ORION\\Docs\\asset_list.txt</code>.</p><div class="tip"><b>Копировать</b> (<kbd>Ctrl</kbd>+<kbd>C</kbd>) — файл остаётся на месте, а в новой папке появляется его двойник.<br><b>Вырезать</b> (<kbd>Ctrl</kbd>+<kbd>X</kbd>) + <b>Вставить</b> (<kbd>Ctrl</kbd>+<kbd>V</kbd>) — файл <b>переезжает</b>, в старой папке его больше нет.</div><p>Настройки (json) только <b>скопируй</b> — оригиналы я хочу потом изучить.</p><p>— Игорь</p>` },
  c4_dima: { from: 'dima', subj: 'Про бэкапы Макса', body: `<p>Привет! Это Дима, звукорежиссёр.</p><p>Вспомнил: Макс как-то хвастался, что каждый вечер делает <b>резервные копии</b> проекта. Сказал загадочно: «Папка лежит в корне диска D, но ты её не увидишь, даже если будешь смотреть в упор» 🤔</p><p>Может, она <b>скрытая</b>? В Windows есть такой атрибут — файл существует, но Проводник его не показывает, пока не включишь специальную настройку.</p><p>Дима 🎧</p>` },
  c5_anna: { from: 'anna', subj: 'Резервные копии — будьте внимательны', body: n => `<p>${esc(n)}, вы нашли бэкапы — это огромный прогресс!</p><p>Но Максим всегда говорил: «Восстанавливать надо не самый новый архив, а самый <b>правильный</b>». Сравните архивы: даты, размеры, что лежит внутри.</p><div class="tip">Архив (ZIP, RAR, 7Z) — это один файл, внутри которого упаковано много файлов и папок, причём <b>в сжатом виде</b>. Открыть его можно в архиваторе NexArc — двойным щелчком.</div><p>Анна</p>` },
  c6_igor: { from: 'igor', subj: 'Апдейтер что-то удалил', body: `<p>Это снова Игорь.</p><p>По логам сервера видно: в 02:05 апдейтер на машине Макса что-то <b>удалил в Корзину</b>. Корзина — это не «уничтожение», а временное хранилище: оттуда файлы можно <b>восстановить</b> на прежнее место.</p><p>Загляни в Корзину, восстанови всё подозрительное и почитай. И ещё: найди файл настроек апдейтера — <code>settings.ini</code>. Где он лежит, я не помню, используй <b>поиск</b>.</p><p>— Игорь</p>` },
  c7_anna: { from: 'anna', subj: 'Финал: восстановите ORION', body: n => `<p>${esc(n)}, вы раскрыли дело! Теперь главное — спасти презентацию.</p><p>Восстановите проект <b>полностью по манифесту</b> <code>ORION\\Docs\\asset_list.txt</code>. Пошаговых инструкций не будет — вы уже всё умеете.</p><ul><li>Проверить себя можно, запустив <code>ORION\\check_build.bat</code>.</li><li>Когда всё готово — сделайте <b>свежую резервную копию</b> проекта в папку Максима <code>D:\\Backup_ORION</code>.</li><li>И запустите игру!</li></ul><p>Верю в вас!<br>Анна</p>` },
  final_max: { from: 'max', subj: 'Спасибо, детектив!', body: n => `<p>${esc(n)}, привет! Это Макс, наконец-то со связью.</p><p>Анна всё рассказала. Опечатка <code>Project</code> вместо <code>Projects</code> в настройках апдейтера — позор мне, я ведь чувствовал, что с ним что-то не так 🙈</p><p>Хорошо, что бэкап от 26-го оказался на месте. Обещаю: теперь буду делать копии ещё и на внешний диск.</p><p>Ты отличный цифровой детектив!<br>Макс</p>` }
};
const CLUES = {
  c_dll: { t: 'Игра не запускается', d: 'ORION.exe сообщает: «не найден orion_core.dll». Без библиотеки-движка игра не работает.', src: 'Build\\ORION.exe' },
  c_location: { t: 'Место преступления', d: 'Проект лежит в D:\\NexusGames\\Projects\\ORION. Папка Assets пуста, папки Levels нет.', src: 'Проводник' },
  c_update_mail: { t: 'Ночное обновление', d: 'В ночь на 27.11 в 02:00 автоматически запускался NexusUpdater 2.3.', src: 'Письмо Игоря от 25.11' },
  c_ext: { t: 'Расширение — лишь подпись', d: 'test.txt → test.png не стал картинкой. Содержимое файла не зависит от имени.', src: 'Эксперимент' },
  c_temp: { t: 'Файлы в «Загрузках»', d: 'Папка temp_update создана 27.11 в 02:04 — через 4 минуты после старта обновления.', src: 'C:\\Users\\Max\\Downloads' },
  c_hidden: { t: 'Тайник Макса', d: 'Скрытая папка D:\\Backup_ORION с тремя архивами проекта.', src: 'Параметры папок' },
  c_note: { t: 'Записка Макса', d: '«Самый новый бэкап — не всегда самый правильный!»', src: 'ЧИТАЙ_МЕНЯ.txt' },
  c_backups: { t: 'Три архива', d: '12.11 — старая версия 0.8 без 3-го уровня; 26.11 18:40 — полная версия 1.0; 27.11 02:05 — почти пустой автоархив.', src: 'Свойства архивов' },
  c_crash: { t: 'Отчёт о сбое', d: '27.11 в 09:15 Макс попытался запустить игру: нет orion_core.dll, нет уровней.', src: 'crash_report.txt' },
  c_errlog: { t: 'Журнал ошибок', d: '02:03 — «путь не найден: D:\\NexusGames\\Project\\ORION\\Assets». Дальше — аварийный режим, перенос и удаление файлов.', src: 'updater_error.log' },
  c_draft: { t: 'Макс подозревал', d: '26.11 в 19:10 Макс написал (но не отправил) письмо: апдейтер 2.3 пишет «путь не найден».', src: 'черновик_письма.txt' },
  c_ini: { t: 'Опечатка!', d: 'В settings.ini путь «...\\Project\\ORION», а настоящая папка — «...\\Projects\\ORION». Одна буква «s».', src: 'settings.ini' },
  c_verdict: { t: 'РАЗГАДКА', d: 'При обновлении до версии 2.3 в настройках исказился путь. Апдейтер не нашёл папку, раскидал и удалил файлы. Спасение — бэкап от 26.11.', src: 'Вывод детектива' }
};
