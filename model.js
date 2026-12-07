const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,D2R=Math.PI/180,LOG=x=>10*Math.log10(x);
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296}}
const SC={REST:[140,152,170],ABSORB:[78,190,150],HUSH:[242,165,65],LIGHT:[91,141,239],QUEUED:[200,120,220],FALLBACK:[255,80,70],SAFE:[240,240,240]};
const SNAME={REST:'Rest',ABSORB:'Absorb',HUSH:'Hush',LIGHT:'Light-limited',QUEUED:'Queued',FALLBACK:'Fallback',SAFE:'Safe'};

/* =================== MODEL =================== */
const ROOM={W:16,D:10,H:3.6};ROOM.V=ROOM.W*ROOM.D*ROOM.H;
const A_ROOM=25,AMB=38,PHI_HARD=75,P_MOVE=3.5,P_STBY=.15,E_ELEC=350,SAFE_PHI=30,SPRING=4,K4=2/(4*Math.PI);
const FELT={9:.65,12:.8,24:.95},LED_LUX=250,LED_W=3;
const DEF={size:1,T1:57,T2:66,hyst:2,tau:8,antic:10,speed:30,phiMax:70,luxMin:300,budget:120,felt:12,cue:.5,comfort:65,hubLed:0};
const VDEF={occ:30,act:.4,day:300};
const TABLES=[];for(let r=0;r<3;r++)for(let c=0;c<4;c++)TABLES.push({x:2.6+c*3.6,y:2.2+r*2.8});TABLES.push({x:15.25,y:5,counter:1});
const SEATS=[];TABLES.forEach((t,g)=>{if(t.counter){for(let k=0;k<8;k++)SEATS.push({x:15.25,y:1.6+k*.97,g})}else[[-.55,-.62],[0,-.62],[.55,-.62],[-.55,.62],[0,.62],[.55,.62]].forEach(o=>SEATS.push({x:t.x+o[0],y:t.y+o[1],g}))});

function makeWorld(P,V,o={}){const R=rng(o.seed||11),R2=rng((o.seed||11)*7+3);
 const order=SEATS.map((s,i)=>i);for(let i=order.length-1;i>0;i--){const j=(R()*(i+1))|0;const t=order[i];order[i]=order[j];order[j]=t}
 const people=order.map(i=>({x:SEATS[i].x,y:SEATS[i].y,g:SEATS[i].g,talk:false,tt:R()*3,Lw:66,lvl:40,loud:false,ph:R()*6}));
 const w={P:{...P},V:{...V},R,R2,people,mods:[],t:0,warm:o.warm==null?10:o.warm,Lbg:45,RT:1,A:50,rev:1,T:[],rule:o.rule||2,off:!!o.off,powerCut:false,pw:0,phiCap:75,E0:650,luxMin:650,comfort:1,moved:0,nMove:0};
 build(w);resetStats(w);return w}
function build(w){w.mods=[];if(w.off){w.nx=w.ny=0;return}const s=w.P.size,nx=Math.max(1,Math.floor(ROOM.W/s+1e-6)),ny=Math.max(1,Math.floor(ROOM.D/s+1e-6));
 w.nx=nx;w.ny=ny;w.ox=(ROOM.W-nx*s)/2;w.oy=(ROOM.D-ny*s)/2;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)w.mods.push({i,j,k:j*nx+i,x:w.ox+(i+.5)*s,y:w.oy+(j+.5)*s,phi:0,tgt:0,tgtRaw:0,pend:0,pt:0,lv:-1,M:NaN,heat:0,raw:45,read:45,tru:45,st:'REST',flag:'ok',lim:false,q:false,mv:false,cue:false,alive:true,stuck:false,cyc:0,ls:0,idle:9,lux:0,A:0,sx:0,sy:0});
 w.mods.forEach(m=>{m.nb=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>{const ii=m.i+a,jj=m.j+b;return ii>=0&&jj>=0&&ii<nx&&jj<ny?jj*nx+ii:-1}).filter(k=>k>=0)})}
function resetStats(w){w.st={t:0,led:0,n:0,L:0,cN:0,cOk:0,rt:0,phi:0,pw:0,lux:0,cyc:0,hush:0,lim:0,peak:0}}
function modAt(w,x,y){if(!w.mods.length)return null;const s=w.P.size,i=cl(Math.floor((x-w.ox)/s),0,w.nx-1),j=cl(Math.floor((y-w.oy)/s),0,w.ny-1);return w.mods[j*w.nx+i]}

function step(w,dt){
 const P=w.P,V=w.V,R=w.R,ms=w.mods,ps=w.people,occ=cl(Math.round(V.occ),0,ps.length),v2=w.rule===2;w.t+=dt;
 const gc=new Array(TABLES.length).fill(0);for(let k=0;k<occ;k++)gc[ps[k].g]++;
 // absorption
 const fe=FELT[P.felt]||.8,s2=P.size*P.size,sH=Math.sin(PHI_HARD*D2R);let A=A_ROOM+.45*occ;
 for(const m of ms){m.A=s2*fe*(.3+1.2*Math.sin(m.phi*D2R)/sH);A+=m.A}
 w.A=A;w.RT=.161*ROOM.V/A;
 // voices (Lombard: voices react to last step's room level)
 const T=[];let Ws=0;
 for(let k=0;k<occ;k++){const p=ps[k];p.tt-=dt;
  if(p.tt<=0){const pr=p.loud?.95:gc[p.g]>1?V.act*.6:V.act*.12;p.talk=R()<pr;p.tt=p.talk?1.5+R()*3.5:.8+R()*2.5}
  if(p.talk){const m=w.off?null:modAt(w,p.x,p.y),cue=m&&m.cue?P.cue*3:0;
   p.Lw=cl(62+4*V.act+(p.loud?8:0)+Math.min(12,.3*Math.max(0,w.Lbg-55))-cue,55,92);const q=Math.pow(10,p.Lw/10);T.push({x:p.x,y:p.y,q,p});Ws+=q}}
 const rev=Ws*4/A+Math.pow(10,AMB/10);w.rev=rev;w.T=T;w.Lbg=LOG(rev);
 if(!w.off){
  // SENSE
  const dz2=Math.pow(ROOM.H-.4-1.2,2);
  for(const m of ms){let e=rev;for(const t of T){const dx=t.x-m.x,dy=t.y-m.y;e+=t.q*K4/(dx*dx+dy*dy+dz2)}m.tru=LOG(e);m.raw=!m.alive?NaN:m.stuck?96:m.tru+(w.R2()-.5)*1.2;if(w.ext&&w.ext.ids.has(m.k))m.raw=w.ext.db}
  for(const m of ms){const nv=[];for(const k of m.nb){const r=ms[k].raw;if(r===r)nv.push(r)}nv.sort((a,b)=>a-b);const med=nv.length?nv[nv.length>>1]:NaN;
   if(m.raw!==m.raw){m.flag='dead';m.read=med}else if(!(w.ext&&w.ext.ids.has(m.k))&&nv.length>=2&&Math.abs(m.raw-med)>15){m.flag='conflict';m.read=med}else{m.flag='ok';m.read=m.raw}}
  // DECIDE
  const E0=E_ELEC+V.day;w.E0=E0;const Lx=P.hubLed?LED_LUX:0,den=.75*E0-Lx,covMax=den<=0?1:(E0-P.luxMin)/den,sMax=Math.min(1,Math.sqrt(Math.max(0,covMax))/.95);
  const pmax=Math.min(P.phiMax,PHI_HARD),phiCap=Math.min(pmax,Math.asin(sMax)/D2R);w.phiCap=phiCap;
  const h=v2?P.hyst/2:0,tau=v2?P.tau:0;
  for(const m of ms){
   if(m.read!==m.read){m.st='REST';m.tgtRaw=SAFE_PHI;m.tgt=Math.min(SAFE_PHI,phiCap);m.lim=false;m.cue=false;continue}
   if(m.M!==m.M)m.M=m.read;
   m.M=tau>0?m.M+(m.read-m.M)*Math.min(1,dt/tau):m.read;const L=m.M;
   if(v2){if(L>P.T2)m.heat=Math.min(1,m.heat+dt/25);else m.heat=Math.max(0,m.heat-dt/(40+P.tau*4))}else m.heat=0;
   let s=m.st;
   if(s==='REST'&&L>P.T1+h)s='ABSORB';
   if(s==='ABSORB'){if(L>P.T2+h)s='HUSH';else if(L<P.T1-h)s='REST'}
   else if(s==='HUSH'&&L<P.T2-h)s=L<P.T1-h?'REST':'ABSORB';
   const f=cl((L-P.T1)/Math.max(1,P.T2-P.T1),0,1);
   let t;
   if(v2){if(s==='ABSORB'){const NL=4;if(m.lv<0||f<(m.lv-.2)/NL||f>(m.lv+1.2)/NL)m.lv=cl(Math.floor(f*NL),0,NL-1)}else m.lv=-1;
    t=s==='REST'?0:s==='HUSH'?pmax:pmax*(.2+.6*(m.lv+.5)/4);t=Math.min(pmax,t+P.antic*Math.round(m.heat*2)/2)}
   else t=s==='REST'?0:s==='HUSH'?pmax:pmax*(.2+.6*f);
   const ch=s!==m.st;m.st=s;
   if(!v2||ch)m.tgtRaw=t;
   else if(Math.abs(t-m.tgtRaw)>4){if(Math.abs(t-m.pend)<=4)m.pt+=dt;else{m.pend=t;m.pt=0}if(m.pt>=2.5){m.tgtRaw=t;m.pt=0}}
   else m.pt=0;
   m.lim=m.tgtRaw>phiCap+.01;m.tgt=Math.min(m.tgtRaw,phiCap);m.cue=s==='HUSH';
  }
  // RESPOND (motors under a power budget)
  const nMove=w.powerCut?0:Math.max(0,Math.floor((P.budget-P_STBY*ms.length)/P_MOVE));let moved=0;
  if(w.powerCut){for(const m of ms){const e=SAFE_PHI-m.phi;m.phi+=Math.sign(e)*Math.min(Math.abs(e),SPRING*dt);m.cue=false;m.mv=false;m.q=false}}
  else{const cand=[];for(const m of ms){m.mv=false;m.q=false;if(Math.abs(m.tgt-m.phi)>.5)cand.push(m);else m.idle+=dt}
   cand.sort((a,b)=>Math.abs(b.tgt-b.phi)-Math.abs(a.tgt-a.phi));
   for(let k=0;k<cand.length;k++){const m=cand[k];
    if(k<nMove){const e=m.tgt-m.phi,sg=Math.sign(e);m.phi+=sg*Math.min(Math.abs(e),P.speed*dt);m.mv=true;moved++;if(m.idle>.6||sg!==m.ls){m.cyc++;if(w.t>w.warm)w.st.cyc++}m.ls=sg;m.idle=0}
    else{m.q=Math.abs(m.tgt-m.phi)>2;m.idle+=dt}}}
  w.moved=moved;w.nMove=nMove;w.pw=w.powerCut?0:P_STBY*ms.length+moved*P_MOVE;
  let lm=1e9,lw=0;for(const m of ms){const c=Math.pow(.95*Math.sin(m.phi*D2R),2);m.lux=E0*(1-.75*c)+Lx*c;lw+=Lx?LED_W*c:0;if(m.lux<lm)lm=m.lux}w.luxMin=lm;w.ledW=lw;
 }
 // comfort at each person (others' voices + room)
 let ok=0;for(let k=0;k<occ;k++){const p=ps[k];let e=rev;for(const t of T){if(t.p===p)continue;const dx=t.x-p.x,dy=t.y-p.y;e+=t.q*K4/Math.max(.36,dx*dx+dy*dy)}p.lvl=LOG(e);if(p.lvl<=P.comfort)ok++}
 w.comfort=occ?ok/occ:1;
 if(w.t>w.warm){const s=w.st;s.t+=dt;s.n++;s.L+=w.Lbg;s.cN+=occ;s.cOk+=ok;s.rt+=w.RT;s.pw+=w.pw;s.peak=Math.max(s.peak,w.Lbg);
  if(ms.length){let ph=0,hu=0,li=0;for(const m of ms){ph+=m.phi;if(m.st==='HUSH')hu++;if(m.lim)li++}s.phi+=ph/ms.length;s.hush+=hu/ms.length;s.lim+=li/ms.length;s.lux+=w.luxMin;s.led+=w.ledW||0}}
}
function summarize(w){const s=w.st,n=Math.max(1,s.n);return{comfort:s.cN?s.cOk/s.cN:1,L:s.L/n,peak:s.peak,rt:s.rt/n,phi:s.phi/n,pw:s.pw/n,lux:s.lux/n,hush:s.hush/n,lim:s.lim/n,led:s.led/n,cyc:w.mods.length&&s.t>0?s.cyc/w.mods.length/s.t*3600:0,mods:w.mods.length}}
function dstate(w,m){return w.powerCut?'SAFE':m.flag!=='ok'?'FALLBACK':m.q?'QUEUED':m.lim?'LIGHT':m.st}
function gstate(w){const ms=w.mods,n=Math.max(1,ms.length),c={REST:0,ABSORB:0,HUSH:0,LIGHT:0,QUEUED:0,FALLBACK:0,SAFE:0};let ph=0;ms.forEach(m=>{c[dstate(w,m)]++;ph+=m.phi});ph/=n;const occ=Math.round(w.V.occ);let k,d,col;
 if(w.powerCut){k='SAFE MODE';d='Power lost. Return springs bring every petal to a 30° half-bloom, with no motor needed.';col='#F0F0F0'}
 else if(c.FALLBACK/n>.02){k='RECOVERY';d=`${c.FALLBACK} modules distrust their own microphone and use their neighbours' median.`;col='#FF5046'}
 else if(occ===0){k='IDLE';d='Nobody is talking. Petals rest closed; full light reaches the desks.';col='#8C98AA'}
 else if(w.Lbg>w.P.T2+3&&ph>.85*w.phiCap){k='AT CAPACITY';d='Fully bloomed and still loud. The amber glow asks the room to soften.';col='#FF5A36'}
 else if(c.LIGHT/n>.25){k='LIGHT-LIMITED';d=`Desks would drop below ${w.P.luxMin} lux. Bloom is capped at ${w.phiCap.toFixed(0)}°.`;col='#5B8DEF'}
 else if(c.HUSH/n>.2){k='HUSH';d='Loud zones are fully bloomed and glow amber as a cue.';col='#F2A541'}
 else if(c.ABSORB+c.HUSH+c.LIGHT>0){k='ABSORB';d='Petals open only above the conversations that need it.';col='#4EBE96'}
 else{k='LISTENING';d='Voices are below the quiet threshold. The canopy waits.';col='#8C98AA'}
 return{k,d,c,ph,col}}
const SCN={
 balanced:{V:{occ:30,act:.4,day:300},cap:'<b>Balanced</b>: an ordinary afternoon. 30 people, normal conversation, daylight. Petals should bloom only above talking tables.'},
 extreme:{V:{occ:78,act:.9,day:0},cap:'<b>Extreme</b>: an evening event. 78 people, lively, no daylight. The light floor caps the bloom; watch for AT CAPACITY and the amber cue. Then press <b>Hub light (v3)</b>.'},
 failure:{V:{occ:40,act:.5,day:250},dead:.25,stuck:2,budget:30,cap:'<b>Failure</b>: 25% of microphones dead, 2 stuck at 96 dB, power budget cut to 30 W. Red = modules voting with their neighbours.'}};
function applyScn(w,k){const s=SCN[k];Object.assign(w.V,s.V);w.powerCut=false;w.mods.forEach(m=>{m.alive=true;m.stuck=false});
 if(s.dead){const R=rng(99);w.mods.forEach(m=>{if(R()<s.dead)m.alive=false});const al=w.mods.filter(m=>m.alive);for(let i=0;i<s.stuck&&al.length;i++)al[(al.length*(.3+.4*i))|0].stuck=true}
 if(s.budget!=null)w.P.budget=s.budget}

export {ROOM,DEF,VDEF,TABLES,SEATS,makeWorld,step,applyScn,dstate,SC};
