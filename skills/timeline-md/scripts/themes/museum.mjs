// Museum history: a gallery wall in deep green, gilt numerals in a tall
// Garamond, spaced capitals for labels. Thin bars with titles above them.

const WALL = '#14221e';
const IVORY = '#efe7d3';
const GILT = '#c9a75c';
const SAGE = '#9fb0a2';

export default {
  id: 'museum',
  label: 'Museum history',
  mood: 'Gallery wall: gilt Garamond numerals on deep green, spaced capitals. For stories over years.',
  fonts: ['Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500', 'Jost:wght@400;500;600'],
  headMm: 30,
  chart: { labelMode: 'above', radius: 0, barRatio: 0.2, arrowRadius: 10 },
  css: `
.theme-museum{--ink:${IVORY};--muted:${SAGE};--plot:${WALL};--band:#182a25;--grid:#1f3330;--grid-major:#35504a;--axis-bg:${WALL};--axis-tick:#2f4741;--axis-rule:${GILT};--axis-ink:${GILT};--axis-muted:${SAGE};
  --lanehead:#1a2c27;--lane-ink:${GILT};--rowline:#1b2d28;--risk:#e07a5f;--prog:${IVORY};--dep:#7d948a;--today:${GILT};--on-today:${WALL};--on-bar:${WALL};--rail:#1d302b;--stem:#5d756d;
  --c0:${GILT};--c1:#6fb3a0;--c2:#d39280;--c3:#e6dcc1;--c4:#8ea9cc;--c5:#d9a441;--c6:#a3b886;--c7:#b98bab;
  --chart-font:"Jost","Futura","Avenir Next",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;
  background:${WALL};color:${IVORY};font-family:"Cormorant Garamond","Garamond","Iowan Old Style",Georgia,"Noto Naskh Arabic","Noto Serif JP",serif;
  padding:calc(var(--k)*11mm) calc(var(--k)*13mm) calc(var(--k)*8mm);box-shadow:inset 0 0 0 calc(var(--k)*4mm) ${WALL},inset 0 0 0 calc(var(--k)*4.3mm) #3d5750}
.theme-museum .sheet-head{text-align:center;display:flex;flex-direction:column;align-items:center;margin-bottom:calc(var(--k)*4.5mm)}
.theme-museum .hd-mark{order:2;width:calc(var(--k)*70mm);height:calc(var(--k)*2.6mm);margin:.5em 0 .35em;background:linear-gradient(${GILT},${GILT}) center/100% .25mm no-repeat}
.theme-museum .hd-mark::after{content:"";display:block;width:calc(var(--k)*2.4mm);height:calc(var(--k)*2.4mm);margin:auto;background:${WALL};border:.3mm solid ${GILT};transform:rotate(45deg)}
.theme-museum .hd-text{order:1}
.theme-museum .hd-title{font-size:2.9em;font-weight:500;font-style:italic;line-height:1;letter-spacing:.005em}
.theme-museum .hd-sub{font-family:"Jost",Arial,sans-serif;font-size:.74em;letter-spacing:.32em;text-transform:uppercase;color:${SAGE};margin-top:.75em}
.theme-museum .hd-meta{order:3;font-family:"Jost",Arial,sans-serif;font-size:.76em;letter-spacing:.38em;text-transform:uppercase;color:${GILT}}
.theme-museum .sheet-foot{margin-top:calc(var(--k)*2.5mm);font-family:"Jost",Arial,sans-serif;font-size:.7em;letter-spacing:.08em;color:${SAGE};justify-content:center;text-align:center}
.theme-museum .ft-note{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:1.3em;letter-spacing:0}
.theme-museum .chart .t-axis-major{font-family:"Cormorant Garamond",Georgia,serif;font-size:16px;font-weight:600}
.theme-museum .chart .t-axis-minor{letter-spacing:.12em;font-size:10.5px}
.theme-museum .chart .t-lane-label{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-weight:600;font-size:15px}
.theme-museum .chart .t-above{font-family:"Cormorant Garamond",Georgia,serif;font-size:15px;font-weight:600}
.theme-museum .chart .t-flag-title{font-family:"Cormorant Garamond",Georgia,serif;font-size:17px;font-weight:600}
.theme-museum .chart .t-flag-sub,.theme-museum .chart .t-above-sub{letter-spacing:.06em}
.theme-museum .chart .t-ms{stroke:${WALL}}
.theme-museum .ev{grid-template-columns:4.2em 1fr;gap:0 1.5em;padding-bottom:1.2em}
.theme-museum .ev::before{content:"";position:absolute;top:0;bottom:0;inset-inline-start:4.95em;width:.25mm;background:#4d6a61}
.theme-museum .ev::after{content:"";position:absolute;top:.62em;inset-inline-start:calc(4.95em - .27em);width:.55em;height:.55em;background:var(--ev,${GILT});transform:rotate(45deg);outline:.25em solid ${WALL}}
.theme-museum .ev-year{font-size:2.2em;font-weight:400;line-height:.9;color:${GILT};font-variant-numeric:oldstyle-nums}
.theme-museum .ev-year span{display:block}
.theme-museum .ev-same .ev-year span{opacity:.3}
.theme-museum .ev-lane{font-family:"Jost",Arial,sans-serif;font-size:.62em;letter-spacing:.24em;text-transform:uppercase;color:${SAGE};margin-bottom:.15em}
.theme-museum .ev-title{font-size:1.32em;font-weight:600;line-height:1.08}
.theme-museum .ev-when{font-family:"Jost",Arial,sans-serif;font-size:.68em;letter-spacing:.06em;color:${GILT};margin-top:.3em}
.theme-museum .ev-notes{font-size:1em;line-height:1.32;margin-top:.3em;color:#d9d1bd}
.theme-museum .board{gap:calc(var(--k)*7mm)}
.theme-museum .col-head{flex-direction:column;align-items:center;gap:.1em;padding-bottom:.8em;margin-bottom:.4em;border-bottom:.25mm solid ${GILT};font-weight:500;font-style:italic;font-size:1.8em;line-height:1}
.theme-museum .col-n{font-family:"Jost",Arial,sans-serif;font-style:normal;font-size:.36em;letter-spacing:.3em;color:${GILT}}
.theme-museum .col-count{margin:0;font-family:"Jost",Arial,sans-serif;font-style:normal;font-size:.34em;letter-spacing:.2em;color:${SAGE}}
.theme-museum .cards{gap:.9em}
.theme-museum .bc{padding:.2em 0 .8em;border-bottom:.25mm solid #2f4741}
.theme-museum .bc-chips{font-family:"Jost",Arial,sans-serif;font-size:.6em;letter-spacing:.22em;text-transform:uppercase;color:${SAGE};gap:.3em 1em}
.theme-museum .bc-lane{color:var(--ev,${GILT})}
.theme-museum .bc-title{font-size:1.3em;font-weight:600;line-height:1.08;margin-top:.15em}
.theme-museum .bc-when{font-family:"Jost",Arial,sans-serif;font-size:.68em;letter-spacing:.06em;color:${GILT};margin-top:.3em}
.theme-museum .bc-prog{background:#24382f;margin-top:.5em;height:.2em}
.theme-museum .bc-prog span{background:${GILT}}
.theme-museum .bc-notes{font-size:1em;line-height:1.3;margin-top:.3em;color:#d9d1bd}
`,
};
