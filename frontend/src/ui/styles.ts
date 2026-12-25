import { css } from "lit";

export const styles = css`
  :host {
    --ink: #f4f6fd;
    --soft: rgba(226, 232, 250, 0.74);
    --faint: rgba(226, 232, 250, 0.5);
    --belt: #ffc6c2; /* the pink of the Belt of Venus */
    --line: rgba(255, 255, 255, 0.14);
    --edge: max(14px, env(safe-area-inset-left, 0px));
    display: block;
    position: relative;
    height: 100%;
    overflow: hidden;
    background: #04070f;
    color: var(--ink);
    font: 400 16px/1.5 Geist, system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
    color-scheme: dark;
    outline: none;
  }
  * { box-sizing: border-box; }
  .sky { position: absolute; inset: 0; cursor: grab; }
  .sky:active { cursor: grabbing; }
  h2, h3, p { margin: 0; }
  button, input { font: inherit; color: inherit; }
  button {
    background: none; border: 0; padding: 0; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  :focus-visible { outline: 2px solid var(--belt); outline-offset: 2px; }

  /* --- Glass --- */
  .glass {
    position: absolute;
    border-radius: 28px;
    background:
      linear-gradient(165deg, rgba(255, 255, 255, 0.13), rgba(255, 255, 255, 0.02) 38%, rgba(255, 255, 255, 0.05)),
      rgba(13, 20, 42, 0.44);
    backdrop-filter: blur(26px) saturate(185%) brightness(1.08);
    -webkit-backdrop-filter: blur(26px) saturate(185%) brightness(1.08);
    box-shadow:
      0 24px 60px -12px rgba(0, 0, 12, 0.55),
      0 2px 8px rgba(0, 0, 12, 0.22),
      inset 0 0 22px rgba(190, 210, 255, 0.05);
  }
  /* Light catching the rim: bright top left, a softer answer bottom right. */
  .glass::before {
    content: "";
    position: absolute; inset: 0;
    border-radius: inherit;
    padding: 1.2px;
    background: linear-gradient(140deg,
      rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.16) 24%,
      rgba(255, 255, 255, 0.05) 52%, rgba(255, 255, 255, 0.12) 78%,
      rgba(255, 255, 255, 0.46));
    mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    pointer-events: none;
  }
  :host([plain]) .glass {
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    background: linear-gradient(165deg, rgb(46, 58, 96), rgb(20, 28, 54));
  }

  /* --- Top bar --- */
  .where-am-i {
    top: calc(14px + env(safe-area-inset-top, 0px)); left: var(--edge);
    display: flex; align-items: center; border-radius: 999px; height: 52px; max-width: calc(100% - 28px);
  }
  .where-am-i .icon { margin-left: 4px; }
  .place { display: flex; align-items: center; gap: 10px; height: 52px; padding: 0 20px 0 14px; text-align: left; min-width: 0; border-radius: 999px; }
  .place svg { color: var(--belt); flex: none; }
  .place b { display: block; font-weight: 560; font-size: 15px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .place span { min-width: 0; }
  .place small { display: block; font-size: 13px; line-height: 1.25; color: var(--soft); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .tools {
    top: calc(14px + env(safe-area-inset-top, 0px)); right: max(14px, env(safe-area-inset-right, 0px));
    display: flex; border-radius: 999px; padding: 4px;
  }
  .icon { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; color: var(--soft); flex: none; transition: background 0.18s, color 0.18s; }
  .icon:hover, .place:hover { background: rgba(255, 255, 255, 0.1); color: var(--ink); }
  .icon[aria-pressed="true"], .icon[aria-expanded="true"] { background: rgba(255, 255, 255, 0.18); color: #fff; }
  .icon:disabled { opacity: 0.3; pointer-events: none; }

  /* --- Panels --- */
  .panel {
    left: var(--edge); top: calc(80px + env(safe-area-inset-top, 0px)); width: 384px;
    max-height: calc(100% - 80px - 142px - env(safe-area-inset-top, 0px));
    display: flex; flex-direction: column; overflow: hidden;
    animation: arrive 0.42s cubic-bezier(0.2, 0.9, 0.25, 1);
  }
  .panel.tall { max-height: calc(100% - 80px - 24px); }
  @keyframes arrive { from { opacity: 0; transform: translateY(14px) scale(0.985); } }
  .scroll { overflow-y: auto; padding: 24px 24px 20px; overscroll-behavior: contain; scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, 0.25) transparent; }
  .panel .scroll { mask-image: linear-gradient(#000 calc(100% - 26px), transparent); -webkit-mask-image: linear-gradient(#000 calc(100% - 26px), transparent); }
  .panel h2 { font-size: 34px; line-height: 1.06; font-weight: 520; letter-spacing: -0.028em; text-wrap: balance; }
  .kind { color: var(--belt); font-size: 14px; font-weight: 500; margin-bottom: 6px; }
  .panel p { margin-top: 12px; color: rgba(236, 240, 252, 0.9); text-wrap: pretty; }
  .placing .panel, .placing .reopen { visibility: hidden; }
  .corner { position: absolute; right: 10px; top: 10px; z-index: 1; }
  .look { display: flex; align-items: center; gap: 12px; margin-top: 16px; font-weight: 520; line-height: 1.35; }
  .dial { flex: none; width: 40px; height: 40px; border-radius: 50%; background: rgba(255, 255, 255, 0.1); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), inset 0 0 0 1px rgba(255, 255, 255, 0.08); display: grid; place-items: center; }
  .dial svg { transition: transform 0.6s cubic-bezier(0.3, 1.3, 0.5, 1); }
  .facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); gap: 14px 16px; margin: 20px 0 0; padding-top: 16px; border-top: 1px solid var(--line); }
  .facts div { min-width: 0; }
  .facts dt { font-size: 13px; color: var(--faint); }
  .facts dd { margin: 0; font-size: 15px; font-weight: 520; line-height: 1.3; font-variant-numeric: tabular-nums; }
  .coming { list-style: none; margin: 16px 0 0; padding: 0; }
  .coming li { padding: 11px 0; border-top: 1px solid var(--line); line-height: 1.4; }
  .coming b { display: block; font-weight: 500; font-size: 14px; color: var(--belt); }

  /* --- Buttons --- */
  .primary {
    display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 54px; border-radius: 999px;
    color: #131a33; font-weight: 600; font-size: 17px; letter-spacing: -0.01em;
    background: linear-gradient(180deg, #fff, #ffe3e0);
    box-shadow: 0 10px 34px -8px rgba(255, 198, 194, 0.55), inset 0 -2px 6px rgba(255, 160, 155, 0.35);
    transition: transform 0.16s, box-shadow 0.2s;
  }
  .primary:hover { box-shadow: 0 12px 42px -6px rgba(255, 198, 194, 0.75), inset 0 -2px 6px rgba(255, 160, 155, 0.35); }
  .primary:active { transform: scale(0.98); }
  .quiet { height: 44px; padding: 0 18px; border-radius: 999px; background: rgba(255, 255, 255, 0.12); font-weight: 520; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2); }
  .quiet:hover { background: rgba(255, 255, 255, 0.2); }
  .foot { padding: 12px 24px 20px; border-top: 1px solid var(--line); }

  .choice { display: grid; grid-template-columns: 92px 1fr; align-items: center; gap: 10px; margin-top: 10px; font-size: 15px; }
  .choice > span { color: var(--soft); }
  .segments { display: flex; border-radius: 999px; background: rgba(4, 8, 22, 0.34); padding: 3px; box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.35); }
  .segments button { flex: 1; height: 38px; border-radius: 999px; font-size: 14px; color: var(--soft); padding: 0 4px; white-space: nowrap; transition: background 0.18s; }
  .segments button[aria-pressed="true"] { background: rgba(255, 255, 255, 0.2); color: #fff; font-weight: 520; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.35), 0 2px 8px rgba(0, 0, 0, 0.25); }
  .stepper { display: flex; align-items: center; justify-content: space-between; border-radius: 999px; background: rgba(4, 8, 22, 0.34); box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.35); font-variant-numeric: tabular-nums; font-weight: 520; }

  .program { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 18px; }
  .program button { height: 32px; padding: 0 12px; border-radius: 999px; font-size: 14px; color: var(--ink); background: rgba(255, 255, 255, 0.09); box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.09); }
  .program button:hover { background: rgba(255, 255, 255, 0.2); }

  /* --- Tour --- */
  .steps { display: flex; gap: 4px; padding: 0 24px; }
  .steps button { flex: 1; height: 24px; position: relative; }
  .steps button::after { content: ""; position: absolute; left: 0; right: 0; top: 10px; height: 4px; border-radius: 4px; background: rgba(255, 255, 255, 0.2); transition: background 0.3s; }
  .steps button.done::after { background: rgba(255, 198, 194, 0.55); }
  .steps button[aria-current]::after { background: #fff; box-shadow: 0 0 12px rgba(255, 220, 216, 0.9); }
  .deck { display: flex; align-items: center; gap: 4px; padding: 6px 16px 16px; }
  .deck .count { margin: 0 auto 0 8px; font-size: 14px; color: var(--soft); font-variant-numeric: tabular-nums; }
  .deck .go { background: linear-gradient(180deg, #fff, #ffe3e0); color: #131a33; width: 52px; }
  .deck .go { border-radius: 999px; width: 72px; }
  .deck .go:hover { color: #131a33; }
  .scope { float: right; margin: 0 -4px 6px 14px; text-align: center; }
  .scope canvas { display: block; border-radius: 50%; width: 132px; height: 132px; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.28), 0 0 0 7px rgba(255, 255, 255, 0.07), 0 14px 34px rgba(0, 0, 0, 0.5); }

  /* --- Night ribbon --- */
  .ribbon { left: var(--edge); right: max(14px, env(safe-area-inset-right, 0px)); bottom: calc(14px + env(safe-area-inset-bottom, 0px)); padding: 12px 14px 8px; display: grid; grid-template-columns: auto 1fr auto; gap: 14px; align-items: center; }
  .ribbon .side { display: flex; align-items: center; gap: 4px; }
  .ribbon .day { font-size: 14px; font-weight: 520; min-width: 86px; text-align: center; white-space: nowrap; }
  .pill { height: 44px; padding: 0 16px; border-radius: 999px; font-weight: 520; font-size: 15px; background: rgba(255, 255, 255, 0.12); box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2); }
  .pill:hover { background: rgba(255, 255, 255, 0.2); }
  .pill[aria-pressed="true"] { color: #131a33; background: linear-gradient(180deg, #fff, #ffe3e0); }

  /* --- Sheets: search, layers, places --- */
  .sheet { right: max(14px, env(safe-area-inset-right, 0px)); top: calc(80px + env(safe-area-inset-top, 0px)); width: 348px; max-height: calc(100% - 80px - 142px); display: flex; flex-direction: column; overflow: hidden; z-index: 3; animation: arrive 0.3s cubic-bezier(0.2, 0.9, 0.25, 1); }
  .sheet.left { right: auto; left: var(--edge); width: 384px; }
  .sheet .scroll { padding: 18px; }
  .sheet h3 { font-size: 20px; font-weight: 540; letter-spacing: -0.015em; margin: 0 40px 12px 6px; }
  .sheet h4 { margin: 16px 8px 4px; font-size: 14px; font-weight: 500; color: var(--faint); }
  .field { display: flex; align-items: center; gap: 10px; height: 50px; border-radius: 999px; padding: 0 16px; background: rgba(4, 8, 22, 0.4); box-shadow: inset 0 1px 4px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 255, 255, 0.1); }
  .field:focus-within { box-shadow: inset 0 0 0 1.5px var(--belt); }
  .field svg { color: var(--faint); flex: none; }
  .field input { flex: 1; min-width: 0; height: 100%; background: none; border: 0; outline: 0; font-size: 16px; }
  .field input::placeholder { color: var(--faint); }
  .row { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 7px 10px; border-radius: 18px; text-align: left; }
  .row:hover, .row:focus-visible { background: rgba(255, 255, 255, 0.1); }
  .row svg { color: var(--belt); flex: none; }
  .row span { flex: 1; min-width: 0; line-height: 1.3; }
  .row small { display: block; color: var(--soft); font-size: 14px; }
  .row em { font-style: normal; font-size: 14px; color: var(--faint); }
  .facing { border: 0; margin: 14px 0 8px; padding: 0 0 10px; border-bottom: 1px solid var(--line); display: grid; grid-template-columns: 1fr 1fr; }
  .facing legend { padding: 0 6px 4px; font-size: 14px; color: var(--soft); }
  .facing .row { grid-column: 1 / -1; min-height: 44px; cursor: pointer; }
  .facing .half { grid-column: auto; }
  .facing input { appearance: none; -webkit-appearance: none; margin: 0; flex: none; width: 22px; height: 22px; border-radius: 50%; background: rgba(4, 8, 22, 0.5); box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.4); cursor: pointer; }
  .facing input:checked { background: radial-gradient(circle, #131a33 0 4.5px, #ffd4d0 5.5px); box-shadow: none; }
  .reopen { left: var(--edge); top: calc(80px + env(safe-area-inset-top, 0px)); max-width: calc(100% - 28px); border-radius: 999px; display: flex; align-items: center; animation: arrive 0.3s; }
  .reopen .back { display: flex; align-items: center; gap: 10px; min-height: 52px; min-width: 0; padding: 0 20px 0 14px; text-align: left; border-radius: 999px; }
  .reopen .icon { margin: 0 4px 0 -12px; }
  .reopen svg { flex: none; }
  .reopen .back svg { color: var(--belt); }
  .reopen span { min-width: 0; }
  .reopen b { display: block; font-size: 15px; font-weight: 560; line-height: 1.25; }
  .reopen small { display: block; font-size: 13px; line-height: 1.25; color: var(--soft); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .follow { right: max(14px, env(safe-area-inset-right, 0px)); top: calc(78px + env(safe-area-inset-top, 0px)); height: 46px; padding: 0 18px 0 13px; border-radius: 999px; display: flex; align-items: center; gap: 9px; font-size: 15px; font-weight: 520; animation: arrive 0.3s; }
  .follow svg { color: var(--belt); }
  .none { padding: 14px 10px; color: var(--soft); }
  .switch { width: 46px; height: 28px; border-radius: 99px; background: rgba(4, 8, 22, 0.5); box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.5), inset 0 0 0 1px rgba(255, 255, 255, 0.12); position: relative; flex: none; transition: background 0.2s; }
  .switch::after { content: ""; position: absolute; left: 3px; top: 3px; width: 22px; height: 22px; border-radius: 50%; background: rgba(255, 255, 255, 0.6); transition: transform 0.22s cubic-bezier(0.3, 1.4, 0.5, 1), background 0.2s; }
  [aria-checked="true"] .switch { background: rgba(255, 198, 194, 0.7); }
  [aria-checked="true"] .switch::after { transform: translateX(18px); background: #fff; }

  /* Everything red, to keep eyes used to the dark. */
  .red { position: absolute; inset: 0; background: #ff2a12; mix-blend-mode: multiply; pointer-events: none; z-index: 9; }

  @media (min-width: 1500px) { .panel { width: 420px; } }
  @media (max-width: 760px) {
    .ribbon { grid-template-columns: 1fr auto; gap: 4px 10px; padding: 10px 12px 6px; }
    .ribbon roofless-ribbon { grid-column: 1 / -1; grid-row: 1; }
  }
  @media (max-width: 760px) {
    .panel { width: auto; left: 10px; right: 10px; top: auto; bottom: calc(150px + env(safe-area-inset-bottom, 0px)); max-height: 52%; }
    .panel.tour { bottom: calc(10px + env(safe-area-inset-bottom, 0px)); max-height: 56%; }
    .panel .scroll { padding: 20px 20px 14px; }
    .panel h2 { font-size: 29px; }
    .foot { padding: 10px 16px 14px; }
    .steps { padding: 0 20px; }
    .scope canvas { width: 104px; height: 104px; }
    .ribbon { left: 10px; right: 10px; bottom: calc(10px + env(safe-area-inset-bottom, 0px)); }
    .touring .ribbon { display: none; }
    .sheet, .sheet.left { left: 10px; right: 10px; width: auto; max-height: calc(100% - 100px - 142px); }
    .where-am-i { left: 10px; max-width: calc(100% - 172px); }
    .follow { right: 10px; }
    .reopen { left: 10px; max-width: calc(100% - 20px); top: auto; bottom: calc(150px + env(safe-area-inset-bottom, 0px)); }
    .tools { right: 10px; padding: 4px 2px; }
    .tools .icon { width: 42px; }
    .tools .wide { display: none; }
    .place { padding: 0 16px 0 10px; gap: 8px; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::after { animation: none !important; transition: none !important; }
  }
`;
