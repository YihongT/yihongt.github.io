/* Behaviour for the homepage and the publications page. Everything readable is already in the HTML; this adds
   the theme switch, the sidebar marker, the news toggle, the figure / QR overlay, copy buttons, pointer effects,
   fresh star counts; the sailing game's loader comes first, on its own. */
/* ---------- the sailing game. It stands apart from the rest of this file, so nothing here can keep it from loading.
   The 3D library and the game's code are fetched when the visitor is within a few screens of it; if that fails, the box says why. ---------- */
(function(){
const sail=document.getElementById('sail'),box=document.getElementById('sea'),wait=document.getElementById('seaWait'),cfg=window.SAIL;
if(!sail||!box||!wait||!cfg)return;
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no();};document.head.appendChild(s);});
const say=(text,again)=>{wait.textContent='';const p=document.createElement('p');p.textContent=text;wait.appendChild(p);
 if(again){const b=document.createElement('button');b.type='button';b.className='chip';b.textContent='Try again';b.addEventListener('click',go);wait.appendChild(b);}};
cfg.fail=text=>{box.dataset.fail='1';say(text);};                                  /* the game calls this when it cannot draw at all */
function go(){say('Loading the sea…');let seen='';const note=e=>{seen=seen||(e&&e.message)||'';};addEventListener('error',note);
 (window.THREE?Promise.resolve():load(cfg.three)).then(()=>load(cfg.script)).then(()=>{removeEventListener('error',note);
  if(box.classList.contains('loading')&&!box.dataset.fail)say('The sea could not start on this device.'+(seen?' ('+seen+')':''));},   /* the code arrived but stopped before it was ready */
  ()=>{removeEventListener('error',note);say('The sea did not load. Check the connection and try again.',true);});}
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();go();}},{rootMargin:'2400px 0px'});io.observe(sail);}
else go();
})();

(function(){
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const root=document.documentElement, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- small helpers ---------- */
let toastEl=null,toastT=0;
function toast(msg){if(toastEl)toastEl.remove();toastEl=document.createElement('div');toastEl.className='toast';toastEl.textContent=msg;document.body.appendChild(toastEl);clearTimeout(toastT);toastT=setTimeout(()=>{if(toastEl){toastEl.remove();toastEl=null;}},2200);}
function copy(text,ok,fail){try{navigator.clipboard.writeText(text).then(ok,fail);}catch(e){fail();}}
function el(html){const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild;}

/* ---------- theme: the button flips it and remembers the choice; the new theme spreads out from the button ---------- */
function toggleTheme(x,y){const next=root.dataset.theme==='dark'?'light':'dark',apply=()=>{root.dataset.theme=next;try{localStorage.setItem('theme',next);}catch(e){}};
 if(!document.startViewTransition||reduce){apply();return;}
 document.startViewTransition(apply).ready.then(()=>{const r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  root.animate({clipPath:[`circle(0px at ${x}px ${y}px)`,`circle(${r}px at ${x}px ${y}px)`]},{duration:560,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'});}).catch(()=>{});}
const themeBtn=$('#themeBtn');
if(themeBtn)themeBtn.addEventListener('click',e=>{const r=e.currentTarget.getBoundingClientRect();toggleTheme(r.left+r.width/2,r.top+r.height/2);});

/* ---------- sidebar: the pill slides to the section in view ---------- */
const nav=$('nav[data-spy]');
if(nav){const ind=nav.querySelector('.ind'),tabs=[...nav.querySelectorAll('a[href^="#"]')],ids=tabs.map(a=>a.getAttribute('href').slice(1));
 const spy=()=>{if(!tabs.length)return;let cur=ids[0];
  for(const id of ids){const s=document.getElementById(id);if(s&&s.getBoundingClientRect().top<=innerHeight*.36)cur=id;}
  if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)cur=ids[ids.length-1];
  tabs.forEach(a=>{if(a.getAttribute('href')!=='#'+cur){a.removeAttribute('aria-current');return;}
   a.setAttribute('aria-current','true');ind.style.width=a.offsetWidth+'px';ind.style.height=a.offsetHeight+'px';ind.style.transform=`translate(${a.offsetLeft}px,${a.offsetTop}px)`;
   if(nav.scrollWidth>nav.clientWidth+2)nav.scrollTo({left:Math.max(0,a.offsetLeft-(nav.clientWidth-a.offsetWidth)/2),behavior:reduce?'auto':'smooth'});});};
 let tk=false;addEventListener('scroll',()=>{if(!tk){tk=true;requestAnimationFrame(()=>{spy();tk=false;});}},{passive:true});
 addEventListener('resize',spy);addEventListener('load',spy);spy();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(spy);}

/* ---------- news: the latest few by default; the button shows all of them and folds them again ---------- */
const newsList=$('#newsList'),moreBtn=$('#moreBtn');
if(newsList&&moreBtn)moreBtn.addEventListener('click',()=>{const open=newsList.dataset.open!=='true';newsList.dataset.open=open;moreBtn.setAttribute('aria-expanded',open);
 moreBtn.querySelector('span').textContent=open?moreBtn.dataset.less:moreBtn.dataset.more;
 const sec=newsList.closest('section');if(!open&&sec.getBoundingClientRect().top<0)sec.scrollIntoView({block:'start'});});

/* ---------- one overlay for enlarged figures, QR codes and BibTeX ---------- */
let sheet=null;
function closeSheet(){if(sheet){sheet.remove();sheet=null;}}
function openSheet(node,anyClick){closeSheet();sheet=document.createElement('div');sheet.className='sheet'+(anyClick?' any':'');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.tabIndex=-1;
 sheet.appendChild(node);sheet.addEventListener('click',e=>{if(anyClick||e.target===sheet||e.target.closest('[data-close]'))closeSheet();});document.body.appendChild(sheet);sheet.focus();}
addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet();});
document.addEventListener('click',e=>{
 const c=e.target.closest('button.cover');
 if(c){const f=el('<figure><img alt="Figure from the paper"><figcaption></figcaption></figure>'),img=f.querySelector('img'),small=c.querySelector('img');
  img.src=small.currentSrc||small.src;if(c.dataset.full){const big=new Image();big.onload=()=>{img.src=big.src;};big.src=c.dataset.full;}   /* show the small copy at once, swap in the full figure when it arrives */
  const h=c.closest('.pub').querySelector('h3');f.querySelector('figcaption').textContent=h?h.textContent:'';openSheet(f,true);return;}
 const b=e.target.closest('[data-bib]');
 if(b){const src=document.getElementById(b.dataset.bib),bib=src?src.textContent.trim():'';if(!bib)return;
  copy(bib,()=>toast('BibTeX copied'),()=>{const f=el('<figure class="box"><pre></pre><p><button class="chip" type="button" data-close>Close</button></p></figure>');f.querySelector('pre').textContent=bib;openSheet(f,false);});return;}
 const q=e.target.closest('[data-qr]');
 if(q){const f=el('<figure class="box qr"><img><div class="note"></div><p class="acts"><button class="chip" type="button" data-close>Close</button></p></figure>');
  f.querySelector('img').src=q.dataset.qr;f.querySelector('img').alt=(q.dataset.qrName||'')+' QR code';
  const note=q.dataset.qrNote&&document.getElementById(q.dataset.qrNote);if(note)f.querySelector('.note').innerHTML='<p>'+note.innerHTML+'</p>';
  if(q.dataset.qrHref){const a=el('<a class="chip" target="_blank" rel="noopener"></a>');a.href=q.dataset.qrHref;a.textContent='Open '+(q.dataset.qrName||'profile');f.querySelector('.acts').prepend(a,' ');}
  openSheet(f,false);return;}
 const m=e.target.closest('[data-copy-email]');
 if(m){let addr='';try{addr=decodeURIComponent(m.getAttribute('href').replace(/^mailto:/i,''));}catch(err){}if(addr)copy(addr,()=>toast('Copied '+addr),()=>toast(addr));}   /* the mail link still opens as usual */
});

/* ---------- pointer effects: figures tilt, cards catch the light, the dot grid lights up around the pointer ---------- */
$$('.cover').forEach(c=>{
 c.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduce)return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  c.style.setProperty('--mx',(x*100).toFixed(1)+'%');c.style.setProperty('--my',(y*100).toFixed(1)+'%');c.style.transform=`translateY(-4px) rotateX(${((.5-y)*9).toFixed(2)}deg) rotateY(${((x-.5)*9).toFixed(2)}deg)`;});
 c.addEventListener('pointerleave',()=>{c.style.transform='';});});
$$('.card').forEach(c=>c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px');}));
const spot=$('#spot');
if(spot){let sx=0,sy=0,sq=false;
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;sx=e.clientX;sy=e.clientY;if(!sq){sq=true;requestAnimationFrame(()=>{spot.style.setProperty('--px',sx+'px');spot.style.setProperty('--py',sy+'px');spot.classList.add('on');sq=false;});}},{passive:true});
 document.addEventListener('pointerleave',()=>spot.classList.remove('on'));}

/* ---------- GitHub stars: the page carries the count from the daily update; ask GitHub for a fresher one and keep the old on any failure ---------- */
const fmt=n=>n>=1000?(n/1000).toFixed(1)+'k':String(n);
function rollUp(n,v){const m=String(v).match(/^([\d.]+)(.*)$/);if(!m||reduce){n.textContent=v;return;}const end=parseFloat(m[1]),dec=(m[1].split('.')[1]||'').length,t0=performance.now();
 const step=t=>{const k=Math.min(1,(t-t0)/900),e=1-Math.pow(1-k,3);n.textContent=(end*e).toFixed(dec)+m[2];if(k<1)requestAnimationFrame(step);else n.textContent=v;};requestAnimationFrame(step);}
$$('.stars[data-repo]').forEach(s=>{const n=s.querySelector('.n'),repo=s.dataset.repo,key='gh-stars:'+repo;let shown=n.textContent.trim(),seen=false;
 const set=v=>{if(v===shown)return;shown=v;if(seen)rollUp(n,v);else n.textContent=v;if(window.SAIL&&window.SAIL.stars){const nm=s.closest('.card').querySelector('.pn');if(nm)window.SAIL.stars[nm.textContent.trim()]=v;}};
 if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){io.disconnect();seen=true;rollUp(n,shown);}},{threshold:.6});io.observe(n);}else seen=true;
 try{const c=JSON.parse(sessionStorage.getItem(key)||'null');if(c&&Date.now()-c.t<6e5){set(fmt(c.v));return;}}catch(e){}
 fetch('https://api.github.com/repos/'+repo).then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(typeof d.stargazers_count==='number'){set(fmt(d.stargazers_count));try{sessionStorage.setItem(key,JSON.stringify({v:d.stargazers_count,t:Date.now()}));}catch(e){}}}).catch(()=>{});});

/* ---------- visitor count: the counting widget sits off screen; show its two lines of text in the footer, in the page's own type ---------- */
const vsrc=$('.visitors-src'),visits=$('#visits');
if(vsrc&&visits){const tidy=t=>(t||'').replace(/\s+/g,' ').trim();
 const read=()=>{const n=vsrc.querySelector('.mapmyvisitors-visitors'),d=vsrc.querySelector('.mapmyvisitors-date'),count=tidy(n&&n.textContent);if(!/\d/.test(count))return;
  const range=tidy(d&&d.textContent).replace(/\./g,'').replace(/\b0?(\d{1,2})(st|nd|rd|th)\b/g,'$1').replace(/\s+-\s+/,' – ');   /* "Nov. 08th - Dec. 08th" -> "Nov 8 – Dec 8" */
  visits.textContent=count.replace(/Pageviews?/,m=>m.toLowerCase())+(range?' · '+range:'');visits.hidden=false;};
 new MutationObserver(read).observe(vsrc,{childList:true,subtree:true,characterData:true});read();}

})();
