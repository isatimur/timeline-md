// Playful startup: chunky grotesque, a marker-pen highlight on the title,
// bright pill bars with ink outlines, sticker cards with hard shadows.

const INK = '#141414';
const YELLOW = '#ffd23f';

export default {
  id: 'startup',
  label: 'Playful startup',
  mood: 'Chunky type, bright pill bars with ink outlines, sticker cards. Friendly and loud.',
  fonts: ['Bricolage+Grotesque:opsz,wght@12..96,400..800', 'Space+Mono:wght@400;700'],
  headMm: 25,
  chart: { labelMode: 'bar', radius: 999, barRatio: 0.66, arrowRadius: 8, textFactor: 1.08 },
  css: `
.theme-startup{--ink:${INK};--muted:#5a5a5a;--plot:#ffffff;--band:#f3f7ff;--grid:#eceef3;--grid-major:#d5d9e2;--axis-bg:#fff;--axis-tick:#e2e5ec;--axis-rule:${INK};--axis-ink:${INK};--axis-muted:#666;
  --lanehead:#f3f7ff;--lane-ink:${INK};--rowline:#f1f2f5;--risk:#e0245e;--prog:rgba(20,20,20,.28);--dep:${INK};--today:#e0245e;--on-today:#fff;--on-bar:${INK};--rail:#f1f2f5;--stem:${INK};
  --c0:#ff7a59;--c1:#5b9dff;--c2:${YELLOW};--c3:#2ec4b6;--c4:#ff8fd1;--c5:#9ad94a;--c6:#b9a6ff;--c7:#a5e8ea;
  --chart-font:"Bricolage Grotesque","Avenir Next","Segoe UI",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;
  background-color:#fff;background-image:radial-gradient(circle,#e4e6ee .6px,transparent .9px);background-size:calc(var(--k)*5mm) calc(var(--k)*5mm);
  color:${INK};font-family:var(--chart-font);padding:calc(var(--k)*11mm) calc(var(--k)*12mm) calc(var(--k)*8mm)}
.theme-startup .sheet-head{display:flex;flex-wrap:wrap;align-items:center;gap:.5em 1.4em;margin-bottom:calc(var(--k)*4.5mm)}
.theme-startup .hd-mark{order:2;width:calc(var(--k)*9mm);height:calc(var(--k)*9mm);border-radius:50%;background:#5b9dff;border:.6mm solid ${INK};box-shadow:.7mm .7mm 0 ${INK}}
.theme-startup .hd-text{order:1;flex:1 1 auto;min-width:0}
.theme-startup .hd-title{display:inline;font-size:2.55em;font-weight:800;line-height:1.12;letter-spacing:-.025em;background:linear-gradient(transparent 58%,${YELLOW} 58%,${YELLOW} 92%,transparent 92%);-webkit-box-decoration-break:clone;box-decoration-break:clone;padding:0 .08em}
.theme-startup .hd-sub{font-size:1.1em;margin-top:.45em;color:#3a3a3a;font-weight:500}
.theme-startup .hd-meta{order:3;font-family:"Space Mono",ui-monospace,monospace;font-size:.8em;font-weight:700;background:${INK};color:#fff;border-radius:2em;padding:.45em 1em;white-space:nowrap}
.theme-startup .sheet-foot{margin-top:calc(var(--k)*3mm);font-family:"Space Mono",ui-monospace,monospace;font-size:.74em}
.theme-startup .chart .t-bar,.theme-startup .chart .t-phase{stroke:${INK};stroke-width:2}
.theme-startup .chart .t-bar.st-planned{fill-opacity:.35}
.theme-startup .chart .t-ms{stroke:${INK};stroke-width:2}
.theme-startup .chart .t-in{font-weight:700}
.theme-startup .chart .t-axis-major{font-weight:800;font-size:14px}
.theme-startup .chart .t-axis-minor,.theme-startup .chart .t-today-label{font-family:"Space Mono",monospace}
.theme-startup .chart .t-lane-label{font-weight:800;font-size:14px}
.theme-startup .chart .t-lanebar{stroke:${INK};stroke-width:1.5}
.theme-startup .chart .t-dep{stroke-width:2;stroke-dasharray:1 4.5;stroke-linecap:round}
.theme-startup .chart .t-flag-title{font-weight:800}
.theme-startup .ev{grid-template-columns:4.8em 1fr;padding-bottom:1em}
.theme-startup .ev::before{content:"";position:absolute;top:1.2em;bottom:-.2em;inset-inline-start:5.4em;border-inline-start:.6mm dashed ${INK}}
.theme-startup .ev-year span{display:inline-block;font-family:"Space Mono",monospace;font-weight:700;font-size:.92em;background:var(--ev,var(--cc));border:.5mm solid ${INK};border-radius:2em;padding:.25em .6em;box-shadow:.5mm .5mm 0 ${INK}}
.theme-startup .ev.k0{--cc:#ff7a59}.theme-startup .ev.k1{--cc:#5b9dff}.theme-startup .ev.k2{--cc:${YELLOW}}.theme-startup .ev.k3{--cc:#2ec4b6}.theme-startup .ev.k4{--cc:#ff8fd1}.theme-startup .ev.k5{--cc:#9ad94a}.theme-startup .ev.k6{--cc:#b9a6ff}.theme-startup .ev.k7{--cc:#a5e8ea}
.theme-startup .ev-same .ev-year span{opacity:1;background:#fff}
.theme-startup .ev-body{background:#fff;border:.5mm solid ${INK};border-radius:.8em;padding:.55em .8em .65em;box-shadow:.8mm .8mm 0 ${INK}}
.theme-startup .ev-lane{font-family:"Space Mono",monospace;font-size:.68em;font-weight:700;text-transform:uppercase}
.theme-startup .ev-title{font-size:1.1em;font-weight:800;line-height:1.15}
.theme-startup .ev-when{font-family:"Space Mono",monospace;font-size:.7em;color:#555;margin-top:.2em}
.theme-startup .ev-notes{font-size:.86em;line-height:1.38;margin-top:.3em}
.theme-startup .board{gap:calc(var(--k)*6mm)}
.theme-startup .col-head{font-size:1.5em;font-weight:800;letter-spacing:-.02em;padding-bottom:.55em}
.theme-startup .col-n{font-family:"Space Mono",monospace;font-size:.5em;background:${INK};color:#fff;border-radius:2em;padding:.25em .6em}
.theme-startup .col-count{font-family:"Space Mono",monospace;font-size:.5em;border:.5mm solid ${INK};border-radius:2em;padding:.15em .6em;background:#fff}
.theme-startup .cards{gap:.95em}
.theme-startup .bc{background:var(--ev,var(--cc));border:.6mm solid ${INK};border-radius:.9em;padding:.65em .85em .75em;box-shadow:1mm 1mm 0 ${INK}}
.theme-startup .bc:nth-child(odd){transform:rotate(-.6deg)}.theme-startup .bc:nth-child(even){transform:rotate(.5deg)}
.theme-startup .bc.k0{--cc:#ffb39f}.theme-startup .bc.k1{--cc:#b5d2ff}.theme-startup .bc.k2{--cc:#ffe68f}.theme-startup .bc.k3{--cc:#9fe6df}.theme-startup .bc.k4{--cc:#ffc6e8}.theme-startup .bc.k5{--cc:#cdee9f}.theme-startup .bc.k6{--cc:#ddd3ff}.theme-startup .bc.k7{--cc:#cdf3f4}
.theme-startup .bc-chips{margin-bottom:.4em}
.theme-startup .bc-chips span{font-family:"Space Mono",monospace;font-size:.62em;font-weight:700;background:#fff;border:.4mm solid ${INK};border-radius:2em;padding:.1em .55em}
.theme-startup .bc-status.st-at-risk,.theme-startup .bc-status.st-blocked{background:#e0245e;color:#fff}
.theme-startup .bc-title{font-size:1.12em;font-weight:800;line-height:1.15}
.theme-startup .bc-when{font-family:"Space Mono",monospace;font-size:.7em;margin-top:.3em}
.theme-startup .bc-prog{background:#fff;border:.4mm solid ${INK};margin-top:.5em;height:.55em}
.theme-startup .bc-prog span{background:${INK}}
.theme-startup .bc-notes{font-size:.84em;line-height:1.36;margin-top:.35em}
`,
};
