// Swiss engineering: a grotesk on a strict grid, black and signal red,
// task names in a ruled column, flat square bars, figures in a mono face.

const INK = '#121212';
const RED = '#e2231a';
const GREY = '#5c5c5c';

export default {
  id: 'swiss',
  label: 'Swiss engineering',
  mood: 'Grotesk type on a strict grid. Black, white and one signal red. Precise and calm.',
  fonts: ['Archivo:wdth,wght@62..125,400..900', 'IBM+Plex+Mono:wght@400;500;600'],
  headMm: 24,
  chart: { labelMode: 'column', radius: 0, barRatio: 0.46, arrowRadius: 0, textFactor: 1.2 },
  css: `
.theme-swiss{--ink:${INK};--muted:${GREY};--plot:#fff;--band:#f5f5f5;--grid:#ececec;--grid-major:#c9c9c9;--axis-bg:#fff;--axis-tick:#d4d4d4;--axis-rule:${INK};--axis-ink:${INK};--axis-muted:${GREY};
  --lanehead:#f1f1f1;--lane-ink:${INK};--rowline:#f0f0f0;--risk:${RED};--prog:rgba(255,255,255,.6);--dep:${INK};--today:${RED};--on-today:#fff;--on-bar:#fff;--rail:#efefef;--stem:${INK};--spine:${INK};
  --c0:#161616;--c1:${RED};--c2:#8a8a8a;--c3:#0b57d0;--c4:#454545;--c5:#ef8a1c;--c6:#b9b9b9;--c7:#7a1c14;
  --chart-font:"Archivo","Helvetica Neue",Arial,"Noto Sans Arabic","Noto Sans Hebrew","Noto Sans JP",sans-serif;
  background:#fff;color:${INK};font-family:var(--chart-font);padding:calc(var(--k)*11mm) calc(var(--k)*12mm) calc(var(--k)*8mm)}
.theme-swiss .sheet-head{display:grid;grid-template-columns:auto 1fr auto;gap:0 calc(var(--k)*5mm);align-items:end;padding-bottom:calc(var(--k)*3.6mm);border-bottom:calc(var(--k)*1.1mm) solid ${INK};margin-bottom:calc(var(--k)*3.5mm)}
.theme-swiss .hd-mark{width:calc(var(--k)*8.5mm);height:calc(var(--k)*8.5mm);background:${RED};align-self:start}
.theme-swiss .hd-title{font-size:2.5em;font-weight:800;font-stretch:78%;line-height:.95;letter-spacing:-.012em}
.theme-swiss .hd-sub{font-size:1.02em;margin-top:.4em;color:${GREY};max-width:60em}
.theme-swiss .hd-meta{font-family:"IBM Plex Mono",ui-monospace,monospace;font-size:.84em;font-weight:500;text-transform:uppercase;letter-spacing:.06em;text-align:end;white-space:nowrap}
.theme-swiss .sheet-foot{margin-top:calc(var(--k)*2.6mm);padding-top:calc(var(--k)*2mm);border-top:.3mm solid ${INK};font-family:"IBM Plex Mono",ui-monospace,monospace;font-size:.74em;color:${INK}}
.theme-swiss .ft-note{color:${GREY}}
.theme-swiss .chart .t-axis-major{font-weight:800;letter-spacing:.01em}
.theme-swiss .chart .t-axis-minor,.theme-swiss .chart .t-today-label,.theme-swiss .chart .t-side{font-family:"IBM Plex Mono",ui-monospace,monospace}
.theme-swiss .chart .t-lane-label{text-transform:uppercase;letter-spacing:.06em;font-size:12px;font-weight:800}
.theme-swiss .ev{grid-template-columns:4.4em 1fr}
.theme-swiss .ev::before{content:"";position:absolute;top:0;bottom:0;inset-inline-start:4.95em;width:.3mm;background:${INK}}
.theme-swiss .ev-year{font-weight:800;font-stretch:75%;font-size:1.9em;line-height:.95;color:${RED};grid-column:1;text-align:end;padding-top:.02em}
.theme-swiss .ev-year span{display:block}
.theme-swiss .ev-body{padding-inline-start:.9em}
.theme-swiss .ev-lane{font-family:"IBM Plex Mono",monospace;font-size:.7em;text-transform:uppercase;letter-spacing:.08em;color:${GREY}}
.theme-swiss .ev-title{font-size:1.12em;font-weight:700;line-height:1.15}
.theme-swiss .ev-when{font-family:"IBM Plex Mono",monospace;font-size:.74em;color:${GREY};margin-top:.2em}
.theme-swiss .ev-notes{font-size:.86em;line-height:1.38;margin-top:.35em}
.theme-swiss .ev-ms .ev-title::before{content:"";display:inline-block;width:.55em;height:.55em;background:${RED};transform:rotate(45deg);margin-inline-end:.45em;vertical-align:.08em}
.theme-swiss .board{gap:calc(var(--k)*6mm)}
.theme-swiss .col-head{border-top:calc(var(--k)*1.1mm) solid ${INK};padding:.5em 0 .7em;font-size:1.25em;font-weight:800;font-stretch:80%;text-transform:uppercase;letter-spacing:.02em}
.theme-swiss .col-n{font-family:"IBM Plex Mono",monospace;font-size:.62em;color:${RED};font-weight:600}
.theme-swiss .col-count{font-family:"IBM Plex Mono",monospace;font-size:.62em;font-weight:500;color:${GREY}}
.theme-swiss .cards{gap:0}
.theme-swiss .bc{border-top:.3mm solid ${INK};padding:.55em 0 .7em .9em;border-inline-start:.9mm solid var(--ev,var(--cc))}
.theme-swiss .bc.k0{--cc:#161616}.theme-swiss .bc.k1{--cc:${RED}}.theme-swiss .bc.k2{--cc:#8a8a8a}.theme-swiss .bc.k3{--cc:#0b57d0}.theme-swiss .bc.k4{--cc:#454545}.theme-swiss .bc.k5{--cc:#ef8a1c}.theme-swiss .bc.k6{--cc:#b9b9b9}.theme-swiss .bc.k7{--cc:#7a1c14}
.theme-swiss .bc-chips{font-family:"IBM Plex Mono",monospace;font-size:.66em;text-transform:uppercase;letter-spacing:.06em;color:${GREY};margin-bottom:.3em}
.theme-swiss .bc-status.st-at-risk,.theme-swiss .bc-status.st-blocked{color:${RED};font-weight:600}
.theme-swiss .bc-title{font-size:1.05em;font-weight:700;line-height:1.18}
.theme-swiss .bc-when{font-family:"IBM Plex Mono",monospace;font-size:.72em;color:${GREY};margin-top:.25em}
.theme-swiss .bc-prog{background:#e8e8e8;margin-top:.45em;border-radius:0;height:.28em}
.theme-swiss .bc-prog span{background:${INK}}
.theme-swiss .bc-notes{font-size:.84em;line-height:1.35;margin-top:.35em}
`,
};
