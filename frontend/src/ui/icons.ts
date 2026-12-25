import { svg, type SVGTemplateResult } from "lit";
const icon = (d: SVGTemplateResult) => svg`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const p = (d: string) => icon(svg`<path d=${d}></path>`);
export const icons = {
  menu: p("M4 7h16M4 12h16M4 17h16"),
  search: icon(svg`<circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4.5 4.5"></path>`),
  layers: p("m12 4 8.5 4.5L12 13 3.5 8.5zM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5"),
  eye: icon(svg`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"></path><circle cx="12" cy="12" r="2.8"></circle>`),
  full: p("M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"),
  pin: icon(svg`<path d="M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21Z"></path><circle cx="12" cy="9.8" r="2.4"></circle>`),
  close: p("m6 6 12 12M18 6 6 18"),
  back: p("m14.5 5.5-6.5 6.5 6.5 6.5"),
  next: p("m9.5 5.5 6.5 6.5-6.5 6.5"),
  play: icon(svg`<path d="M7.5 5.2v13.6L18.5 12z" fill="currentColor"></path>`),
  pause: icon(svg`<path d="M8 5.5v13M16 5.5v13" stroke-width="3"></path>`),
  voice: p("M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"),
  mute: p("M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"),
  locate: icon(svg`<circle cx="12" cy="12" r="6.5"></circle><circle cx="12" cy="12" r="2"></circle><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"></path>`),
  compass: icon(svg`<circle cx="12" cy="12" r="8.5"></circle><path d="m15.5 8.5-2 5-5 2 2-5z"></path>`),
  home: p("M4 11.5 12 4.5l8 7M6.5 10v9.5h11V10"),
  star: p("M12 3.5c.6 5 3 7.5 8.5 8.5-5.5 1-7.9 3.5-8.5 8.5-.6-5-3-7.5-8.5-8.5 5.5-1 7.9-3.5 8.5-8.5Z"),
  minus: p("M6 12h12"),
  plus: p("M6 12h12M12 6v12"),
};
