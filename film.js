/* The film, on a screen of its own. It starts by itself, without sound, once half of it is on the screen (live.js says how
   much is, since another screen may lie over it), and waits when it is not. Every word, wire and figure over it is drawn here from the film's own clock; the picture itself
   holds none of them. */
/* how far back the wall of screens is, and where the glass ball hangs: measured from the film */
const AT={"zoom":{"d":[1,1.0001,1.0005,1.0017,1.0041,1.008,1.0138,1.0221,1.0331,1.0475,1.0657,1.0883,1.1162,1.15,1.1907,1.2394,1.2976,1.3668,1.449,1.5468,1.6633,1.8021,1.9683,2.1679,2.3878,2.608,2.8258,3.0385,3.2446,3.443,3.6301,3.8043,3.9643,4.1092,4.2384,4.3518,4.4495,4.5321,4.6004,4.6554,4.6986,4.7312,4.7549,4.7713,4.7823,4.7896,4.7951,4.8003,4.8055,4.8106,4.8158,4.821,4.8261,4.8313,4.8365,4.8417,4.8468,4.852,4.8572,4.8623,4.8675],"p":[1,1.0001,1.0005,1.0016,1.0038,1.0075,1.013,1.0208,1.0312,1.0447,1.0618,1.0831,1.1091,1.1408,1.1788,1.2242,1.2783,1.3424,1.4185,1.5085,1.6153,1.7421,1.8932,2.0736,2.2713,2.4682,2.662,2.8504,3.0325,3.207,3.3713,3.5238,3.6635,3.7898,3.9023,4.0008,4.0857,4.1574,4.2167,4.2646,4.3021,4.3305,4.3512,4.3657,4.3754,4.382,4.387,4.3918,4.3965,4.4012,4.406,4.4107,4.4154,4.4201,4.4249,4.4296,4.4343,4.4391,4.4438,4.4485,4.4533]},"hub":{"d":[0.5,0.295,0.112],"p":[0.5,0.225,0.054]},"dot":{"d":[0.5,0.34,0.05],"p":[0.5,0.27,0.022]}};
{
// The services' own logo files, as they came, never redrawn. Leave one empty and a plain drawing stands in
const LOGOS={quickbooks:'/media/logos/quickbooks.svg',xero:'/media/logos/xero.svg',stripe:'/media/logos/stripe.svg',shopify:'/media/logos/shopify.svg',excel:'/media/logos/microsoft.svg',sheets:'/media/logos/google.png',square:'',amazon:''};
// the film's own moments, in seconds
const T={news:22.95,back:26.85,ball:31.75,mark:32.75,link:36.35,go:39.55,door:39.8,land:85.0,len:89.4};
const SAY=[[1.05,2.35,'This is Sam.'],[2.55,3.80,'Sam sells toys.'],[4.45,6.35,'The best one always runs out.'],[7.05,8.55,'Jim bakes cookies.'],[8.80,10.95,'And pays for boxes that never ship.'],[11.65,13.10,'Lauren makes raincoats.'],[13.30,14.45,'The rain is in Seattle.'],[14.65,15.75,'The coats are in Austin.'],[16.35,18.00,'Then there\u2019s everything else.'],[18.35,19.60,'Excel models.'],[19.80,20.85,'Dashboards.'],[21.05,22.10,'AI chats.'],[27.60,29.10,'Big brands have a team for this.'],[29.30,30.75,'Small brands have you.'],[32.35,34.10,'Introducing Gregory.',1],[34.30,36.25,'Superintelligence for small brands.',1],[37.20,39.50,'It reads all of it.'],[40.65,42.55,'It knows what sells.'],[43.15,45.75,'And what\u2019s running out.'],[46.50,50.10,'So Sam just asks.'],[50.40,53.00,'One clear answer.'],[53.65,56.35,'It checks every bill.'],[56.95,59.45,'Jim gets the money back.'],[60.10,62.90,'It sees what\u2019s coming.'],[63.80,65.80,'Like rain in Seattle.'],[66.35,69.35,'Lauren\u2019s coats get there first.'],[69.95,73.35,'It works while they sleep.'],[73.90,75.80,'Sam sold every train.'],[76.45,78.25,'Jim got paid back.'],[78.95,80.85,'Lauren\u2019s coats beat the rain.'],[81.65,84.35,'A big-brand team, for small brands.']];
const D=document.getElementById('film'),$=s=>D.querySelector(s),$$=s=>[...D.querySelectorAll(s)];
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mx=(a,b,p)=>a+(b-a)*p,k=(t,a,d)=>cl((t-a)/d),out=p=>1-(1-p)**4,sm=p=>p*p*(3-2*p),io=p=>p<.5?8*p**4:1-(-2*p+2)**4/2;
const tall=()=>{const r=D.getBoundingClientRect();return r.width/r.height<.8},calm=matchMedia('(prefers-reduced-motion:reduce)');
const ic=(p,w=1.8)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I={rain:'<path d="M7 15.5a4 4 0 0 1-.3-8A5.500 5.500 0 0 1 17.200 8.600a3.500 3.500 0 0 1-.2 6.900M9 18.500l-.8 2M12.500 18.500l-.8 2M16 18.500l-.8 2"/>',news:'<path d="M4 5.500h13v11a2.500 2.500 0 0 0 2.500 2.500H6.500A2.500 2.500 0 0 1 4 16.500ZM17 9h3v7.500M7 9h7M7 12.500h7M7 16h4"/>',cal:'<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/>',
 quickbooks:'<path d="M5 4.500h11.500A2.500 2.500 0 0 1 19 7v13H7.500A2.500 2.500 0 0 1 5 17.500ZM5 17.500A2.500 2.500 0 0 1 7.500 15H19M9 8.500h6"/>',excel:'<rect x="4" y="5" width="16" height="14" rx="2.500"/><path d="M4 10h16M4 14.500h16M10 10v9"/>',shopify:'<path d="M5.500 8h13l1 12h-15ZM9 10.500V7a3 3 0 0 1 6 0v3.500"/>',stripe:'<rect x="3.500" y="6" width="17" height="12.500" rx="2.500"/><path d="M3.500 10h17M7 14.700h4"/>',square:'<path d="M5 13.500h14l1 6.500H4ZM7.500 13.500V5h9v8.500M10 8h4M10.500 16.800h3"/>',amazon:'<path d="m4 8 8-4 8 4v8.500l-8 4-8-4ZM4 8l8 4 8-4M12 12v8.500"/>',
 ware:'<path d="M3.500 20V9.500L12 4.500l8.500 5V20M7.500 20v-7.500h9V20M7.500 16.200h9"/>',umb:'<path d="M12 3.500v1.200M3.500 13a8.500 8.500 0 0 1 17 0c-1.400-1.200-2.900-1.200-4.250 0-1.350-1.200-2.900-1.200-4.250 0-1.350-1.200-2.900-1.200-4.250 0-1.350-1.200-2.850-1.200-4.250 0ZM12 13v5.500a2 2 0 0 0 4 0"/>'};
const G='<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M5 20h90v23H5ZM5 57h58v23H5Z" fill="currentColor"/><circle class="dot" cx="83.500" cy="68.500" r="11.500"/></svg>';
// what plugs in: name, what it says. Place on a computer (column, row) and on a phone (column, row)
const PINS=[['ware','Warehouse','<i data-n="6420">0</i> toys in stock',0,0,0,0],['quickbooks','QuickBooks','$<i data-n="22680">0</i> in the bank',0,1,1,0],['shopify','Shopify','<i data-n="46">0</i> sold online',1,.5,0,1],['stripe','Stripe','$<i data-n="2310">0</i> paid out',1,1.5,2,1],['excel','Excel','Your plan',0,2,2,0],
 ['square','Square','<i data-n="31">0</i> sold in store',2,.5,0,2],['amazon','Amazon','<i data-n="19">0</i> sold',2,1.5,2,2],['xero','Xero','<i data-n="7">0</i> bills due',3,0,0,3],['news','News','Tariffs up Friday',3,1,1,3],['sheets','Google Sheets','Your prices',3,2,2,3]];
$('.net').innerHTML=`<svg class="wires" aria-hidden="true">${PINS.map(()=>'<path class="w" pathLength="1"/><path class="p" pathLength="1"/>').join('')}</svg><div class="hub">${G}</div>`+PINS.map(p=>`<div class="pin" data-k="${p[0]}">${LOGOS[p[0]]?`<img src="${LOGOS[p[0]]}" alt="">`:ic(I[p[0]],1.700)}<div><b>${p[1]}</b><span>${p[2]}</span></div></div>`).join('');
$('.tv').innerHTML=`<div class="bar"><div class="t1"><i></i>Live<b>Breaking news</b></div><div class="t2"><span>New tariffs start Friday</span></div><div class="t3"><span>Toys, games and gifts will cost more</span></div><div class="t4"><div>${['Ports busiest in years','Toy shops order early','Christmas orders up again','Shoppers buy more online'].map(x=>`<span>${x}</span>`).join('').repeat(3)}</div></div></div>`;
const h1=$('.last');SAY.forEach(s=>{const p=document.createElement('p');p.innerHTML=`<span>${s[2]}</span>`;if(s[3])p.className='mid';h1.before(p);s.el=p;s.sp=p.firstChild});
const pins=$$('.pin'),wires=$$('.wires .w'),puls=$$('.wires .p'),hub=$('.hub'),tv=$('.tv'),t1=$('.t1'),t2=$('.t2'),t2s=$('.t2 span'),t3=$('.t3'),t4=$('.t4'),t4s=$('.t4 div'),A=$('.a'),shade=$('.shade'),low=$('.low'),deep=$('.deep'),L=$$('.ln'),dot=$('.stop'),usd=n=>Math.round(n).toLocaleString('en-US');
// a screen shorter than the film: which part of the picture shows, 0 its top, 1 its bottom, moving slowly between scenes
const PAN=[[0,.30],[3.8,.30],[4.5,0],[6.4,0],[7.2,.10],[8.4,.10],[9.3,.60],[11.0,.60],[11.8,.08],[12.8,.08],[13.7,.70],[15.6,.70],[16.4,.16],[22.75,.16],[23.85,.42],[26.85,.42],[28.45,.03],[45.4,.03],[46.5,.35],[52.8,.35],[53.9,.03],[73.2,.03],[74.2,.30],[75.9,.30],[76.8,.20],[81,.20],[82,.10],[84,.10],[85.1,.5]];
// a screen squarer than the film: where across the picture it looks, so no card is cut at the side
const PX=[[0,.5],[4.0,.5],[4.9,.08],[6.5,.08],[7.2,.5],[8.2,.5],[9.0,.08],[11.0,.08],[11.7,.3],[12.8,.3],[13.7,1],[15.6,1],[16.2,.5],[42.4,.5],[43.3,.1],[45.8,.1],[46.6,.6],[53.0,.6],[54.0,1],[59.5,1],[60.4,.5],[65.2,.5],[66.0,.8],[69.4,.8],[70.3,.35],[73.4,.35],[74.2,.5]];
const pan=(t,P=PAN)=>{let i=0;while(i<P.length-1&&t>=P[i+1][0])i++;const a=P[i],b=P[Math.min(i+1,P.length-1)];return b===a?a[1]:mx(a[1],b[1],sm(k(t,a[0],b[0]-a[0])))};
let slot=[],hb=[0,0],map=null,over=0,FH=0,oy=0,key='d',home=[0,0,1];
function measure(){const r=D.getBoundingClientRect(),W=r.width,H=r.height,p=tall(),nar=p||W<=820,vw=p?720:1600,vh=p?1560:900,s=Math.max(W/vw,H/vh);key=p?'p':'d';FH=vh*s;over=p?Math.max(0,FH-H):0;oy=(H-FH)/2;$('.film').style.height=over>1?FH+'px':'';if(over<=1)$('.film').style.transform='';if(over>1)oy=-over*pan(T.link);map=(x,y)=>[W/2+(x-.5)*vw*s,oy+y*FH];
  const pad=parseFloat(getComputedStyle($('.ui')).paddingLeft),top=$('.top').getBoundingClientRect().bottom-r.top,cw=Math.min(nar?1200:Math.max(1200,FH*1.36),W-2*pad),x0=(W-cw)/2,HB=AT.hub[key],hr=HB[2]*FH*1.03;let w,h,pitch,y0;hb=map(HB[0],HB[1]);
  D.dataset.nar=nar?1:0;const foot=$('.in').getBoundingClientRect().bottom,say=$('.say').getBoundingClientRect().bottom;D.style.setProperty('--drop',Math.max(0,foot-say-(nar?14:6))+'px');tv.style.setProperty('--b',H-(foot-r.top)+'px');tv.style.setProperty('--x',(W-Math.min(1200,W-2*pad))/2+'px');
  if(nar){w=(cw-16)/3;h=H<700?40:46;pitch=Math.min(h+(H<700?8:11),(hb[1]-top-6-h/2)/1.5);y0=hb[1]-1.5*pitch-h/2}else{w=Math.min(290,cw*.187);h=Math.min(84,Math.max(60,H*.086));pitch=Math.min(130,Math.max(70,H*.124),hb[1]-top-8-h/2);y0=hb[1]-pitch-h/2}
  const hs=hr*2,g=Math.min(26,cw*.02),X=nar?[x0,x0+w+8,x0+2*w+16]:[x0,x0+w+g,x0+cw-2*w-g,x0+cw-w];D.style.setProperty('--hub',hs+'px');
  slot=PINS.map((q,i)=>{const x=X[nar?q[5]:q[3]],y=y0+(nar?q[6]:q[4])*pitch,e=pins[i].style;e.width=w+'px';e.height=h+'px';e.left=x+'px';e.top=y+'px';const cx=x+w/2,cy=y+h/2;let d;
    if(nar){const dx=hb[0]-cx,dy=hb[1]-cy,l=Math.hypot(dx,dy),f=Math.min(Math.abs(w/2/(dx||1e-6)),Math.abs(h/2/(dy||1e-6)));d=`M${cx+dx*f} ${cy+dy*f}L${hb[0]-dx/l*hr} ${hb[1]-dy/l*hr}`}
    else{const L=q[3]<2,sg=L?1:-1,xa=L?x+w:x,inner=L?X[1]+w+6:X[2]-6,xb=q[3]%3===0?inner:xa,dy=(cy-hb[1])/pitch,ye=hb[1]+dy*hr*.62,xe=hb[0]-sg*Math.sqrt(hr*hr-(dy*hr*.62)**2),c=Math.abs(xe-xb)*.55;d=`M${xa} ${cy}H${xb}C${xb+sg*c} ${cy} ${xe-sg*c} ${ye} ${xe} ${ye}`}
    wires[i].setAttribute('d',d);puls[i].setAttribute('d',d);return[cx,cy]});
  hub.style.left=hb[0]+'px';hub.style.top=hb[1]+'px';
  {const t=dot.style.transform;dot.style.transform='none';const q=dot.getBoundingClientRect();home=[q.left-r.left+q.width/2,q.top-r.top+q.height/2,q.width];dot.style.transform=t}
  // the words in the film are half the size of the last line, and never wider than the page
  const sw=$('.say').clientWidth,fs=parseFloat(getComputedStyle($('.say')).fontSize);D.dataset.p=p?1:0;for(const s of SAY){s.el.style.fontSize='100px';s.sp.style.width=p?'min-content':'fit-content';const n=s.sp.getBoundingClientRect().width;s.sp.style.width='';s.el.style.fontSize=Math.min(fs*(p?(s[3]?.80:.70):s[3]?.60:.56),(sw-4)/n*100)+'px'}}
const vis=(e,on)=>{const v=on?'visible':'hidden';if(e.style.visibility!==v)e.style.visibility=v};
const soft=(e,p,q,y=.16)=>{const o=p*(1-q);e.style.opacity=o;const b=(1-p)*9+q*7;e.style.filter=b>.15?`blur(${b.toFixed(2)}px)`:'none';e.style.transform=`translateY(${((1-p)*y-q*y*.5).toFixed(3)}em)`};
let px='';
function paint(t){
  {const v=(pan(t,PX)*100).toFixed(2)+'% 50%';if(v!==px){px=v;A.style.objectPosition=v}}
  if(over>1){oy=-over*pan(t);$('.film').style.transform=`translateY(${oy.toFixed(1)}px)`}
  for(const s of SAY){const on=t>=s[0]&&t<s[1]+.5&&t<T.land;vis(s.el,on);if(on)soft(s.sp,sm(k(t,s[0],.62)),sm(k(t,s[1]-.12,.50)))}
  // the news: the bar builds itself, then goes back with its screen into the wall
  {const on=t>=T.news&&t<T.link,Z=AT.zoom[key],i=cl((t-T.back)*20,0,Z.length-1),z=mx(Z[Math.floor(i)],Z[Math.ceil(i)],i%1),b=k(t,T.back,2.3),e=b<.5?4*b**3:1-(-2*b+2)**3/2;vis(tv,on);deep.style.opacity=sm(k(t,T.land-1.15,.95));const fin=sm(k(t,T.land-1.15,.95));shade.style.opacity=fin;low.style.opacity=(1-fin)*(1-.62*sm(k(t,T.news-.2,.7))*(1-sm(k(t,T.back+.7,1.0))));
    if(on){const y=-(key==='p'?.275:.205)*e*(map(0,1)[1]-map(0,0)[1]);tv.style.transformOrigin=`50% ${oy+FH/2}px`;tv.style.transform=`translateY(${y}px) scale(${1/z})`;tv.style.opacity=1-sm(k(e,.38,.40));const c=(x,p)=>x.style.clipPath=`inset(0 ${(1-p)*100}% 0 0)`;c(t1,out(k(t,T.news+.10,.7)));c(t2,out(k(t,T.news+.25,.85)));c(t3,out(k(t,T.news+.50,.85)));c(t4,out(k(t,T.news+.62,.8)));t4.style.opacity=1-sm(k(t,T.back+.2,.5));const p=out(k(t,T.news+.42,.8));t2s.style.opacity=p;t2s.style.transform=`translateY(${(1-p)*.35}em)`;t4s.style.transform=`translateX(${-(t-T.news)*(key==='p'?34:62)}px)`}}
  // everything plugs in: each comes up, draws its wire, and its light starts to run
  let hit=0;const off=sm(k(t,T.go,.50));
  PINS.forEach((q,i)=>{const t0=T.link+i*.105,p=sm(k(t,t0,.60)),on=p>0&&off<1;vis(pins[i],on);if(on){const e=out(k(t,t0,.75));pins[i].style.opacity=p*(1-off);pins[i].style.transform=`translate(${(hb[0]-slot[i][0])*off*.12}px,${(1-e)*18+(hb[1]-slot[i][1])*off*.12}px) scale(${mx(.94,1,e)*mx(1,.94,off)})`;const n=pins[i].querySelector('[data-n]');if(n)n.textContent=usd(n.dataset.n*out(k(t,t0+.12,.9)))}
    const d=io(k(t,t0+.30,.55)),w=wires[i],u=puls[i],a=t-t0-.80;w.style.strokeDasharray=`${d} 2`;w.style.opacity=d>0?1-off:0;const go=a>0,ph=(a*.80)%1.25;u.style.opacity=go&&ph<1.12?1-off:0;u.style.strokeDasharray='.13 3';u.style.strokeDashoffset=.13-ph*1.13;if(go)hit=Math.max(hit,1-cl(((ph-1)<0?ph+.25:ph-1)/.22),a<.2?1-a/.2:0)});
  {const p=out(k(t,T.mark,.9)),q=sm(k(t,T.go-.05,.40)),on=t>=T.mark&&q<1;vis(hub,on);if(on){hub.style.opacity=p*(1-q);hub.style.transform=`translate(-50%,-50%) scale(${mx(.7,1,p)*(1+.030*hit)*mx(1,1.5,q)})`}}
  {const u=t-T.land;vis(h1,u>=-.12);if(u>=-.12){ // the two bars draw, the glass ball comes in as the dot, the bars open onto the words
    L.forEach((l,i)=>{const p=out(k(u,.04+i*.13,.72)),q=io(k(u,1.22+i*.10,.78));l.children[1].style.clipPath=`inset(0 ${(1-p)*100}% 0 ${q*100}%)`;l.children[0].style.clipPath=`inset(-10% ${mx(100,-5,q)}% -10% -5%)`});
    const a=io(k(u,0,.98)),b=io(k(u,1.32,.70)),F=AT.dot[key],c=map(F[0],F[1]),em=home[2]/.2,S0=2*F[2]*FH/home[2],ax=sm(k(u,0,.98));dot.style.opacity=k(u,-.12,.10);dot.style.transform=`translate(${(c[0]-home[0])*(1-ax)}px,${(c[1]-home[1])*(1-a)+a*mx(-.175,0,b)*em}px) scale(${mx(S0,mx(2.8,1,b),a)})`;}}
}
/* the clock: the film's own time, smoothed between its frames */
let last=-1,seen=0,state='idle';
function tick(n){requestAnimationFrame(tick);if(state!=='film'||!A.classList.contains('on'))return;const c=A.currentTime;if(c!==last){last=c;seen=n}paint(Math.min(T.len,c+(A.paused?0:Math.min(.03,(n-seen)/1000))))}
const HOLD=ic('<path d="M9 6v12M15 6v12"/>',2),PLAY=ic('<path d="M8.500 5.800v12.400l9.500-6.200Z"/>',2),LOUD=ic('<path d="M5 9.500v5h3.200l4.300 3.500V6L8.200 9.500ZM15.800 9.200a4 4 0 0 1 0 5.600M18.200 6.800a7.300 7.300 0 0 1 0 10.400"/>',1.900),MUTE=ic('<path d="M5 9.500v5h3.200l4.300 3.500V6L8.200 9.500ZM16 10l4 4M20 10l-4 4"/>',1.900);
const hold=$('.hold'),sound=$('.sound'),play=$('.play'),wait=$('.wait'),oops=$('.oops');
const face=()=>{const p=A.paused;hold.innerHTML=p?PLAY:HOLD;hold.setAttribute('aria-label',p?'Play the film':'Pause the film');sound.innerHTML=(A.muted?MUTE:LOUD)+`<span>${A.muted?'Sound off':'Sound on'}</span>`;sound.setAttribute('aria-pressed',String(!A.muted))};
// the film's sound is in the file and stays off; true brings it back, with its button and the m key
const SOUND=false;
const mode=m=>{if(state==='held')return;state=m;D.dataset.mode=m;const f=m==='film';hold.hidden=!f;sound.hidden=!f||!SOUND;$('.in').inert=m!=='end';if(f)play.hidden=true;else wait.hidden=true;if(m==='end')paint(T.len);face()};
const shape=()=>tall()?'tall':'wide',ask=()=>{mode('idle');A.classList.remove('on');play.hidden=false};
// somebody who asked for less motion or less data gets a button instead of a film that starts by itself
const quiet=calm.matches||navigator.connection?.saveData;
/* one file for a wide frame, one for a tall one. The browser reads it as it plays */
let slow=0,run=0;const lost=()=>{ask();oops.hidden=false};
const fetchFilm=()=>{if(A.dataset.k===shape()&&A.getAttribute('src'))return;A.dataset.k=shape();A.src=`/media/film/film-${shape()}.mp4`;A.preload='auto';A.load()};
// a browser that will not start it, or a film that brings nothing for twenty seconds, gets the button
function start(){const me=++run;clearTimeout(slow);slow=setTimeout(()=>{if(me===run&&state==='film'&&A.readyState<2)lost()},20000);
  A.play().then(()=>{if(me!==run)return;clearTimeout(slow);const go=()=>{if(state!=='film')return;A.classList.add('on');wait.hidden=true};A.requestVideoFrameCallback?A.requestVideoFrameCallback(go):go();face()},e=>{if(me!==run||state!=='film'||e.name==='AbortError')return;clearTimeout(slow);if(e.name==='NotAllowedError')ask();else lost()})}
function film(){oops.hidden=true;fetchFilm();mode('film');last=-1;try{A.currentTime=0}catch{}paint(0);wait.hidden=false;start()}
A.addEventListener('ended',()=>{if(state==='film')mode('end')});
A.addEventListener('error',()=>{if(!A.getAttribute('src'))return;A.removeAttribute('src');A.dataset.k='';if(state==='film')lost()});
// the line is slower than the film: say so, and carry on when it has caught up
A.addEventListener('waiting',()=>{if(state==='film'&&A.classList.contains('on'))wait.hidden=false});for(const e of['playing','seeked'])A.addEventListener(e,()=>{if(A.classList.contains('on'))wait.hidden=true});for(const e of['play','pause'])A.addEventListener(e,()=>face());
play.onclick=()=>{film();hold.focus({preventScroll:true})};$('.again').onclick=()=>{film();hold.focus({preventScroll:true})};
hold.onclick=()=>{delete A.dataset.off;A.paused?A.play().catch(()=>{}):A.pause()};sound.onclick=()=>{A.muted=!A.muted;face()};
D.addEventListener('keydown',e=>{if(state==='film'&&e.key==='m'&&SOUND)sound.click()});
// it plays while somebody is looking: half of it on the screen starts it, a quarter keeps it, less makes it wait. A pause somebody pressed is theirs
let seenPart=0,whole=document.readyState==='complete';
const look=()=>{if(state==='held')return;const here=!document.hidden&&seenPart>=(state==='film'&&!A.paused?.25:.5);
  if(state==='idle'){if(here&&whole&&!quiet&&play.hidden)film()}
  else if(state==='film'){if(!here){if(!A.paused){A.pause();A.dataset.off=1}}else if(A.dataset.off){delete A.dataset.off;A.play().catch(()=>{})}}};
document.addEventListener('visibilitychange',look);
if(!whole)addEventListener('load',()=>{whole=true;look()});
let rs;new ResizeObserver(()=>{clearTimeout(rs);rs=setTimeout(()=>{const turned=A.dataset.k&&A.dataset.k!==shape();measure();if(turned&&state==='film'){const t=A.currentTime,still=A.paused&&!A.dataset.off;fetchFilm();A.currentTime=t;if(!still)start()}else if(turned)A.dataset.k='';if(state==='end')paint(T.len)},120)}).observe(D);
A.muted=!SOUND;measure();mode('idle');play.hidden=!quiet;document.fonts?.ready.then(()=>{measure();if(state==='end')paint(T.len)});requestAnimationFrame(tick);
// for the checks: hold the film at a moment, with no video behind it
window.film={T,SAY,A,play:film,see:p=>{seenPart=p;look()},get state(){return state},set:t=>{state='held';A.pause();D.dataset.mode=t<T.len?'film':'end';play.hidden=true;hold.hidden=t>=T.len;hold.innerHTML=HOLD;measure();paint(Math.min(t,T.len))}};
}
