// Blueprint: white line work on drafting blue, a fine grid, outlined bars,
// condensed capitals and an engineer's title block in the header.

const BLUE = '#0f3f7c';
const LINE = '#eaf2ff';
const CYAN = '#8fd3ff';
const PALE = '#a9c4ea';

export default {
  id: 'blueprint',
  label: 'Blueprint',
  mood: 'White line work on drafting blue, outlined bars, a title block. Technical and bold.',
  fonts: ['IBM+Plex+Mono:wght@400;500;600', 'Barlow+Condensed:wght@500;600;700'],
  headMm: 22,
  chart: { labelMode: 'column', radius: 0, barRatio: 0.5, arrowRadius: 0, textFactor: 1.16 },
  css: `
.theme-blueprint{--ink:${LINE};--muted:${PALE};--plot:rgba(15,63,124,.72);--halo:${BLUE};--band:rgba(255,255,255,.035);--grid:rgba(234,242,255,.09);--grid-major:rgba(234,242,255,.32);--axis-bg:rgba(8,40,84,.65);--axis-tick:rgba(234,242,255,.28);--axis-rule:${LINE};--axis-ink:${LINE};--axis-muted:${PALE};
  --lanehead:rgba(234,242,255,.08);--lane-ink:${CYAN};--rowline:rgba(234,242,255,.07);--risk:#ff9e7a;--prog:rgba(234,242,255,.85);--dep:${CYAN};--today:#ffd166;--on-today:${BLUE};--on-bar:${LINE};--rail:rgba(234,242,255,.06);--stem:rgba(234,242,255,.55);
  --c0:#ffffff;--c1:${CYAN};--c2:#ffd166;--c3:#9be8c8;--c4:#ff9e9e;--c5:#c8bcff;--c6:#ffe7a3;--c7:#9fbde6;
  --chart-font:"IBM Plex Mono",ui-monospace,Menlo,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",monospace;
  background-color:${BLUE};
  background-image:linear-gradient(rgba(234,242,255,.16) .25mm,transparent .25mm),linear-gradient(90deg,rgba(234,242,255,.16) .25mm,transparent .25mm),linear-gradient(rgba(234,242,255,.06) .2mm,transparent .2mm),linear-gradient(90deg,rgba(234,242,255,.06) .2mm,transparent .2mm);
  background-size:calc(var(--k)*25mm) calc(var(--k)*25mm),calc(var(--k)*25mm) calc(var(--k)*25mm),calc(var(--k)*5mm) calc(var(--k)*5mm),calc(var(--k)*5mm) calc(var(--k)*5mm);
  color:${LINE};font-family:var(--chart-font);padding:calc(var(--k)*11mm) calc(var(--k)*12mm) calc(var(--k)*8mm);
  outline:.5mm solid ${LINE};outline-offset:calc(var(--k)*-5mm)}
.theme-blueprint .sheet-head{display:grid;grid-template-columns:auto 1fr auto;align-items:stretch;border:.45mm solid ${LINE};margin-bottom:calc(var(--k)*4mm);background:rgba(8,40,84,.55)}
.theme-blueprint .hd-mark{width:calc(var(--k)*14mm);border-inline-end:.45mm solid ${LINE};background:repeating-linear-gradient(135deg,transparent 0 1.6mm,rgba(234,242,255,.45) 1.6mm 1.85mm)}
.theme-blueprint .hd-text{padding:.55em .9em .6em}
.theme-blueprint .hd-title{font-family:"Barlow Condensed","Arial Narrow",Arial,"Noto Sans Arabic",sans-serif;font-weight:700;font-size:2.35em;line-height:1;text-transform:uppercase;letter-spacing:.03em}
.theme-blueprint .hd-sub{font-size:.8em;color:${PALE};margin-top:.35em}
.theme-blueprint .hd-meta{display:flex;align-items:center;padding:0 1.1em;border-inline-start:.45mm solid ${LINE};font-size:.8em;font-weight:500;text-transform:uppercase;letter-spacing:.08em;color:${CYAN};white-space:nowrap}
.theme-blueprint .sheet-foot{margin-top:calc(var(--k)*2.4mm);padding-top:calc(var(--k)*1.8mm);border-top:.3mm dashed rgba(234,242,255,.6);font-size:.72em;color:${PALE}}
.theme-blueprint .chart .t-bar,.theme-blueprint .chart .t-phase{fill-opacity:.16;stroke-width:1.6}
.theme-blueprint .chart .t-bar.st-done,.theme-blueprint .chart .t-phase.st-done{fill-opacity:.55;stroke-opacity:1}
.theme-blueprint .chart .t-bar.st-planned{fill-opacity:0;stroke-dasharray:4 3}
.theme-blueprint .chart .t-ms{stroke:${BLUE};fill-opacity:1}
.theme-blueprint .chart .t-out,.theme-blueprint .chart .t-side,.theme-blueprint .chart .t-flag-title,.theme-blueprint .chart .t-flag-sub{stroke:var(--halo)}
.theme-blueprint .chart .t-axis-major,.theme-blueprint .chart .t-lane-label{font-family:"Barlow Condensed","Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:.08em;font-size:14px}
.theme-blueprint .chart .t-dep{stroke-dasharray:5 3}
.theme-blueprint .chart .t-today{stroke-dasharray:2 3}
.theme-blueprint .chart .t-flag-title{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-size:16px;letter-spacing:.03em;text-transform:uppercase}
.theme-blueprint .ev{grid-template-columns:4.6em 1fr}
.theme-blueprint .ev::before{content:"";position:absolute;top:0;bottom:0;inset-inline-start:5.15em;border-inline-start:.3mm dashed rgba(234,242,255,.6)}
.theme-blueprint .ev::after{content:"";position:absolute;top:.45em;inset-inline-start:calc(5.15em - .35em);width:.6em;height:.6em;border:.35mm solid ${LINE};border-radius:50%;background:${BLUE}}
.theme-blueprint .ev-year{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:700;font-size:1.55em;line-height:1;color:${CYAN}}
.theme-blueprint .ev-body{padding-inline-start:.9em}
.theme-blueprint .ev-lane{font-size:.64em;text-transform:uppercase;letter-spacing:.1em;color:${PALE}}
.theme-blueprint .ev-title{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:600;font-size:1.22em;line-height:1.05;text-transform:uppercase;letter-spacing:.02em}
.theme-blueprint .ev-when{font-size:.7em;color:${CYAN};margin-top:.25em}
.theme-blueprint .ev-notes{font-size:.78em;line-height:1.42;margin-top:.35em;color:#d6e4fa}
.theme-blueprint .board{gap:calc(var(--k)*5mm)}
.theme-blueprint .col{border:.4mm solid ${LINE};background:rgba(8,40,84,.45)}
.theme-blueprint .col-head{font-family:"Barlow Condensed","Arial Narrow",sans-serif;text-transform:uppercase;letter-spacing:.08em;font-size:1.35em;font-weight:700;padding:.45em .7em;border-bottom:.4mm solid ${LINE}}
.theme-blueprint .col-n{font-family:"IBM Plex Mono",monospace;font-size:.6em;color:${CYAN}}
.theme-blueprint .col-count{font-family:"IBM Plex Mono",monospace;font-size:.6em;color:${PALE}}
.theme-blueprint .cards{padding:.7em;gap:.7em}
.theme-blueprint .bc{border:.3mm dashed rgba(234,242,255,.65);padding:.55em .7em .65em;border-inline-start:1.1mm solid var(--ev,var(--cc))}
.theme-blueprint .bc.k0{--cc:#ffffff}.theme-blueprint .bc.k1{--cc:${CYAN}}.theme-blueprint .bc.k2{--cc:#ffd166}.theme-blueprint .bc.k3{--cc:#9be8c8}.theme-blueprint .bc.k4{--cc:#ff9e9e}.theme-blueprint .bc.k5{--cc:#c8bcff}.theme-blueprint .bc.k6{--cc:#ffe7a3}.theme-blueprint .bc.k7{--cc:#9fbde6}
.theme-blueprint .bc-chips{font-size:.62em;text-transform:uppercase;letter-spacing:.08em;color:${PALE};margin-bottom:.3em;gap:.3em .9em}
.theme-blueprint .bc-status.st-at-risk,.theme-blueprint .bc-status.st-blocked{color:#ff9e7a}
.theme-blueprint .bc-title{font-family:"Barlow Condensed","Arial Narrow",sans-serif;font-weight:600;font-size:1.2em;line-height:1.05;text-transform:uppercase;letter-spacing:.02em}
.theme-blueprint .bc-when{font-size:.7em;color:${CYAN};margin-top:.3em}
.theme-blueprint .bc-prog{border:.25mm solid ${LINE};border-radius:0;margin-top:.5em;height:.45em}
.theme-blueprint .bc-prog span{background:repeating-linear-gradient(135deg,${LINE} 0 .5mm,transparent .5mm 1.2mm)}
.theme-blueprint .bc-notes{font-size:.76em;line-height:1.4;margin-top:.35em;color:#d6e4fa}
`,
};
