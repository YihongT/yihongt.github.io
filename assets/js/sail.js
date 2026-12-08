/* Set Sail: a small sailing game for the foot of the homepage.
   Needs three.js r128 (global THREE), the markup inside #sea, and window.SAIL = {stars, papers, pubsUrl} written by index.html.
   It is loaded by site.js only when the visitor scrolls near it. Islands stand for parts of Yihong's work.
   The goal: light the four beacons in order, following the arrow at the top of the sea.
   The sea is a sum of trochoidal (Gerstner) waves that travel downwind at deep-water speeds; foam appears where the surface folds.
   The sails trim to the apparent wind: sheeted in close-hauled, eased on a reach, goose-winged on a run, and they swing across on a tack or gybe.
   The page theme decides the hour: light theme is late afternoon on a calm sea, dark theme is a moonlit night with a heavier swell. */
(function(){
const box=document.getElementById('sea'); if(!box) return;
const sec=box.closest('section'), T=window.THREE, canvas=box.querySelector('canvas');
const $=id=>document.getElementById(id), root=document.documentElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, coarse=matchMedia('(pointer: coarse)').matches;
let renderer; try{ if(!T) throw 0; renderer=new T.WebGLRenderer({canvas,antialias:!coarse,powerPreference:'high-performance'}); }catch(e){ sec.hidden=true; return; }
renderer.setPixelRatio(Math.min(coarse?1.5:2,window.devicePixelRatio||1));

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
const S={x:0,z:-40,h:1.86,v:0,steer:0,t:0,active:false,near:null,got:0,irons:0,wi:0,wn:0,wt:0,night:0,sea:.42,stage:0,time:0,hold:0,done:false,pitch:0,roll:0,
 side:1,boom:.8,boomV:0,jib:.7,jibV:0,cam:-1,jcam:-1,flut:0,camSide:0};
/* height of the water at a world point: undo the sideways shift first, then read the height */
function wave(x,z,t){let px=x,pz=z;
 for(let it=0;it<2;it++){let ox=0,oz=0;for(let i=0;i<WB.length;i++){const w=WB[i],c=Math.cos((w.dx*px+w.dz*pz)*w.k-t*w.w+w.ph)*w.A*CH*S.sea;ox+=w.dx*c;oz+=w.dz*c;}px=x-ox;pz=z-oz;}
 let h=0;for(let i=0;i<WB.length;i++){const w=WB[i];h+=w.A*Math.sin((w.dx*px+w.dz*pz)*w.k-t*w.w+w.ph);}return h*S.sea;}
const g5=n=>n.toFixed(5);
const TH=w=>`float th=dot(vec2(${g5(w.dx)},${g5(w.dz)}),p)*${g5(w.k)}-uTime*${g5(w.w)}+${g5(w.ph)};`;
const WV=WAVES.map(w=>`{${TH(w)}float f=${g5(w.A)}*(1.0-smoothstep(${g5(w.L*3)},${g5(w.L*7)},dist));d+=f*vec3(${g5(CH*w.dx)}*cos(th),sin(th),${g5(CH*w.dz)}*cos(th));}`).join('\n');
const WF=WAVES.map(w=>`{${TH(w)}float f=1.0-smoothstep(${g5(w.L*22)},${g5(w.L*80)},dist);float s=sin(th),c=cos(th),ka=${g5(w.k*w.A)}*f;h+=${g5(w.A)}*s;sl+=ka*c*vec2(${g5(w.dx)},${g5(w.dz)});float q=${g5(CH)}*ka*s;sy+=q;jx+=q*${g5(w.dx*w.dx)};jz+=q*${g5(w.dz*w.dz)};jc+=q*${g5(w.dx*w.dz)};}`).join('\n');

/* a tileable texture baked once: RG = slope of fine ripples, B = their height, A = a lacy foam pattern */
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
#define OCT ${coarse?4:5}
uniform vec3 uSun; uniform float uNight; uniform float uTime; uniform float uSea;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5,s=0.0;for(int i=0;i<OCT;i++){s+=a*vnoise(p);p=p*2.03+vec2(17.3,31.7);a*=0.5;}return s;}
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
  if(d.y>-0.02){                                                                      /* clouds: thin edges catch the light, thick cores stay dark */
    vec2 uv=d.xz/(d.y+0.18)*1.1+vec2(uTime*0.006,uTime*0.003);
    float dens=fbm(uv*1.3)+0.35*fbm(uv*3.1+7.0)-0.2, cov=mix(0.52,0.43,uNight);
    float cl=smoothstep(cov,cov+0.28,dens)*(1.0-0.8*pow(sd,40.0)), thick=smoothstep(cov,cov+0.55,dens), glow=pow(sd,mix(5.0,6.0,uNight));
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
const water=new T.Mesh(polarGrid(coarse?84:104,coarse?112:156,.9,coarse?1.092:1.074),new T.ShaderMaterial({uniforms:U,fog:false,side:T.DoubleSide,
 vertexShader:`uniform float uTime; uniform float uSea; varying vec3 vW; varying vec2 vP;
void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vec2 p=wp.xz; vP=p; float dist=length(cameraPosition.xz-p); vec3 d=vec3(0.0);
${WV}
 wp.xyz+=d*uSea; vW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
 fragmentShader:SKY+`
uniform sampler2D uNoise; varying vec3 vW; varying vec2 vP;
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
 deck:P(0xe9dfcb),sail:P(0xfbf8f1,{side:T.DoubleSide,emissive:0x555555}),lamp:P(0xfff2b0,{emissive:0xffcf55}),maple:P(0xc23a26),pine:P(0x2f5b3b),ink:P(0x262626),orange:P(0xe8862e),land:P(0xffffff,{vertexColors:true})};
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
function lump(r,s,sy){const g=new T.SphereGeometry(r,14,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+Math.sin(x*4.6/r+s)*Math.cos(z*4.2/r+s*1.7)*.16+Math.sin(y*6.2/r+s)*.08;p.setXYZ(i,x*k,y*k*(sy||1),z*k);}g.computeVertexNormals();return g;}
const islandTop=(r,d)=>r*.36*Math.sqrt(Math.max(0,1-(d/r)*(d/r)))+.3;
function islandGeo(r,s){const g=new T.SphereGeometry(r,44,22),p=g.attributes.position,col=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=x/r,nz=z/r;
  const n=Math.sin(nx*3.3+s)*Math.cos(nz*2.9+s*1.7)*.15+Math.sin(nx*7.1+nz*5.3+s*2.3)*.06+Math.sin(nz*11.3-nx*9.1+s)*.025, k=1+n, yy=y*k*.36+.3;
  p.setXYZ(i,x*k,yy,z*k); const hh=yy+n*5;
  if(hh<-.4) col.push(.50,.44,.34); else if(hh<1.6) col.push(.90,.82,.63); else{const m=Math.min(1,(hh-1.6)/(r*.2));col.push(.42-.1*m,.58-.08*m,.30-.06*m);}}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;}
function pine(g,x,z,r,s){const y=islandTop(r,Math.hypot(x,z))-.3;add(g,new T.CylinderGeometry(.18*s,.26*s,2.2*s,6),mat.wood,x,y+1.1*s,z);
 for(let i=0;i<3;i++)add(g,new T.ConeGeometry((1.7-i*.42)*s,2.5*s,9),mat.pine,x,y+(2.6+i*1.5)*s,z);}

const BUILD={
 montreal(g,r){ add(g,new T.CylinderGeometry(.4,.65,6,8),mat.wood,2,8,0); add(g,lump(4.2,1),mat.maple,2,13.6,0); add(g,lump(2.8,2),mat.maple,4.9,11.3,1.5); add(g,lump(2.4,3),mat.maple,-.7,11.5,-1.6);
  add(g,new T.SphereGeometry(1.7,14,10),mat.white,-5.5,6.4,2); add(g,new T.SphereGeometry(1.2,14,10),mat.white,-5.5,8.6,2); add(g,new T.SphereGeometry(.8,12,8),mat.white,-5.5,10.2,2);
  add(g,new T.ConeGeometry(.18,.9,6),mat.orange,-5.5,10.2,2.9).rotation.x=Math.PI/2; add(g,new T.BoxGeometry(2.4,.35,12),mat.wood,0,1.1,-17.5);
  pine(g,7,-5,r,1); pine(g,-3,7,r,.85); return 15; },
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
  pine(g,-6,3,r,.8); return 19.3; }
};
const CFG=window.SAIL||{}, stars=CFG.stars||{};
const ISLES=[
 {id:'montreal',x:0,z:0,r:17,name:'Montréal',sub:'home port',text:'🍁 Where the work happens ☃️'},
 {id:'reef',x:170,z:-90,r:15,pad:11,name:'Reef',sub:'★ '+(stars.Reef||'7.6k'),text:'Infrastructure for continually self-improving agents',href:'https://github.com/Human-Agent-Society/reef',go:'GitHub'},
 {id:'coral',x:-165,z:-120,r:15,name:'CORAL',sub:'★ '+(stars.CORAL||'1.2k'),text:'Autonomous multi-agent evolution for open-ended discovery',href:'https://github.com/Human-Agent-Society/CORAL',go:'GitHub'},
 {id:'coauto',x:-110,z:180,r:14,name:'CoAutoResearch',sub:'★ '+(stars.CoAutoResearch||'119'),text:'Autonomous research experiments with human oversight',href:'https://github.com/YihongT/CoAutoResearch',go:'GitHub'},
 {id:'light',x:150,z:165,r:13,name:'The Lighthouse',sub:(CFG.papers||38)+' papers',text:'Every publication, newest first',href:CFG.pubsUrl||'/publications',go:'Read'}
];
const ORDER=ISLES.slice(1), LIFT=1.5, lbls=$('seaLabels');
ISLES.forEach((d,i)=>{const g=new T.Group();g.position.set(d.x,LIFT,d.z);add(g,islandGeo(d.r,d.x*.01+i*1.7),mat.land);d.top=BUILD[d.id](g,d.r);scene.add(g);d.g=g;d.lit=false;d.pop=0;
 d.fire=glow(g,0,d.top+2.5,0,34,0xffc76a);
 d.mark=new T.Sprite(new T.SpriteMaterial({map:pillarTex,color:0xfff3d6,transparent:true,opacity:0,depthWrite:false,fog:false}));d.mark.center.set(.5,0);d.mark.position.set(0,d.top,0);d.mark.scale.set(16,170,1);g.add(d.mark);
 d.el=document.createElement('div');d.el.className='sea-lbl';const b=document.createElement('b');b.textContent=d.name;const s=document.createElement('span');s.textContent=d.sub;d.el.append(b,s);lbls.appendChild(d.el);});
const BUOYS=[[60,-32],[115,-62],[92,-108],[20,-120],[-80,-112],[-150,-40],[-140,60],[-60,150],[20,185],[90,172],[135,90],[80,30]].map(([x,z],i)=>{
 const m=add(scene,new T.OctahedronGeometry(1.7,0),mat.gold,x,2.4,z);m.userData={x,z,got:false,ph:i,glow:glow(m,0,0,0,9,0xffd27a)};return m;});

/* ---------- boat ---------- */
const boat=new T.Group(); boat.scale.setScalar(1.35); boat.rotation.order='YXZ'; scene.add(boat);
(function(){const s=new T.Shape();s.moveTo(0,3.6);s.quadraticCurveTo(1.35,1.7,1.15,-1.3);s.lineTo(.85,-3);s.lineTo(-.85,-3);s.lineTo(-1.15,-1.3);s.quadraticCurveTo(-1.35,1.7,0,3.6);
 const hg=new T.ExtrudeGeometry(s,{depth:1.2,bevelEnabled:false,curveSegments:12});hg.rotateX(Math.PI/2);
 const p=hg.attributes.position;for(let i=0;i<p.count;i++){if(p.getY(i)<-.6){p.setX(i,p.getX(i)*.42);p.setZ(i,p.getZ(i)*.86);}}hg.computeVertexNormals();
 add(boat,hg,mat.hull,0,.75,0); const dk=new T.ShapeGeometry(s,12);dk.rotateX(Math.PI/2);dk.scale(.88,1,.92);add(boat,dk,P(0xe9dfcb,{side:T.DoubleSide}),0,.79,0);
 add(boat,new T.BoxGeometry(1,.5,1.5),mat.white,0,1.05,-1); add(boat,new T.CylinderGeometry(.07,.1,8.4,8),mat.wood,0,5,.5);
 add(boat,new T.CylinderGeometry(.04,.04,1.5,6),mat.wood,0,1.5,-2.7); add(boat,new T.SphereGeometry(.2,10,8),mat.lamp,0,2.35,-2.7);})();
const lantern=glow(boat,0,2.35,-2.7,7,0xffc070), lampL=new T.PointLight(0xffb060,0,26,2); lampL.position.set(0,2.6,-2.2); boat.add(lampL);
/* a sail is a cloth triangle whose belly is set every frame: it fills to leeward, goes flat head-to-wind, and its leech flutters when it luffs */
function makeSail(par,tack,clew,head,belly){const n=8,cnt=(n+1)*(n+1),pos=new Float32Array(cnt*3),flat=[],idx=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/n,w=1-v,L=k=>(tack[k]+(clew[k]-tack[k])*u)*w+head[k]*v;
  flat.push([L(1),L(2),belly*Math.sin(Math.PI*Math.pow(u,.8))*Math.sqrt(w)*(.35+.65*v),u*(.25+.75*w),u*6+v*3]);}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;idx.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1);}
 const g=new T.BufferGeometry(),attr=new T.BufferAttribute(pos,3);g.setAttribute('position',attr);g.setIndex(idx);
 const m=new T.Mesh(g,mat.sail);m.frustumCulled=false;par.add(m);
 m.shape=(camber,flut,t)=>{for(let i=0;i<cnt;i++){const f=flat[i];pos[i*3]=camber*f[2]+flut*.38*f[3]*Math.sin(f[4]-t*22);pos[i*3+1]=f[0];pos[i*3+2]=f[1];}attr.needsUpdate=true;g.computeVertexNormals();};
 m.shape(-1,0,0);return m;}
const rig=new T.Group(); rig.position.set(0,.8,.5); boat.add(rig);
const mainS=makeSail(rig,[0,.9,0],[0,1.1,-3.7],[0,8.1,0],.75); add(rig,new T.CylinderGeometry(.06,.06,3.8,6),mat.wood,0,.95,-1.9).rotation.x=Math.PI/2;
const jib=new T.Group(); jib.position.set(0,.8,3.3); boat.add(jib); const jibS=makeSail(jib,[0,.4,0],[0,.7,-2.5],[0,6.6,-2.6],.5);
const pen=new T.Group(); pen.position.set(0,9.5,.5); boat.add(pen);
(function(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([0,.35,0,0,-.35,0,0,0,1.7],3));g.computeVertexNormals();add(pen,g,P(0xb23a28,{side:T.DoubleSide,emissive:0x3a0f08}));})();
/* wake and bow spray: flat puffs of foam that lie on the water and spread */
const WN=96, wake=[], UP=new T.Vector3(0,1,0), nrm=new T.Vector3();
for(let i=0;i<WN;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:foamTex,transparent:true,opacity:0,depthWrite:false,fog:false}));m.visible=false;scene.add(m);
 wake.push({m,life:0,rate:.3,vx:0,vz:0,s0:2,s1:8,op:.6,spin:new T.Quaternion().setFromAxisAngle(UP,rnd()*6.283)});}
function puff(x,z,vx,vz,rate,s0,s1,op){const w=wake[S.wi=(S.wi+1)%WN];w.life=1;w.rate=rate;w.vx=vx;w.vz=vz;w.s0=s0;w.s1=s1;w.op=op;w.m.visible=true;w.m.position.set(x,0,z);}

/* ---------- state and interface ---------- */
const MAXV=20, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), clamp1=x=>Math.max(-1,Math.min(1,x));
/* boat speed by angle to the true wind: almost nothing head-to-wind, fastest on a reach, a little slower dead downwind */
const polar=a=>a<.38?.1:a<.9?.1+(a-.38)/.52*.62:a<1.9?.72+(a-.9)*.28:1-(a-1.9)/(Math.PI-1.9)*.22;
const look=new T.Vector3(0,4,-20), v3=new T.Vector3();
const hud=$('seaHud'),stat=$('seaStat'),arrow=$('seaArrow'),card=$('seaCard'),hint=$('seaHint'),startEl=$('seaStart'),goal=$('seaGoal'),goalTx=$('seaGoalText'),toArrow=$('seaTo');
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;
const clock=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function hour(k){U.uNight.value=k;S.sea=U.uSea.value=DAY.sea+(NIGHT.sea-DAY.sea)*k;U.uSun.value.copy(DAY.dir).lerp(NIGHT.dir,k).normalize();scene.fog.color.copy(DAY.fog).lerp(NIGHT.fog,k);
 sunL.color.copy(DAY.sun).lerp(NIGHT.sun,k);sunL.intensity=DAY.sunI+(NIGHT.sunI-DAY.sunI)*k;sunL.position.copy(U.uSun.value).multiplyScalar(200);
 hemi.color.copy(DAY.sky).lerp(NIGHT.sky,k);hemi.groundColor.copy(DAY.gnd).lerp(NIGHT.gnd,k);hemi.intensity=DAY.hemI+(NIGHT.hemI-DAY.hemI)*k;lampL.intensity=.25+1.1*k;mat.sail.emissive.setScalar(.33-.21*k);}
S.night=isDark()?1:0; hour(S.night);

function resize(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=w/h<1?64:50;cam.updateProjectionMatrix();}
new ResizeObserver(resize).observe(box); resize();

function showCard(title,text,btn){card.textContent='';if(!title){card.hidden=true;return;}
 const tx=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=title;s.textContent=text;tx.append(b,s);card.appendChild(tx);if(btn)card.appendChild(btn);card.hidden=false;}
function islandCard(d){let a=null;if(d.href){a=document.createElement('a');a.className='chip';a.href=d.href;a.textContent=d.go+' →';if(/^https?:/.test(d.href)){a.target='_blank';a.rel='noopener';}else a.addEventListener('click',stop);}showCard(d.name,d.text,a);}
function stats(){stat.textContent=`${S.stage}/${ORDER.length} beacons · ★ ${S.got} · ${clock(S.time)}`;}
function lightUp(d){d.lit=true;d.pop=1;d.el.classList.add('seen');S.stage++;S.hold=0;islandCard(d);stats();
 if(S.stage===ORDER.length){S.done=true;let best=0;try{best=+localStorage.getItem('yt-sail-best')||0;if(!best||S.time<best){best=S.time;localStorage.setItem('yt-sail-best',String(S.time));}}catch(e){}
  setTimeout(()=>{if(!S.done)return;const b=document.createElement('button');b.className='chip';b.type='button';b.textContent='Sail again';b.addEventListener('click',()=>{reset();start();});
   showCard('All four beacons are lit',`${clock(S.time)} at sea${best&&best<S.time?' · best '+clock(best):''} · ★ ${S.got}/${BUOYS.length}`,b);},2600);}}
function reset(){Object.assign(S,{x:0,z:-40,h:1.86,v:0,steer:0,near:null,got:0,irons:0,stage:0,time:0,hold:0,done:false});ISLES.forEach(d=>{d.lit=false;d.pop=0;d.el.classList.remove('seen');});BUOYS.forEach(b=>{b.userData.got=false;b.visible=true;});showCard(null);}

function update(dt){S.t+=dt;const t=S.t, wind=WIND+Math.sin(t*.045)*.22;          /* the direction the true wind blows from; it backs and veers a little */
 U.uTime.value=t; const want=isDark()?1:0; if(Math.abs(want-S.night)>.001){S.night+=(want-S.night)*Math.min(1,dt*1.6);hour(S.night);}
 if(S.active){S.h=wrap(S.h-S.steer*dt*(.55+.6*Math.min(1,S.v/MAXV))); if(!S.done)S.time+=dt;
  if(Math.hypot(S.x,S.z)>340) S.h=wrap(S.h+wrap(Math.atan2(-S.x,-S.z)-S.h)*dt*1.2);}
 const rel=wrap(wind-S.h), a=Math.abs(rel), target=S.active?MAXV*polar(a):0; S.v+=(target-S.v)*dt*(target>S.v?.7:1.1);
 const fx=Math.sin(S.h), fz=Math.cos(S.h), px=fz, pz=-fx, sp=S.v/MAXV;              /* (fx,fz) points ahead, (px,pz) to port */
 S.x+=fx*S.v*dt; S.z+=fz*S.v*dt;
 let near=null;
 for(const d of ISLES){const dx=S.x-d.x,dz=S.z-d.z,dist=Math.hypot(dx,dz),min=d.r*.93+2.5+(d.pad||0);
  if(dist<min){S.x=d.x+dx/dist*min;S.z=d.z+dz/dist*min;S.v*=.9;}
  if(dist<d.r+30) near=d;}
 /* the goal: the next unlit beacon; it lights after a moment alongside */
 const tgt=S.active&&!S.done?ORDER[S.stage]:null;
 if(tgt){const dx=tgt.x-S.x,dz=tgt.z-S.z,dist=Math.max(0,Math.hypot(dx,dz)-tgt.r);
  if(near===tgt){S.hold+=dt;if(S.hold>.8)lightUp(tgt);}else S.hold=Math.max(0,S.hold-dt*2);
  goalTx.textContent=S.hold>0&&near===tgt?`${tgt.name} · lighting the beacon…`:`${tgt.name} · ${Math.round(dist)} m`;
  toArrow.style.transform=`rotate(${(-wrap(Math.atan2(dx,dz)-S.h)*57.3).toFixed(0)}deg)`;goal.hidden=false;}
 else if(S.active){goalTx.textContent='All four beacons are lit';toArrow.style.transform='rotate(0deg)';}
 if(S.active&&near!==S.near){S.near=near;if(!S.done){if(near&&(near.lit||near.id==='montreal'))islandCard(near);else if(!near)showCard(null);}}
 for(const d of ISLES){const isT=d===tgt,pulse=.5+.5*Math.sin(t*2.2);d.pop=Math.max(0,d.pop-dt*.7);
  d.mark.material.opacity+=((isT?.35+.3*pulse:0)-d.mark.material.opacity)*Math.min(1,dt*3);
  d.fire.material.opacity+=((d.lit?(.55+.4*S.night)*(.85+.15*Math.sin(t*7+d.x)):0)-d.fire.material.opacity)*Math.min(1,dt*3);d.fire.scale.setScalar(34+d.pop*60);}
 for(const b of BUOYS){const u=b.userData;if(u.got)continue;b.position.y=2.6+wave(u.x,u.z,t)+Math.sin(t*2+u.ph)*.25;b.rotation.y=t*1.5+u.ph;u.glow.material.opacity=.25+.55*S.night;
  if(S.active&&Math.hypot(S.x-u.x,S.z-u.z)<5.5){u.got=true;b.visible=false;S.got++;}}

 /* ---- the rig. The wind felt on board is the true wind minus the boat's own motion, so it draws ahead as the boat speeds up. ---- */
 const ax=-Math.sin(wind)-fx*sp*.45, az=-Math.cos(wind)-fz*sp*.45, awa=wrap(Math.atan2(-ax,-az)-S.h), aa=Math.abs(awa);   /* awa: where it comes from, off the bow; + is port */
 if(aa<Math.PI-.3) S.side=awa<0?-1:1;                                               /* by the lee the boom holds until the wind is well round the stern, then it gybes */
 const trim=S.active?Math.min(1.45,Math.max(.06,(aa-.35)*.62)):Math.min(1.45,aa*.9); /* the sheet: nearly amidships close-hauled, about 45 degrees on a beam reach, square on a run */
 S.boomV+=((S.side*trim-S.boom)*(5+30*Math.abs(Math.sin(awa-S.boom)))-S.boomV*5.5)*dt; S.boom+=S.boomV*dt;   /* the wind drives the boom out to the end of its sheet */
 const fill=clamp1(Math.sin(awa-S.boom)*2.6), slack=S.active?1:.3;                   /* how hard the wind presses the cloth, and from which side */
 S.cam+=(-fill-S.cam)*Math.min(1,dt*7); S.flut+=((1-Math.abs(fill))*slack-S.flut)*Math.min(1,dt*5);
 const jt=(aa>2.55?-S.side:S.side)*Math.min(1.15,trim*.85+.04);                      /* on a run the jib is blanketed by the main, so it is set on the other side */
 S.jibV+=((jt-S.jib)*(5+26*Math.abs(Math.sin(awa-S.jib)))-S.jibV*5.5)*dt; S.jib+=S.jibV*dt;
 const jfill=clamp1(Math.sin(awa-S.jib)*2.6); S.jcam+=(-jfill-S.jcam)*Math.min(1,dt*7);
 rig.rotation.y=S.boom+S.flut*Math.sin(t*15)*.05; jib.rotation.y=S.jib+S.flut*Math.sin(t*17+1)*.07;
 mainS.shape(S.cam,S.flut,t); jibS.shape(S.jcam,(1-Math.abs(jfill))*slack,t+3);
 pen.rotation.y=Math.atan2(ax,az)-S.h+Math.sin(t*9)*.12;

 /* ---- the hull sits on the swell and takes its slope; the sails heel it to leeward ---- */
 const hC=wave(S.x,S.z,t), hF=wave(S.x+fx*4.5,S.z+fz*4.5,t), hB=wave(S.x-fx*4.5,S.z-fz*4.5,t), hP=wave(S.x+px*2.2,S.z+pz*2.2,t), hS=wave(S.x-px*2.2,S.z-pz*2.2,t), kk=Math.min(1,dt*5);
 S.pitch+=(Math.atan2(hB-hF,9)*.85-S.pitch)*kk; S.roll+=(Math.atan2(hP-hS,4.4)*.7+fill*(.06+.16*sp)*Math.sin(aa)-S.roll)*kk;
 boat.position.set(S.x,(hC*2+hF+hB+hP+hS)/6-.1,S.z); boat.rotation.set(S.pitch,S.h,S.roll); lantern.material.opacity=.35+.6*S.night;
 /* wake astern, spray thrown off the bow at speed */
 S.wt+=dt; if(S.wt>.05&&S.v>2){S.wt=0;const sg=(++S.wn)&1?1:-1;
  puff(S.x-fx*4.3+px*sg*.7,S.z-fz*4.3+pz*sg*.7,px*sg*1.5-fx*.5,pz*sg*1.5-fz*.5,.34,1.8,8,.55);
  if(sp>.4&&S.wn%2===0)puff(S.x+fx*4.5+px*sg*.9,S.z+fz*4.5+pz*sg*.9,px*sg*4.5+fx*S.v*.3,pz*sg*4.5+fz*S.v*.3,1.6,1.2,4,.7);}
 for(const w of wake){if(w.life<=0)continue;w.life-=dt*w.rate;if(w.life<=0){w.m.visible=false;continue;}const p=w.m.position;p.x+=w.vx*dt;p.z+=w.vz*dt;const y0=wave(p.x,p.z,t);p.y=y0+.3;
  nrm.set(y0-wave(p.x+2,p.z,t),2,y0-wave(p.x,p.z+2,t)).normalize();w.m.quaternion.setFromUnitVectors(UP,nrm).multiply(w.spin);
  w.m.scale.setScalar(w.s0+(1-w.life)*(w.s1-w.s0));w.m.material.opacity=Math.min(1,w.life*1.8)*w.op*(1-.35*S.night);}
 /* camera: chase from a little to windward when sailing, slow orbit when idle */
 const k=1-Math.exp(-dt*2.4); S.camSide+=(S.side*5-S.camSide)*Math.min(1,dt*.8);
 if(S.active){v3.set(S.x-fx*28+px*S.camSide,boat.position.y*.5+10.5,S.z-fz*28+pz*S.camSide);cam.position.lerp(v3,k);v3.set(S.x+fx*14,boat.position.y*.6+5,S.z+fz*14);look.lerp(v3,k);}
 else{const o=t*.06+2.9;v3.set(-6+Math.cos(o)*58,12,-16+Math.sin(o)*58);cam.position.lerp(v3,S.t<.1?1:k);v3.set(-2,8,-14);look.lerp(v3,S.t<.1?1:k);}
 cam.position.y=Math.max(cam.position.y,wave(cam.position.x,cam.position.z,t)+3); cam.lookAt(look); dome.position.copy(cam.position); water.position.set(cam.position.x,0,cam.position.z);
 const lh=ISLES[4]; lh.g.userData.sweep.rotation.y=t*.55; lh.g.userData.beams.forEach(m=>{m.material.opacity+=((lh.lit?.12+.45*S.night:0)-m.material.opacity)*Math.min(1,dt*2);}); ISLES[3].g.userData.ring.rotation.z=t*.3;
 /* labels */
 const W=box.clientWidth,H=box.clientHeight;
 for(const d of ISLES){v3.set(d.x,d.top+LIFT+8,d.z).project(cam);const dist=Math.hypot(cam.position.x-d.x,cam.position.z-d.z);
  const on=v3.z<1&&dist<620&&v3.x>-1.1&&v3.x<1.1; d.el.style.opacity=on?Math.min(1,(620-dist)/160):0;
  if(on) d.el.style.transform=`translate(-50%,-100%) translate(${((v3.x*.5+.5)*W).toFixed(1)}px,${((-v3.y*.5+.5)*H).toFixed(1)}px)`;}
 if(S.active){arrow.style.transform=`rotate(${(-rel*57.3).toFixed(0)}deg)`; stats(); S.irons=a<.38?S.irons+dt:0; hint.hidden=!(S.irons>1.2&&card.hidden);}
}

/* ---------- loop: runs only while the game is on screen ---------- */
let raf=0,last=0,visible=false;
function frame(now){raf=0;if(!visible)return;const dt=Math.min(.05,(now-last)/1000||.016);last=now;update(dt);renderer.render(scene,cam);if(S.active||!reduce)raf=requestAnimationFrame(frame);}
const kick=()=>{if(!raf&&visible){last=performance.now();raf=requestAnimationFrame(frame);}};
new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible)kick();else if(S.active)stop();},{threshold:.05}).observe(box);
new MutationObserver(kick).observe(root,{attributes:true,attributeFilter:['data-theme']});

/* ---------- controls: keys, the two round buttons, or press the left / right half of the sea ---------- */
const keys={}, small=()=>coarse||innerWidth<=700;
function start(){if(S.done)reset();S.active=true;startEl.hidden=true;hud.hidden=false;goal.hidden=false;$('seaExit').hidden=false;box.classList.add('on');hint.textContent='Head to wind: the sails are flapping and the boat has stopped. Bear away to fill them.';
 if(small()){sec.style.minHeight=sec.offsetHeight+'px';box.classList.add('full');root.style.overflow='hidden';}
 canvas.focus({preventScroll:true});stats();kick();}
function stop(){S.active=false;S.steer=0;keys.l=keys.r=0;S.near=null;showCard(null);hint.hidden=true;startEl.hidden=false;hud.hidden=true;goal.hidden=true;$('seaExit').hidden=true;box.classList.remove('on','full');root.style.overflow='';sec.style.minHeight='';
 $('seaGo').textContent=S.done?'Sail again':'Keep sailing';kick();}
$('seaGo').addEventListener('click',start); $('seaExit').addEventListener('click',stop);
const setSteer=()=>{S.steer=(keys.r?1:0)-(keys.l?1:0);};
addEventListener('keydown',e=>{if(!S.active)return;const k=e.key.toLowerCase();
 if(k==='arrowleft'||k==='a'){keys.l=1;e.preventDefault();}else if(k==='arrowright'||k==='d'){keys.r=1;e.preventDefault();}else if(k==='escape'){stop();return;}else return;setSteer();});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();if(k==='arrowleft'||k==='a')keys.l=0;else if(k==='arrowright'||k==='d')keys.r=0;else return;setSteer();});
const hold=(el,side)=>{const off=()=>{keys.l=keys.r=0;setSteer();};
 el.addEventListener('pointerdown',e=>{if(!S.active)return;e.preventDefault();const k=side||((e.clientX-box.getBoundingClientRect().left)<box.clientWidth/2?'l':'r');keys.l=keys.r=0;keys[k]=1;setSteer();});
 el.addEventListener('pointerup',off);el.addEventListener('pointerleave',off);el.addEventListener('pointercancel',off);};
hold($('seaL'),'l'); hold($('seaR'),'r'); hold(canvas,null);
})();
