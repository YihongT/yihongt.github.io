/* Voyage: a small sailing game for the foot of the homepage.
   Needs three.js r128 (global THREE), the markup inside #sea, and window.SAIL written by index.html:
   {stars, pubsUrl, places: [{name, full, kind, logo, text, date}], games: url, hi: {x, wechat, wechatNote}, gltf: url of the glTF loader, cat: url of the cat model}.
   It is loaded by site.js when the visitor scrolls near it; #sea carries the class 'loading' until this file has run to its end.
   The goal: light the beacon on every island, in any order; the arrow at the top points to the nearest one still dark.
   Each island also has a small game (sail-games.js, fetched the first time one is opened) that wins a star.
   The sea is a sum of trochoidal (Gerstner) waves that travel downwind at deep-water speeds; foam appears where the surface folds.
   The sails trim to the apparent wind: sheeted in close-hauled, eased on a reach, goose-winged on a run. There is also an engine.
   The page theme decides the hour: light theme is late afternoon on a calm sea, dark theme is a moonlit night with a heavier swell. */
(function(){
const box=document.getElementById('sea'); if(!box) return;
const sec=box.closest('section'), T=window.THREE, canvas=box.querySelector('canvas'), CFG=window.SAIL||{};
const $=id=>document.getElementById(id), root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, coarse=matchMedia('(pointer: coarse)').matches;
let renderer; try{ if(!T) throw 0; renderer=new T.WebGLRenderer({canvas,antialias:!coarse,powerPreference:'high-performance'}); }catch(e){ if(CFG.fail)CFG.fail('This browser has WebGL turned off, so the sea cannot be drawn here.'); else sec.hidden=true; return; }
let PR=Math.min(coarse?1.5:1.75,window.devicePixelRatio||1); renderer.setPixelRatio(PR);      /* lowered on the fly if frames run slow */

const scene=new T.Scene(), cam=new T.PerspectiveCamera(50,2,.5,3000);
const hemi=new T.HemisphereLight(0xffffff,0xffffff,.55), sunL=new T.DirectionalLight(0xffffff,.95); scene.add(hemi,sunL);
scene.fog=new T.Fog(0xffffff,160,760);
const DAY={fog:new T.Color(1,.86,.72),sun:new T.Color(1,.86,.68),sky:new T.Color(.78,.86,1),gnd:new T.Color(.86,.74,.6),dir:new T.Vector3(.8,.17,-.58).normalize(),sunI:.95,hemI:.6,sea:.42};
const NIGHT={fog:new T.Color(.10,.16,.27),sun:new T.Color(.66,.76,1),sky:new T.Color(.24,.34,.56),gnd:new T.Color(.04,.06,.1),dir:new T.Vector3(.78,.27,-.56).normalize(),sunI:.5,hemI:.5,sea:1};

/* ---------- the sea state ----------
   Each wave: length (m), height amplitude (m), bearing off the downwind direction (rad). Speed follows the deep-water rule w = sqrt(g k),
   so long swells overtake short chop. CH is how far the water moves sideways as a wave passes: it is what makes crests sharp and troughs wide. */
const WIND=3.45, G=9.8, CH=1.2;
const WAVES=[[95,1.55,-.18],[61,.98,.34],[39,.56,-.52],[26,.36,.12],[17.5,.23,.71],[12,.145,-.33],[8,.09,.48],[5.5,.055,-.82]].map(([L,A,off],i)=>{
 const k=2*Math.PI/L,a=WIND+Math.PI+off;return {L,A,k,dx:Math.sin(a),dz:Math.cos(a),w:Math.sqrt(G*k)*.9,ph:i*1.7};});
const WB=WAVES.filter(w=>w.L>=12);                                     /* the boat only feels the longer waves */
const S={x:0,z:-40,h:1.86,v:0,steer:0,gas:0,t:0,active:false,near:null,tgt:null,docked:null,got:0,irons:0,wi:0,wn:0,wt:0,night:0,sea:.42,stage:0,time:0,hold:0,done:false,doneAt:0,final:false,pitch:0,roll:0,
 side:1,boom:.8,jib:.7,cam:-1,jcam:-1,flut:0,camSide:0};
/* height of the water at a world point: undo the sideways shift first, then read the height */
function wave(x,z,t){let px=x,pz=z;
 for(let it=0;it<2;it++){let ox=0,oz=0;for(let i=0;i<WB.length;i++){const w=WB[i],c=Math.cos((w.dx*px+w.dz*pz)*w.k-t*w.w+w.ph)*w.A*CH*S.sea;ox+=w.dx*c;oz+=w.dz*c;}px=x-ox;pz=z-oz;}
 let h=0;for(let i=0;i<WB.length;i++){const w=WB[i];h+=w.A*Math.sin((w.dx*px+w.dz*pz)*w.k-t*w.w+w.ph);}return h*S.sea;}
const g5=n=>n.toFixed(5);
const TH=w=>`float th=dot(vec2(${g5(w.dx)},${g5(w.dz)}),p)*${g5(w.k)}-uTime*${g5(w.w)}+${g5(w.ph)};`;
/* a wave is only drawn into the mesh where the mesh is fine enough to carry it smoothly (about six points per wavelength); further out it lives on in the shading */
const F0=coarse?1.3:1.8, F1=coarse?2.8:3.8;
const WV=WAVES.map(w=>`{${TH(w)}float f=${g5(w.A)}*(1.0-smoothstep(${g5(w.L*F0)},${g5(w.L*F1)},dist));d+=f*vec3(${g5(CH*w.dx)}*cos(th),sin(th),${g5(CH*w.dz)}*cos(th));}`).join('\n');
const WF=WAVES.map(w=>`{${TH(w)}float f=1.0-smoothstep(${g5(w.L*22)},${g5(w.L*80)},dist);float s=sin(th),c=cos(th),ka=${g5(w.k*w.A)}*f;h+=${g5(w.A)}*s;sl+=ka*c*vec2(${g5(w.dx)},${g5(w.dz)});float q=${g5(CH)}*ka*s;sy+=q;jx+=q*${g5(w.dx*w.dx)};jz+=q*${g5(w.dz*w.dz)};jc+=q*${g5(w.dx*w.dz)};}`).join('\n');

/* a tileable texture baked once: RG = slope of fine ripples, B = their height (also the cloud cover), A = a lacy foam pattern */
const noiseTex=(function(){const N=256,d=new Uint8Array(N*N*4);let s=20261;const r=()=>{s=(s*16807)%2147483647;return s/2147483647;};
 const lat=P=>{const g=new Float32Array(P*P);for(let i=0;i<g.length;i++)g[i]=r();return(x,y)=>{const fx=x/N*P,fy=y/N*P,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty),x0=ix%P,x1=(ix+1)%P,y0=(iy%P)*P,y1=((iy+1)%P)*P;
  const a=g[y0+x0],b=g[y0+x1],c=g[y1+x0],e=g[y1+x1];return a+(b-a)*sx+(c-a)*sy+(a-b-c+e)*sx*sy;};};
 const hs=[4,8,16,32,64].map(lat),fs=[6,12,24,48].map(lat),H=new Float32Array(N*N),F=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let h=0,f=0,a=.5;for(const l of hs){const v=l(x,y);h+=a*(.55*v+.45*(1-Math.abs(2*v-1)));a*=.52;}a=.5;for(const l of fs){f+=a*(1-Math.abs(2*l(x,y)-1));a*=.5;}H[y*N+x]=h;F[y*N+x]=f;}
 const gx=new Float32Array(N*N),gy=new Float32Array(N*N);let mx=1e-6;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;gx[i]=H[y*N+(x+1)%N]-H[y*N+(x+N-1)%N];gy[i]=H[((y+1)%N)*N+x]-H[((y+N-1)%N)*N+x];mx=Math.max(mx,Math.abs(gx[i]),Math.abs(gy[i]));}
 for(let i=0;i<N*N;i++){d[i*4]=128+127*gx[i]/mx;d[i*4+1]=128+127*gy[i]/mx;d[i*4+2]=255*Math.min(1,H[i]);d[i*4+3]=255*Math.max(0,Math.min(1,(F[i]/.9375-.45)*2.6));}
 const tx=new T.DataTexture(d,N,N,T.RGBAFormat);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.generateMipmaps=true;
 tx.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());tx.needsUpdate=true;return tx;})();
const U={uTime:{value:0},uSun:{value:DAY.dir.clone()},uNight:{value:0},uSea:{value:.42},uNoise:{value:noiseTex}};
const SKY=`
uniform vec3 uSun; uniform float uNight; uniform float uTime; uniform float uSea; uniform sampler2D uNoise;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 skyCol(vec3 d){
  float h=clamp(d.y,0.0,1.0), sd=max(dot(d,uSun),0.0);
  vec3 day=mix(vec3(1.0,0.86,0.72),vec3(0.30,0.52,0.86),pow(h,0.55));
  day+=vec3(1.0,0.55,0.25)*(pow(sd,6.0)*0.32+pow(sd,60.0)*0.5);
  vec3 night=mix(vec3(0.10,0.16,0.27),vec3(0.015,0.025,0.06),pow(h,0.5));
  night+=vec3(0.55,0.66,0.92)*(pow(sd,8.0)*0.2+pow(sd,70.0)*0.4);
  return mix(day,night,uNight);
}`;
const dome=new T.Mesh(new T.SphereGeometry(2400,48,24),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,fog:false,
 vertexShader:`varying vec3 vDir; void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:SKY+`
varying vec3 vDir;
void main(){
  vec3 d=normalize(vDir); vec3 c=skyCol(d); float sd=max(dot(d,uSun),0.0);
  float disc=smoothstep(mix(0.9990,0.9972,uNight),mix(0.9996,0.9981,uNight),sd);
  c=mix(c,mix(vec3(1.0,0.94,0.80),vec3(0.97,0.98,1.0),uNight),disc);
  if(uNight>0.01&&d.y>0.0){
    vec2 uv=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.0,1.0)));
    float band=exp(-pow(dot(d,normalize(vec3(0.45,0.55,-0.70))),2.0)*9.0);          /* the Milky Way */
    float s=0.0;
    for(int i=0;i<4;i++){
      float sc=i==0?46.0:(i==1?95.0:(i==2?170.0:21.0)); vec2 g=uv*sc; vec2 id=floor(g); vec2 q=fract(g)-0.5; float r=hash(id+float(i)*19.7);
      if(r>(i==3?0.90:mix(0.955,0.90,band)-float(i)*0.012)){
        vec2 o=(vec2(hash(id+3.1),hash(id+7.3))-0.5)*0.55; float tw=0.65+0.35*sin(uTime*(1.2+r*4.0)+r*60.0); float dd=length(q-o);
        s+=i==3?((1.0-smoothstep(0.0,0.05,dd))*1.6+(1.0-smoothstep(0.0,0.22,dd))*0.22)*tw:(1.0-smoothstep(0.0,i==0?0.10:0.14,dd))*(0.35+0.65*hash(id+11.9))*tw*(i==0?1.15:0.85);
      }
    }
    float up=smoothstep(0.0,0.16,d.y);
    c+=vec3(0.86,0.9,1.0)*s*up*uNight*(1.0-disc);
    c+=vec3(0.30,0.36,0.6)*band*0.15*up*uNight;
    float a=atan(d.z,d.x), curt=sin(a*4.0+uTime*0.12)+0.6*sin(a*9.0-uTime*0.09)+0.3*sin(a*23.0+uTime*0.3);   /* a faint aurora, low in the sky */
    float au=smoothstep(0.03,0.22,d.y)*(1.0-smoothstep(0.2,0.62,d.y))*smoothstep(-0.9,1.5,curt)*smoothstep(-0.5,0.7,dot(normalize(d.xz),vec2(-0.75,-0.66)));
    au*=0.6+0.4*sin(a*58.0+d.y*9.0+uTime*0.35);
    c+=mix(vec3(0.10,0.85,0.55),vec3(0.45,0.30,0.9),smoothstep(0.22,0.58,d.y))*au*0.15*uNight;
  }
  if(d.y>-0.02){                                                                      /* clouds, read from the baked texture at three scales: thin edges catch the light, thick cores stay dark */
    vec2 uv=d.xz/(d.y+0.18)*1.1+vec2(uTime*0.006,uTime*0.003);
    float dens=texture2D(uNoise,uv*0.29).b*0.66+texture2D(uNoise,vec2(uv.y,-uv.x)*0.17+0.31).b*0.66+texture2D(uNoise,uv*0.83+0.6).b*0.3-0.38, cov=mix(0.50,0.42,uNight);
    float cl=smoothstep(cov,cov+0.2,dens)*(1.0-0.8*pow(sd,40.0)), thick=smoothstep(cov,cov+0.36,dens), glow=pow(sd,mix(5.0,6.0,uNight));
    vec3 dayC=mix(vec3(1.0,0.82,0.66),vec3(0.52,0.46,0.55),thick)+vec3(1.0,0.6,0.3)*glow*(1.0-thick)*0.8;
    vec3 nightC=mix(vec3(0.22,0.28,0.40),vec3(0.035,0.05,0.09),thick)+vec3(0.78,0.87,1.0)*glow*(1.0-thick)*1.2;
    c=mix(c,mix(dayC,nightC,uNight),cl*smoothstep(-0.02,0.14,d.y)*0.95);
  }
  gl_FragColor=vec4(c,1.0);
}`})); scene.add(dome);
/* the sea is a disc of rings around the camera: fine near the boat, coarse at the horizon */
function polarGrid(rings,segs,r0,grow){const pos=[],idx=[];for(let i=0;i<=rings;i++){const r=i===0?0:r0*Math.pow(grow,i-1);for(let j=0;j<=segs;j++){const a=j/segs*Math.PI*2;pos.push(Math.cos(a)*r,0,Math.sin(a)*r);}}
 for(let i=0;i<rings;i++)for(let j=0;j<segs;j++){const a=i*(segs+1)+j,b=a+segs+1;idx.push(a,b,a+1,a+1,b,b+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);return g;}
const water=new T.Mesh(polarGrid(coarse?118:158,coarse?144:208,.8,coarse?1.068:1.05),new T.ShaderMaterial({uniforms:U,fog:false,side:T.DoubleSide,
 vertexShader:`uniform float uTime; uniform float uSea; varying vec3 vW; varying vec2 vP;
void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vec2 p=wp.xz; vP=p; float dist=length(cameraPosition.xz-p); vec3 d=vec3(0.0);
${WV}
 wp.xyz+=d*uSea; vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
 fragmentShader:SKY+`
varying vec3 vW; varying vec2 vP;
void main(){
  vec2 p=vP; vec3 v=cameraPosition-vW; float dist=length(v); v/=dist; float far=smoothstep(90.0,720.0,dist);
  float h=0.0,sy=0.0,jx=0.0,jz=0.0,jc=0.0; vec2 sl=vec2(0.0);
${WF}
  h*=uSea; sl*=uSea; sy*=uSea;
  float J=(1.0-jx*uSea)*(1.0-jz*uSea)-jc*jc*uSea*uSea;                               /* below 1 where the surface is squeezed into a crest */
  vec2 d1=texture2D(uNoise,p*0.0145+uTime*vec2(0.0040,0.0075)).rg-0.5;                 /* wind ripples at three scales, drifting apart */
  vec2 d2=texture2D(uNoise,p*0.047+uTime*vec2(-0.011,0.015)+0.31).rg-0.5;
  vec2 d3=texture2D(uNoise,p*0.151+uTime*vec2(0.027,0.020)+0.67).rg-0.5;
  vec2 det=(d1*1.1+d2*0.8+d3*0.6)*mix(0.6,1.0,uSea);
  vec3 n=normalize(vec3(-sl.x-det.x,1.0-sy,-sl.y-det.y)); n=normalize(mix(n,vec3(0.0,1.0,0.0),far*0.55));
  float fres=0.02+0.98*pow(1.0-max(dot(n,v),0.0),5.0);
  vec3 r=reflect(-v,n); r.y=abs(r.y)+0.02; r=normalize(r);
  vec3 sunC=mix(vec3(1.0,0.80,0.55),vec3(0.80,0.88,1.0),uNight);
  float ndh=max(dot(n,normalize(uSun+v)),0.0);
  float spec=pow(ndh,mix(mix(520.0,260.0,uNight),90.0,far))*mix(2.6,3.6,uNight)+pow(ndh,mix(40.0,22.0,uNight))*mix(0.10,0.22,uNight);
  float crest=clamp(h/(uSea*6.0)+0.5,0.0,1.0);
  vec3 deep=mix(vec3(0.010,0.11,0.19),vec3(0.006,0.028,0.065),uNight), shal=mix(vec3(0.045,0.33,0.38),vec3(0.03,0.15,0.23),uNight);
  vec3 body=mix(deep,shal,crest*crest*0.8);
  float back=pow(max(dot(-v,normalize(vec3(uSun.x,0.0,uSun.z))),0.0),3.0);              /* light coming through the crests when you look towards it */
  body+=mix(vec3(0.05,0.40,0.34),vec3(0.03,0.26,0.30),uNight)*back*crest*crest*0.8;
  vec3 c=mix(body,skyCol(r),fres)+sunC*spec;
  float fa=texture2D(uNoise,p*0.055+det*0.25+uTime*vec2(0.003,0.005)).a, fb=texture2D(uNoise,p*0.21+vec2(0.5,0.2)-uTime*vec2(0.008,0.003)).a;
  float pat=fa*0.7+fb*0.45, white=1.0-smoothstep(0.36,0.80,J), streak=(1.0-smoothstep(0.62,1.02,J))*smoothstep(0.3,1.0,uSea);
  float foam=clamp(white*(0.25+1.2*pat)+streak*smoothstep(0.35,0.9,pat)*0.55,0.0,1.0)*(1.0-0.8*far);
  vec3 foamC=mix(vec3(0.96,0.95,0.93),vec3(0.60,0.72,0.90),uNight)*(0.72+0.5*max(dot(n,uSun),0.0));
  c=mix(c,foamC,foam*0.9);
  c=mix(c,skyCol(normalize(vec3(-v.x,0.012,-v.z))),smoothstep(160.0,760.0,dist));
  gl_FragColor=vec4(c,1.0);
}`})); water.frustumCulled=false; scene.add(water);

/* ---------- materials and small builders ---------- */
const P=(c,o)=>new T.MeshPhongMaterial(Object.assign({color:c,shininess:6,specular:0x111111},o));
const mat={white:P(0xf4f1ea),red:P(0xb23a28),coral:P(0xe8998a),gold:P(0xe6ad35,{emissive:0x7a4e00,shininess:60}),wood:P(0x6f5240),rock:P(0x8f8a82),hull:P(0x1d4f75,{shininess:50,specular:0x445566}),
 deck:P(0xe9dfcb),sail:P(0xfbf8f1,{side:T.DoubleSide,emissive:0x555555}),lamp:P(0xfff2b0,{emissive:0xffcf55}),maple:P(0xc23a26),pine:P(0x2f5b3b),ink:P(0x262626),orange:P(0xe8862e),
 glass:P(0x8fb4cf,{shininess:70,specular:0x8899aa}),roof:P(0x8c4a3a),land:P(0xffffff,{vertexColors:true})};
const add=(g,geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x||0,y||0,z||0);g.add(o);return o;};
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return new T.CanvasTexture(c);}
let seed=11; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const glowTex=canvasTex(96,96,(x)=>{const g=x.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,96,96);});
const pillarTex=canvasTex(32,128,(x)=>{const g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,128);
 const m=x.createLinearGradient(0,0,32,0);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.5,'rgba(0,0,0,0)');m.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=m;x.fillRect(0,0,32,128);});
const beamTex=canvasTex(128,32,(x)=>{const g=x.createLinearGradient(0,0,128,0);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,32);
 const m=x.createLinearGradient(0,0,0,32);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.5,'rgba(0,0,0,0)');m.addColorStop(1,'rgba(0,0,0,1)');x.globalCompositeOperation='destination-out';x.fillStyle=m;x.fillRect(0,0,128,32);});
const foamTex=canvasTex(128,128,(x)=>{for(let i=0;i<460;i++){const a=rnd()*6.283,d=Math.pow(rnd(),.6)*56,r=1+rnd()*4.5;x.fillStyle=`rgba(255,255,255,${(.12+rnd()*.36)*(1-d/62)})`;x.beginPath();x.arc(64+Math.cos(a)*d,64+Math.sin(a)*d,r,0,6.283);x.fill();}});
function glow(g,x,y,z,size,color){const sp=new T.Sprite(new T.SpriteMaterial({map:glowTex,color,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false}));sp.position.set(x,y,z);sp.scale.setScalar(size);g.add(sp);return sp;}
/* a signboard that always faces the camera: a white plate carrying the institution's logo */
const signs=[];
function sign(g,url,y){const c=document.createElement('canvas');c.width=c.height=160;const x=c.getContext('2d'),tex=new T.CanvasTexture(c);
 const plate=()=>{x.clearRect(0,0,160,160);x.fillStyle='#fff';x.beginPath();const r=30;x.moveTo(r,4);x.arcTo(156,4,156,156,r);x.arcTo(156,156,4,156,r);x.arcTo(4,156,4,4,r);x.arcTo(4,4,156,4,r);x.fill();};plate();
 if(url){const im=new Image();im.onload=()=>{plate();const k=Math.min(112/im.width,112/im.height),w=im.width*k,h=im.height*k;x.drawImage(im,80-w/2,80-h/2,w,h);tex.needsUpdate=true;};im.src=url;}
 const sp=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true}));sp.position.set(0,y,0);sp.scale.setScalar(5.5);g.add(sp);signs.push(sp);return sp;}
function lump(r,s,sy){const g=new T.SphereGeometry(r,14,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+Math.sin(x*4.6/r+s)*Math.cos(z*4.2/r+s*1.7)*.16+Math.sin(y*6.2/r+s)*.08;p.setXYZ(i,x*k,y*k*(sy||1),z*k);}g.computeVertexNormals();return g;}
const islandTop=(r,d)=>r*.36*Math.sqrt(Math.max(0,1-(d/r)*(d/r)))+.3;
const bumps=(nx,nz,s)=>Math.sin(nx*3.3+s)*Math.cos(nz*2.9+s*1.7)*.15+Math.sin(nx*7.1+nz*5.3+s*2.3)*.06+Math.sin(nz*11.3-nx*9.1+s)*.025;
/* the height of an island's ground at a point given in the island's own frame (the same shape islandGeo builds) */
function ground(d,lx,lz){let x=lx,z=lz,k=1;for(let i=0;i<3;i++){k=1+bumps(x/d.r,z/d.r,d.seed);x=lx/k;z=lz/k;}return Math.sqrt(Math.max(0,d.r*d.r-x*x-z*z))*k*.36+.3;}
function islandGeo(r,s){const g=new T.SphereGeometry(r,44,22),p=g.attributes.position,col=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=x/r,nz=z/r;
  const n=bumps(nx,nz,s), k=1+n, yy=y*k*.36+.3;
  p.setXYZ(i,x*k,yy,z*k); const hh=yy+n*5;
  if(hh<-.4) col.push(.50,.44,.34); else if(hh<1.6) col.push(.90,.82,.63); else{const m=Math.min(1,(hh-1.6)/(r*.2));col.push(.42-.1*m,.58-.08*m,.30-.06*m);}}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;}
function pine(g,x,z,r,s,height=islandTop(r,Math.hypot(x,z))){const y=height-.3;(g.userData.obs=g.userData.obs||[]).push([x,z,s]);   /* noted, so the cats walk round it */
 add(g,new T.CylinderGeometry(.18*s,.26*s,2.2*s,6),mat.wood,x,y+1.1*s,z);
 for(let i=0;i<3;i++)add(g,new T.ConeGeometry((1.7-i*.42)*s,2.5*s,9),mat.pine,x,y+(2.6+i*1.5)*s,z);}

/* Small, static landmarks. Work in metres above the hill, facing +Z.
   Batch the coloured parts once so the windows, columns and cables don't
   each cost a draw call. The glass gets its own light at dusk. */
const masonry=P(0xffffff,{vertexColors:true}),windows=P(0x638fa3,{shininess:36});
function landmark(g,d,yaw,build){
 const stone=0xeee3ca, ivory=0xfff7e6, copper=0x40847a, brick=0xb74837, slate=0x34475b;
 const parts=new Map();
 function piece(geo,color,x,y,z){
  const material=color===windows?windows:masonry;
  if(!parts.has(material))parts.set(material,{positions:[],normals:[],colors:[],indices:[]});
  const {positions,normals,colors,indices}=parts.get(material),offset=positions.length/3;
  const {position,normal}=geo.attributes,c=color===windows?null:new T.Color(color);
  for(let i=0;i<position.count;i++){
   positions.push(position.getX(i)+x,position.getY(i)+y,position.getZ(i)+z);
   normals.push(normal.getX(i),normal.getY(i),normal.getZ(i));
   if(c)colors.push(c.r,c.g,c.b);
  }
  if(geo.index)for(const i of geo.index.array)indices.push(offset+i);
  else for(let i=0;i<position.count;i++)indices.push(offset+i);
 }
 const block=(c,x,y,z,w,h,b)=>piece(new T.BoxGeometry(w,h,b),c,x,y,z);
 const drum=(c,x,y,z,r,h,n=16)=>piece(new T.CylinderGeometry(r,r,h,n),c,x,y,z);
 const cap=(c,x,y,z,r,h)=>piece(new T.SphereGeometry(r,20,7,0,Math.PI*2,0,Math.PI/2).scale(1,h/r,1),c,x,y,z);
 function rod(c,r,a,b,n=6){
  const start=new T.Vector3(...a),v=new T.Vector3(...b).sub(start),mid=start.addScaledVector(v,.5);
  const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());
  piece(new T.CylinderGeometry(r,r,v.length(),n).applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)),c,mid.x,mid.y,mid.z);
 }
 function gable(c,w,y,h,depth){
  const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);
  piece(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),c,0,y,-depth/2);
 }
 function columns(count,width,z,base,h,r){
  for(let i=0;i<count;i++)drum(ivory,width*(i/(count-1)-.5),base+h/2,z,r,h,8);
 }
 function steps(s,w,z){
  for(let i=0;i<3;i++)block(i===1?0xb0a48f:0xd4c8b3,0,-.15-i*.19,s*(z+.16+i*.33),w+i*.23,1.23,.36);
 }
 function plaque(text,x,y,z,w,h,bg){
  const map=canvasTex(512,128,ctx=>{
   ctx.fillStyle=bg;ctx.fillRect(0,0,512,128);ctx.fillStyle='#fff';
   ctx.font='bold 108px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,68,490);
  });
  add(model,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
 }
 const model=new T.Group();model.rotation.y=yaw;model.position.y=islandTop(d.r,0);g.add(model);
 const top=build({block,drum,cap,rod,gable,columns,steps,plaque,piece,stone,ivory,copper,brick,slate});
 for(const [material,b] of parts){
  const geo=new T.BufferGeometry();
  geo.setIndex(b.indices);
  for(const key of ['position','normal','color'])if(b[key+'s'].length)geo.setAttribute(key,new T.Float32BufferAttribute(b[key+'s'],3));
  add(model,geo,material);
 }
 return model.position.y+top;
}

const sides=[-1,1];
function olympicStadium({piece,block,rod,ivory,slate}){
 // The oval bowl and radial ribs sit under the inclined Montréal Tower.
 const cx=1.5;
 piece(new T.CylinderGeometry(5.2,4,3,32).scale(1,1,.76),slate,cx,.25,0);
 piece(new T.CylinderGeometry(5.4,5.2,.42,32).scale(1,1,.76),ivory,cx,1.9,0);
 piece(new T.SphereGeometry(5.1,32,6,0,Math.PI*2,0,Math.PI/2).scale(1,.33,.76),0xd6dedb,cx,2,0);
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=Math.sin(a),z=.76*Math.cos(a);
  rod(ivory,.13,[cx+4.5*x,-.6,4.5*z],[cx+5.4*x,2,5.4*z]);
  rod(ivory,.09,[cx+5.4*x,2,5.4*z],[cx+2.6*x,3.47,2.6*z]);
 }
 const tower=new T.Shape();
 tower.moveTo(-6.6,-1.6);tower.lineTo(-3.4,-1.6);tower.quadraticCurveTo(-4,5,-.45,10.45);
 tower.lineTo(-2.85,10.45);tower.quadraticCurveTo(-6.5,5,-6.6,-1.6);
 piece(new T.ExtrudeGeometry(tower,{depth:2.3,bevelEnabled:false}),ivory,0,0,-1.15);
 for(const s of sides){
  rod(windows,.19,[-5.42,.2,s*1.14],[-4.52,5.3,s*1.14]);
  rod(windows,.19,[-4.52,5.3,s*1.14],[-2.52,9.1,s*1.14]);
  for(let i=0;i<4;i++)rod(ivory,.079,[-1.2,9.75,s*.75],[.7+i*1.55,3.61-i*.22,s*(.55+i*.32)]);
 }
 block(windows,-1.64,10.15,0,2.55,.68,2.55);block(ivory,-1.58,10.68,0,2.95,.43,2.86);
 return 11;
}

function mileEx({block,plaque,slate,brick,ivory},mila){
 // Neighbours on Saint-Urbain, seen from the street (6666) and courtyard (6650).
 const charcoal=0x352e38,red=0xcc4435;
 for(const s of sides){
  const x=s*(mila?2.92:2.38),w=mila?4.65:4.8,h=mila?5.9:6.9;
  block(charcoal,x,(h-1.6)/2,0,w,h+1.6,4);
  for(let i=0;i<(mila?4:5);i++){
   const y=h-.82-i*1.21;
   block(windows,x,y,0,w+.055,.62,4.1);
   for(const u of [-1.12,0,1.12])block(charcoal,x+u,y,0,.055,.63,4.14);
   if(!mila&&s===1)block(red,x,y+.58,0,w+.08,.58,4.1);
  }
  block(slate,x,h,0,w+.16,.16,4.14);
 }
 if(mila){
  block(brick,0,2,0,1.3,6.5,2.4);
  block(windows,-2.8,.57,2.04,2.84,1.93,.12);
  block(slate,-2.8,.57,2.12,.12,1.93,.12);
  block(charcoal,2.36,1.96,2.06,3.32,1.03,.12);
  plaque('Mila',2.36,1.96,2.135,3.2,.96,'#352e38');
  block(ivory,-2.8,1.63,2.31,3.4,.16,.83);
 }else{
  block(charcoal,-2.92,3,0,.61,8.7,4.4);
  block(red,1.2,1.6,2.19,3.55,1.28,.79);
  block(slate,-2.85,1.71,2.51,4.5,.2,1.3);
 }
 return mila?6:7.4;
}

const LANDMARKS={
 McGill({block,drum,cap,columns,steps,gable,stone,ivory,copper,slate}){
  // McCall MacBain Arts Building
  block(0xc5baaa,0,1,0,10.6,5,3.62);gable(copper,11,3.5,1.26,4);
  for(const s of sides){
   for(const x of [-4.5,-3.48,-2.46,2.46,3.48,4.5])
    for(const y of [1.03,2.56])block(windows,x,y,s*1.81,.53,.95,.11);
   block(stone,0,1.28,s*2,4.14,5.18,.54);
   block(slate,0,1.7,s*2.28,2.95,2.6,.08);
   columns(4,3.48,s*2.73,.55,3.17,.19);
   block(stone,0,-.11,s*2.58,4.32,1.43,1.43);steps(s,3.6,3.29);
   block(stone,0,2.19,s*2.26,3.7,.16,.16);
   block(ivory,0,3.74,s*2.55,4.57,.38,1.16);
  }
  gable(stone,4.64,3.93,1.14,6.22);
  drum(stone,0,5,0,1.29,1.34,8);drum(slate,0,6.24,0,.91,1.25,8);
  for(let i=0;i<8;i++)drum(ivory,Math.sin(i*Math.PI/4)*.92,6.24,Math.cos(i*Math.PI/4)*.92,.13,1.32,6);
  drum(ivory,0,6.91,0,1.19,.23,8);cap(copper,0,7,0,1.12,1.07);
  drum(slate,0,8.65,0,.059,1.59,6);block(0xe32238,.71,9.02,0,1.39,.8,.09);
  block(ivory,.71,9.02,0,.62,.8,.11);
  return 9.45;
 },
 MIT({block,drum,cap,columns,steps,stone,ivory,slate}){
  // Building 10, Killian Court
  block(stone,0,1.19,0,10.7,5.52,3.6);
  for(const s of sides){
   block(slate,0,2.12,s*1.81,7.28,3.09,.13);
   columns(10,7.19,s*2.48,.59,3.15,.2);
   block(stone,0,-.21,s*2.34,8.1,1.65,1.46);steps(s,6.56,3.06);
   block(0xb7aa95,0,3.59,s*2.37,7.91,.13,.81);
   block(ivory,0,3.92,s*2.26,8.16,.58,1.41);
   for(const x of [-4.83,-4.12,4.12,4.83])block(windows,x,2.12,s*1.81,.39,2.8,.09);
  }
  block(ivory,0,4.24,0,10.91,.25,3.92);
  drum(stone,0,4.88,0,2.9,1.24,28);drum(ivory,0,5.52,0,3.13,.29,28);
  drum(0xb7aa95,0,5.31,0,2.96,.14,28);cap(0xe7dfca,0,5.65,0,2.99,1.92);
  return 7.58;
 },
 Mila(b){return mileEx(b,true);},
 ServiceNow(b){return mileEx(b,false);},
 HKU({block,cap,drum,rod,columns,brick,ivory,slate}){
  // Main Building, with four corner turrets and a central clock
  block(brick,0,1.13,0,10,5.08,3.48);
  for(const s of sides){
   block(windows,0,1.89,s*1.75,8.55,2.68,.12);
   columns(11,8.5,s*1.91,.45,2.84,.12);
   for(const y of [.46,1.86,3.37])block(ivory,0,y,s*1.88,9.68,.22,.43);
   for(const x of [-4.62,4.62]){
    drum(brick,x,1.75,s*1.56,.79,5.5,8);drum(ivory,x,4.4,s*1.56,.87,.35,8);
    cap(slate,x,4.55,s*1.56,.82,.85);
   }
  }
  block(brick,0,2.56,0,2.39,7.39,4.64);
  for(const s of sides){
   block(slate,0,1.41,s*2.34,1.39,2,.09);cap(slate,0,2.34,s*2.34,.7,.66);
   rod(ivory,.79,[0,5.1,s*2.32],[0,5.1,s*2.41],20);
   block(slate,0,5.33,s*2.43,.1,.54,.08);block(slate,.19,5.1,s*2.43,.46,.1,.08);
  }
  for(const y of [3.77,6.29])block(ivory,0,y,0,2.72,.31,4.83);
  drum(ivory,0,6.98,0,1.04,1.13,8);cap(slate,0,7.49,0,1.22,1.04);
  drum(0xe9ad43,0,8.73,0,.1,.69,6);
  return 9.1;
 },
 PolyU({piece,block,ivory,slate}){
  // Innovation Tower. Wrap each offset floor in a bowed white louvre.
  block(slate,-.8,-.67,0,4.58,2.25,3.19);
  for(let i=0;i<10;i++){
   const t=i/9,x=1.55*t-.85,w=3.04+1.62*Math.sin(t*2.06),y=i*.91;
   for(const rim of [false,true]){
    const geo=new T.CylinderGeometry(1,1,rim?.41:1.13,18);
    geo.scale(w+(rim?.24:0),1,2.35+(rim?.2:0));
    const p=geo.attributes.position;
    for(let j=0;j<p.count;j++){
     const u=p.getX(j)/w;
     p.setY(j,p.getY(j)+.52*u+.33*(u*u-1));
    }
    geo.computeVertexNormals();
    piece(geo,rim?ivory:windows,x,y+(rim?.44:0),0);
   }
  }
  return 9.5;
 },
 TuTu({block,ivory,slate}){
  // A small studio with the yellow accent from the TuTu wordmark.
  for(const s of sides){
   const x=s*2.11,h=s<0?6:3.47;
   block(ivory,x,(h-1.6)/2,0,4.2,h+1.6,4.1);
   for(let i=0;i<(s<0?3:2);i++)block(windows,x,h-1.04-i*1.59,0,4.23,.91,4.17);
   block(slate,x,h,0,4.47,.24,4.47);
  }
  block(0xffb914,-2.11,6.43,0,3.11,.65,2.36);
  block(0xffb914,2.11,1.63,2.3,3.1,.21,1.11);
  return 6.8;
 },
 BUPT({block,plaque,stone,ivory,slate}){
  // Xitucheng main building, stone fins and recessed entrance
  block(stone,0,1.5,0,10.4,5.98,3.28);
  block(stone,0,2.48,0,6.4,7.94,4.04);
  for(const s of sides){
   for(let i=-5;i<=5;i++){
    const center=Math.abs(i)<4;
    for(let j=0;j<(center?4:3);j++)
     block(windows,i*.93,1.14+j*1.22,s*(center?2.03:1.65),.61,.79,.1);
    if(center)block(ivory,i*.93+.4,3.66,s*2.06,.17,3.98,.36);
   }
   block(slate,0,.56,s*2.16,5.9,2.1,.27);
   for(let i=-3;i<=3;i++)block(stone,i,.56,s*2.54,.28,2.26,.53);
   block(stone,0,1.76,s*2.43,6.73,.46,1.31);
  }
  block(ivory,0,6.46,0,6.68,.26,4.32);
  plaque('北京邮电大学',0,5.96,2.05,5.24,.76,'#9d2c28');
  return 6.6;
 }
};

const BUILD={
 home(g,r,d){
  const top=landmark(g,d,-2.16,olympicStadium);
  add(g,new T.CylinderGeometry(.32,.54,5.6,8),mat.wood,1,7.1,-8);
  add(g,lump(2.92,1),mat.maple,1,11.5,-8);add(g,lump(2,2),mat.maple,2.9,10.15,-7.6);add(g,lump(1.72,3),mat.maple,-.9,10.23,-8.1);
  const snow=new T.Group();snow.position.set(-5.6,ground(d,-5.6,6.1)-.19,6.1);snow.rotation.y=-1.95;g.add(snow);
  for(const [radius,y] of [[1.39,1],[.99,2.81],[.72,4.17]])add(snow,new T.SphereGeometry(radius,14,10),mat.white,0,y,0);
  add(snow,new T.ConeGeometry(.18,.9,6),mat.orange,0,4.17,.88).rotation.x=Math.PI/2;
  for(const x of [-.26,.26])add(snow,new T.SphereGeometry(.096,8,5),mat.ink,x,4.39,.64);
  add(g,new T.BoxGeometry(2.4,.35,12),mat.wood,0,1.1,-17.5);
  pine(g,8,-4.4,r,.95);pine(g,3.7,8.55,r,.8);g.userData.obs.push([-5.6,6.1,1.5],[1,-8,.58]);
  return top;
 },
 place(g,r,d){
  // Present the main façade to a boat arriving from the home port.
  const yaw=Math.atan2(-d.x,-d.z)+.27;
  const top=landmark(g,d,yaw,LANDMARKS[d.name]);
  for(const s of sides){
   const x=s*8.98*Math.cos(yaw),z=-s*8.98*Math.sin(yaw);
   pine(g,x,z,r,s>0?.74:.88,ground(d,x,z));
  }
  sign(g,d.logo,top+3.62);
  return top+3.62;
 },
 reef(g,r){ for(let k=0;k<3;k++){const pts=[];for(let i=0;i<=12;i++){const u=i/12*2-1;pts.push(new T.Vector3(u*6.5,8.4+k*2.7+Math.sin(u*5.2)*.85,0));}add(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),60,.5,8),mat.red);}
  add(g,new T.CylinderGeometry(.2,.2,10,6),mat.wood,-6.5,8,0); add(g,new T.CylinderGeometry(.2,.2,10,6),mat.wood,6.5,8,0);
  for(let i=0;i<8;i++){const a=i/8*6.283+rnd();add(g,lump(1.8+rnd()*1.8,i,.7),mat.rock,Math.cos(a)*(20+rnd()*3),.1,Math.sin(a)*(20+rnd()*3));} pine(g,-5,-6,r,.9); pine(g,6,6,r,.8); return 16; },
 coral(g,r){ const tree=new T.Group(); tree.position.y=5.2; g.add(tree);
  (function br(par,len,rad,d){const piv=new T.Group();par.add(piv);add(piv,new T.CylinderGeometry(rad*.7,rad,len,8),mat.coral,0,len/2,0);
   if(d>0){for(let i=0;i<(d>1?3:2);i++){const c=new T.Group();c.position.y=len*.92;c.rotation.set((rnd()-.5)*1.5,rnd()*6.283,(rnd()-.5)*1.5);piv.add(c);br(c,len*.7,rad*.7,d-1);}}
   else add(piv,new T.SphereGeometry(rad*1.2,8,6),mat.coral,0,len,0);})(tree,5.2,1.15,3);
  pine(g,7,3,r,.8); pine(g,-7,-3,r,.9); return 17; },
 coauto(g,r){ add(g,new T.CylinderGeometry(3.4,3.6,3.4,24),mat.white,0,7.2,0); add(g,new T.SphereGeometry(3.4,24,12,0,6.283,0,Math.PI/2),mat.deck,0,8.9,0);
  add(g,new T.BoxGeometry(.9,2.6,3.6),mat.ink,0,10.2,1.6).rotation.x=-.5; const ring=add(g,new T.TorusGeometry(5.2,.16,8,48),mat.gold,0,9.6,0); ring.rotation.set(1.15,0,.3); g.userData.ring=ring;
  pine(g,-7,4,r,.9); pine(g,6,-6,r,.8); pine(g,7,5,r,.7); return 14; },
 light(g,r){ add(g,new T.CylinderGeometry(1.5,2.5,13,20),mat.white,0,11.6,0); add(g,new T.CylinderGeometry(2.05,2.25,2.2,20),mat.red,0,8.8,0); add(g,new T.CylinderGeometry(1.72,1.9,2.2,20),mat.red,0,14,0);
  add(g,new T.CylinderGeometry(2.2,2.2,.35,20),mat.ink,0,18.2,0); add(g,new T.CylinderGeometry(1.1,1.1,1.8,12),mat.lamp,0,19.3,0); add(g,new T.ConeGeometry(1.7,1.7,16),mat.red,0,21,0);
  const sweep=new T.Group(); sweep.position.y=19.3; g.add(sweep); g.userData.sweep=sweep; g.userData.beams=[];
  for(let k=0;k<2;k++)for(let q=0;q<2;q++){const geo=new T.PlaneGeometry(190,11);geo.translate(95,0,0);if(q)geo.rotateX(Math.PI/2);geo.rotateY(k*Math.PI);
   g.userData.beams.push(add(sweep,geo,new T.MeshBasicMaterial({map:beamTex,color:0xfff0b8,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,fog:false,blending:T.AdditiveBlending})));}
  pine(g,-6,3,r,.8); return 19.3; },
 /* a school: a hall with a pitched roof and a small tower, under its crest */
 school(g,r,d){ const y=islandTop(r,0); add(g,new T.BoxGeometry(8,3.2,4.6),mat.white,-.5,y+1.3,-1.5); const rf=add(g,new T.CylinderGeometry(.01,3.3,2.2,4,1),mat.roof,-.5,y+4,-1.5); rf.rotation.y=Math.PI/4; rf.scale.set(1.75,1,1);
  add(g,new T.BoxGeometry(2,6.4,2),mat.white,4.3,y+2.9,-1.5); add(g,new T.ConeGeometry(1.7,2.2,4),mat.roof,4.3,y+7.2,-1.5).rotation.y=Math.PI/4;
  sign(g,d.logo,y+12.5); pine(g,-6.5,3.5,r,.8); pine(g,6,4.5,r,.7); return y+12.5; },
 /* a workplace: two glass blocks, under its mark */
 work(g,r,d){ const y=islandTop(r,0); add(g,new T.BoxGeometry(4.2,7.6,4.2),mat.glass,-2,y+3.5,-1.6); add(g,new T.BoxGeometry(3.6,5,3.6),mat.glass,2.3,y+2.2,-.6); add(g,new T.BoxGeometry(4.5,.3,4.5),mat.white,-2,y+7.4,-1.6); add(g,new T.BoxGeometry(3.9,.3,3.9),mat.white,2.3,y+4.8,-.6);
  sign(g,d.logo,y+12.5); pine(g,-6.5,4,r,.75); pine(g,6.5,3.5,r,.8); return y+12.5; }
};
/* ---------- the map: Montréal in the middle with McGill, Mila and ServiceNow close by; Hong Kong to the east, Beijing north, Boston south ---------- */
const stars=CFG.stars||{};
const POS={ServiceNow:[-96,-46],McGill:[-78,84],Mila:[96,58],HKU:[332,74],PolyU:[348,-84],TuTu:[300,-206],BUPT:[44,-332],MIT:[-48,336]};
const ISLES=[
 {id:'montreal',build:'home',x:0,z:0,r:17,name:'Montréal',sub:'home port',text:'🍁 Where I live and work these days ☃️'},
 {id:'reef',build:'reef',game:'signal',x:170,z:-90,r:15,pad:11,name:'Reef',sub:'★ '+(stars.Reef||'7.6k'),text:'Infrastructure for continually self-improving agents',href:'https://github.com/Human-Agent-Society/reef',go:'GitHub'},
 {id:'coral',build:'coral',game:'grow',x:-165,z:-120,r:15,name:'CORAL',sub:'★ '+(stars.CORAL||'1.2k'),text:'Autonomous multi-agent evolution for open-ended discovery',href:'https://github.com/Human-Agent-Society/CORAL',go:'GitHub'},
 {id:'coauto',build:'coauto',game:'order',x:-110,z:180,r:14,name:'CoAutoResearch',sub:'★ '+(stars.CoAutoResearch||'119'),text:'Autonomous research experiments with human oversight',href:'https://github.com/YihongT/CoAutoResearch',go:'GitHub'},
 {id:'light',build:'light',game:'fog',x:150,z:165,r:13,name:'The Lighthouse',sub:'publication list',text:'Publications, newest first',href:CFG.pubsUrl||'/publications',go:'Read'}
];
(CFG.places||[]).forEach((p,i)=>{const a=i*2.4,xy=POS[p.name]||[Math.sin(a)*400,Math.cos(a)*400];
 ISLES.push({id:'place'+i,build:Object.prototype.hasOwnProperty.call(LANDMARKS,p.name)?'place':p.kind==='school'?'school':'work',game:p.kind==='school'?'mines':'pairs',x:xy[0],z:xy[1],r:12.5,name:p.name,full:p.full,sub:p.date||'',text:[p.text,p.date].filter(Boolean).join(' · '),logo:p.logo});});
const TARGETS=ISLES.slice(1), LIFT=1.5, lbls=$('seaLabels');
ISLES.forEach((d,i)=>{const g=new T.Group();g.position.set(d.x,LIFT,d.z);d.seed=d.x*.01+i*1.7;add(g,islandGeo(d.r,d.seed),mat.land);d.top=BUILD[d.build](g,d.r,d);d.obs=g.userData.obs||[];scene.add(g);d.g=g;d.lit=false;d.won=false;d.pop=0;
 d.fire=glow(g,0,d.top+2.5,0,34,0xffc76a);
 d.mark=new T.Sprite(new T.SpriteMaterial({map:pillarTex,color:0xfff3d6,transparent:true,opacity:0,depthWrite:false,fog:false}));d.mark.center.set(.5,0);d.mark.position.set(0,d.top,0);d.mark.scale.set(16,170,1);g.add(d.mark);
 d.el=document.createElement('div');d.el.className='sea-lbl';d.el.style.opacity=0;const b=document.createElement('b');b.textContent=d.name;const s=document.createElement('span');s.textContent=d.sub;d.el.append(b,s);lbls.appendChild(d.el);});

/* ---------- boat ---------- */
const boat=new T.Group(); boat.scale.setScalar(1.35); boat.rotation.order='YXZ'; scene.add(boat);
(function(){const s=new T.Shape();s.moveTo(0,3.6);s.quadraticCurveTo(1.35,1.7,1.15,-1.3);s.lineTo(.85,-3);s.lineTo(-.85,-3);s.lineTo(-1.15,-1.3);s.quadraticCurveTo(-1.35,1.7,0,3.6);
 const hg=new T.ExtrudeGeometry(s,{depth:1.2,bevelEnabled:false,curveSegments:12});hg.rotateX(Math.PI/2);
 const p=hg.attributes.position;for(let i=0;i<p.count;i++){if(p.getY(i)<-.6){p.setX(i,p.getX(i)*.42);p.setZ(i,p.getZ(i)*.86);}}hg.computeVertexNormals();
 add(boat,hg,mat.hull,0,.75,0); const dk=new T.ShapeGeometry(s,12);dk.rotateX(Math.PI/2);dk.scale(.88,1,.92);add(boat,dk,P(0xe9dfcb,{side:T.DoubleSide}),0,.79,0);
 add(boat,new T.BoxGeometry(1,.5,1.5),mat.white,0,1.05,-1); add(boat,new T.CylinderGeometry(.07,.1,8.4,8),mat.wood,0,5,.5);
 add(boat,new T.CylinderGeometry(.04,.04,1.5,6),mat.wood,0,1.5,-2.7); add(boat,new T.SphereGeometry(.2,10,8),mat.lamp,0,2.35,-2.7);
 add(boat,new T.BoxGeometry(.5,.7,.5),mat.ink,0,.55,-3.15);})();                                                    /* the outboard engine */
const lantern=glow(boat,0,2.35,-2.7,7,0xffc070), lampL=new T.PointLight(0xffb060,0,26,2); lampL.position.set(0,2.6,-2.2); boat.add(lampL);
/* a sail is a cloth triangle whose belly is set every frame: it fills to leeward, goes flat head-to-wind, and a slow ripple runs down its leech when it luffs */
function makeSail(par,tack,clew,head,belly){const nu=12,nv=10,cnt=(nu+1)*(nv+1),pos=new Float32Array(cnt*3),flat=[],idx=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,w=1-v,L=k=>(tack[k]+(clew[k]-tack[k])*u)*w+head[k]*v;
  flat.push([L(1),L(2),belly*Math.sin(Math.PI*Math.pow(u,.8))*Math.sqrt(w)*(.35+.65*v),u*u*(.25+.75*w),u*4.5+v*2.2]);}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;idx.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1);}
 const g=new T.BufferGeometry(),attr=new T.BufferAttribute(pos,3);g.setAttribute('position',attr);g.setIndex(idx);
 const m=new T.Mesh(g,mat.sail);m.frustumCulled=false;par.add(m);
 m.shape=(camber,flut,t)=>{for(let i=0;i<cnt;i++){const f=flat[i];pos[i*3]=camber*f[2]+flut*.34*f[3]*Math.sin(f[4]-t*7.5);pos[i*3+1]=f[0];pos[i*3+2]=f[1];}attr.needsUpdate=true;g.computeVertexNormals();};
 m.shape(-1,0,0);return m;}
const rig=new T.Group(); rig.position.set(0,.8,.5); boat.add(rig);
const mainS=makeSail(rig,[0,.9,0],[0,1.1,-3.7],[0,8.1,0],.75); add(rig,new T.CylinderGeometry(.06,.06,3.8,6),mat.wood,0,.95,-1.9).rotation.x=Math.PI/2;
const jib=new T.Group(); jib.position.set(0,.8,3.3); boat.add(jib); const jibS=makeSail(jib,[0,.4,0],[0,.7,-2.5],[0,6.6,-2.6],.5);
const pen=new T.Group(); pen.position.set(0,9.5,.5); boat.add(pen);
(function(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,.35,0,0,-.35,0,0,0,1.7],3));g.computeVertexNormals();add(pen,g,P(0xb23a28,{side:T.DoubleSide,emissive:0x3a0f08}));})();
/* wake and bow spray: flat puffs of foam that lie on the water and spread */
const WN=110, wake=[], UP=new T.Vector3(0,1,0), nrm=new T.Vector3();
for(let i=0;i<WN;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:foamTex,transparent:true,opacity:0,depthWrite:false,fog:false}));m.visible=false;scene.add(m);
 wake.push({m,life:0,rate:.3,vx:0,vz:0,s0:2,s1:8,op:.6,spin:new T.Quaternion().setFromAxisAngle(UP,rnd()*6.283)});}
function puff(x,z,vx,vz,rate,s0,s1,op){const w=wake[S.wi=(S.wi+1)%WN];w.life=1;w.rate=rate;w.vx=vx;w.vz=vz;w.s0=s0;w.s1=s1;w.op=op;w.m.visible=true;w.m.position.set(x,0,z);}

/* ---------- state and interface ---------- */
const MAXV=20, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), clamp1=x=>Math.max(-1,Math.min(1,x));
const ease=(cur,to,rate,dt)=>cur+(to-cur)*(1-Math.exp(-rate*dt));                     /* approach a value smoothly, the same at any frame rate */
/* boat speed under sail by angle to the true wind: almost nothing head-to-wind, fastest on a reach, a little slower dead downwind */
const polar=a=>a<.38?.1:a<.9?.1+(a-.38)/.52*.62:a<1.9?.72+(a-.9)*.28:1-(a-1.9)/(Math.PI-1.9)*.22;
const look=new T.Vector3(0,4,-20), v3=new T.Vector3();
const hud=$('seaHud'),stat=$('seaStat'),arrow=$('seaArrow'),card=$('seaCard'),hint=$('seaHint'),startEl=$('seaStart'),goal=$('seaGoal'),goalTx=$('seaGoalText'),toArrow=$('seaTo'),panel=$('seaGame');
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
const clock=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function hour(k){U.uNight.value=k;S.sea=U.uSea.value=DAY.sea+(NIGHT.sea-DAY.sea)*k;U.uSun.value.copy(DAY.dir).lerp(NIGHT.dir,k).normalize();scene.fog.color.copy(DAY.fog).lerp(NIGHT.fog,k);
 sunL.color.copy(DAY.sun).lerp(NIGHT.sun,k);sunL.intensity=DAY.sunI+(NIGHT.sunI-DAY.sunI)*k;sunL.position.copy(U.uSun.value).multiplyScalar(200);
 hemi.color.copy(DAY.sky).lerp(NIGHT.sky,k);hemi.groundColor.copy(DAY.gnd).lerp(NIGHT.gnd,k);hemi.intensity=DAY.hemI+(NIGHT.hemI-DAY.hemI)*k;lampL.intensity=.25+1.1*k;mat.sail.emissive.setScalar(.33-.21*k);
 masonry.color.setScalar(.92+1.12*k);
 masonry.emissive.setRGB(.026,.028,.036+.03*k);
 windows.emissive.setRGB(.045+.43*k,.064+.23*k,.074+.065*k);
 signs.forEach(s=>s.material.color.setScalar(1-.42*k));}
S.night=isDark()?1:0; hour(S.night);

function resize(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1?64:50;cam.updateProjectionMatrix();}
new ResizeObserver(resize).observe(box); resize();

/* ---------- two cats, a pink Sphynx and a white Devon Rex, turn up on whichever island the boat is near.
   One rigged model (Quaternius, CC0; see assets/models/README.md) is loaded once, after the sea is up, and made into both:
   recoloured, ears enlarged, the Sphynx's tail thinned, eyes added. Its own Idle and Walking animations move it. ---------- */
/* colours are taken from a photograph of the two: the white of muzzle and paws, the Devon's coat, the inside of the ears. Gavin's pink keeps the photograph's hue with more
   saturation, and the eyes keep theirs but are brightened: at this size the sampled values read as white and as black. */
const BREEDS=[{name:'Gavin',about:['My Sphynx','Pink and hairless','One blue eye, one green'],col:{Grey:0xdbb1b4,White:0xdedbd6,Pink:0x9a7667},eyes:[0x6f8fb5,0x84917a],up:2.5,w:1.6,out:.35,back:.1,tail:.55,shine:20,size:[.62,.63,.78]},   /* Gavin, the Sphynx: dusty pink, white muzzle and paws, one blue eye and one green, stout, a whip of a tail */
              {name:'Donkey',about:['My Devon Rex','White, with blue eyes','Mostly ears'],col:{Grey:0xe1d6ce,White:0xe8e1d7,Pink:0xa3877a},eyes:[0x5f8fc4,0x5f8fc4],up:2.9,w:1.7,out:.45,back:0,tail:.75,shine:6,size:[.54,.55,.54]}];        /* the Devon Rex: warm white, blue eyes, slighter, with the bigger ears */
const cats=[]; let catIsle=null;
function makeCat(gl,B){const o=gl.scene,g=new T.Group(),H0=.0302,mats=[];g.rotation.order='YXZ';
 o.traverse(m=>{if(!m.isMesh)return;m.frustumCulled=false;const c=B.col[m.material.name]||B.col.Grey;m.material=new T.MeshPhongMaterial({color:c,emissive:c,emissiveIntensity:0,skinning:true,flatShading:true,shininess:B.shine,specular:0x222222});mats.push(m.material);
  const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);               /* the ears: every point above the skull, either side of the middle */
   if(z>H0&&Math.abs(y)>.0015&&x>.0215&&x<.0275){const k=z-H0;p.setXYZ(i,.0243+(x-.0243)*B.w-k*B.back,Math.sign(y)*(.0036+(Math.abs(y)-.0036)*B.w+k*B.out),H0+k*B.up);}}p.needsUpdate=true;});
 o.updateMatrixWorld(true);const head=o.getObjectByName('Bone003'),tail=o.getObjectByName('Bone004');
 if(tail)tail.scale.set(B.tail,1,B.tail);
 if(head)for(const sd of [-1,1]){add(head,new T.SphereGeometry(.00085,10,8),P(B.eyes[sd<0?0:1],{shininess:80})).position.copy(head.worldToLocal(v3.set(2.875,2.875,sd*.265)));
  add(head,new T.SphereGeometry(.00048,8,6),mat.ink).position.copy(head.worldToLocal(v3.set(2.925,2.87,sd*.305)));}
 o.rotation.y=-Math.PI/2;o.scale.set(B.size[0],B.size[1],B.size[2]);g.add(o);                                         /* the model looks along +x and is 5.7 long; here it looks along +z and is about 3 (length, height, girth) */
 const sh=add(g,new T.CircleGeometry(1.25,16),new T.MeshBasicMaterial({color:0x0a1410,transparent:true,opacity:.2,depthWrite:false}),0,.06,.1);sh.rotation.x=-Math.PI/2;sh.scale.y=1.6;
 const mixer=new T.AnimationMixer(o),act={};gl.animations.forEach(a=>{act[/walk/i.test(a.name)?'walk':'idle']=mixer.clipAction(a);});
 if(!act.walk||!act.idle)return null;act.idle.play();act.walk.play();act.walk.setEffectiveWeight(0);
 g.visible=false;return {g,mixer,act,mats,x:0,z:0,h:0,ta:0,tq:0,wait:0,run:0,walked:0,held:0,go:0,hop:0,k:0};}
function loadCats(){if(!CFG.cat||!CFG.gltf)return;const sc=document.createElement('script');sc.src=CFG.gltf;
 sc.onload=()=>{fetch(CFG.cat).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(buf=>{BREEDS.forEach((B,i)=>new T.GLTFLoader().parse(buf.slice(0),'',gl=>{const c=makeCat(gl,B);if(c)cats[i]=c;},()=>{}));}).catch(()=>{});};
 document.head.appendChild(sc);}
/* The cats keep to a ring of open ground round the buildings, between RIN and ROUT of the island's radius, and walk along it.
   A tree (or the snowman, or the other cat when it is standing) is a disc they may not enter; where one lies across the ring
   it leaves a lane on its inner side, its outer side, or both. */
const CATR=.95, RIN=.53, ROUT=.78;
/* along the ray at angle a, the allowed distance from the island's middle nearest to q, given a disc of radius R at (bx,bz) */
function catLane(d,a,q,bx,bz,R){const ux=Math.cos(a),uz=Math.sin(a),m=ux*bx+uz*bz,k=m*m-(bx*bx+bz*bz)+R*R;if(k<=0)return q;
 const w=Math.sqrt(k),lo=m-w,hi=m+w;if(q<=lo||q>=hi)return q;
 const inOK=lo>=d.r*RIN,outOK=hi<=d.r*ROUT;return inOK&&outOK?(q-lo<hi-q?lo:hi):outOK?hi:inOK?lo:(q-lo<hi-q?lo:hi);}
/* q at angle a, moved out of every disc (each taken `pad` larger) and kept on the ring; a few passes, since leaving one disc can enter another */
function catClear(d,a,q,o,pad){for(let n=0;n<3;n++){const q0=q;for(const b of d.obs)q=catLane(d,a,q,b[0],b[1],b[2]+CATR+pad);q=catLane(d,a,q,o.x,o.z,1.7+pad);
  q=Math.max(d.r*RIN,Math.min(d.r*ROUT,q));if(q===q0)break;}return q;}
/* may it be at (x,z)? on the ring, outside every tree, not on top of the other cat */
function catOK(d,x,z,o){const q=Math.hypot(x,z);if(q<d.r*RIN-.001||q>d.r*ROUT+.001||Math.hypot(x-o.x,z-o.z)<1.699)return false;
 for(const b of d.obs)if(Math.hypot(x-b[0],z-b[1])<b[2]+CATR-.001)return false;return true;}
function catFree(d,x,z,o){const q=Math.hypot(x,z);if(q<d.r*.56||q>d.r*.75)return false;
 for(const b of d.obs)if(Math.hypot(x-b[0],z-b[1])<b[2]+CATR+.5)return false;
 return !o||Math.hypot(x-o.x,z-o.z)>2.4;}
/* its next spot: a stretch along the ring, or now and then a dash up to the other cat. Only a spot it can stand on is taken. */
function catPick(c,o,d){const mine=Math.atan2(c.z,c.x),oa=Math.atan2(o.z,o.x),oq=Math.hypot(o.x,o.z);
 for(let n=0;n<12;n++){let a,q,run;
  if(n<3&&Math.random()<.3&&Math.abs(wrap(oa-mine))<1.3&&Math.abs(wrap(oa-mine))*oq>4){a=oa-Math.sign(wrap(oa-mine))*2.9/oq;q=oq;run=1;}   /* it stops just short of the other one */
  else{a=mine+(Math.random()<.5?-1:1)*(.35+Math.random()*.85);q=d.r*(.58+Math.random()*.14);run=Math.random()<.3?1:0;}
  if(catFree(d,Math.cos(a)*q,Math.sin(a)*q,o)){c.ta=a;c.tq=q;c.run=run;c.walked=0;return true;}}
 return false;}
/* one step towards that spot: it heads for a point a pace or two ahead along the ring, already clear of whatever is in the way.
   A step that would put it inside a tree or onto the other cat is not taken; boxed in for half a second, or ten seconds on the way, it stands instead. */
function catStep(c,o,d,dt){const a=Math.atan2(c.z,c.x),q=Math.hypot(c.x,c.z),da=wrap(c.ta-a),arc=Math.abs(da)*q;c.walked+=dt;
 if(arc<.35||c.walked>10||c.held>.5){c.held=0;c.wait=c.run?.6+Math.random():1.2+Math.random()*3;return;}
 const ca=a+Math.sign(da)*Math.min(Math.abs(da),1.5/q),cq=catClear(d,ca,q+Math.max(-1.5,Math.min(1.5,c.tq-q)),o,.3);
 const dx=Math.cos(ca)*cq-c.x,dz=Math.sin(ca)*cq-c.z,far=Math.hypot(dx,dz)||1,st=Math.min(far,(c.run?5.5:2.1)*dt),x0=c.x,z0=c.z;
 let x=c.x+dx/far*st,z=c.z+dz/far*st;const a2=Math.atan2(z,x),q2=catClear(d,a2,Math.hypot(x,z),o,0);x=Math.cos(a2)*q2;z=Math.sin(a2)*q2;
 if(!catOK(d,x,z,o)){c.held+=dt;return;}
 c.x=x;c.z=z;const mx=x-x0,mz=z-z0,moved=Math.hypot(mx,mz);c.held=moved<st*.25?c.held+dt:0;
 if(moved>st*.2)c.h+=wrap(Math.atan2(mx,mz)-c.h)*Math.min(1,dt*8);}                 /* it faces the way it is actually going */
function placeCats(d){catIsle=d;cats.forEach((c,i)=>{d.g.add(c.g);let a,q,n=0;do{a=Math.random()*6.283;q=d.r*(.58+Math.random()*.12);}while(++n<60&&!catFree(d,Math.cos(a)*q,Math.sin(a)*q,i?cats[0]:null));
  c.x=Math.cos(a)*q;c.z=Math.sin(a)*q;c.h=a;c.wait=.6+i*.7;c.run=0;c.walked=0;c.held=0;});}
function moveCats(dt,t){if(!cats[0]||!cats[1])return;let near=S.docked,best=1e9;
 if(!near)for(const d of ISLES){const q=Math.hypot(S.x-d.x,S.z-d.z)-d.r;if(q<85&&q<best){best=q;near=d;}}
 if(near&&near!==catIsle&&cats[0].k<.03)placeCats(near);                          /* they leave one island before they turn up on the next */
 const show=near&&near===catIsle?1:0,d=catIsle;
 cats.forEach((c,i)=>{c.k=ease(c.k,show,show?3:6,dt);c.g.visible=c.k>.02;if(!c.g.visible)return;const o=cats[1-i];
  if(c.wait>0){c.wait-=dt;c.h+=wrap(Math.atan2(S.x-d.x-c.x,S.z-d.z-c.z)-c.h)*Math.min(1,dt*2.5);          /* standing: it turns to watch the boat */
   if(c.wait<=0&&!catPick(c,o,d))c.wait=.5;}                                        /* nowhere good this time: it tries again in a moment */
  else catStep(c,o,d,dt);
  const moving=c.wait<=0,fx=Math.sin(c.h),fz=Math.cos(c.h);c.go=ease(c.go,moving?1:0,7,dt);c.hop=Math.max(0,c.hop-dt);
  c.mats.forEach(m=>{m.emissiveIntensity=.24*S.night;});                             /* a little of their own light at night, or they vanish */
  c.act.walk.setEffectiveWeight(c.go);c.act.idle.setEffectiveWeight(1-c.go);c.act.walk.timeScale=c.run?3.3:1.7;c.mixer.update(dt);
  c.g.position.set(c.x,ground(d,c.x,c.z)-.04+(c.hop>0?Math.abs(Math.sin(c.hop*9.42))*1.2:0),c.z);
  c.g.rotation.set(Math.atan2(ground(d,c.x-fx*.7,c.z-fz*.7)-ground(d,c.x+fx*.7,c.z+fz*.7),1.4),c.h,Math.atan2(ground(d,c.x+fz*.35,c.z-fx*.35)-ground(d,c.x-fz*.35,c.z+fx*.35),.7));   /* square to the slope */
  c.g.scale.setScalar(c.k*(1+.3*Math.sin(Math.min(1,c.k)*3.1416)));});}

/* a click or tap on a cat says who it is: a small tag that follows it for a few seconds */
const tags=BREEDS.map(B=>{const e=document.createElement('div'),b=document.createElement('b');e.className='sea-cat';b.textContent=B.name;e.appendChild(b);
 B.about.forEach(line=>{const sp=document.createElement('span');sp.textContent=line;e.appendChild(sp);});lbls.appendChild(e);return e;});   /* the name, then a short line each for the breed and what it looks like */
let tagOf=-1,tagTill=0;
function catAt(px,py){const W=box.clientWidth,H=box.clientHeight;let hit=-1,best=1e9;                 /* which cat, if any, is under a point of the box; small on screen, so the target is generous */
 cats.forEach((c,i)=>{if(!c||!c.g.visible||c.k<.5)return;c.g.getWorldPosition(v3);v3.y+=1;const far=v3.distanceTo(cam.position);v3.project(cam);if(v3.z>1)return;
  const q=Math.hypot(px-(v3.x*.5+.5)*W,py-(-v3.y*.5+.5)*H),r=Math.max(24,2.1*(H/2)/(Math.tan(cam.fov*Math.PI/360)*far));if(q<r&&q<best){best=q;hit=i;}});return hit;}
canvas.addEventListener('pointerdown',e=>{const r=box.getBoundingClientRect(),i=catAt(e.clientX-r.left,e.clientY-r.top);
 if(i<0){tagOf=-1;return;}e.stopImmediatePropagation();e.preventDefault();tagOf=i;tagTill=S.t+6;cats[i].hop=.333;});   /* and the press does not steer the boat */
canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=box.getBoundingClientRect();canvas.style.cursor=catAt(e.clientX-r.left,e.clientY-r.top)<0?'':'pointer';});

/* ---------- cards, beacons, and the small game on each island ---------- */
function showCard(title,text,btns,note){card.textContent='';if(!title){card.hidden=true;return;}
 const tx=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=title;s.textContent=text;tx.append(b,s);card.appendChild(tx);
 if(note){const n=document.createElement('small');n.textContent=note;tx.appendChild(n);}
 if(btns&&btns.length){const acts=document.createElement('div');acts.className='acts';acts.append(...btns);card.appendChild(acts);}card.hidden=false;}
const chip=(tag,text)=>{const e=document.createElement(tag);e.className='chip';e.textContent=text;if(tag==='button')e.type='button';return e;};
function islandCard(d){const btns=[];
 if(d.game&&d.lit){const b=chip('button',d.won?'Play again':'Play for a star');b.addEventListener('click',()=>play(d));btns.push(b);}
 if(d.href){const a=chip('a',d.go+' →');a.href=d.href;if(/^https?:/.test(d.href)){a.target='_blank';a.rel='noopener';}else a.addEventListener('click',stop);btns.push(a);}
 showCard(d.full||d.name,d.text,btns);}
function stats(){stat.textContent=`${S.stage}/${TARGETS.length} beacons · ★ ${S.got} · ${clock(S.time)}`;}
function lightUp(d){d.lit=true;d.pop=1;d.el.classList.add('seen');S.stage++;S.hold=0;islandCard(d);stats();cats.forEach((c,i)=>{c.hop=1+i*.15;});
 if(S.stage===TARGETS.length){S.done=true;S.doneAt=S.t;let best=0;try{best=+localStorage.getItem('yt-sail-best')||0;if(!best||S.time<best){best=S.time;localStorage.setItem('yt-sail-best',String(S.time));}}catch(e){}S.best=best;}}
function finale(){S.final=true;const hi=CFG.hi||{},btns=[];                       /* the closing card: a thank-you, and ways to say hello */
 if(hi.x){const a=chip('a','X');a.href=hi.x;a.target='_blank';a.rel='noopener';btns.push(a);}
 if(hi.wechat){const w=chip('button','WeChat');w.dataset.qr=hi.wechat;w.dataset.qrName='WeChat';if(hi.wechatNote)w.dataset.qrNote=hi.wechatNote;btns.push(w);}   /* the page's own script opens the QR code */
 const b=chip('button','Sail again');b.addEventListener('click',()=>{reset();start();});btns.push(b);
 showCard('That is my whole ocean','Thanks for sailing by, wanna say hi?',btns,`${clock(S.time)} at sea${S.best&&S.best<S.time?' · best '+clock(S.best):''} · ★ ${S.got}/${TARGETS.length}`);}
function reset(){Object.assign(S,{x:0,z:-40,h:1.86,v:0,steer:0,gas:0,near:null,tgt:null,docked:null,got:0,irons:0,stage:0,time:0,hold:0,done:false,final:false});
 ISLES.forEach(d=>{d.lit=false;d.won=false;d.pop=0;d.el.classList.remove('seen','won');});panel.hidden=true;showCard(null);}
let gamesReady=null;
function loadGames(){if(window.SailGames)return Promise.resolve();
 if(!gamesReady)gamesReady=new Promise((ok,no)=>{const s=document.createElement('script');s.src=CFG.games||'/assets/js/sail-games.js';s.onload=ok;s.onerror=()=>{gamesReady=null;no();};document.head.appendChild(s);});return gamesReady;}
function play(d){if(S.docked||!d.game)return;loadGames().then(()=>{S.docked=d;S.steer=S.gas=0;keys.l=keys.r=keys.u=0;showCard(null);hint.hidden=true;box.classList.add('docked');
 window.SailGames.open(d.game,{name:d.full||d.name,text:d.text},panel,()=>{if(!d.won){d.won=true;S.got++;d.el.classList.add('won');stats();}cats.forEach((c,i)=>{c.hop=1+i*.15;});},endPlay);}).catch(()=>{});}
function endPlay(){const d=S.docked;S.docked=null;if(window.SailGames)window.SailGames.close();panel.hidden=true;panel.textContent='';box.classList.remove('docked');if(d&&S.active&&!S.done)islandCard(d);canvas.focus({preventScroll:true});}

function update(dt){S.t+=dt;const t=S.t, wind=WIND+Math.sin(t*.045)*.22;          /* the direction the true wind blows from; it backs and veers a little */
 U.uTime.value=t; const want=isDark()?1:0; if(Math.abs(want-S.night)>.001){S.night+=(want-S.night)*Math.min(1,dt*1.6);hour(S.night);}
 const sailing=S.active&&!S.docked;
 if(sailing){S.h=wrap(S.h-S.steer*dt*(.55+.6*Math.min(1,S.v/MAXV))); if(!S.done)S.time+=dt;
  if(Math.hypot(S.x,S.z)>520) S.h=wrap(S.h+wrap(Math.atan2(-S.x,-S.z)-S.h)*dt*1.2);}
 const rel=wrap(wind-S.h), a=Math.abs(rel), motor=sailing&&S.gas?MAXV*.9:0, target=sailing?Math.max(MAXV*polar(a),motor):0;   /* the engine pushes straight through the wind */
 S.v=ease(S.v,target,target>S.v?(motor?1.5:.7):1.1,dt);
 const fx=Math.sin(S.h), fz=Math.cos(S.h), px=fz, pz=-fx, sp=S.v/MAXV;              /* (fx,fz) points ahead, (px,pz) to port */
 S.x+=fx*S.v*dt; S.z+=fz*S.v*dt;
 let near=null;
 for(const d of ISLES){const dx=S.x-d.x,dz=S.z-d.z,dist=Math.hypot(dx,dz),min=d.r*.93+2.5+(d.pad||0);
  if(dist<min){S.x=d.x+dx/dist*min;S.z=d.z+dz/dist*min;S.v*=.9;}
  if(dist<d.r+30) near=d;}
 /* the goal: the nearest beacon still dark (it only changes when another is clearly nearer); a beacon lights after a moment alongside */
 let tgt=null;
 if(S.active&&!S.done){let bd=1e9;for(const d of TARGETS){if(d.lit)continue;const q=Math.hypot(d.x-S.x,d.z-S.z);if(q<bd){bd=q;tgt=d;}}
  if(S.tgt&&!S.tgt.lit&&tgt!==S.tgt&&Math.hypot(S.tgt.x-S.x,S.tgt.z-S.z)<bd+35)tgt=S.tgt; S.tgt=tgt;}
 if(sailing&&near&&near!==ISLES[0]&&!near.lit){S.hold+=dt;if(S.hold>.8)lightUp(near);}else S.hold=Math.max(0,S.hold-dt*2);
 if(tgt){const dx=tgt.x-S.x,dz=tgt.z-S.z,dist=Math.max(0,Math.hypot(dx,dz)-tgt.r);
  goalTx.textContent=S.hold>0&&near===tgt?`${tgt.name} · lighting the beacon…`:`${tgt.name} · ${Math.round(dist)} m`;
  toArrow.style.transform=`rotate(${(-wrap(Math.atan2(dx,dz)-S.h)*57.3).toFixed(0)}deg)`;}
 else if(S.active){goalTx.textContent='Every beacon is lit';toArrow.style.transform='rotate(0deg)';}
 if(sailing&&near!==S.near){S.near=near;if(!S.final){if(near&&(near.lit||near===ISLES[0]))islandCard(near);else if(!near)showCard(null);}}
 if(S.done&&!S.final&&!S.docked&&S.active&&t>S.doneAt+2.6)finale();
 for(const d of ISLES){const isT=d===tgt,pulse=.5+.5*Math.sin(t*2.2);d.pop=Math.max(0,d.pop-dt*.7);
  d.mark.material.opacity+=((isT?.35+.3*pulse:0)-d.mark.material.opacity)*Math.min(1,dt*3);
  d.fire.material.opacity+=((d.lit?(.55+.4*S.night)*(.85+.15*Math.sin(t*7+d.x)):0)-d.fire.material.opacity)*Math.min(1,dt*3);d.fire.scale.setScalar(34+d.pop*60);}

 /* ---- the rig. The wind felt on board is the true wind minus the boat's own motion, so it draws ahead as the boat speeds up. ---- */
 const ax=-Math.sin(wind)-fx*sp*.45, az=-Math.cos(wind)-fz*sp*.45, awa=wrap(Math.atan2(-ax,-az)-S.h), aa=Math.abs(awa);   /* awa: where it comes from, off the bow; + is port */
 if(aa<Math.PI-.3) S.side=awa<0?-1:1;                                               /* by the lee the boom holds until the wind is well round the stern, then it gybes */
 const trim=sailing?Math.min(1.45,Math.max(.06,(aa-.35)*.62)):Math.min(1.45,aa*.9);  /* the sheet: nearly amidships close-hauled, about 45 degrees on a beam reach, square on a run */
 S.boom=ease(S.boom,S.side*trim,2+5*Math.abs(Math.sin(awa-S.boom)),dt);              /* the wind carries the boom out to the end of its sheet; harder wind, quicker swing */
 const fill=clamp1(Math.sin(awa-S.boom)*2.6), slack=sailing?1:.3;                    /* how hard the wind presses the cloth, and from which side */
 S.cam=ease(S.cam,-fill,3.2,dt); S.flut=ease(S.flut,(1-Math.abs(fill))*slack,2.4,dt);
 const jt=(aa>2.55?-S.side:S.side)*Math.min(1.15,trim*.85+.04);                      /* on a run the jib is blanketed by the main, so it is set on the other side */
 S.jib=ease(S.jib,jt,2+4.5*Math.abs(Math.sin(awa-S.jib)),dt);
 const jfill=clamp1(Math.sin(awa-S.jib)*2.6); S.jcam=ease(S.jcam,-jfill,3.2,dt);
 rig.rotation.y=S.boom+S.flut*Math.sin(t*4.6)*.03; jib.rotation.y=S.jib+S.flut*Math.sin(t*5.1+1)*.04;
 mainS.shape(S.cam,S.flut,t); jibS.shape(S.jcam,(1-Math.abs(jfill))*slack,t+3);
 pen.rotation.y=Math.atan2(ax,az)-S.h+Math.sin(t*6)*.1;

 /* ---- the hull sits on the swell and takes its slope; the sails heel it to leeward ---- */
 const hC=wave(S.x,S.z,t), hF=wave(S.x+fx*4.5,S.z+fz*4.5,t), hB=wave(S.x-fx*4.5,S.z-fz*4.5,t), hP=wave(S.x+px*2.2,S.z+pz*2.2,t), hS=wave(S.x-px*2.2,S.z-pz*2.2,t);
 S.pitch=ease(S.pitch,Math.atan2(hB-hF,9)*.85-(motor?.03:0),4,dt); S.roll=ease(S.roll,Math.atan2(hP-hS,4.4)*.7+fill*(.06+.16*sp)*Math.sin(aa),4,dt);
 boat.position.set(S.x,(hC*2+hF+hB+hP+hS)/6-.1,S.z); boat.rotation.set(S.pitch,S.h,S.roll); lantern.material.opacity=.35+.6*S.night;
 /* wake astern, spray thrown off the bow at speed, churn behind the engine */
 S.wt+=dt; if(S.wt>.05&&S.v>2){S.wt=0;const sg=(++S.wn)&1?1:-1;
  puff(S.x-fx*4.3+px*sg*.7,S.z-fz*4.3+pz*sg*.7,px*sg*1.5-fx*.5,pz*sg*1.5-fz*.5,.34,1.8,8,.55);
  if(motor)puff(S.x-fx*5,S.z-fz*5,-fx*3,-fz*3,.8,1.6,5.5,.7);
  if(sp>.4&&S.wn%2===0)puff(S.x+fx*4.5+px*sg*.9,S.z+fz*4.5+pz*sg*.9,px*sg*4.5+fx*S.v*.3,pz*sg*4.5+fz*S.v*.3,1.6,1.2,4,.7);}
 for(const w of wake){if(w.life<=0)continue;w.life-=dt*w.rate;if(w.life<=0){w.m.visible=false;continue;}const p=w.m.position;p.x+=w.vx*dt;p.z+=w.vz*dt;const y0=wave(p.x,p.z,t);p.y=y0+.3;
  nrm.set(y0-wave(p.x+2,p.z,t),2,y0-wave(p.x,p.z+2,t)).normalize();w.m.quaternion.setFromUnitVectors(UP,nrm).multiply(w.spin);
  w.m.scale.setScalar(w.s0+(1-w.life)*(w.s1-w.s0));w.m.material.opacity=Math.min(1,w.life*1.8)*w.op*(1-.35*S.night);}
 moveCats(dt,t);
 /* camera: chase from a little to windward when sailing, circle the island while its game is open, slow orbit of the home port when idle */
 const k=1-Math.exp(-dt*2.4); S.camSide=ease(S.camSide,S.side*5,.8,dt);
 if(S.docked){const d=S.docked,o=t*.1;v3.set(d.x+Math.cos(o)*d.r*3.3,d.top*.5+13,d.z+Math.sin(o)*d.r*3.3);cam.position.lerp(v3,k*.5);v3.set(d.x,d.top*.45+LIFT,d.z);look.lerp(v3,k);}
 else if(S.active){v3.set(S.x-fx*28+px*S.camSide,boat.position.y*.5+10.5,S.z-fz*28+pz*S.camSide);cam.position.lerp(v3,k);v3.set(S.x+fx*14,boat.position.y*.6+5,S.z+fz*14);look.lerp(v3,k);}
 else{const o=t*.06+2.9;v3.set(-6+Math.cos(o)*58,12,-16+Math.sin(o)*58);cam.position.lerp(v3,S.t<.1?1:k);v3.set(-2,8,-14);look.lerp(v3,S.t<.1?1:k);}
 cam.position.y=Math.max(cam.position.y,wave(cam.position.x,cam.position.z,t)+3); cam.lookAt(look); cam.updateMatrixWorld(); dome.position.copy(cam.position); water.position.set(cam.position.x,0,cam.position.z);
 const lh=ISLES[4]; lh.g.userData.sweep.rotation.y=t*.55; lh.g.userData.beams.forEach(m=>{m.material.opacity+=((lh.lit?.12+.45*S.night:0)-m.material.opacity)*Math.min(1,dt*2);}); ISLES[3].g.userData.ring.rotation.z=t*.3;
 /* Keep nameplates clear of the navigation and the edges of a narrow screen. */
 const W=box.clientWidth,H=box.clientHeight,labelTop=S.active?goal.offsetTop+goal.offsetHeight+5:0;
 for(const d of ISLES){d.half=d.el.offsetWidth/2;d.height=d.el.offsetHeight;}
 for(const d of ISLES){
  v3.set(d.x,d.top+LIFT+8,d.z).project(cam);
  const dist=Math.hypot(cam.position.x-d.x,cam.position.z-d.z),x=(v3.x*.5+.5)*W,y=(-v3.y*.5+.5)*H;
  const margin=Math.min(x-d.half,W-x-d.half,y-labelTop-d.height);
  const on=v3.z<1&&dist<620&&margin>0;
  d.el.style.opacity=on?Math.min(1,(620-dist)/160,margin/12):0;
  if(on)d.el.style.transform=`translate(-50%,-100%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
 }
 tags.forEach((e,i)=>{const c=cats[i],on=i===tagOf&&S.t<tagTill&&c&&c.g.visible&&c.k>.5;e.classList.toggle('on',!!on);if(!on)return;
  c.g.getWorldPosition(v3);v3.y+=3.1;v3.project(cam);if(v3.z>1||Math.abs(v3.x)>1.02||Math.abs(v3.y)>1.02){tagOf=-1;e.classList.remove('on');return;}   /* the cat has left the picture: so does its tag */
  const half=e.offsetWidth/2+8,x=Math.max(half,Math.min(W-half,(v3.x*.5+.5)*W));
  e.style.transform=`translate(-50%,-100%) translate(${x.toFixed(1)}px,${Math.max(e.offsetHeight+8,(-v3.y*.5+.5)*H).toFixed(1)}px)`;});
 if(S.active){arrow.style.transform=`rotate(${(-rel*57.3).toFixed(0)}deg)`; stats(); S.irons=sailing&&!motor&&a<.38?S.irons+dt:0; hint.hidden=!(S.irons>1.2&&card.hidden);}
}

/* ---------- loop: runs only while the game is on screen. Frame times are smoothed so motion stays even, and if frames stay slow the picture is drawn a little smaller. ---------- */
let raf=0,last=0,visible=false,dts=1/60,ft=16,slow=0,frames=0,odd=0;
function frame(now){raf=0;if(!visible)return;const raw=Math.min(100,now-last||16);last=now;dts+=(Math.min(.05,raw/1000)-dts)*.3;update(dts);if(!S.docked||(odd^=1))renderer.render(scene,cam);   /* behind an island's game the sea is drawn every other frame, to leave the game room */
 if(++frames>90){ft+=(raw-ft)*.05;if(ft>27&&PR>.8){if(++slow>50){slow=0;ft=16;PR=Math.max(.8,PR*.85);renderer.setPixelRatio(PR);resize();}}else slow=0;}
 if(S.active||!reduce)raf=requestAnimationFrame(frame);}
const kick=()=>{if(!raf&&visible){last=performance.now();raf=requestAnimationFrame(frame);}};
new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)kick();else if(S.active)stop();},{threshold:.05}).observe(box);
new MutationObserver(kick).observe(root,{attributes:true,attributeFilter:['data-theme']});

/* ---------- controls: left / right to steer, up for the engine; keys, the round buttons, or press the left / right half of the sea ---------- */
const keys={}, small=()=>coarse||innerWidth<=700;
function start(){if(S.done)reset();S.active=true;startEl.hidden=true;hud.hidden=false;goal.hidden=false;$('seaExit').hidden=false;box.classList.add('on');hint.textContent='Head to wind: the sails are flapping. Bear away to fill them, or hold ↑ for the engine.';
 if(small()){sec.style.minHeight=sec.offsetHeight+'px';box.classList.add('full');root.style.overflow='hidden';}
 canvas.focus({preventScroll:true});stats();kick();}
function stop(){if(S.docked)endPlay();S.active=false;S.steer=S.gas=0;keys.l=keys.r=keys.u=0;S.near=null;showCard(null);hint.hidden=true;startEl.hidden=false;hud.hidden=true;goal.hidden=true;$('seaExit').hidden=true;box.classList.remove('on','full');root.style.overflow='';sec.style.minHeight='';
 $('seaGo').textContent=S.done?'Sail again':'Keep sailing';kick();}
$('seaGo').addEventListener('click',start); $('seaExit').addEventListener('click',stop);
const setKeys=()=>{S.steer=(keys.r?1:0)-(keys.l?1:0);S.gas=keys.u?1:0;};
const KEY={arrowleft:'l',a:'l',arrowright:'r',d:'r',arrowup:'u',w:'u'};
addEventListener('keydown',e=>{if(!S.active||document.querySelector('.sheet'))return;const k=e.key.toLowerCase();   /* keys belong to an open overlay first */
 if(k==='escape'){if(S.docked)endPlay();else stop();return;}
 if(S.docked||e.target.closest&&e.target.closest('.sea-game'))return;
 if(k==='enter'&&S.near&&S.near.lit&&S.near.game&&!e.target.closest('a,button')){e.preventDefault();play(S.near);return;}
 if(KEY[k]){keys[KEY[k]]=1;e.preventDefault();setKeys();}},true);
addEventListener('keyup',e=>{const k=KEY[e.key.toLowerCase()];if(k){keys[k]=0;setKeys();}});
const hold=(el,side)=>{const off=()=>{if(side==='u')keys.u=0;else keys.l=keys.r=0;setKeys();};
 el.addEventListener('pointerdown',e=>{if(!S.active||S.docked)return;e.preventDefault();const k=side||((e.clientX-box.getBoundingClientRect().left)<box.clientWidth/2?'l':'r');if(k!=='u')keys.l=keys.r=0;keys[k]=1;setKeys();});
 el.addEventListener('pointerup',off);el.addEventListener('pointerleave',off);el.addEventListener('pointercancel',off);};
hold($('seaL'),'l'); hold($('seaR'),'r'); hold($('seaGas'),'u'); hold(canvas,null);
box.classList.remove('loading');                                                      /* ready: the start panel takes over from the loading note */
loadCats();
})();
