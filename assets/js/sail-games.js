/* Small games for the islands of Set Sail. Plain DOM and one 2D canvas, no libraries; fetched the first time a game is opened.
   SailGames.open(kind, ctx, panel, onWin, onClose) fills `panel` with one game; SailGames.close() stops its timers and listeners.
   ctx = {name, text}. Kinds: mines (a mine-sweeping puzzle; the board grows with the degree named in ctx.text), pairs,
   signal (repeat a growing sequence), order (put five steps in sequence), fog (a brick-breaking game), grow (a snake-style game). */
(function(){
const h=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(tag==='button')e.type='button';return e;};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const META={
 mines:['Chart the shoals','Open every square of clear water. A number counts the rocks touching it; right-click or long-press marks a rock, and pressing a number whose rocks are all marked opens the rest around it.'],
 pairs:['Find the pairs','Turn two cards at a time. Find all six pairs.'],
 signal:['Repeat the signal','Watch the lamps, then press them in the same order. One step longer each round.'],
 order:['Run the study','Press the five steps of a study in the order they happen.'],
 fog:['Clear the fog','Bounce the light off your paddle to break every bank of fog. Move the pointer, drag, or use ← →; press to send the light up. Three lights.'],
 grow:['Grow the coral','Steer the growing branch to ten polyps without hitting the edge or itself. Arrow keys, a swipe, or the pad.']
};
const GAMES={
 mines(body,ctx,win,say){const t=ctx.text||'',lv=/ph\.?\s?d/i.test(t)?2:/\bm\.?\s?(phil|sc|s|eng|a)\b|master/i.test(t)?1:0,N=[6,7,8][lv],R=[5,8,10][lv],cells=[];   /* a bigger chart for a higher degree */
  let rocks=null,open=0,over=false,done=false,marking=false,lp=0,held=false;
  body.style.gridTemplateColumns='repeat('+N+',34px)';
  const nb=i=>{const r=i/N|0,c=i%N,o=[];for(let y=r-1;y<=r+1;y++)for(let x=c-1;x<=c+1;x++)if(y>=0&&x>=0&&y<N&&x<N&&(y!==r||x!==c))o.push(y*N+x);return o;};
  const lay=first=>{const keep=nb(first).concat(first);rocks=new Set(shuffle(cells.map((b,i)=>i).filter(i=>!keep.includes(i))).slice(0,R));body.dataset.rocks=[...rocks].join(',');};   /* the first square and its neighbours are always clear */
  const show=i=>{const b=cells[i];if(b.classList.contains('open'))return;b.className='sg-cell open';open++;const n=nb(i).filter(j=>rocks.has(j)).length;if(n){b.textContent=n;b.dataset.n=n;}else nb(i).forEach(show);};
  const mark=i=>{if(!over&&!cells[i].classList.contains('open'))cells[i].classList.toggle('flag');};
  const fresh=()=>{rocks=null;open=0;over=false;delete body.dataset.rocks;cells.forEach(b=>{b.className='sg-cell';b.textContent='';delete b.dataset.n;});say('');};
  const strike=i=>{over=true;rocks.forEach(j=>{cells[j].className='sg-cell rock';});cells[i].classList.add('hit');say('You struck a rock. Press any square for a new chart.');};
  const check=()=>{if(open===N*N-R){over=done=true;rocks.forEach(j=>cells[j].classList.add('flag'));win('The channel is charted. A star for the log.');}};
  const press=i=>{const b=cells[i];if(done)return;if(over){fresh();return;}
   if(b.classList.contains('open')){const around=nb(i),n=+b.dataset.n||0;          /* a number with all its rocks marked: pressing it opens the rest around it */
    if(n&&around.filter(j=>cells[j].classList.contains('flag')).length===n){const rest=around.filter(j=>!cells[j].classList.contains('flag')&&!cells[j].classList.contains('open')),bad=rest.find(j=>rocks.has(j));
     if(bad!==undefined){strike(bad);return;}rest.forEach(show);check();}
    return;}
   if(marking){mark(i);return;}if(b.classList.contains('flag'))return;
   if(!rocks)lay(i);if(rocks.has(i)){strike(i);return;}show(i);check();};
  for(let i=0;i<N*N;i++){const b=h('button','sg-cell');b.setAttribute('aria-label','square '+(i+1));
   b.onpointerdown=e=>{held=false;clearTimeout(lp);if(e.pointerType!=='mouse')lp=setTimeout(()=>{held=true;mark(i);},450);};
   b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(lp);
   b.onclick=()=>{if(held){held=false;return;}press(i);};b.oncontextmenu=e=>{e.preventDefault();mark(i);};
   cells.push(b);body.appendChild(b);}
  const tool=h('button','sg-tool','⚑ Mark rocks');tool.setAttribute('aria-pressed','false');tool.onclick=()=>{marking=!marking;tool.setAttribute('aria-pressed',String(marking));};body.after(tool);
  return ()=>clearTimeout(lp);},
 pairs(body,ctx,win){const sym=['🤖','📈','🧠','🛰️','🚗','🗺️'],cards=shuffle(sym.concat(sym));let open=[],left=sym.length,turns=0,lock=false,timer=0;
  cards.forEach(s=>{const b=h('button','sg-cardx');b.dataset.s=s;b.setAttribute('aria-label','card');
   b.onclick=()=>{if(lock||b.classList.contains('up'))return;b.classList.add('up');b.textContent=s;open.push(b);if(open.length<2)return;turns++;const p=open[0],q=open[1];open=[];
    if(p.dataset.s===q.dataset.s){p.classList.add('ok');q.classList.add('ok');if(--left===0)win('All six pairs in '+turns+' turns. A star for the log.');}
    else{lock=true;timer=setTimeout(()=>{p.classList.remove('up');q.classList.remove('up');p.textContent=q.textContent='';lock=false;},650);}};
   body.appendChild(b);});
  return ()=>clearTimeout(timer);},
 signal(body,ctx,win,say){const ROUNDS=5,seq=[],timers=[];let pos=0,listening=false;const later=(f,ms)=>timers.push(setTimeout(f,ms));
  const lamps=[0,1,2,3].map(i=>{const b=h('button','sg-lamp');b.setAttribute('aria-label','lamp '+(i+1));body.appendChild(b);return b;});
  const flash=(i,ms)=>{lamps[i].classList.add('on');later(()=>lamps[i].classList.remove('on'),ms);};
  const show=()=>{listening=false;body.dataset.seq=seq.join('');say('Round '+(seq.length-1)+' of '+ROUNDS+': watch.');seq.forEach((i,k)=>later(()=>flash(i,380),500+k*560));later(()=>{listening=true;pos=0;say('Your turn.');},500+seq.length*560);};
  const next=()=>{seq.push(Math.random()*4|0);show();};
  lamps.forEach((b,i)=>{b.onclick=()=>{if(!listening)return;flash(i,200);
   if(i!==seq[pos]){listening=false;say('Not quite. Watch again.');later(show,900);return;}
   if(++pos===seq.length){listening=false;if(seq.length===ROUNDS+1)win('All '+ROUNDS+' rounds. A star for the log.');else later(next,700);}};});
  seq.push(Math.random()*4|0);next();
  return ()=>timers.forEach(clearTimeout);},
 order(body,ctx,win,say){const steps=['Ask a question','Form a hypothesis','Run the experiment','Weigh the evidence','Write it up'];let at=0;
  const reset=()=>{at=0;[].forEach.call(body.children,b=>{b.classList.remove('ok');b.firstChild.textContent='';});};
  shuffle(steps.map((s,i)=>[s,i])).forEach(([s,i])=>{const b=h('button','sg-step');b.append(h('i'),document.createTextNode(s));b.dataset.i=i;
   b.onclick=()=>{if(b.classList.contains('ok')||at===steps.length)return;if(i!==at){say('That step comes later. Start again.');reset();return;}
    b.classList.add('ok');b.firstChild.textContent=String(++at);say('');if(at===steps.length)win('That is a study. A star for the log.');};
   body.appendChild(b);});},
 fog(body,ctx,win,say){const W=340,H=250,COLS=7,ROWS=4,GAP=4,BW=(W-20-GAP*(COLS-1))/COLS,BH=13,TOP=30,PW=66,PH=7,PY=H-16,R=5,SP=215,FOG=['#6f97bd','#86a9c9','#9dbbd5','#b4cde1'];
  const cv=h('canvas','sg-cv'),g=cv.getContext('2d'),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=W*dpr;cv.height=H*dpr;g.scale(dpr,dpr);body.appendChild(cv);
  let bricks,px=W/2,bx,by,vx=0,vy=0,lives,stuck=true,over=false,raf=0,last=0,L=0,Rt=0;
  const lim=x=>Math.max(PW/2,Math.min(W-PW/2,x)),rr=(x,y,w,hh,r)=>{g.beginPath();if(g.roundRect)g.roundRect(x,y,w,hh,r);else g.rect(x,y,w,hh);g.fill();};
  const setup=()=>{bricks=[];for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)bricks.push({x:10+c*(BW+GAP),y:TOP+r*(BH+GAP),r});lives=3;stuck=true;};
  const launch=()=>{if(over||!stuck)return;stuck=false;const a=Math.random()*.9-.45;vx=SP*Math.sin(a);vy=-SP*Math.cos(a);say('');};
  const draw=()=>{const ink=getComputedStyle(cv).color;g.clearRect(0,0,W,H);
   bricks.forEach(b=>{g.fillStyle=FOG[b.r];rr(b.x,b.y,BW,BH,4);});
   g.fillStyle=ink;rr(px-PW/2,PY,PW,PH,3.5);for(let i=0;i<lives;i++){g.beginPath();g.arc(13+i*12,14,3.5,0,6.283);g.fill();}                       /* the paddle, and the lights left */
   g.fillStyle='#8a8580';g.font='500 12px system-ui,sans-serif';g.textAlign='right';g.fillText((ROWS*COLS-bricks.length)+' / '+ROWS*COLS,W-8,18);
   g.fillStyle='rgba(224,165,49,.28)';g.beginPath();g.arc(bx,by,R+3.5,0,6.283);g.fill();g.fillStyle='#e0a531';g.beginPath();g.arc(bx,by,R,0,6.283);g.fill();};   /* the light */
  const step=dt=>{px=lim(px+(Rt-L)*320*dt);if(stuck){bx=px;by=PY-R-1;return;}
   const n=Math.max(1,Math.ceil(SP*dt/3)),q=dt/n;                                   /* short steps, so the light never jumps through a brick */
   for(let k=0;k<n;k++){bx+=vx*q;by+=vy*q;
    if(bx<R){bx=R;vx=Math.abs(vx);}else if(bx>W-R){bx=W-R;vx=-Math.abs(vx);}if(by<R){by=R;vy=Math.abs(vy);}
    if(vy>0&&by+R>=PY&&by+R<=PY+PH+5&&bx>px-PW/2-R&&bx<px+PW/2+R){const a=Math.max(-1,Math.min(1,(bx-px)/(PW/2)))*1.05;vx=SP*Math.sin(a);vy=-SP*Math.cos(a);by=PY-R;}   /* where it lands on the paddle sets the angle */
    for(let i=0;i<bricks.length;i++){const b=bricks[i];if(bx+R>b.x&&bx-R<b.x+BW&&by+R>b.y&&by-R<b.y+BH){
     if(Math.min(bx+R-b.x,b.x+BW-bx+R)<Math.min(by+R-b.y,b.y+BH-by+R))vx=-vx;else vy=-vy;bricks.splice(i,1);body.dataset.left=bricks.length;break;}}
    if(!bricks.length){over=true;win('The fog has lifted. A star for the log.');return;}
    if(by>H+R*2){if(--lives>0){stuck=true;say(lives+(lives>1?' lights':' light')+' left. Press to send one up.');}else{setup();say('The light went out. Press to light it again.');}return;}}};
  const tick=now=>{const dt=Math.min(.034,(now-last)/1000||0);last=now;if(!over)step(dt);draw();if(!over)raf=requestAnimationFrame(tick);};
  const at=e=>{const r=cv.getBoundingClientRect();px=lim((e.clientX-r.left)/r.width*W);};
  cv.onpointermove=at;cv.onpointerdown=e=>{at(e);launch();};
  const KEYS={arrowleft:'l',a:'l',arrowright:'r',d:'r'};
  const kd=e=>{const k=e.key.toLowerCase();if(KEYS[k]){e.preventDefault();if(KEYS[k]==='l')L=1;else Rt=1;launch();}else if(k===' '||k==='arrowup'||k==='w'){e.preventDefault();launch();}};
  const ku=e=>{const k=KEYS[e.key.toLowerCase()];if(k==='l')L=0;else if(k==='r')Rt=0;};
  addEventListener('keydown',kd);addEventListener('keyup',ku);
  setup();bx=px;by=PY-R-1;say('Press to send the light up.');last=performance.now();raf=requestAnimationFrame(tick);
  return ()=>{over=true;cancelAnimationFrame(raf);removeEventListener('keydown',kd);removeEventListener('keyup',ku);};},
 grow(body,ctx,win,say){const W=17,H=12,C=20,GOAL=10,cv=h('canvas','sg-cv'),g=cv.getContext('2d'),pad=h('div','sg-pad');cv.width=W*C;cv.height=H*C;body.append(cv,pad);
  let snake,dir,next,food,score,timer=0,running=false,over=false;
  const hit=(x,y)=>snake.some(s=>s[0]===x&&s[1]===y);
  const place=()=>{do{food=[Math.random()*W|0,Math.random()*H|0];}while(hit(food[0],food[1]));};
  const draw=()=>{g.clearRect(0,0,cv.width,cv.height);g.lineCap=g.lineJoin='round';
   g.strokeStyle='#e8998a';g.lineWidth=C*.62;g.beginPath();snake.forEach((s,i)=>{const x=s[0]*C+C/2,y=s[1]*C+C/2;if(i)g.lineTo(x,y);else g.moveTo(x,y);});g.stroke();           /* the branch */
   g.fillStyle='#c9604f';g.beginPath();g.arc(snake[0][0]*C+C/2,snake[0][1]*C+C/2,C*.42,0,6.283);g.fill();                                                                  /* its growing tip */
   if(!over){g.fillStyle='#e0a531';g.beginPath();g.arc(food[0]*C+C/2,food[1]*C+C/2,C*.3,0,6.283);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(food[0]*C+C/2,food[1]*C+C/2,C*.11,0,6.283);g.fill();}   /* a polyp */
   g.fillStyle='#8a8580';g.font='500 13px system-ui,sans-serif';g.textAlign='right';g.fillText(score+' / '+GOAL,cv.width-8,17);};
  const init=()=>{snake=[[4,6],[3,6],[2,6]];dir=next=[1,0];score=0;place();draw();};
  const step=()=>{dir=next;const x=snake[0][0]+dir[0],y=snake[0][1]+dir[1];
   if(x<0||y<0||x>=W||y>=H||hit(x,y)){clearInterval(timer);running=false;say('The branch broke at '+score+'. Press a direction to grow a new one.');init();return;}
   snake.unshift([x,y]);if(x===food[0]&&y===food[1]){if(++score===GOAL){clearInterval(timer);running=false;over=true;draw();win('Ten polyps. A star for the log.');return;}place();}else snake.pop();draw();};
  const turn=(x,y)=>{if(over||(x===-dir[0]&&y===-dir[1]))return;next=[x,y];if(!running){running=true;say('');timer=setInterval(step,135);}};
  const KEYS={arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1],arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0]};
  const key=e=>{const k=KEYS[e.key.toLowerCase()];if(k){e.preventDefault();turn(k[0],k[1]);}};addEventListener('keydown',key);
  let sx=0,sy=0;cv.onpointerdown=e=>{sx=e.clientX;sy=e.clientY;};cv.onpointerup=e=>{const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)+Math.abs(dy)<16)return;if(Math.abs(dx)>Math.abs(dy))turn(Math.sign(dx),0);else turn(0,Math.sign(dy));};
  [['←',-1,0,'left'],['↑',0,-1,'up'],['↓',0,1,'down'],['→',1,0,'right']].forEach(a=>{const b=h('button',null,a[0]);b.setAttribute('aria-label',a[3]);b.onpointerdown=e=>{e.preventDefault();turn(a[1],a[2]);};pad.appendChild(b);});
  init();say('Press a direction to start.');
  return ()=>{clearInterval(timer);removeEventListener('keydown',key);};}
};
let stopCur=null;
window.SailGames={
 open(kind,ctx,el,onWin,onClose){this.close();if(!GAMES[kind])kind='pairs';el.textContent='';el.className='sea-game';
  const top=h('div','sg-top'),x=h('button','sg-x','×'),note=h('p','sg-note',META[kind][1]),body=h('div','sg-body sg-'+kind),msg=h('p','sg-msg');
  x.setAttribute('aria-label','Close the game');x.onclick=onClose;msg.setAttribute('aria-live','polite');top.append(h('b',null,META[kind][0]),x);el.append(top,note,body,msg);
  let won=false;stopCur=GAMES[kind](body,ctx,t=>{if(won)return;won=true;msg.textContent=t;el.classList.add('won');onWin();},t=>{if(!won)msg.textContent=t;})||null;
  el.hidden=false;x.focus({preventScroll:true});},
 close(){if(stopCur){try{stopCur();}catch(e){}stopCur=null;}}
};
})();
