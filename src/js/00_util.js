'use strict';
/* ============================================================
   DIGITAL DETECTIVE — симулятор Windows 11
   Модули: util → icons → vfs → data → wm → explorer → apps →
           quest → detective → teacher → orion → main
   ============================================================ */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const uid = () => Math.random().toString(36).slice(2, 10);

function filenamePattern(pattern) {
  return new RegExp('^' + pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
}

/* ---------- шина событий ---------- */
const Bus = {
  m: {},
  on(ev, fn) { (this.m[ev] = this.m[ev] || []).push(fn); return () => this.off(ev, fn); },
  off(ev, fn) { this.m[ev] = (this.m[ev] || []).filter(f => f !== fn); },
  emit(ev, d) { (this.m[ev] || []).slice().forEach(f => { try { f(d); } catch (e) { console.error(ev, e); } }); }
};

/* ---------- форматирование ---------- */
function fmtNum(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
function fmtSize(b, exact) {
  if (b == null) return '';
  const u = ['байт', 'КБ', 'МБ', 'ГБ', 'ТБ'];
  let i = 0, v = b;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  let s = i === 0 ? fmtNum(v) + ' байт' : (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v)).toString().replace('.', ',') + ' ' + u[i];
  if (exact && i > 0) s += ' (' + fmtNum(b) + ' байт)';
  return s;
}
function fmtSizeKB(b) { return b == null ? '' : fmtNum(Math.ceil(b / 1024)) + ' КБ'; }
const pad = n => String(n).padStart(2, '0');
function fmtDate(ts) { const d = new Date(ts); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function fmtTime(ts) { const d = new Date(ts); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; }
function fmtDur(ms) { const s = Math.floor(ms / 1000); const hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60; return (hh ? hh + ' ч ' : '') + mm + ' мин ' + (hh ? '' : ss + ' с'); }
function T(str) { // '2026-11-27 02:04' → timestamp
  const [d, t = '00:00'] = str.split(' ');
  const [y, mo, da] = d.split('-').map(Number); const [hh, mi] = t.split(':').map(Number);
  return new Date(y, mo - 1, da, hh, mi).getTime();
}
function plural(n, a, b, c) { n = Math.abs(n) % 100; const n1 = n % 10; if (n > 10 && n < 20) return c; if (n1 > 1 && n1 < 5) return b; if (n1 === 1) return a; return c; }

/* ---------- состояние игры (сохраняется в localStorage) ---------- */
const SAVE_KEY = 'nexus_digital_detective_v1';
let S = null;
function freshState() {
  return {
    v: 1, player: { name: 'Агент', difficulty: 'normal' }, started: Date.now(), playMs: 0,
    vfs: null, settings: { showExt: false, showHidden: false, showSystem: false, wallpaper: 0, sound: true },
    progress: { idx: 0, done: {}, answers: {} },
    flags: { visited: {}, props: {}, openedTags: {}, typesOpened: {}, mailRead: {}, archOpened: {}, labTypes: {}, searches: [], hotkeys: {}, sorted: {}, misc: {} },
    xp: 0, hints: {}, errors: [], ach: {}, mails: [], clues: [], secrets: {}, formatsSeen: {}, lessonsSeen: {},
    snapshots: {}, notifications: [], finished: false, finishedAt: 0, recent: [], orionScore: 0
  };
}
const Store = {
  t: null,
  load() {
    try { const raw = localStorage.getItem(SAVE_KEY); if (!raw) return null; const d = JSON.parse(raw); return d && d.v === 1 ? d : null; }
    catch (e) { return null; }
  },
  save() {
    clearTimeout(this.t);
    this.t = setTimeout(() => this.saveNow(), 400);
  },
  saveNow() {
    if (!S) return;
    try { S.vfs = VFS.dump(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }
    catch (e) { console.warn('save failed', e); }
  },
  clear() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }
};

/* ---------- звуки интерфейса (синтез, без файлов) ---------- */
const Snd = {
  ctx: null,
  ac() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; },
  tone(freq, dur = .12, type = 'sine', vol = .08, when = 0, slide) {
    if (S && !S.settings.sound) return;
    const ac = this.ac(); if (!ac) return;
    const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .05);
  },
  notify() { this.tone(880, .15, 'sine', .06); this.tone(1320, .25, 'sine', .05, .09); },
  ok() { this.tone(660, .12, 'triangle', .07); this.tone(990, .2, 'triangle', .06, .08); this.tone(1320, .3, 'triangle', .05, .16); },
  bad() { this.tone(220, .25, 'square', .04); this.tone(180, .3, 'square', .035, .1); },
  click() { this.tone(1800, .03, 'square', .015); },
  ding() { this.tone(1046, .4, 'sine', .07); },
  error() { this.tone(330, .12, 'sine', .07); this.tone(262, .25, 'sine', .07, .1); },
  trash() { this.tone(500, .12, 'sawtooth', .025, 0, 180); },
  ach() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, .3, 'triangle', .06, i * .09)); },
  startup() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, .9, 'sine', .05, i * .12)); }
};
