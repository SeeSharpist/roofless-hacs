import{A as dt,B as ut,C as gt,D as Y,E as P,F as Z,H as X,I as Q,J as tt,K as ft,L as bt,M as mt,N as xt,P as vt,Q as yt,R as wt,S as kt,T as $t,a as j,b as o,c as S,d as g,e as B,f as q,g as T,h as f,i as N,j as k,k as st,l as A,m as at,n as _,o as G,p as L,q as nt,r as K,s as rt,t as ot,u as lt,v as ht,w as pt,x as ct,y as D,z as J}from"./chunk-CO2MNKLR.js";import{b as l}from"./chunk-NGYW2K5T.js";var U=class{constructor(m,t){this.hass=m;this.engine=t;this.turn=0}get available(){return!!this.engine()||"speechSynthesis"in window}async say(m){this.stop();let t=this.turn,e=this.hass(),i=this.engine();if(e&&i)try{let{url:n,path:s}=await e.callApi("POST","tts_get_url",{engine_id:i,message:m});if(t!==this.turn)return!1;let r=this.audio=new Audio(s||n);return await r.play(),await new Promise(a=>{r.onended=()=>a(!0),r.onerror=()=>a(!1),r.onpause=()=>a(r.ended)})}catch(n){if(t!==this.turn)return!1;console.warn("Roofless: text-to-speech failed, using the browser's voice",n)}return"speechSynthesis"in window?new Promise(n=>{let s=new SpeechSynthesisUtterance(m);s.lang="en",s.rate=.94;let r=setTimeout(()=>n(!1),4e3);s.onstart=()=>clearTimeout(r),s.onend=()=>(clearTimeout(r),n(t===this.turn)),s.onerror=()=>(clearTimeout(r),n(!1)),speechSynthesis.speak(s)}):!1}stop(){this.turn++,this.audio?.pause(),this.audio=void 0,"speechSynthesis"in window&&speechSynthesis.cancel()}};var Lt={Moon:.86,Sun:.8,Jupiter:.085,Saturn:.34,Venus:.4,Mars:.4,Mercury:.3,Uranus:.2,Neptune:.16};function et(b,m,t,e){let i=b.clientWidth||132,n=Math.min(2,devicePixelRatio||1),s=Math.round(i*n);b.width=b.height=s;let r=b.getContext("2d"),a=s/2,d=r.createRadialGradient(a,a,0,a,a,a);d.addColorStop(0,"#0a0f20"),d.addColorStop(1,"#02030a"),r.fillStyle=d,r.fillRect(0,0,s,s);let M=a*(Lt[m]??.3),$=M*J(m),F=dt(m,t,e,Math.ceil($*2*(m==="Jupiter"?2:1)));if(m==="Jupiter"){let O=ut(t,e),I=Math.max(9,...O.map(y=>Math.hypot(y.sx,y.sy))),R=Math.min(M*1.35,a*.84/I),p=R*J(m),u=[],x=y=>{for(let E of O){if(E.hidden||E.z<0!==y)continue;let H=a+E.sx*R,it=a-E.sy*R;r.fillStyle="#fff6e6",r.beginPath(),r.arc(H,it,1.5*n,0,7),r.fill(),r.font=`500 ${9.5*n}px Geist, system-ui, sans-serif`,r.fillStyle="rgba(226,232,250,.75)",r.textAlign="center";let[V,W]=[H+10*n,it+3.5*n];u.some(([Mt,Et])=>Math.hypot(Mt-V,Et-W)<10*n)||(u.push([V,W]),r.fillText(E.name[0],V,W))}};x(!1),r.drawImage(F,a-p,a-p,p*2,p*2),x(!0)}else r.drawImage(F,a-$,a-$,$*2,$*2);let z=r.createLinearGradient(0,0,s*.7,s);z.addColorStop(0,"rgba(255,255,255,.2)"),z.addColorStop(.35,"rgba(255,255,255,0)"),r.fillStyle=z,r.fillRect(0,0,s,s)}var C=b=>S`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`,v=b=>C(S`<path d=${b}></path>`),h={menu:v("M4 7h16M4 12h16M4 17h16"),search:C(S`<circle cx="11" cy="11" r="6.5"></circle><path d="m16 16 4.5 4.5"></path>`),layers:v("m12 4 8.5 4.5L12 13 3.5 8.5zM3.5 12.5 12 17l8.5-4.5M3.5 16.5 12 21l8.5-4.5"),eye:C(S`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"></path><circle cx="12" cy="12" r="2.8"></circle>`),full:v("M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"),pin:C(S`<path d="M12 21s-7-6.2-7-11.2A7 7 0 0 1 19 9.8C19 14.8 12 21 12 21Z"></path><circle cx="12" cy="9.8" r="2.4"></circle>`),close:v("m6 6 12 12M18 6 6 18"),back:v("m14.5 5.5-6.5 6.5 6.5 6.5"),next:v("m9.5 5.5 6.5 6.5-6.5 6.5"),play:C(S`<path d="M7.5 5.2v13.6L18.5 12z" fill="currentColor"></path>`),pause:C(S`<path d="M8 5.5v13M16 5.5v13" stroke-width="3"></path>`),voice:v("M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"),mute:v("M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"),locate:C(S`<circle cx="12" cy="12" r="6.5"></circle><circle cx="12" cy="12" r="2"></circle><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"></path>`),home:v("M4 11.5 12 4.5l8 7M6.5 10v9.5h11V10"),star:v("M12 3.5c.6 5 3 7.5 8.5 8.5-5.5 1-7.9 3.5-8.5 8.5-.6-5-3-7.5-8.5-8.5 5.5-1 7.9-3.5 8.5-8.5Z"),minus:v("M6 12h12"),plus:v("M6 12h12M12 6v12")};var w=class extends B{constructor(){super(...arguments);this.time=Date.now();this.stops=[];this.span=[0,1];this.drawn="";this.resizer=new ResizeObserver(()=>{this.drawn="",this.requestUpdate()});this.down=t=>{this.setPointerCapture(t.pointerId);let e=this.getBoundingClientRect(),[i,n]=this.span,s=(this.time-i)/(n-i)*e.width,r=Math.abs(t.clientX-e.left-s)<38?t.clientX-e.left-s:0,a=M=>this.emit(i+A((M.clientX-e.left-r)/e.width,0,.9999)*(n-i));r||a(t);let d=()=>{this.removeEventListener("pointermove",a),this.removeEventListener("pointerup",d),this.removeEventListener("pointercancel",d)};this.addEventListener("pointermove",a),this.addEventListener("pointerup",d),this.addEventListener("pointercancel",d)};this.key=t=>{let e={ArrowLeft:-1,ArrowRight:1,PageDown:-6,PageUp:6}[t.key];e&&(t.preventDefault(),t.stopPropagation(),this.emit(this.time+e*k/6))}}connectedCallback(){super.connectedCallback(),this.resizer.observe(this),this.tabIndex=0,this.setAttribute("role","slider"),this.setAttribute("aria-label","Time of night"),this.addEventListener("pointerdown",this.down),this.addEventListener("keydown",this.key)}disconnectedCallback(){super.disconnectedCallback(),this.resizer.disconnect(),this.removeEventListener("pointerdown",this.down),this.removeEventListener("keydown",this.key)}emit(t){this.dispatchEvent(new CustomEvent("scrub",{detail:t}))}render(){return o`<canvas></canvas><div class="lens"></div>`}updated(){if(!this.place)return;let[t,e]=L(new Date(this.time),this.place.timeZone);this.span=[+t,+e];let i=this.clientWidth,n=P(new Date(this.time),this.format);this.lens.textContent=n,this.setAttribute("aria-valuetext",n),this.setAttribute("aria-valuenow",String(Math.round((this.time-+t)/6e4))),this.setAttribute("aria-valuemax",String(Math.round((+e-+t)/6e4)));let s=A((this.time-+t)/(+e-+t)*i,36,Math.max(36,i-36));this.lens.style.transform=`translateX(${s.toFixed(1)}px)`;let r=this.place,a=[+t,i,r.latitude.toFixed(2),r.longitude.toFixed(2),this.stops.join(),this.format.hour12].join();a!==this.drawn&&i&&(this.drawn=a,this.draw(i))}draw(t){let e=Math.min(2,devicePixelRatio||1),[i,n]=this.span,s=42,r=this.canvas,a=r.getContext("2d");r.width=t*e,r.height=62*e,a.scale(e,e),a.save(),a.beginPath(),a.roundRect(0,0,t,s,14),a.clip();let d=144,M=[],$=[];for(let p=0;p<=d;p++){let u=new Date(i+(n-i)*p/d);M.push(_("Sun",this.place,u).alt),$.push(_("Moon",this.place,u).alt)}let F=a.createLinearGradient(0,0,t,0),z=a.createLinearGradient(0,0,t,0);M.forEach((p,u)=>{let x=gt(p);F.addColorStop(u/d,Y(x.zenith));let y=x.horizon.map((E,H)=>Math.min(1,E*.85+x.glow[H]*(p<4?.55:.1)));z.addColorStop(u/d,Y(y))}),a.fillStyle=F,a.fillRect(0,0,t,s);for(let p=0;p<s;p+=2)a.globalAlpha=(p/s)**1.6,a.fillStyle=z,a.fillRect(0,p,t,2);let O=3,I=()=>(O=O*16807%2147483647)/2147483647;for(let p=0;p<t/5;p++){let u=I()*t,x=I()*s*.8,y=M[Math.round(u/t*d)];a.globalAlpha=A((-y-6)/10,0,1)*(.25+.6*I()),a.fillStyle="#fff",a.fillRect(u,x,1.1,1.1)}a.globalAlpha=1,a.strokeStyle="rgba(255,255,255,.6)",a.lineWidth=1.4,a.beginPath(),$.forEach((p,u)=>{let x=u/d*t,y=s-3-p/90*(s-8);u&&$[u-1]>0&&p>0?a.lineTo(x,y):a.moveTo(x,y)}),a.stroke();for(let p of this.stops){let u=(p-i)/(n-i)*t;a.fillStyle="#ffc6c2",a.beginPath(),a.arc(u,s-5,2.6,0,7),a.fill()}a.restore(),a.strokeStyle="rgba(255,255,255,.2)",a.beginPath(),a.roundRect(.5,.5,t-1,s-1,13.5),a.stroke();let R=t<420?6:t<760?3:2;a.fillStyle="rgba(226,232,250,.62)",a.font="450 12.5px Geist, system-ui, sans-serif",a.textAlign="center",a.textBaseline="alphabetic";for(let p=R;p<(n-i)/k;p+=R){let u=new Date(i+p*k),x=new Intl.DateTimeFormat(this.format.locale,{timeZone:this.format.timeZone,hour:"numeric",hourCycle:this.format.hour12?"h12":"h23",minute:this.format.hour12?void 0:"2-digit"}).format(u);a.fillText(x.replace(/\s/g," "),(+u-i)/(n-i)*t,58)}}};w.styles=j`
    :host { display: block; position: relative; height: 62px; touch-action: none; cursor: ew-resize; user-select: none; -webkit-user-select: none; min-width: 0; }
    canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .lens {
      position: absolute; top: -3px; height: 48px; width: 72px; margin-left: -36px; left: 0; border-radius: 16px;
      display: grid; place-items: center; font: 600 15px/1 Geist, system-ui, sans-serif; font-variant-numeric: tabular-nums; color: #fff;
      text-shadow: 0 1px 4px rgba(0, 0, 20, 0.7); letter-spacing: -0.01em; white-space: nowrap;
      background: linear-gradient(160deg, rgba(255, 255, 255, 0.36), rgba(255, 255, 255, 0.08) 45%, rgba(255, 255, 255, 0.2));
      backdrop-filter: blur(3px) brightness(0.72);
      -webkit-backdrop-filter: blur(3px) brightness(0.72);
      box-shadow: inset 0 0 0 1.2px rgba(255, 255, 255, 0.55), inset 0 2px 5px rgba(255, 255, 255, 0.4), inset 0 -3px 8px rgba(255, 255, 255, 0.14), 0 6px 18px rgba(0, 0, 12, 0.5);
    }
    :host(:focus-visible) { outline: 2px solid #ffc6c2; outline-offset: 4px; border-radius: 14px; }
  `,l([T({attribute:!1})],w.prototype,"place",2),l([T({attribute:!1})],w.prototype,"format",2),l([T({type:Number})],w.prototype,"time",2),l([T({attribute:!1})],w.prototype,"stops",2),l([N("canvas")],w.prototype,"canvas",2),l([N(".lens")],w.prototype,"lens",2),w=l([q("roofless-ribbon")],w);var St=j`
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
  .placing .panel { visibility: hidden; }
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
    .tools { right: 10px; padding: 4px 2px; }
    .tools .icon { width: 42px; }
    .tools .wide { display: none; }
    .place { padding: 0 16px 0 10px; gap: 8px; }
  }
  @media (prefers-reduced-motion: reduce) {
    *, *::after { animation: none !important; transition: none !important; }
  }
`;var Tt="roofless",Ct=()=>{let b={layers:{...bt},gear:"eyes",length:"full",voice:!1,glass:!0,recent:[]};try{let m=JSON.parse(localStorage.getItem(Tt)??"{}");return{...b,...m,layers:{...b.layers,...m.layers}}}catch{return b}},c=class extends B{constructor(){super(...arguments);this.menu=!1;this.panel="intro";this.sheet=null;this.at=0;this.red=!1;this.playing=!1;this.running=!1;this.query="";this.locating="";this.found=null;this.prefs=Ct();this.live=!1;this.now=Date.now();this.playTimer=0;this.playTurn=0;this.voice=new U(()=>this.hass,()=>this.config?.tts_entity);this.onVisible=()=>document.hidden?this.engine.stop():this.engine.start();this.targetOf=t=>t.v??t.id;this.keys=t=>{if(t.composedPath()[0].tagName==="INPUT"){t.key==="Escape"&&(this.sheet=null),t.stopPropagation();return}if(t.ctrlKey||t.metaKey||t.altKey)return;let e=this.engine.view,i=e.fov/12,n=this.panel==="tour";if(t.key==="ArrowRight"&&n)this.go(Math.min(this.at+1,this.tour.stops.length-1));else if(t.key==="ArrowLeft"&&n)this.go(Math.max(0,this.at-1));else if(t.key==="ArrowRight")e.az+=i;else if(t.key==="ArrowLeft")e.az-=i;else if(t.key==="ArrowUp")e.alt+=i;else if(t.key==="ArrowDown")e.alt-=i;else if(t.key==="+"||t.key==="=")e.zoom(.8);else if(t.key==="-")e.zoom(1.25);else if(t.key==="/")this.open("search");else if(t.key==="Escape"&&this.sheet)this.sheet=null;else if(t.key==="Escape"&&this.panel)this.closePanel();else return;e.update(),this.engine.redraw(),t.preventDefault(),t.stopPropagation()}}connectedCallback(){super.connectedCallback(),this.engine&&this.engine.start(),document.addEventListener("visibilitychange",this.onVisible),this.addEventListener("keydown",this.keys),this.tabIndex=-1}disconnectedCallback(){super.disconnectedCallback(),document.removeEventListener("visibilitychange",this.onVisible),this.removeEventListener("keydown",this.keys),this.pause(),this.engine?.stop(),this.panel==="tour"&&D(this.hass,"stopped")}willUpdate(){this.home||(this.home=this.hass?rt(this.hass):this.start,this.place=this.home),this.toggleAttribute("plain",!this.prefs.glass)}firstUpdated(){this.engine=new mt(this.skyEl,this.place,{select:i=>this.select(i),tick:()=>{this.now=this.engine.time,this.live=this.engine.live},slow:()=>{this.prefs.glass&&!this.prefs.glassChosen&&this.save({glass:!1})}}),this.engine.layers=this.prefs.layers,this.engine.site=this.site,this.plan();let t=this.tour;Date.now()<+t.start&&this.engine.setTime(t.start);let e=t.stops[0];this.engine.flyTo({target:e.target,fov:118,duration:0}),this.engine.view.fov=118,this.sync(),this.engine.start(),this.connect(),document.fonts?.load("500 14px Geist").then(()=>this.engine.redraw(),()=>{})}async connect(){if(this.hass){try{this.config=await ct(this.hass),this.engine.site=this.site,this.config.weather_entity&&(this.cloud=await pt(this.hass,this.config.weather_entity))}catch(t){console.warn("Roofless: some Home Assistant features are unavailable",t)}this.panel==="intro"&&this.plan(),this.requestUpdate()}}get site(){return this.prefs.site??this.config?.site??"suburb"}get format(){return ht(this.hass,this.place.timeZone)}save(t){this.prefs={...this.prefs,...t};try{localStorage.setItem(Tt,JSON.stringify(this.prefs))}catch{}this.engine&&(this.engine.layers=this.effectiveLayers(),this.engine.site=this.site,this.engine.redraw())}effectiveLayers(){return this.tour?.bright&&(this.panel==="tour"||this.panel==="intro")?{...this.prefs.layers,atmosphere:!1}:this.prefs.layers}plan(){let t=new Date;this.tour=xt({place:this.place,format:this.format,gear:this.prefs.gear,site:this.site,length:this.prefs.length,now:this.otherNight?new Date(this.otherNight):t,night:this.otherNight?nt(new Date(this.otherNight+k),this.place):void 0,startAt:this.startAt?new Date(this.startAt):void 0,cloud:this.cloud&&this.place===this.home?this.cloud:void 0}),this.engine.layers=this.effectiveLayers()}replan(t=!0){if(this.plan(),t){let e=this.tour,i=!this.otherNight&&!this.startAt&&Math.abs(+e.start-Date.now())<6e4;this.engine.flyTo({time:e.start,target:e.stops[0].target,fov:118}).then(()=>{i&&this.engine.setTime("live")})}}begin(t=0){this.sheet=null,this.running=!1,this.panel="tour",this.engine.selected=null,this.save({}),D(this.hass,"started",{stop:this.tour.stops[t].title,total:this.tour.stops.length}),this.prefs.voice&&(this.playing=!0),this.go(t)}go(t){let{stops:e}=this.tour;if(t<0||t>=e.length)return this.finish();this.at=t;let i=e[t];this.voice.stop(),clearTimeout(this.playTimer);let n=++this.playTurn;this.engine.rate=0,this.updateComplete.then(()=>{this.sync(),this.renderRoot.querySelector(".panel .scroll")?.scrollTo(0,0),this.engine.setFocus({}),this.engine.flyTo({target:i.target,fov:i.fov,time:i.time}).then(()=>{n===this.playTurn&&(this.engine.setFocus({constellations:i.constellations,asterism:i.asterism,radiant:i.radiant,pointer:i.point?i.target:void 0}),this.playing&&this.narrate(i,n))})}),t>0&&D(this.hass,"stop",{stop:i.title,index:t+1,total:e.length})}async narrate(t,e){let i=[t.title+".",t.where,...t.text,...(t.coming??[]).map(d=>d.text+".")].join(" "),n=!1,s=performance.now();if(this.prefs.voice&&(n=await this.voice.say(i)),e!==this.playTurn||!this.playing)return;let r=i.split(" ").length*290+3500,a=n?1600:Math.max(1500,r-(performance.now()-s));this.playTimer=window.setTimeout(()=>{e===this.playTurn&&(this.at+1<this.tour.stops.length?this.go(this.at+1):this.playing=!1)},a)}togglePlay(){if(this.playing)return this.pause();this.playing=!0,this.narrate(this.tour.stops[this.at],++this.playTurn)}pause(){this.playing=!1,this.playTurn++,clearTimeout(this.playTimer),this.voice.stop()}toggleVoice(){let t=!this.prefs.voice;this.save({voice:t}),this.panel==="tour"&&(this.pause(),t&&this.togglePlay())}finish(){let t=this.at===this.tour.stops.length-1;this.pause(),this.panel="intro",this.engine.setFocus({}),this.plan(),D(this.hass,t?"finished":"stopped"),this.updateComplete.then(()=>this.sync())}select(t,e=!1){this.sheet&&(this.sheet=null),t&&(this.panel==="tour"&&(this.pause(),this.engine.setFocus({}),D(this.hass,"stopped")),this.object=t,this.engine.selected=t,this.engine.setFocus({}),this.panel="info",this.describe(),this.updateComplete.then(()=>{this.sync(),e&&this.info.up&&this.engine.flyTo({target:this.targetOf(t),fov:tt(t)}),this.engine.redraw()}))}describe(){let t=this.engine.date;this.info=ft(this.object,this.place,t,this.format,K(t,this.place),this.site)}async showAt(t){await this.engine.flyTo({time:t,target:this.targetOf(this.object),fov:tt(this.object)}),this.describe()}closePanel(){if(this.panel==="tour")return this.finish();this.panel=null,this.object=void 0,this.engine.selected=null,this.engine.layers=this.effectiveLayers(),this.engine.redraw(),this.updateComplete.then(()=>this.sync())}sync(){let t=this.getBoundingClientRect(),e=this.renderRoot.querySelector(".panel"),i={left:0,right:0,top:0,bottom:0};if(e){let n=e.getBoundingClientRect();t.width>760?i.left=n.right-t.left:(i.bottom=t.bottom-t.top-(n.top-t.top),i.top=60)}t.width>760&&(i.bottom=112,i.top=40),this.engine?.setInset(i)}open(t){this.sheet=this.sheet===t?null:t,this.locating="",this.query="",this.found=null,(this.sheet==="search"||this.sheet==="places")&&this.updateComplete.then(()=>this.renderRoot.querySelector(".sheet input")?.focus())}scrub(t){this.engine.interrupt(),this.running=!1,this.engine.setTime(new Date(t)),this.now=t,this.panel==="tour"&&this.pause(),this.panel==="info"&&this.describe()}goLive(){this.running=!1,this.otherNight=void 0,this.panel==="tour"&&this.finish(),this.engine.flyTo({time:new Date}).then(()=>{this.engine.setTime("live"),this.panel==="info"&&this.describe()}),this.panel==="intro"&&this.plan()}toggleRun(){this.running=!this.running,this.engine.live=!1,this.engine.rate=this.running?900:0,this.panel==="tour"&&this.pause()}shiftDay(t){this.running=!1,this.startAt=void 0;let[e]=L(new Date(+this.tour.night.start+k),this.place.timeZone),i=+e+t*st,[n]=L(K(new Date,this.place).darkest,this.place.timeZone),s=L(new Date(i+k),this.place.timeZone)[0];this.otherNight=+s==+n?void 0:+s,this.panel!=="intro"&&(this.pause(),this.engine.setFocus({}),this.panel="intro",this.engine.selected=null,this.updateComplete.then(()=>this.sync())),this.replan()}shiftStart(t){let[e,i]=this.tour.window,n=k/2,s=+this.tour.start,r=t>0?(Math.floor(s/n)+1)*n:(Math.ceil(s/n)-1)*n;r>=+i||(this.startAt=r<=+e?void 0:r,this.replan())}async travel(t,e=!0){if(this.sheet=null,this.running=!1,this.pause(),this.engine.setFocus({}),this.engine.selected=null,e&&t!==this.home){let n=[t,...this.prefs.recent.filter(s=>s.name!==t.name||s.note!==t.note)].slice(0,4);this.save({recent:n})}this.place=t,this.startAt=void 0,this.otherNight=void 0,this.panel="intro",this.plan(),await this.updateComplete,this.sync();let i=this.tour;await this.engine.flyTo({place:t,time:i.start,target:i.stops[0].target,fov:118}),Math.abs(+i.start-Date.now())<6e4&&this.engine.setTime("live")}async travelZone(t){this.travel({...t,elevation:0,timeZone:await yt(t.latitude,t.longitude)},!1)}async type(t){let e=this.query=t.target.value;if(this.sheet==="search"){this.found=e.trim()?X(e):null;return}this.locating="";let i=e.trim().length>1?await wt(e,this.home).catch(()=>[]):null;e===this.query&&this.sheet==="places"&&(this.found=i)}async locate(){this.locating="Finding you\u2026";try{let t=await kt();this.locating="",this.sheet==="places"&&this.travel(t)}catch(t){this.locating=t.message}}updated(t){if(t.has("at")||t.has("panel")||t.has("info")||t.has("tour")){let e=this.renderRoot.querySelector(".scope canvas"),i=this.tour?.stops[this.at];e&&this.panel==="tour"&&i?.eyepiece&&et(e,i.eyepiece,this.place,i.time),e&&this.panel==="info"&&this.info?.body&&et(e,this.info.body,this.place,this.engine.date)}}render(){let t=this.format,e=new Date(this.now);return o`
      <div class="sky"></div>
      <div class="${this.panel==="tour"?"touring":""} ${this.sheet==="places"?"placing":""}">
        <div class="glass where-am-i">
          ${this.menu?o`<button class="icon" aria-label="Open the sidebar" @click=${this.sidebar}>${h.menu}</button>`:g}
          <button class="place" aria-label="Change place" aria-expanded=${this.sheet==="places"} @click=${()=>this.open("places")}>
            ${h.pin}<span><b>${this.place.name}</b><small>${P(e,t)}, ${Z(e,t)}</small></span>
          </button>
        </div>
        <div class="glass tools">
          ${this.tool("search","Search the sky",h.search,this.sheet==="search",()=>this.open("search"))}
          ${this.tool("layers","What to show",h.layers,this.sheet==="layers",()=>this.open("layers"))}
          ${this.tool("red","Red light, to keep your night vision",h.eye,this.red,()=>this.red=!this.red,!0)}
          ${document.fullscreenEnabled?o`<button class="icon wide" aria-label="Full screen" title="Full screen" @click=${this.fullscreen}>${h.full}</button>`:g}
        </div>
        ${this.panel==="intro"?this.renderIntro():this.panel==="tour"?this.renderStop():this.panel==="info"?this.renderInfo():g}
        ${this.renderRibbon()}
        ${this.sheet==="search"?this.renderSearch():this.sheet==="places"?this.renderPlaces():this.sheet==="layers"?this.renderLayers():g}
      </div>
      ${this.red?o`<div class="red"></div>`:g}
    `}tool(t,e,i,n,s,r=!1){return r?o`<button class="icon" aria-label=${e} title=${e} aria-pressed=${n} @click=${s}>${i}</button>`:o`<button class="icon" aria-label=${e} title=${e} aria-expanded=${n} @click=${s}>${i}</button>`}closeButton(t,e){return o`<button class="icon corner" aria-label=${t} @click=${e}>${h.close}</button>`}facts(t){return t.length?o`<dl class="facts">${t.map(([e,i])=>o`<div><dt>${e}</dt><dd>${i}</dd></div>`)}</dl>`:g}dial(t){return o`<span class="dial"><svg viewBox="0 0 24 24" width="24" height="24" style="transform:rotate(${t.toFixed(0)}deg)" aria-hidden="true"><path d="M12 2.5 16.5 13H7.5z" fill="#ffc6c2"></path><path d="M12 21.5 7.5 13h9z" fill="rgba(255,255,255,.35)"></path></svg></span>`}segments(t,e,i,n){return o`<div class="choice"><span>${t}</span><div class="segments" role="group" aria-label=${t}>
      ${i.map(([s,r])=>o`<button aria-pressed=${s===e} @click=${()=>n(s)}>${r}</button>`)}
    </div></div>`}renderIntro(){let t=this.tour,e=this.format;if(!t)return o``;let i=t.stops.slice(1,-1),[,,...n]=t.stops[0].text,s=n.find(a=>a.startsWith("The forecast")),r=t.stops[0].title.endsWith("now");return o`<section class="glass panel" aria-label="Tonight">
      ${this.closeButton("Hide this panel",()=>this.closePanel())}
      <div class="scroll">
        <div class="kind">${Z(t.start,e,"long")}</div>
        <h2>${this.otherNight?"The sky that night":r?"The sky right now":"Tonight\u2019s sky"}</h2>
        <p>${t.bright?t.stops[0].text[0]:t.summary}</p>
        ${s?o`<p>${s}</p>`:g}
        <div class="program" aria-label="On the tour">
          ${i.map((a,d)=>o`<button @click=${()=>this.begin(d+1)}>${a.title.replace(/^The /,"")}</button>`)}
        </div>
        <div style="height:10px"></div>
        ${this.segments("Length",this.prefs.length,[["short","Short"],["full","Full"]],a=>(this.save({length:a}),this.plan()))}
        ${this.segments("Looking with",this.prefs.gear,[["eyes","Eyes"],["binoculars","Binoculars"],["telescope","Telescope"]],a=>(this.save({gear:a}),this.plan()))}
        ${t.bright?g:o`<div class="choice"><span>Starts at</span><div class="stepper">
          <button class="icon" aria-label="Start earlier" ?disabled=${!this.startAt} @click=${()=>this.shiftStart(-1)}>${h.minus}</button>
          <span>${P(t.start,e)}</span>
          <button class="icon" aria-label="Start later" @click=${()=>this.shiftStart(1)}>${h.plus}</button>
        </div></div>`}
      </div>
      <div class="foot"><button class="primary" @click=${()=>this.begin()}>Start the tour</button></div>
    </section>`}renderStop(){let{stops:t}=this.tour,e=t[this.at],i=typeof e.target=="string"?at(e.target,this.place,e.time).dir:e.target,{az:n}=G(i,this.place,e.time),s=this.at===t.length-1;return o`<section class="glass panel tour" aria-label="Guided tour">
      ${this.closeButton("End the tour",()=>this.finish())}
      <div class="scroll" aria-live="polite">
        <div class="kind">${e.kind}</div>
        <h2 style="padding-right:36px">${e.title}</h2>
        <div class="look">${this.dial(n)}<span>${e.where}</span></div>
        ${e.eyepiece?o`<div class="scope" style="margin-top:14px"><canvas role="img" aria-label="${e.title} in a telescope"></canvas></div>`:g}
        ${e.text.map(r=>o`<p>${r}</p>`)}
        ${e.coming?.length?o`<ul class="coming">${e.coming.map(r=>{let[a,...d]=r.text.split(": ");return o`<li><b>${a}</b>${d.join(": ")}</li>`})}</ul>`:g}
        ${this.facts(e.facts)}
      </div>
      <div class="steps">${t.map((r,a)=>o`<button class=${a<this.at?"done":""} aria-label="Stop ${a+1}, ${r.title}" title=${r.title} aria-current=${a===this.at?"step":g} @click=${()=>this.go(a)}></button>`)}</div>
      <div class="deck">
        <span class="count">${this.at+1} of ${t.length}</span>
        ${this.voice.available?o`<button class="icon" aria-label=${this.prefs.voice?"Stop reading aloud":"Read the tour aloud"} title=${this.prefs.voice?"Stop reading aloud":"Read the tour aloud"} aria-pressed=${this.prefs.voice} @click=${this.toggleVoice}>${this.prefs.voice?h.voice:h.mute}</button>`:g}
        <button class="icon" aria-label=${this.playing?"Pause":"Play the tour by itself"} title=${this.playing?"Pause":"Play the tour by itself"} @click=${this.togglePlay}>${this.playing?h.pause:h.play}</button>
        <button class="icon" aria-label="Previous stop" ?disabled=${this.at===0} @click=${()=>this.go(this.at-1)}>${h.back}</button>
        <button class="icon go" aria-label=${s?"Finish":"Next stop"} @click=${()=>s?this.finish():this.go(this.at+1)}>${s?h.close:h.next}</button>
      </div>
    </section>`}renderInfo(){let t=this.info,{az:e}=G(Q(this.object,this.place,this.engine.date),this.place,this.engine.date);return o`<section class="glass panel" aria-label=${t.title}>
      ${this.closeButton("Close",()=>this.closePanel())}
      <div class="scroll" aria-live="polite">
        <div class="kind">${t.kind}</div>
        <h2 style="padding-right:36px">${t.title}</h2>
        <div class="look">${this.dial(e)}<span>${t.where}</span></div>
        ${t.body?o`<div class="scope" style="margin-top:14px"><canvas role="img" aria-label="${t.title} in a telescope"></canvas></div>`:g}
        ${t.text?o`<p>${t.text}</p>`:g}
        ${this.facts(t.facts)}
        ${t.best?o`<div style="margin-top:20px"><button class="quiet" @click=${()=>this.showAt(t.best)}>See it at ${P(t.best,this.format)}</button></div>`:g}
      </div>
    </section>`}renderRibbon(){let t=this.format,e=L(new Date(this.now),this.place.timeZone)[0],i=this.tour?[...new Set(this.tour.stops.slice(1,-1).map(n=>+n.time))]:[];return o`<div class="glass ribbon">
      <div class="side controls">
        <button class="icon" aria-label=${this.running?"Stop time":"Run time forward"} title=${this.running?"Stop time":"Run time forward"} aria-pressed=${this.running} @click=${this.toggleRun}>${this.running?h.pause:h.play}</button>
        <button class="pill" aria-pressed=${this.live} @click=${this.goLive}>Now</button>
      </div>
      <roofless-ribbon .place=${this.place} .format=${t} .time=${this.now} .stops=${i} @scrub=${n=>this.scrub(n.detail)}></roofless-ribbon>
      <div class="side">
        <button class="icon" aria-label="Previous night" @click=${()=>this.shiftDay(-1)}>${h.back}</button>
        <span class="day">${Z(new Date(+e+k),t)}</span>
        <button class="icon" aria-label="Next night" @click=${()=>this.shiftDay(1)}>${h.next}</button>
      </div>
    </div>`}renderSearch(){let t=this.found,e=this.engine.date,i=n=>{let s=G(Q(n,this.place,e),this.place,e).alt>0;return o`<button class="row" @click=${()=>this.select(n,!0)}>${h.star}<span>${n.name}<small>${n.note}</small></span><em>${s?"Up now":""}</em></button>`};return o`<section class="glass sheet" aria-label="Search the sky">
      <div class="scroll">
        <label class="field">${h.search}<input id="find" type="text" placeholder="Planet, star, constellation" autocomplete="off" .value=${this.query} @input=${this.type}
          @keydown=${n=>n.key==="Enter"&&t?.[0]&&this.select(t[0],!0)}></label>
        ${t?t.length?o`<div style="margin-top:10px">${t.map(i)}</div>`:o`<div class="none">Nothing by that name. Try a planet, a constellation or a number such as M31.</div>`:o`<h4>Try</h4>${["The Moon","Jupiter","Orion","Pleiades","Polaris"].map(n=>X(n,1)[0]).map(i)}`}
      </div>
    </section>`}renderPlaces(){let t=this.found,e=(s,r=h.pin)=>o`<button class="row" @click=${()=>this.travel(s)}>${r}<span>${s.name}<small>${s.note}</small></span></button>`,i=this.hass?ot(this.hass):[],n=this.hass?lt(this.hass):[];return o`<section class="glass sheet left" aria-label="Change place">
      <div class="scroll">
        <label class="field">${h.search}<input id="place" type="text" placeholder="City, postcode or coordinates" autocomplete="off" .value=${this.query} @input=${this.type}
          @keydown=${s=>s.key==="Enter"&&t?.[0]&&this.travel(t[0])}></label>
        ${t?t.length?o`<div style="margin-top:10px">${t.map(s=>e(s))}</div>`:o`<div class="none">Nothing found. Try a nearby town, a postal code, or coordinates such as 48.9, 2.4.</div>`:o`
            <div style="margin-top:10px">
              <button class="row" @click=${()=>this.travel(this.home)}>${h.home}<span>${this.home.name}<small>${this.hass?"Your home":vt(this.home.latitude,this.home.longitude)}</small></span></button>
              <button class="row" @click=${this.locate}>${h.locate}<span>Use my location<small role="status">${this.locating||"Where this device is now"}</small></span></button>
              ${i.slice(0,6).map(s=>o`<button class="row" @click=${()=>this.travelZone(s)}>${h.pin}<span>${s.name}<small>Your zone</small></span></button>`)}
              ${n.slice(0,4).map(s=>o`<button class="row" @click=${()=>this.travelZone(s)}>${h.pin}<span>${s.name}<small>Where their phone is now</small></span></button>`)}
            </div>
            ${this.prefs.recent.length?o`<h4>Recent</h4>${this.prefs.recent.map(s=>e(s))}`:g}
            <h4>Worth the trip</h4>${$t.map(s=>e(s,h.star))}`}
      </div>
    </section>`}renderLayers(){let t=[["figures","Constellation lines",""],["names","Constellation names",""],["starNames","Star and planet names",""],["deepSky","Clusters, nebulae and galaxies",""],["milkyWay","Milky Way",""],["ground","Horizon","Turn off to see below it"],["atmosphere","Daylight and glow","Turn off for stars at noon"],["grid","Height and direction grid",""]],e=(i,n,s,r)=>o`<button class="row" role="switch" aria-checked=${s} @click=${r}><span>${i}${n?o`<small>${n}</small>`:g}</span><i class="switch"></i></button>`;return o`<section class="glass sheet" aria-label="What to show">
      <div class="scroll">
        <h3>Your sky</h3>
        <div class="segments" role="group" aria-label="How dark your sky is">
          ${[["city","City"],["suburb","Suburb"],["rural","Dark"]].map(([i,n])=>o`<button aria-pressed=${i===this.site} @click=${()=>{this.save({site:i}),this.panel==="intro"&&this.plan()}}>${n}</button>`)}
        </div>
        <div style="height:12px"></div>
        ${t.map(([i,n,s])=>e(n,s,this.prefs.layers[i],()=>this.save({layers:{...this.prefs.layers,[i]:!this.prefs.layers[i]}})))}
        ${e("Glass blur","Turn off on slower tablets",this.prefs.glass,()=>this.save({glass:!this.prefs.glass,glassChosen:!0}))}
      </div>
    </section>`}sidebar(){this.dispatchEvent(new CustomEvent("hass-toggle-menu",{bubbles:!0,composed:!0}))}fullscreen(){document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})}};c.styles=St,l([T({attribute:!1,hasChanged:()=>!1})],c.prototype,"hass",2),l([T({type:Boolean})],c.prototype,"menu",2),l([T({attribute:!1})],c.prototype,"start",2),l([f()],c.prototype,"panel",2),l([f()],c.prototype,"sheet",2),l([f()],c.prototype,"place",2),l([f()],c.prototype,"tour",2),l([f()],c.prototype,"at",2),l([f()],c.prototype,"info",2),l([f()],c.prototype,"red",2),l([f()],c.prototype,"playing",2),l([f()],c.prototype,"running",2),l([f()],c.prototype,"query",2),l([f()],c.prototype,"locating",2),l([f()],c.prototype,"found",2),l([f()],c.prototype,"prefs",2),l([f()],c.prototype,"live",2),l([f()],c.prototype,"now",2),l([f()],c.prototype,"otherNight",2),l([f()],c.prototype,"startAt",2),l([N(".sky")],c.prototype,"skyEl",2),c=l([q("roofless-app")],c);export{c as PlanetariumApp};
