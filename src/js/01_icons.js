/* ============ ИКОНКИ (встроенные SVG) ============ */
const FT = { // семейства форматов: цвет, подпись, глиф
  txt: { c: '#5f6b7a', g: 'lines' }, log: { c: '#455a64', g: 'list' }, ini: { c: '#78909c', g: 'gear' },
  docx: { c: '#185abd', g: 'W' }, pdf: { c: '#d93025', g: 'pdf' },
  png: { c: '#0a9d7a', g: 'img' }, jpg: { c: '#e8710a', g: 'img' }, jpeg: { c: '#e8710a', g: 'img' }, gif: { c: '#a142f4', g: 'img' }, bmp: { c: '#0a9d7a', g: 'img' },
  mp3: { c: '#e91e63', g: 'note' }, wav: { c: '#9c27b0', g: 'note' }, mp4: { c: '#5e35b1', g: 'film' },
  exe: { c: '#0067c0', g: 'app' }, dll: { c: '#607d8b', g: 'gear' }, bat: { c: '#263238', g: 'term' },
  zip: { c: '#d39b00', g: 'zip' }, rar: { c: '#8e24aa', g: 'zip' }, '7z': { c: '#2e7d32', g: 'zip' },
  json: { c: '#ef6c00', g: 'braces' }, html: { c: '#e44d26', g: 'code' }, bak: { c: '#795548', g: 'clock' },
  tmp: { c: '#9e9e9e', g: 'blank' }, dat: { c: '#9e9e9e', g: 'blank' }, sys: { c: '#546e7a', g: 'gear' }, ttf: { c: '#424242', g: 'A' }
};
function glyph(g, c) {
  switch (g) {
    case 'lines': return `<g stroke="${c}" stroke-width="2" stroke-linecap="round" opacity=".55"><path d="M15 15h14M15 20h18M15 25h18M15 30h12"/></g>`;
    case 'list': return `<g stroke="${c}" stroke-width="2" stroke-linecap="round" opacity=".7"><path d="M14 14h2M19 14h14M14 19h2M19 19h12M14 24h2M19 24h14M14 29h2M19 29h9"/></g>`;
    case 'gear': return `<g transform="translate(24 22)"><circle r="7.5" fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="3.2 2.2"/><circle r="4" fill="none" stroke="${c}" stroke-width="2.2"/></g>`;
    case 'W': return `<rect x="13" y="12" width="22" height="18" rx="2" fill="${c}"/><path d="M16.5 16l2.2 10 2.5-7.5 2.6 7.5 2.2-10" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" transform="translate(2.5 -.5)"/>`;
    case 'pdf': return `<path d="M17 28c3-6 6-13 6-15s-2-2-2 0 4 11 9 13-2 2-6 0-7 4-7 2z" fill="none" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/>`;
    case 'img': return `<rect x="13" y="12" width="22" height="18" rx="2" fill="${c}" opacity=".15"/><circle cx="19" cy="17.5" r="2.4" fill="${c}"/><path d="M13 28l7-7 4 4 3-3 8 7v1H13z" fill="${c}"/>`;
    case 'note': return `<path d="M20 28V15l11-2.5v12.5" fill="none" stroke="${c}" stroke-width="2.2"/><ellipse cx="17.5" cy="28" rx="3.5" ry="2.6" fill="${c}"/><ellipse cx="28.5" cy="25" rx="3.5" ry="2.6" fill="${c}"/>`;
    case 'film': return `<rect x="13" y="13" width="22" height="16" rx="2" fill="${c}"/><path d="M22 17.5v7l6-3.5z" fill="#fff"/><g fill="#fff" opacity=".7"><rect x="14.5" y="14.5" width="2" height="2"/><rect x="14.5" y="25.5" width="2" height="2"/><rect x="31.5" y="14.5" width="2" height="2"/><rect x="31.5" y="25.5" width="2" height="2"/></g>`;
    case 'app': return `<rect x="13" y="13" width="22" height="17" rx="2" fill="none" stroke="${c}" stroke-width="2"/><path d="M13 17.5h22" stroke="${c}" stroke-width="2"/><circle cx="16" cy="15.3" r=".9" fill="${c}"/><circle cx="18.6" cy="15.3" r=".9" fill="${c}"/>`;
    case 'term': return `<rect x="13" y="13" width="22" height="17" rx="2" fill="${c}"/><path d="M16.5 18l3.5 3-3.5 3" fill="none" stroke="#fff" stroke-width="1.8"/><path d="M22 25h6" stroke="#fff" stroke-width="1.8"/>`;
    case 'zip': return `<rect x="21" y="4" width="6" height="28" fill="${c}" opacity=".25"/><g fill="${c}"><rect x="21" y="6" width="3" height="2.4"/><rect x="24" y="9" width="3" height="2.4"/><rect x="21" y="12" width="3" height="2.4"/><rect x="24" y="15" width="3" height="2.4"/><rect x="21" y="18" width="3" height="2.4"/></g><rect x="20" y="22" width="8" height="9" rx="1.5" fill="${c}"/><rect x="22.3" y="25" width="3.4" height="3" rx=".6" fill="#fff"/>`;
    case 'braces': return `<text x="24" y="27" text-anchor="middle" font-family="Consolas,monospace" font-weight="700" font-size="14" fill="${c}">{ }</text>`;
    case 'code': return `<path d="M19 16l-5 5 5 5M29 16l5 5-5 5M26 14l-4 14" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    case 'clock': return `<circle cx="24" cy="21" r="8" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M24 16.5V21l3 2" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><path d="M14 17l1.5 4 3.5-2" fill="none" stroke="${c}" stroke-width="1.8"/>`;
    case 'A': return `<text x="24" y="29" text-anchor="middle" font-family="Georgia,serif" font-size="18" fill="${c}">Aa</text>`;
    default: return '';
  }
}
function fileIcon(ext) {
  const f = FT[ext] || { c: '#8a8a8a', g: 'blank' };
  const label = ext ? ext.toUpperCase().slice(0, 4) : '';
  return `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f1f1f1"/></linearGradient></defs>
  <path d="M10 3.5h19l9.5 9.5v30a1.5 1.5 0 0 1-1.5 1.5H10A1.5 1.5 0 0 1 8.5 43V5A1.5 1.5 0 0 1 10 3.5z" fill="url(#pg)" stroke="#c4c4c4"/>
  <path d="M29 3.5V12a1 1 0 0 0 1 1h8.5" fill="#e8e8e8" stroke="#c4c4c4"/>
  ${glyph(f.g, f.c)}
  ${label ? `<rect x="8.5" y="34" width="30" height="10.5" fill="${f.c}"/><text x="23.5" y="42" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="${label.length > 3 ? 7 : 8}" fill="#fff">${esc(label)}</text>` : ''}
  </svg>`;
}
const FOLDER_OVL = {
  desktop: '<rect x="17" y="22" width="14" height="10" rx="1" fill="#2b88d8"/><rect x="21" y="33" width="6" height="2" fill="#2b88d8"/>',
  documents: '<rect x="19" y="20" width="10" height="13" rx="1" fill="#fff" stroke="#2b88d8"/><path d="M21 24h6M21 27h6M21 30h4" stroke="#2b88d8"/>',
  downloads: '<path d="M24 20v10M19.5 26l4.5 4.5 4.5-4.5" fill="none" stroke="#1a9b4b" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 34h10" stroke="#1a9b4b" stroke-width="2.4" stroke-linecap="round"/>',
  pictures: '<rect x="17" y="21" width="14" height="11" rx="1.5" fill="#fff" stroke="#2b88d8"/><path d="M18 31l4-4 3 3 2-2 3 3" fill="none" stroke="#2b88d8" stroke-width="1.4"/><circle cx="21" cy="24.5" r="1.4" fill="#2b88d8"/>',
  music: '<path d="M22 32v-9l8-2v9" fill="none" stroke="#e3008c" stroke-width="2"/><ellipse cx="20.5" cy="32" rx="2.5" ry="2" fill="#e3008c"/><ellipse cx="28.5" cy="30" rx="2.5" ry="2" fill="#e3008c"/>',
  videos: '<rect x="17" y="21" width="14" height="11" rx="1.5" fill="#7a3ee8"/><path d="M22.5 24v5l4-2.5z" fill="#fff"/>'
};
function folderIcon(kind, empty) {
  return `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd767"/><stop offset="1" stop-color="#f9bb2b"/></linearGradient></defs>
  <path d="M4 10.5A2.5 2.5 0 0 1 6.5 8h11.2a2 2 0 0 1 1.4.6L22.5 12H41.5A2.5 2.5 0 0 1 44 14.5v23A2.5 2.5 0 0 1 41.5 40h-35A2.5 2.5 0 0 1 4 37.5z" fill="#e9a530"/>
  ${empty ? '' : '<rect x="8" y="13" width="32" height="20" rx="1" fill="#fff" opacity=".95"/><rect x="10" y="11.5" width="28" height="18" rx="1" fill="#f4f4f4" opacity=".9"/>'}
  <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15h35a2.5 2.5 0 0 1 2.5 2.5v20a2.5 2.5 0 0 1-2.5 2.5h-35A2.5 2.5 0 0 1 4 37.5z" fill="url(#fg)"/>
  <path d="M4.5 17.5A2 2 0 0 1 6.5 15.5h35a2 2 0 0 1 2 2" fill="none" stroke="#fff" stroke-opacity=".6"/>
  ${FOLDER_OVL[kind] || ''}</svg>`;
}
const ICON = {
  pc: `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="scr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4cc2ff"/><stop offset="1" stop-color="#0050b3"/></linearGradient></defs><rect x="4" y="7" width="40" height="27" rx="2.5" fill="#3c4450"/><rect x="6" y="9" width="36" height="23" rx="1" fill="url(#scr)"/><path d="M6 26c10-6 22-10 36-9v15H6z" fill="#fff" opacity=".12"/><rect x="19" y="34" width="10" height="5" fill="#8b929c"/><rect x="13" y="39" width="22" height="3" rx="1.5" fill="#6b727c"/></svg>`,
  drive: (sys) => `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset="1" stop-color="#bdbdbd"/></linearGradient></defs><rect x="4" y="22" width="40" height="16" rx="3" fill="url(#dg)" stroke="#8d8d8d"/><rect x="8" y="31" width="20" height="3" rx="1.5" fill="#6a6a6a"/><circle cx="38" cy="32.5" r="1.8" fill="#3bd16f"/>${sys ? '<g transform="translate(14 6)"><rect width="9" height="9" fill="#0078d4"/><rect x="10" width="9" height="9" fill="#0078d4"/><rect y="10" width="9" height="9" fill="#0078d4"/><rect x="10" y="10" width="9" height="9" fill="#0078d4"/></g>' : '<rect x="10" y="12" width="28" height="8" rx="2" fill="#9aa4ae"/>'}</svg>`,
  bin: (full) => `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="bg1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfe6f7" stop-opacity=".9"/><stop offset=".5" stop-color="#f7fbff" stop-opacity=".95"/><stop offset="1" stop-color="#bcd9ef" stop-opacity=".9"/></linearGradient></defs>${full ? '<path d="M15 14l4-7 6 3 5-5 4 8z" fill="#ffd767"/><rect x="18" y="8" width="9" height="8" fill="#fff" stroke="#bbb" transform="rotate(-12 22 12)"/>' : ''}<path d="M10 13h28l-3 29a3 3 0 0 1-3 2.6H16a3 3 0 0 1-3-2.6z" fill="url(#bg1)" stroke="#7fa7c7"/><path d="M17 18l1.4 22M24 18v22M31 18l-1.4 22" stroke="#7fa7c7" stroke-width="1.2" opacity=".7"/><rect x="8" y="10" width="32" height="4" rx="2" fill="#e3f0fa" stroke="#7fa7c7"/></svg>`,
  explorer: `<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M5 11a3 3 0 0 1 3-3h11l4 4h17a3 3 0 0 1 3 3v22a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#e9a530"/><path d="M5 18a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#ffc83d"/><rect x="5" y="31" width="38" height="5" fill="#2b88d8"/></svg>`,
  mail: `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#28a8ea"/><stop offset="1" stop-color="#0a5fb4"/></linearGradient></defs><rect x="4" y="10" width="40" height="28" rx="3" fill="url(#mg)"/><path d="M5 12l19 14 19-14" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><path d="M5 37l14-12M43 37L29 25" stroke="#fff" stroke-width="1.5" opacity=".5"/></svg>`,
  notepad: `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect x="9" y="6" width="30" height="38" rx="3" fill="#fff" stroke="#9ec9f0" stroke-width="1.5"/><rect x="9" y="6" width="30" height="8" rx="3" fill="#2b88d8"/><g stroke="#2b88d8" stroke-width="2" stroke-linecap="round" opacity=".6"><path d="M15 21h18M15 27h18M15 33h12"/></g><g fill="#b0d4f5"><circle cx="16" cy="6" r="2"/><circle cx="24" cy="6" r="2"/><circle cx="32" cy="6" r="2"/></g></svg>`,
  photos: `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="phg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4cc2ff"/><stop offset="1" stop-color="#7f4cff"/></linearGradient></defs><rect x="5" y="8" width="38" height="32" rx="5" fill="url(#phg)"/><circle cx="17" cy="19" r="4" fill="#fff"/><path d="M5 34l11-10 8 7 6-5 13 10v1a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#fff" opacity=".92"/></svg>`,
  media: `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="mdg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5c8a"/><stop offset="1" stop-color="#a23cff"/></linearGradient></defs><circle cx="24" cy="24" r="19" fill="url(#mdg)"/><path d="M20 15v18l14-9z" fill="#fff"/></svg>`,
  archiver: `<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M6 14l18-8 18 8v22l-18 8-18-8z" fill="#c98a2b"/><path d="M6 14l18 8 18-8" fill="none" stroke="#8a5a14" stroke-width="1.5"/><path d="M24 22v22" stroke="#8a5a14" stroke-width="1.5"/><path d="M6 14l18-8 18 8-18 8z" fill="#e7b25a"/><path d="M15 10l18 8v7l-4 2v-7L11 12z" fill="#f7e2b0"/></svg>`,
  word: `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect x="14" y="6" width="28" height="36" rx="3" fill="#41a5ee"/><rect x="14" y="16" width="28" height="9" fill="#2b7cd3"/><rect x="14" y="25" width="28" height="9" fill="#185abd"/><rect x="5" y="13" width="22" height="22" rx="3" fill="#185abd"/><path d="M9.5 18.5l2.2 11 2.6-8 2.6 8 2.2-11" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round" transform="translate(1 0)"/></svg>`,
  pdf: `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect x="8" y="5" width="32" height="38" rx="3" fill="#e03b2e"/><path d="M15 33c4-8 8-17 8-20s-3-3-3 0 5 14 12 17-3 3-8 0-9 5-9 3z" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`,
  browser: `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="edg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#36c8ff"/><stop offset=".55" stop-color="#1e7fe0"/><stop offset="1" stop-color="#30c96e"/></linearGradient></defs><circle cx="24" cy="24" r="19" fill="url(#edg)"/><path d="M11 27c0-9 8-14 15-14 6 0 11 4 11 9 0 3-3 5-7 5H19c0 4 4 7 9 7 3 0 6-1 8-2-3 4-8 6-12 6-8 0-13-5-13-11z" fill="#fff" opacity=".9"/></svg>`,
  console: `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect x="4" y="8" width="40" height="32" rx="4" fill="#1e1e1e"/><rect x="4" y="8" width="40" height="6" rx="3" fill="#3a3a3a"/><path d="M11 22l6 5-6 5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M21 33h12" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  detective: `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="dtg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#16367a"/><stop offset="1" stop-color="#0b1f4a"/></linearGradient></defs><rect x="4" y="4" width="40" height="40" rx="9" fill="url(#dtg)"/><circle cx="21" cy="21" r="9" fill="none" stroke="#4cc2ff" stroke-width="3.5"/><path d="M28 28l9 9" stroke="#ffd166" stroke-width="5" stroke-linecap="round"/><circle cx="21" cy="21" r="5" fill="#4cc2ff" opacity=".25"/></svg>`,
  formats: `<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M8 8a3 3 0 0 1 3-3h27v36H11a3 3 0 0 0-3 3z" fill="#2e7d32"/><path d="M8 44a3 3 0 0 1 3-3h27v3z" fill="#c8e6c9"/><rect x="14" y="11" width="18" height="8" rx="1.5" fill="#fff"/><text x="23" y="17.5" text-anchor="middle" font-size="6.5" font-weight="700" font-family="Arial" fill="#2e7d32">.EXT</text></svg>`,
  lab: `<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M19 5h10M21 5v13L10 38a3 3 0 0 0 2.7 4.5h22.6A3 3 0 0 0 38 38L27 18V5" fill="#e8f4ff" stroke="#3b6fd8" stroke-width="2.2" stroke-linejoin="round"/><path d="M14.5 31h19l3 6.5a2 2 0 0 1-1.8 3H13.3a2 2 0 0 1-1.8-3z" fill="#4cc2ff"/><circle cx="21" cy="35" r="1.6" fill="#fff"/><circle cx="27" cy="33" r="1.1" fill="#fff"/></svg>`,
  teacher: `<svg viewBox="0 0 48 48" width="100%" height="100%"><path d="M24 8L3 18l21 10 21-10z" fill="#37474f"/><path d="M12 23v9c0 3 5 6 12 6s12-3 12-6v-9l-12 6z" fill="#546e7a"/><path d="M42 19v12" stroke="#ffb300" stroke-width="2"/><circle cx="42" cy="32" r="2.2" fill="#ffb300"/></svg>`,
  sorter: `<svg viewBox="0 0 48 48" width="100%" height="100%"><rect x="4" y="26" width="12" height="16" rx="2" fill="#4cc2ff"/><rect x="18" y="26" width="12" height="16" rx="2" fill="#ffb74d"/><rect x="32" y="26" width="12" height="16" rx="2" fill="#81c784"/><rect x="14" y="5" width="20" height="14" rx="2" fill="#fff" stroke="#888"/><path d="M24 19v5" stroke="#888" stroke-width="2"/></svg>`,
  orion: `<svg viewBox="0 0 48 48" width="100%" height="100%"><defs><linearGradient id="og" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b1464"/><stop offset="1" stop-color="#5b2be0"/></linearGradient></defs><rect x="3" y="3" width="42" height="42" rx="10" fill="url(#og)"/><path d="M24 9c5 4 7 10 7 16l4 5-5 1-2 4h-8l-2-4-5-1 4-5c0-6 2-12 7-16z" fill="#e8f1ff"/><circle cx="24" cy="21" r="3.2" fill="#4cc2ff"/><path d="M21 36l3 6 3-6z" fill="#ffb03a"/></svg>`,
  settings: `<svg viewBox="0 0 48 48" width="100%" height="100%"><circle cx="24" cy="24" r="13" fill="none" stroke="#5f6b7a" stroke-width="7" stroke-dasharray="6 4.2"/><circle cx="24" cy="24" r="9" fill="none" stroke="#5f6b7a" stroke-width="4"/></svg>`,
  start: `<svg viewBox="0 0 24 24" width="24" height="24"><defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4cc2ff"/><stop offset="1" stop-color="#0067c0"/></linearGradient></defs><rect x="2" y="2" width="9.5" height="9.5" rx="1" fill="url(#sg)"/><rect x="12.5" y="2" width="9.5" height="9.5" rx="1" fill="url(#sg)"/><rect x="2" y="12.5" width="9.5" height="9.5" rx="1" fill="url(#sg)"/><rect x="12.5" y="12.5" width="9.5" height="9.5" rx="1" fill="url(#sg)"/></svg>`,
  search: `<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="10" cy="10" r="6.5" fill="none" stroke="#333" stroke-width="1.8"/><path d="M15 15l5.5 5.5" stroke="#333" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  info: `<svg viewBox="0 0 36 36" width="100%" height="100%"><circle cx="18" cy="18" r="16" fill="#0067c0"/><rect x="16.3" y="15" width="3.4" height="11" rx="1" fill="#fff"/><circle cx="18" cy="10.5" r="2.1" fill="#fff"/></svg>`,
  warn: `<svg viewBox="0 0 36 36" width="100%" height="100%"><path d="M18 3l16 29H2z" fill="#ffc83d" stroke="#d9a000" stroke-linejoin="round"/><rect x="16.4" y="12" width="3.2" height="11" rx="1" fill="#222"/><circle cx="18" cy="27" r="1.9" fill="#222"/></svg>`,
  error: `<svg viewBox="0 0 36 36" width="100%" height="100%"><circle cx="18" cy="18" r="16" fill="#c42b1c"/><path d="M12 12l12 12M24 12L12 24" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>`,
  question: `<svg viewBox="0 0 36 36" width="100%" height="100%"><circle cx="18" cy="18" r="16" fill="#0067c0"/><path d="M13.5 14a4.5 4.5 0 1 1 6.5 4c-1.5.8-2 1.6-2 3v1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><circle cx="18" cy="27" r="2" fill="#fff"/></svg>`,
  shield: `<svg viewBox="0 0 36 36" width="100%" height="100%"><path d="M18 3l13 5v9c0 8-6 14-13 16C11 31 5 25 5 17V8z" fill="#0067c0"/><path d="M18 3v30c7-2 13-8 13-16V8z" fill="#ffc83d"/></svg>`
};
const UI = { // мелкие иконки командной панели (stroke)
  _s: (d, w = 16) => `<svg viewBox="0 0 16 16" width="${w}" height="${w}" fill="none" stroke="#333" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`,
  get cut() { return this._s('<circle cx="4.5" cy="12" r="2"/><circle cx="11.5" cy="12" r="2"/><path d="M5.8 10.5L12 2M10.2 10.5L4 2"/>'); },
  get copy() { return this._s('<rect x="5" y="5" width="8.5" height="9.5" rx="1.2"/><path d="M3 11V2.8A1.3 1.3 0 0 1 4.3 1.5H10"/>'); },
  get paste() { return this._s('<rect x="3" y="3" width="10" height="11.5" rx="1.2"/><rect x="5.5" y="1.5" width="5" height="3" rx="1" fill="#fff"/><path d="M6 8h4M6 10.5h4"/>'); },
  get rename() { return this._s('<rect x="1.5" y="5" width="13" height="6" rx="1"/><path d="M8 3v10M6.5 3h3M6.5 13h3"/>'); },
  get del() { return this._s('<path d="M2.5 4h11M6 4V2.5h4V4M4 4l.8 9.5a1 1 0 0 0 1 .9h4.4a1 1 0 0 0 1-.9L12 4M6.7 6.5v5M9.3 6.5v5"/>'); },
  get share() { return this._s('<path d="M10 2l4 3.5L10 9M14 5.5H8a5 5 0 0 0-5 5V13"/>'); },
  get sort() { return this._s('<path d="M4.5 2v12M2 11.5l2.5 2.5L7 11.5M11.5 14V2M9 4.5L11.5 2 14 4.5"/>'); },
  get view() { return this._s('<rect x="1.5" y="1.5" width="5" height="5" rx="1"/><rect x="9.5" y="1.5" width="5" height="5" rx="1"/><rect x="1.5" y="9.5" width="5" height="5" rx="1"/><rect x="9.5" y="9.5" width="5" height="5" rx="1"/>'); },
  get more() { return this._s('<circle cx="3" cy="8" r=".9" fill="#333"/><circle cx="8" cy="8" r=".9" fill="#333"/><circle cx="13" cy="8" r=".9" fill="#333"/>'); },
  get plus() { return `<svg viewBox="0 0 16 16" width="16" height="16"><circle cx="8" cy="8" r="7" fill="#005fb8"/><path d="M8 4.5v7M4.5 8h7" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>`; },
  get back() { return this._s('<path d="M13 8H3M7 4L3 8l4 4"/>'); },
  get fwd() { return this._s('<path d="M3 8h10M9 4l4 4-4 4"/>'); },
  get up() { return this._s('<path d="M8 13V3M4 7l4-4 4 4"/>'); },
  get refresh() { return this._s('<path d="M13.5 8a5.5 5.5 0 1 1-1.6-3.9M13.5 2v3h-3"/>'); },
  get restore() { return this._s('<path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9M2.5 2v3h3"/>'); },
  get props() { return this._s('<rect x="2" y="1.5" width="12" height="13" rx="1.2"/><path d="M5 5h6M5 8h6M5 11h3.5"/>'); },
  get open() { return this._s('<path d="M2 13V4a1 1 0 0 1 1-1h3l1.5 1.5H13a1 1 0 0 1 1 1V7"/><path d="M2 13l2-5h11l-2 5z"/>'); },
  get zip() { return this._s('<rect x="2.5" y="1.5" width="11" height="13" rx="1"/><path d="M8 1.5v2M7 3.5h2M8 5v1.5M7 6.5h2M8 8v1"/><rect x="6.5" y="9" width="3" height="3" rx=".5"/>'); },
  get extract() { return this._s('<rect x="2.5" y="5.5" width="11" height="9" rx="1"/><path d="M8 1v8M5.5 6.5L8 9l2.5-2.5"/>'); },
  get newf() { return this._s('<path d="M2 13V4a1 1 0 0 1 1-1h3l1.5 1.5H13a1 1 0 0 1 1 1V13a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/><path d="M8 7v4.5M5.8 9.2h4.4"/>'); },
  get newt() { return this._s('<path d="M3.5 1.5h6l3 3v10h-9z"/><path d="M6 8h4M6 10.5h4"/>'); },
  get check() { return this._s('<path d="M3 8.5l3.2 3L13 4.5"/>'); },
  get eye() { return this._s('<path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2.2"/>'); },
  get selall() { return this._s('<rect x="1.5" y="1.5" width="13" height="13" rx="1" stroke-dasharray="2 1.6"/><path d="M5 8l2 2 4-4"/>'); },
  get bin() { return this._s('<path d="M3 4h10l-1 10H4zM2 4h12M6 4V2.5h4V4"/>'); },
  get min() { return `<svg width="10" height="10" viewBox="0 0 10 10"><path d="M0 5h10" stroke="#222" stroke-width="1"/></svg>`; },
  get max() { return `<svg width="10" height="10" viewBox="0 0 10 10"><rect x=".5" y=".5" width="9" height="9" rx="1" fill="none" stroke="#222"/></svg>`; },
  get unmax() { return `<svg width="10" height="10" viewBox="0 0 10 10"><rect x=".5" y="2.5" width="7" height="7" rx="1" fill="none" stroke="#222"/><path d="M2.5 2.5V1.5a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v5a1 1 0 0 1-1 1h-1" fill="none" stroke="#222"/></svg>`; },
  get close() { return `<svg width="10" height="10" viewBox="0 0 10 10"><path d="M.5.5l9 9M9.5.5l-9 9" stroke="#222" stroke-width="1"/></svg>`; },
  get chevron() { return `<svg width="8" height="8" viewBox="0 0 8 8"><path d="M2.5 1l3 3-3 3" fill="none" stroke="#666" stroke-width="1.2"/></svg>`; },
  get down() { return `<svg width="8" height="8" viewBox="0 0 8 8"><path d="M1 2.5l3 3 3-3" fill="none" stroke="#555" stroke-width="1.2"/></svg>`; },
  get wifi() { return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#222" stroke-width="1.3" stroke-linecap="round"><path d="M1.5 6a9.5 9.5 0 0 1 13 0M3.8 8.5a6.2 6.2 0 0 1 8.4 0M6 11a3 3 0 0 1 4 0"/><circle cx="8" cy="13.3" r=".8" fill="#222"/></svg>`; },
  get vol() { return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#222" stroke-width="1.3" stroke-linejoin="round"><path d="M2 6h2.5L8 3v10L4.5 10H2z"/><path d="M10.5 5.5a3.5 3.5 0 0 1 0 5M12.3 3.8a6 6 0 0 1 0 8.4" stroke-linecap="round"/></svg>`; },
  get mute() { return `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#222" stroke-width="1.3" stroke-linejoin="round"><path d="M2 6h2.5L8 3v10L4.5 10H2z"/><path d="M10.5 6l4 4M14.5 6l-4 4" stroke-linecap="round"/></svg>`; },
  get bat() { return `<svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="#222" stroke-width="1.2"><rect x="1" y="4" width="16" height="8" rx="2"/><rect x="3" y="6" width="10" height="4" fill="#222" stroke="none"/><path d="M18.5 7v2" stroke-linecap="round"/></svg>`; },
  get bell() { return this._s('<path d="M4 11V7a4 4 0 0 1 8 0v4l1.5 1.5h-11zM6.5 14h3"/>'); },
  get power() { return `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="#222" stroke-width="1.3" stroke-linecap="round"><path d="M8 1.5v6M4.5 3.5a5.5 5.5 0 1 0 7 0"/></svg>`; },
  get pin() { return this._s('<path d="M10 1.5l4.5 4.5-2 1-3 3 .5 3-1.5 1.5-3-3-3.5 3.5M5.5 7.5l3 3"/>'); },
  get star() { return this._s('<path d="M8 1.5l1.9 4 4.4.5-3.3 3 .9 4.4L8 11.2l-3.9 2.2.9-4.4-3.3-3 4.4-.5z"/>'); }
};
function svgWrap(svg, cls = 'ic') { return `<span class="${cls}">${svg}</span>`; }
