// Consultancy navy: a serif headline in a full-bleed navy band, a sober
// sans for the data, a navy axis and soft rounded bars. Board-room ready.

const NAVY = '#0a2342';
const GOLD = '#c9972e';
const SLATE = '#56657a';

export default {
  id: 'navy',
  label: 'Consultancy navy',
  mood: 'Serif headline on a navy band, sober sans for the data. Board-room ready.',
  fonts: ['Newsreader:ital,opsz,wght@0,6..72,400..700;1,6..72,400', 'Public+Sans:wght@400;500;600;700'],
  headMm: 30,
  pad: { x: 12, top: 11, bottom: 8 },
  chart: { labelMode: 'column', radius: 2.5, barRatio: 0.56, arrowRadius: 6 },
  css: `
.theme-navy{--ink:#14213a;--muted:${SLATE};--plot:#fff;--band:#f4f6fa;--grid:#eef1f6;--grid-major:#cfd7e3;--axis-bg:${NAVY};--axis-tick:rgba(255,255,255,.18);--axis-rule:${NAVY};--axis-ink:#fff;--axis-muted:#b7c4d8;
  --lanehead:#eaf0f7;--lane-ink:${NAVY};--rowline:#f0f3f8;--risk:#c2410c;--prog:rgba(255,255,255,.55);--dep:#56657a;--today:${GOLD};--on-today:${NAVY};--on-bar:#fff;--rail:#eef1f6;--stem:#9aa7ba;
  --c0:${NAVY};--c1:#2d6a9f;--c2:#178f86;--c3:${GOLD};--c4:#7d8da5;--c5:#8c2f39;--c6:#4f7a8a;--c7:#a8b6cc;
  --chart-font:"Public Sans","Segoe UI",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;
  background:#fff;color:#14213a;font-family:var(--chart-font);padding:calc(var(--k)*11mm) calc(var(--k)*12mm) calc(var(--k)*8mm)}
.theme-navy .sheet-head{margin:calc(var(--k)*-11mm) calc(var(--k)*-12mm) calc(var(--k)*5mm);padding:calc(var(--k)*8mm) calc(var(--k)*12mm) calc(var(--k)*6mm);background:${NAVY};color:#fff;display:grid;grid-template-columns:1fr auto;gap:.2em 2em;align-items:end;border-bottom:calc(var(--k)*1.4mm) solid ${GOLD}}
.theme-navy .hd-mark{display:none}
.theme-navy .hd-title{font-family:"Newsreader","Iowan Old Style",Georgia,"Noto Naskh Arabic","Noto Serif JP",serif;font-weight:500;font-size:2.45em;line-height:1.02;letter-spacing:-.01em}
.theme-navy .hd-sub{font-family:"Newsreader",Georgia,serif;font-style:italic;font-size:1.12em;color:#c9d5e6;margin-top:.3em}
.theme-navy .hd-meta{font-size:.78em;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:${GOLD};text-align:end}
.theme-navy .sheet-foot{margin-top:calc(var(--k)*2.6mm);padding-top:calc(var(--k)*2mm);border-top:.25mm solid #cfd7e3;font-size:.76em;color:${SLATE}}
.theme-navy .ft-note{font-style:italic;font-family:"Newsreader",Georgia,serif;font-size:1.08em}
.theme-navy .chart .t-axis-major{font-weight:600;letter-spacing:.04em}
.theme-navy .chart .t-lane-label{font-family:"Newsreader",Georgia,serif;font-size:14px;font-weight:600}
.theme-navy .chart .t-today{stroke-dasharray:5 3}
.theme-navy .ev{grid-template-columns:5em 1fr}
.theme-navy .ev::before{content:"";position:absolute;top:0;bottom:0;inset-inline-start:5.55em;width:.4mm;background:#cfd7e3}
.theme-navy .ev::after{content:"";position:absolute;top:.5em;inset-inline-start:calc(5.55em - .32em);width:.8em;height:.8em;border-radius:50%;background:#fff;border:.6mm solid var(--ev,${NAVY})}
.theme-navy .ev-year{font-family:"Newsreader",Georgia,serif;font-size:1.6em;line-height:1;color:${NAVY};font-weight:500}
.theme-navy .ev-body{padding-inline-start:1em}
.theme-navy .ev-lane{font-size:.66em;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:${GOLD}}
.theme-navy .ev-title{font-family:"Newsreader",Georgia,serif;font-size:1.18em;font-weight:600;line-height:1.15;color:${NAVY}}
.theme-navy .ev-when{font-size:.74em;color:${SLATE};margin-top:.2em}
.theme-navy .ev-notes{font-size:.85em;line-height:1.4;margin-top:.35em}
.theme-navy .board{gap:calc(var(--k)*5mm)}
.theme-navy .col{background:#f4f6fa;padding:0 .9em .9em;border-top:calc(var(--k)*1.2mm) solid ${NAVY}}
.theme-navy .col-next{border-top-color:#2d6a9f}.theme-navy .col-later{border-top-color:#a8b6cc}
.theme-navy .col-head{padding:.7em 0;font-family:"Newsreader",Georgia,serif;font-size:1.4em;font-weight:500;color:${NAVY}}
.theme-navy .col-n{font-family:"Public Sans",sans-serif;font-size:.5em;font-weight:700;letter-spacing:.1em;color:${GOLD}}
.theme-navy .col-count{font-family:"Public Sans",sans-serif;font-size:.55em;font-weight:700;background:${NAVY};color:#fff;border-radius:1em;padding:.15em .65em}
.theme-navy .bc{background:#fff;border-radius:3px;padding:.7em .85em .75em;box-shadow:0 1px 0 #dfe5ee,0 0 0 .25mm #e3e8f0;border-inline-start:1.2mm solid var(--ev,var(--cc))}
.theme-navy .bc.k0{--cc:${NAVY}}.theme-navy .bc.k1{--cc:#2d6a9f}.theme-navy .bc.k2{--cc:#178f86}.theme-navy .bc.k3{--cc:${GOLD}}.theme-navy .bc.k4{--cc:#7d8da5}.theme-navy .bc.k5{--cc:#8c2f39}.theme-navy .bc.k6{--cc:#4f7a8a}.theme-navy .bc.k7{--cc:#a8b6cc}
.theme-navy .bc-chips{font-size:.64em;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${SLATE};margin-bottom:.35em}
.theme-navy .bc-status{color:${NAVY}}
.theme-navy .bc-status.st-at-risk,.theme-navy .bc-status.st-blocked{color:#c2410c}
.theme-navy .bc-title{font-family:"Newsreader",Georgia,serif;font-size:1.1em;font-weight:600;line-height:1.18;color:${NAVY}}
.theme-navy .bc-when{font-size:.74em;color:${SLATE};margin-top:.25em}
.theme-navy .bc-prog{background:#e7ecf3;margin-top:.5em}
.theme-navy .bc-prog span{background:#178f86}
.theme-navy .bc-notes{font-size:.82em;line-height:1.38;margin-top:.35em;color:#33425c}
`,
};
