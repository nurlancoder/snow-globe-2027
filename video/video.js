import './video.css';
import { createStage } from '../src/setup.js';
import { createFilm } from '../src/render.js';
import { CUES, clamp01, easeOut, lerp, makeRandom, progress, smooth, spring } from '../src/timeline.js';
import globe from '../src/globe.js?raw';
import snow from '../src/snow.js?raw';
import penguin from '../src/penguin.js?raw';
import digits from '../src/digits.js?raw';

const ui = document.getElementById('ui');
const excerpt = (source, name) => {
  const all = source.split('\n');
  const first = all.findIndex((l) => l.includes(`//@show ${name}`));
  const last = all.findIndex((l, i) => i > first && l.includes('//@end'));
  const lines = all.slice(first + 1, last);
  const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return { text: lines.map((l) => l.slice(pad)).join('\n'), from: first + 2 };
};
const SNIPPETS = [
  { tab: 'globe.js', ...excerpt(globe, 'globe'), start: 2.05, end: CUES.glass },
  { tab: 'snow.js', ...excerpt(snow, 'snow'), start: 3.4, end: CUES.land },
  { tab: 'penguin.js', ...excerpt(penguin, 'penguin'), start: 4.9, end: CUES.penguin },
  { tab: 'digits.js', ...excerpt(digits, 'digits'), start: 6.4, end: CUES.digits },
];
export const longest = Math.max(...SNIPPETS.flatMap((s) => s.text.split('\n').map((l) => l.length)));
window.longest = longest;

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const TOKENS = /(\/\/.*)|('[^']*'?)|\b(const|for|of|if|return|function|export|new|void|vec[234]|float)\b|\b(THREE|Math|Array)\b|(#?(?:\d+\.?\d*|\.\d+))|([A-Za-z_]\w*)(?=\()|([{}()[\];,.=*+\-<>!?:|&]+)/g;
const paint = (line) => {
  let out = '', at = 0;
  for (const m of line.matchAll(TOKENS)) {
    const kind = ['c', 's', 'k', 't', 'n', 'f', 'p'][m.slice(1).findIndex((g) => g !== undefined)];
    out += escape(line.slice(at, m.index)) + `<span class="${kind}">${escape(m[0])}</span>`;
    at = m.index + m[0].length;
  }
  return out + escape(line.slice(at));
};
// Yazılma sürəti canlı əl kimi dalğalanır
const typed = (text, k) => Math.round(text.length * clamp01(k + Math.sin(k * 21) * .012 * (k < 1 ? 1 : 0)));

function editor(t) {
  const index = Math.max(0, SNIPPETS.findLastIndex((s) => t >= s.start - .12));
  const { text, from, start, end } = SNIPPETS[index];
  const count = typed(text, progress(t, start, end - .06));
  const lines = text.slice(0, count).split('\n');
  const scroll = Math.max(0, lines.length - 12) * 39;
  const tabs = SNIPPETS.map((s, i) => `<div class="tab ${i === index ? 'on' : ''}">${s.tab}</div>`).join('');
  const body = lines.map((l, i) => `<div class="line ${i === lines.length - 1 ? 'now' : ''}"><span class="no">${from + i}</span><span>${paint(l)}${i === lines.length - 1 ? '<span class="caret"></span>' : ''}</span></div>`).join('');
  return `<div class="bar">${tabs}</div><div class="code"><div class="lines" style="transform:translateY(${-scroll}px)">${body}</div></div>`;
}

function terminal(t) {
  const command = 'npm run 2027';
  const shown = command.slice(0, Math.round(command.length * progress(t, 8.15, 8.8)));
  const press = smooth(1 - Math.abs(t - CUES.enter) / .1);
  const key = spring((t - 8.45) / .6);
  return `<div class="bar"><div class="tab on">terminal</div></div><div class="term"><i>~/qar-kuresi</i><br>$ ${shown}<span class="caret" style="opacity:${t % .5 < .3 || t < 8.85 ? 1 : 0}"></span></div>
    <div class="key" style="transform:translateY(${press * 14}px) scale(${key * (1 - press * .05)});box-shadow:0 ${14 - press * 13}px 0 #0a1126;${press > .3 ? 'background:#ffc94d;color:#1b1404;border-color:#ffe2a0' : ''}">Enter ↵</div>`;
}

// Sözlər bir-bir aşağıdan qalxır
const title = (t, from, to, html) => {
  if (t < from - .001 || t > to) return '';
  const out = 1 - easeOut(progress(t, to - .22, to));
  let i = 0;
  const words = html.replace(/\[([^\]]+)\]/g, (_, w) => {
    const k = from === 0 ? lerp(.86, 1, spring((t + .12 - i * .03) / .5)) : spring((t - from - i * .07) / .5);
    i++;
    return `<span style="transform:translateY(${(1 - k) * 60}px) scale(${lerp(.8, 1, k)});opacity:${from === 0 ? 1 : clamp01(k * 1.6)}">${w}</span>`;
  });
  return `<div class="title" style="opacity:${out};transform:translateY(${(out - 1) * 40}px)">${words}</div>`;
};

const shiftAt = (t) => {
  if (t < CUES.build) return -.055;
  if (t < CUES.enter) return .19;
  return lerp(.19, -.05, smooth(progress(t, CUES.enter + .05, CUES.enter + .85)));
};

function overlay(t) {
  let html = t < CUES.build || t > CUES.enter + .5 ? '<div class="shade"></div>' : '';
  html += title(t, 0, 2, '[2026-nı]<br>[<b>kodla</b> ][silirəm]');
  if (t >= CUES.build && t < CUES.enter + .7) {
    const enter = easeOut(progress(t, 2, 2.35)), leave = smooth(progress(t, CUES.enter + .12, CUES.enter + .6));
    const saved = Math.max(0, ...SNIPPETS.map((s) => 1 - Math.abs(t - s.end - .06) / .16));
    html += `<div class="card" style="transform:translateY(${(1 - enter) * 900 + leave * 1000}px) scale(${1 + saved * .012});border-color:${saved > .1 ? '#ffc94d' : '#2b3a66'}">${t < 8 ? editor(t) : terminal(t)}</div>`;
  }
  html += title(t, 10.45, 11.85, '[Hələlik,]<br>[2026]');
  html += title(t, 12.25, 15.05, '[Xoş gəldin,]<br>[<b>2027</b>]');
  html += title(t, 15.2, 18.2, '[<b>2027</b>-də ][nə]<br>[öyrənirsən?]');
  const flash = Math.max(t >= CUES.drop ? Math.exp(-(t - CUES.drop) * 11) * .85 : 0, t >= CUES.build ? Math.exp(-(t - CUES.build) * 16) * .35 : 0);
  if (flash > .01) html += `<div class="flash" style="opacity:${flash}"></div>`;
  ui.innerHTML = html;
}

const stage = createStage(document.getElementById('stage'), 1080, 1920).then(({ renderer, world }) => createFilm(renderer, world, 1080, 1920, true));
window.frame = async (t, options = {}, clean = false) => {
  await Promise.all(['900 100px "Nunito Variable"', '500 25px "JetBrains Mono Variable"'].map((f) => document.fonts.load(f, 'əşA')));
  (await stage).shoot(t, { shift: shiftAt(t), ...options });
  if (clean) ui.innerHTML = ''; else overlay(t);
  return true;
};

// Üz qabığı: şəbəkədə 3:4 kəsiləndə də yazı və kürə tam görünür
window.cover = async () => {
  await window.frame(13.25, { samples: 160, shutter: 0, shift: -.062 }, true);
  ui.innerHTML = '<div class="shade"></div><div class="title" style="top:268px;font-size:124px">Bu şəkil deyil,<br><b>koddur</b></div>';
};
