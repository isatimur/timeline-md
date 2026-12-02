// Output sizes in millimetres, landscape. "slide" is 1920 x 1080 px at 96 dpi.
// "web" has no page: a responsive page for a browser or an intranet.

export const PAPERS = {
  a4: { w: 297, h: 210, label: 'A4 landscape' },
  a3: { w: 420, h: 297, label: 'A3 landscape' },
  letter: { w: 279.4, h: 215.9, label: 'US Letter landscape' },
  tabloid: { w: 431.8, h: 279.4, label: 'Tabloid landscape' },
  slide: { w: 508, h: 285.75, label: 'Slide 1920 x 1080' },
  web: { w: null, h: null, label: 'Web page' },
};
export const PAPER_IDS = Object.keys(PAPERS);
export const PRINT_PAPERS = PAPER_IDS.filter((id) => PAPERS[id].w);
export const DEFAULT_PAPER = 'a4';
