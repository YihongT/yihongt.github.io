/* Small games for the islands of Set Sail. Plain DOM and one 2D canvas, no libraries; fetched the first time a game is opened.
   SailGames.open(kind, ctx, panel, onWin, onClose) fills `panel` with one game; SailGames.close() stops its timers and listeners.
   ctx = {name, logo, quiz}. Kinds: slide (tile puzzle of the island's logo), pairs, signal (repeat a growing sequence),
   order (put five steps in sequence), quiz (which venue?), grow (a snake-style game: steer a growing coral branch). */
(function(){
const h=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(tag==='button')e.type='button';return e;};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const META={
 slide:['Rebuild the crest','Press a tile next to the gap to slide it over. Put all eight back in order.'],
 pairs:['Find the pairs','Turn two cards at a time. Find all six pairs.'],
 signal:['Repeat the signal','Watch the lamps, then press them in the same order. One step longer each round.'],
 order:['Run the study','Press the five steps of a study in the order they happen.'],
 quiz:['Which venue?','Five papers. Pick where each one appeared; four right wins.'],
 grow:['Grow the coral','Steer the growing branch to ten polyps without hitting the edge or itself. Arrow keys, a swipe, or the pad.']
};
const GAMES={
 slide(body,ctx,win){const N=3,tiles=[0,1,2,3,4,5,6,7,8];let blank=8,moves=0,done=false,prev=-1,art='';
  const nb=i=>{const r=i/N|0,c=i%N,o=[];if(r>0)o.push(i-N);if(r<N-1)o.push(i+N);if(c>0)o.push(i-1);if(c<N-1)o.push(i+1);return o;};
  const slideTo=j=>{tiles[blank]=tiles[j];tiles[j]=8;prev=blank;blank=j;};
  for(let k=0;k<80||tiles.every((v,i)=>v===i);k++){const o=nb(blank).filter(i=>i!==prev);slideTo(o[Math.random()*o.length|0]);}   /* shuffled by legal moves, so it can always be solved */
  const draw=()=>{body.textContent='';tiles.forEach((v,i)=>{const gap=v===8&&!done,b=h('button','sg-tile'+(gap?' gap':''));b.dataset.v=v;b.setAttribute('aria-label',gap?'gap':'tile '+(v+1));
   if(!gap){if(art){b.style.backgroundImage='url("'+art+'")';b.style.backgroundPosition=(v%N)*50+'% '+(v/N|0)*50+'%';}if(!done||!art)b.appendChild(h('i',null,String(v+1)));}
   b.onclick=()=>{if(done||!nb(i).includes(blank))return;slideTo(i);moves++;if(tiles.every((x,k)=>x===k)){done=true;draw();win('Rebuilt in '+moves+' moves. A star for the log.');}else draw();};
   body.appendChild(b);});};
  draw();
  if(ctx.logo){const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas'),x=c.getContext('2d'),k=Math.min(212/im.width,212/im.height),w=im.width*k,hh=im.height*k;   /* the crest, whole and undistorted, on a square white card */
    c.width=c.height=252;x.fillStyle='#fff';x.fillRect(0,0,252,252);x.drawImage(im,126-w/2,126-hh/2,w,hh);art=c.toDataURL();}catch(e){art=ctx.logo;}draw();};im.src=ctx.logo;}},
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
 quiz(body,ctx,win,say){const short=v=>{const m=v.match(/\(([^()]+)\)(?!.*\()/);return m?m[1]:/Research Part C/.test(v)?'TR-C':v.split(/[\s:,]+/).slice(0,2).join(' ');};
  const all=(ctx.quiz||[]).map(q=>({t:q.t,v:short(q.v)})),venues=all.map(q=>q.v).filter((v,i,a)=>a.indexOf(v)===i);
  if(all.length<5||venues.length<4)return GAMES.pairs(body,ctx,win,say);
  const qs=shuffle(all.slice()).slice(0,5);let n=0,right=0,timer=0;
  const ask=()=>{body.textContent='';
   if(n===qs.length){if(right>=qs.length-1){win(right+' of '+qs.length+'. A star for the log.');return;}
    say(right+' of '+qs.length+'. Four are needed.');const b=h('button','chip','Try again');b.onclick=()=>{n=right=0;shuffle(qs);say('');ask();};body.appendChild(b);return;}
   const q=qs[n],row=h('div','sg-opts');body.appendChild(h('p','sg-q',q.t));
   shuffle([q.v].concat(shuffle(venues.filter(v=>v!==q.v)).slice(0,3))).forEach(v=>{const b=h('button','sg-opt',v);if(v===q.v)b.dataset.ok=1;
    b.onclick=()=>{if(row.dataset.done)return;row.dataset.done=1;const ok=v===q.v;b.classList.add(ok?'ok':'no');if(ok)right++;else row.querySelector('[data-ok]').classList.add('ok');
     say((n+1)+' of '+qs.length);timer=setTimeout(()=>{n++;ask();},ok?550:1300);};row.appendChild(b);});
   body.appendChild(row);};
  ask();return ()=>clearTimeout(timer);},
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
