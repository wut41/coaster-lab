// ---- 2. ⚡ RUSH MODE ------------------------------------------------------------------------------------------
// You drive the train: hold BOOST (right button, Space, ↑, W) to speed up, BRAKE (left button, ↓, S) to slow down. Lift
// hills, launches, block brakes and the station stay automatic. Every ride gets glowing gates where the track turns
// hard: go into one too fast and the riders get crushed by the G-forces, the stress meter fills and you WIPE OUT
// (the train is slowed and 1.5 s is added). Beat the target times for ★ ★★ ★★★, chase your best time with split
// deltas, and win coins + XP the first time you earn each star. A different "Daily Rush" ride pays double each day.
// How the limits work: before a run the ride is simulated once at its normal speed (same physics() as the game) and
// once with a perfect driver. Each point of track gets a G-force budget a bit above what it normally pulls; the
// stars come from the normal lap time and the perfect driver's time, so ★★★ is always reachable on every ride.
// physics() is unchanged: Rush adds its push or brake after each fixed physics step, only in free-running track.
const RU={on:false,phase:'off',bK:0,kK:0,bP:0,kP:0,t:0,stress:0,wipes:0,cpN:40,cp:[],cpI:0,ride:-1,prof:null,el:null,s0:0,shake:0,camPrev:'chase',opsPrev:null,res:null,warn:0,close:0,flash:0,tok:0,last:0,hudT:0,marks:null};
const RUB=7.2,RUK=9.5;// boost and brake (m/s²)
function cleanRush1110(o){const r={rides:{},total:0,ms:{},daily:{},plays:0};if(!o||typeof o!=='object')return r;
 if(o.rides&&typeof o.rides==='object')for(const k of Object.keys(o.rides).slice(0,200)){if(k==='__proto__'||k==='constructor'||k==='prototype')continue;const x=o.rides[k];if(!x||typeof x!=='object')continue;const st=Math.max(0,Math.min(3,Math.floor(+x.st||0))),b=+x.b;
  const cp=Array.isArray(x.cp)?x.cp.slice(0,60).map(n=>{n=+n;return isFinite(n)&&n>0?n:0}):[];r.rides[String(k).slice(0,60)]={st,b:isFinite(b)&&b>0&&b<3600?b:0,cp,n:Math.max(0,Math.floor(+x.n||0))}}
 if(o.ms&&typeof o.ms==='object')for(const k of ['10','25','50','all'])if(o.ms[k])r.ms[k]=1;
 if(o.daily&&typeof o.daily==='object'){const d=String(o.daily.d||'').slice(0,10);if(/^\d{4}-\d\d-\d\d$/.test(d))r.daily={d,done:!!o.daily.done}}
 r.plays=Math.max(0,Math.floor(+o.plays||0));r.total=Object.keys(r.rides).reduce((a,k)=>a+(k.startsWith('custom:')?0:r.rides[k].st),0);return r}
const rushTot1120=R=>Object.keys(R).reduce((a,k)=>a+(k.startsWith('custom:')?0:R[k].st),0);
const RUS=cleanRush1110(LS1110('rush',null));RUS.total=rushTot1120(RUS.rides);const saveRush1110=()=>{const ks=Object.keys(RUS.rides).filter(k=>k.startsWith('custom:'));if(ks.length>30)ks.slice(0,ks.length-30).forEach(k=>delete RUS.rides[k]);RUS.total=rushTot1120(RUS.rides);SS1110('rush',RUS)};
const dayKey1110=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function rushRides1110(){const o=[];RIDES.forEach((d,i)=>{if(i===CI)return;if(d.secret&&!(typeof secOpen7==='function'&&secOpen7(d.secret)))return;o.push(i)});return o}
function dailyRide1110(){const L_=RIDES.map((d,i)=>i).filter(i=>i!==CI&&!RIDES[i].secret);const k=dayKey1110();let h=2166136261;for(let i=0;i<k.length;i++){h^=k.charCodeAt(i);h=Math.imul(h,16777619)}return L_[(h>>>0)%L_.length]}
const rushName1110=i=>(ride(i)||{}).name||'';
// 10.12: your own coaster can be raced from the builder's playtest. Its times are kept per design (a hash of its pieces),
// so a changed coaster starts fresh. Custom runs never count toward the star total, milestones or coins (no farming).
const rushHash1120=()=>{let h=2166136261;const t=JSON.stringify((typeof D!=='undefined'&&D&&D.els)||[]);for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)};
const rushKey1110=i=>i===CI?'custom:'+rushHash1120():rushName1110(i);
const rushMine1120=()=>RU.ride===CI;
const fmtR1110=t=>{if(!(t>0))return '–';const m=Math.floor(t/60),x=t-m*60;return m+':'+(x<10?'0':'')+x.toFixed(2)};
const MS1110=[[10,'10',300,'🪙 300'],[25,'25',600,'🪙 600 + ⚡ Lightning train'],[50,'50',1500,'🪙 1,500 + “Rush Legend” title'],[0,'all',3000,'🪙 3,000']];
// ---- track profile: control zones, normal speeds, G budget, safe speeds, perfect-driver time
function ctrlAt1110(q){q=((q%L)+L)%L;if(q<6)return false;if(ZN){for(const z of ZN)if(q>=z.a&&q<z.b&&z.k!=='free')return false;return true}if(q<sCrest+.5)return false;if(q>L-BR)return false;return true}
function rushProfile1110(){
 const n=N,ds=L/n,cx=curCtx(),K_=cx&&cx.K&&cx.K.length===n?cx.K:null,w=Math.max(1,Math.round(1.6/ds)),kU=new Float32Array(n),kL=new Float32Array(n),gU=new Float32Array(n),gL=new Float32Array(n),ctrl=new Uint8Array(n),Lv=V(),kv=V();
 for(let i=0;i<n;i++){if(K_)kv.copy(K_[i]);else kv.subVectors(T[(i+w)%n],T[(i-w+n)%n]).multiplyScalar(1/(2*w*ds));Lv.crossVectors(U[i],T[i]).normalize();kU[i]=kv.dot(U[i]);kL[i]=kv.dot(Lv);gU[i]=G*U[i].y;gL[i]=G*Lv.y;ctrl[i]=ctrlAt1110((i+.5)*ds)?1:0}
 // simulate one normal lap with the game's own physics(); every value it touches is put back afterwards
 const sv={s,v,rideT,vMax,acc},vN=new Float32Array(n).fill(-1);let t=0,ok=false;
 try{s=0;v=LIFT;let last=0;for(let k=0;k<120*400;k++){const s0=s;physics(H);t+=H;if(s<s0-L*.5){ok=true;break}const i=Math.min(n-1,Math.floor(s/ds));if(vN[i]<0)vN[i]=v;last=i}}finally{s=sv.s;v=sv.v;rideT=sv.rideT;vMax=sv.vMax;acc=sv.acc}
 let pv=LIFT;for(let i=0;i<n;i++){if(vN[i]<0)vN[i]=pv;else pv=vN[i]}
 const tN=t,vl=new Float32Array(n),gMaxV=new Float32Array(n),gMinV=new Float32Array(n),gMaxL=new Float32Array(n),lvl=new Uint8Array(n);let vNmax=0;
 for(let i=0;i<n;i++){const q=vN[i]*vN[i],GV=(q*kU[i]+gU[i])/9.81,GL=(q*kL[i]+gL[i])/9.81;vNmax=Math.max(vNmax,vN[i]);
  gMaxV[i]=Math.max(GV*1.3+1.1,3.6);gMinV[i]=Math.min(GV-1.1,-.9);gMaxL[i]=Math.max(Math.abs(GL)*1.35+.9,1.7);
  let b=99*99;const k=kU[i],l=kL[i];
  if(k>1e-4)b=Math.min(b,(gMaxV[i]*9.81-gU[i])/k);else if(k<-1e-4)b=Math.min(b,(gU[i]-gMinV[i]*9.81)/(-k));
  if(l>1e-4)b=Math.min(b,(gMaxL[i]*9.81-gL[i])/l);else if(l<-1e-4)b=Math.min(b,(gMaxL[i]*9.81+gL[i])/(-l));
  vl[i]=Math.sqrt(Math.max(b,q*1.02))}
 // safe speed: the fastest you can carry at each point and still brake in time for what comes next (two passes for the loop)
 const va=new Float32Array(n);for(let i=0;i<n;i++)va[i]=vl[i]*.94;
 for(let p=0;p<2;p++)for(let i=n-1;i>=0;i--){const j=(i+1)%n,c=Math.sqrt(va[j]*va[j]+2*RUK*.75*ds);if(c<va[i])va[i]=c}
 for(let i=0;i<n;i++){const r=vl[i]/Math.max(1,vN[i]);lvl[i]=ctrl[i]?(r<1.22?2:r<1.45?1:0):0}
 const P_={n,ds,kU,kL,gU,gL,ctrl,vN,vl,va,gMaxV,gMinV,gMaxL,lvl,tN,ok,vNmax,cap:Math.max(vNmax*1.32,24),floor:3};
 // perfect driver lap (also checks the physics stays sane); par times follow from it
 const bot=rushSim1110(P_,(i,vv)=>vv<P_.va[i]-.35?1:vv>P_.va[i]?-1:0);P_.tB=bot.t;P_.botW=bot.w;
 const tn=P_.tN,tb=Math.min(P_.tB,tn),gap=tn-tb,p3=tb+Math.min(tb*.025+.25,gap*.45),p2=Math.max(p3+.1,tb+gap*.7);P_.par=[tn+1.5,p2,p3];
 return P_}
function gAt1110(P_,i,vv){const q=vv*vv;return[(q*P_.kU[i]+P_.gU[i])/9.81,(q*P_.kL[i]+P_.gL[i])/9.81]}
function over1110(P_,i,vv){const[a,b]=gAt1110(P_,i,vv);return Math.max(a/P_.gMaxV[i]-1,(P_.gMinV[i]-a)/Math.max(.5,Math.abs(P_.gMinV[i])),Math.abs(b)/P_.gMaxL[i]-1)}
function rushPush1110(P_,i,inp,h){if(!P_.ctrl[i])return;if(inp>0){if(v<P_.cap)v=Math.min(P_.cap,v+RUB*h)}else if(inp<0){const f=Math.max(P_.floor,P_.vN[i]*.4);if(v>f)v=Math.max(f,v-RUK*h)}}
function rushStress1110(P_,i,h){const e=over1110(P_,i,v);if(e>0){RU.stress+=h*(1.3+7*e)}else RU.stress=Math.max(0,RU.stress-h*.45);return e}
function rushSim1110(P_,pol){const sv={s,v,rideT,vMax,acc,st:RU.stress};let t=0,w=0;
 try{s=0;v=LIFT;RU.stress=0;for(let k=0;k<120*400;k++){const s0=s;physics(H);const i=Math.min(P_.n-1,Math.floor(((s%L)+L)%L/P_.ds));rushPush1110(P_,i,pol(i,v),H);rushStress1110(P_,i,H);if(RU.stress>=1){w++;RU.stress=0;v=Math.max(2,Math.min(v,P_.vN[i]*.6));t+=1.5}t+=H;if(s<s0-L*.5)break}}
 finally{s=sv.s;v=sv.v;rideT=sv.rideT;vMax=sv.vMax;acc=sv.acc;RU.stress=sv.st}return{t,w}}
// ---- the run: one fixed step at a time, exactly like advance()
function rushAdvance1110(raw){if(!playing)return;acc+=Math.min(raw,.25)*speed;let n=0;const P_=RU.prof;
 while(acc>=H&&n<MAXSTEP){const s0=s;physics(H);rideT+=H;vMax=Math.max(vMax,v);acc-=H;n++;if(RU.phase!=='run')continue;
  const q=((s%L)+L)%L,i=Math.min(P_.n-1,Math.floor(q/P_.ds)),inp=RU.bK||RU.bP?1:RU.kK||RU.kP?-1:0;rushPush1110(P_,i,inp,H);RU.t+=H;ghostRec1120(s0);
  const e=rushStress1110(P_,i,H);if(e>-.06&&e<=0&&P_.lvl[i]===2)RU.close=Math.max(RU.close,.001);
  if(RU.stress>=1)rushWipe1110(i);
  const c=Math.floor(q/L*RU.cpN);if(s>=s0&&c>RU.cpI&&c<RU.cpN){RU.cpI=c;RU.cp[c]=RU.t;rushSplit1110(c)}
  if(s<s0-L*.5){rushFinish1110();break}}
 if(acc>=H)acc%=H}
{const f0=advance;advance=function(raw){if(RU.on&&(RU.phase==='run'||RU.phase==='done'))return rushAdvance1110(raw);return f0(raw)}}
function rushWipe1110(i){RU.wipes++;RU.stress=0;v=Math.max(2,Math.min(v,RU.prof.vN[i]*.6));RU.t+=1.5;RU.shake=.65;RU.flash=1;RU.close=0;
 try{sfx('pop')}catch(e){}try{if(navigator.vibrate)navigator.vibrate(120)}catch(e){}rushPop1110('💥 WIPEOUT! +1.5 s','bad')}
function rushSplit1110(c){if(c%5)return;const b=RUS.rides[rushKey1110(RU.ride)];if(!b||!b.cp||!(b.cp[c]>0))return;const d=RU.t-b.cp[c];rushPop1110((d<=0?'−':'+')+Math.abs(d).toFixed(2)+' s',d<=0?'good':'bad',true)}
function rushPop1110(t,cls,split){const e=RU.el&&RU.el.querySelector(split?'.ruSplit':'.ruPop');if(!e)return;e.textContent=t;e.className=(split?'ruSplit ':'ruPop ')+(cls||'');void e.offsetWidth;e.classList.add('on')}
// ---- danger gates and glowing strips on the track
function rushMarks1110(P_){rushUnmark1110();const g=new THREE.Group();g.name='rush1110';const zones=[];let z=null;
 for(let i=0;i<P_.n;i++){if(P_.lvl[i]){if(z&&i-z.b<=6){z.b=i;z.l=Math.max(z.l,P_.lvl[i])}else{z={a:i,b:i,l:P_.lvl[i]};zones.push(z)}}}
 const mats=[null,new THREE.MeshBasicMaterial({color:0xffb020,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}),new THREE.MeshBasicMaterial({color:0xff2d55,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})];
 const ring=new THREE.TorusGeometry(2.1,.09,6,40,Math.PI*1.25);ring.rotateZ(-Math.PI*.125);const q=new THREE.Quaternion(),m=new THREE.Matrix4(),S_=V(),pp=V();
 for(const zz of zones){if(zz.b-zz.a<2)continue;const i=zz.a,mt=mats[zz.l];
  for(const k of [0,1]){const j=(i+k*Math.max(2,Math.round(2.4/P_.ds)))%P_.n;S_.crossVectors(T[j],U[j]).normalize();m.makeBasis(S_,U[j],T[j]);q.setFromRotationMatrix(m);const r=new THREE.Mesh(ring,mt);pp.copy(P[j]).addScaledVector(U[j],.55);r.position.copy(pp);r.quaternion.copy(q);r.scale.setScalar(k?.92:1);r.renderOrder=3;g.add(r)}
  for(let side=-1;side<=1;side+=2){const sg=new THREE.BufferGeometry(),p2=[];for(let j=zz.a;j<=zz.b+1;j++){const jj=j%P_.n;S_.crossVectors(T[jj],U[jj]).normalize();for(const o of[.86,1.16]){pp.copy(P[jj]).addScaledVector(S_,side*o).addScaledVector(U[jj],.12);p2.push(pp.x,pp.y,pp.z)}}
   sg.setAttribute('position',new THREE.Float32BufferAttribute(p2,3));const id2=[];for(let k=1;k<=zz.b+1-zz.a;k++){const b=k*2;id2.push(b-2,b-1,b,b-1,b+1,b)}sg.setIndex(id2);const st=new THREE.Mesh(sg,mt);st.renderOrder=3;st.frustumCulled=false;g.add(st)}}
 scene.add(g);RU.marks={g,mats,ring,zones}}
function rushUnmark1110(){const M_=RU.marks;if(!M_)return;scene.remove(M_.g);M_.g.traverse(o=>{if(o.geometry&&o.geometry!==M_.ring)o.geometry.dispose()});M_.ring.dispose();M_.mats.forEach(m=>m&&m.dispose());RU.marks=null}
// ---- start, countdown, finish, leave
function rushCanStart1110(){if(editing)return 'Leave the builder first';if((typeof DZ86!=='undefined'&&DZ86.on)||(window.__dz1130&&window.__dz1130()))return 'Turn off Disaster Mode first';if(replay72&&replay72.on)return 'Stop the replay first';if((typeof TY!=='undefined'&&TY.on)||(window.__ty1130&&window.__ty1130()))return 'Leave My Park first';return ''}
function rushStart1110(i){const why=rushCanStart1110();if(why){say('⚡ '+why);return false}
 if(typeof startOpen!=='undefined'&&startOpen)closeStart();try{if(cine)setCine(false)}catch(e){}if(labOpen)closeLab();$('#menu').hidden=true;rushMenuClose1110();rushResultClose1110();
 if(i==null)i=cur;const mine=i===CI&&cur===CI&&typeof bTest!=='undefined'&&bTest;if(!mine&&(i===CI||i==null||!RIDES[i]))i=dailyRide1110();if(i!==cur)selectRide(i);
 if(typeof rideClosed72==='function'&&rideClosed72(cur)){say('⚡ This ride is closed in Ride Ops. Open it to Rush.');return false}
 if(!RU.on){RU.camPrev=camMode;RU.opsPrev=OPS72.mode;if(OPS72.mode==='realistic'){OPS72.mode='classic';try{train2Drop72()}catch(e){}}}
 let P_;try{P_=rushProfile1110()}catch(e){console.warn('10.11 rush profile',e);say('⚡ Rush could not read this ride');rushLeave1110(true);return false}
 if(!P_.ok){say('⚡ This ride does not finish a lap, so it cannot be raced');rushLeave1110(true);return false}
 RU.prof=P_;RU.ride=cur;RU.key=rushKey1110(cur);RU.sel=0;RU.on=true;document.body.classList.add('ru1110');document.body.classList.toggle('ru1120mine',cur===CI);rushMarks1110(P_);rushUi1110();ghostLoad1120();
 if(camMode!=='chase'&&camMode!=='ride')setCam('chase');rushGo1110();RUS.plays++;saveRush1110();return true}
function rushGo1110(){const tk=++RU.tok;reset();hold7=0;try{dispTok++}catch(e){}const d=$('#disp7');if(d)d.classList.remove('on');setPlay(false);try{if(lap7)lap7.valid=false}catch(e){}
 RU.phase='count';RU.gRec=[0];RU.gNext=.1;ghostLoad1120();RU.t=0;RU.stress=0;RU.wipes=0;RU.cp=[];RU.cpI=0;RU.res=null;RU.shake=0;RU.close=0;rushResultClose1110();rushHudNow1110();
 const c=RU.el.querySelector('.ruCount');let k=3;const step=()=>{if(tk!==RU.tok||!RU.on)return;if(k>0){c.textContent=k;c.className='ruCount on';try{sfx('beep')}catch(e){}k--;setTimeout(step,650)}else{c.textContent='GO!';c.className='ruCount on go';try{sfx('dispatch')}catch(e){}RU.phase='run';setPlay(true);try{if(lap7)lap7.valid=false}catch(e){}setTimeout(()=>{if(tk===RU.tok)c.className='ruCount'},700)}};step()}
function rushFinish1110(){if(RU.phase!=='run')return;RU.phase='done';setPlay(false);const P_=RU.prof,nm=RU.key||rushKey1110(RU.ride),t=RU.t,mine=rushMine1120();
 const st=t<=P_.par[2]&&RU.wipes===0?3:t<=P_.par[1]?2:1,R=RUS.rides[nm]||(RUS.rides[nm]={st:0,b:0,cp:[],n:0}),old=R.st,oldB=R.b,daily=!mine&&RU.ride===dailyRide1110(),mult=daily?2:1;R.n++;
 let coins=0,xp=0;const pay=[[1,30,40],[2,60,80],[3,120,150]];if(!mine)for(const[k,c,x]of pay)if(st>=k&&old<k){coins+=c*mult;xp+=x*mult}
 const best=!(oldB>0)||t<oldB-.005;if(best){R.b=+t.toFixed(3);R.cp=Array.from({length:RU.cpN},(_,k)=>+(+RU.cp[k]||0).toFixed(2));if(oldB>0&&old>=st&&!mine){coins+=10;xp+=15}}ghostSave1120(best);
 R.st=Math.max(old,st);const tot0=RUS.total;saveRush1110();const tot=RUS.total,ms=[];
 if(!mine)for(const[n_,k,c]of MS1110){const need=n_||rushRides1110().length*3;if(tot>=need&&!RUS.ms[k]){RUS.ms[k]=1;coins+=c;ms.push(k)}}
 let dl=false;const dk=dayKey1110();if(daily&&st>=2&&!(RUS.daily.d===dk&&RUS.daily.done)){RUS.daily={d:dk,done:true};coins+=100;xp+=60;dl=true}
 if(RUS.ms['25']){try{PROG72.unlock['skin:lightning']=Date.now()}catch(e){}}saveRush1110();
 if(coins||xp){try{award72(xp,coins,'Rush')}catch(e){}}try{stat72('rushRuns')}catch(e){}try{chProgress72('rush',{st,beat:best&&oldB>0,mine})}catch(e){}
 RU.res={t,st,old,best,oldB,coins,xp,wipes:RU.wipes,daily,dl,ms,newStars:Math.max(0,st-old),tot};
 try{sfx(st===3?'unlock':'ach')}catch(e){}if(st===3&&old<3){try{if(fxOn)confettiSmall()}catch(e){}}
 setTimeout(()=>{if(RU.on&&RU.phase==='done')rushResult1110()},500)}
function rushLeave1110(quiet){RU.tok++;const was=RU.on;RU.on=false;RU.phase='off';RU.bK=RU.kK=RU.bP=RU.kP=0;document.body.classList.remove('ru1110','ru1120mine');rushUnmark1110();ghostHide1120();rushResultClose1110();
 if(RU.el)RU.el.hidden=true;if(RU.opsPrev&&RU.opsPrev!==OPS72.mode){OPS72.mode=RU.opsPrev;try{opsChanged72()}catch(e){}}RU.opsPrev=null;
 if(was){try{reset()}catch(e){}try{setCam(RU.camPrev||'chase')}catch(e){}if(!quiet)say('⚡ Rush mode off')}}
// ---- HUD
function rushUi1110(){if(RU.el){RU.el.hidden=false;return}const e=document.createElement('div');e.id='ru1110';e.innerHTML=`
<div class="ruTop"><button class="ruB" data-ru="exit" aria-label="Leave Rush">✕</button><button class="ruB" data-ru="retry" aria-label="Restart">↻</button><button class="ruB" data-ru="view" aria-label="Change view">👁</button><button class="ruB" data-ru="menu" aria-label="Pick a ride">🎢</button><button class="ruB ruGh" data-ru="ghost" aria-label="Ghost of your best run on or off" aria-pressed="true">👻</button></div>
<div class="ruClock panel"><small class="ruName"></small><b class="ruT">0:00.00</b><div class="ruPar"><span data-k="1">★ <i></i></span><span data-k="2">★★ <i></i></span><span data-k="3">★★★ <i></i></span></div><small class="ruBest"></small><small class="ruGd"></small></div>
<div class="ruSplit"></div><div class="ruPop"></div><div class="ruWarn">⚠ TOO FAST — BRAKE!</div><div class="ruCount"></div><div class="ruFlash"></div>
<div class="ruGauge panel"><div class="ruBar"><i class="ruFill"></i><i class="ruSafe"></i></div><div class="ruRow"><b class="ruV">0</b><span class="ruState">Ready</span><span class="ruStress"><i></i></span></div></div>
<button class="ruPad brake" data-pad="k" aria-label="Brake (hold)"><span>🛑</span><small>BRAKE</small></button>
<button class="ruPad boost" data-pad="b" aria-label="Boost (hold)"><span>⚡</span><small>BOOST</small></button>
<div class="ruHelp">Hold <b>⚡ BOOST</b> to go faster · <b>🛑 BRAKE</b> before the <b class="r">red</b> and <b class="a">orange</b> gates · keep the needle under the white line</div>`;
 document.body.appendChild(e);RU.el=e;
 e.addEventListener('click',ev=>{const b=ev.target.closest('[data-ru]');if(!b)return;const a=b.dataset.ru;if(a==='exit')rushLeave1110();else if(a==='retry')rushGo1110();else if(a==='menu'){if(rushMine1120()){rushLeave1110(true);try{b8Build()}catch(e){}}else rushMenu1110()}else if(a==='ghost')ghostToggle1120();else if(a==='view'){setCam(camMode==='ride'?'chase':'ride');say(camMode==='ride'?'Front seat view':'Chase view')}});
 for(const p of e.querySelectorAll('.ruPad')){const k=p.dataset.pad==='b'?'bP':'kP',dn=ev=>{ev.preventDefault();try{p.setPointerCapture(ev.pointerId)}catch(_){}RU[k]=1;p.classList.add('on')},up=()=>{RU[k]=0;p.classList.remove('on')};
  p.addEventListener('pointerdown',dn);['pointerup','pointercancel','lostpointercapture'].forEach(t=>p.addEventListener(t,up));p.addEventListener('contextmenu',ev=>ev.preventDefault())}}
function rushHudNow1110(){RU.hudT=0;rushHud1110(1)}
function rushHud1110(dt){const e=RU.el,P_=RU.prof;if(!e||!P_||e.hidden)return;RU.shake=Math.max(0,RU.shake-dt);RU.flash=Math.max(0,RU.flash-dt*2.2);e.querySelector('.ruFlash').style.opacity=RU.flash.toFixed(2);
 const q=((s%L)+L)%L,i=Math.min(P_.n-1,Math.floor(q/P_.ds)),ctl=!!P_.ctrl[i],safe=P_.va[i],over=ctl&&RU.phase==='run'&&v>safe*1.04;
 e.querySelector('.ruWarn').classList.toggle('on',over||RU.stress>.35);e.classList.toggle('boosting',!!(RU.bK||RU.bP)&&ctl);e.classList.toggle('braking',!!(RU.kK||RU.kP)&&ctl&&!(RU.bK||RU.bP));e.classList.toggle('locked',!ctl);
 const top=Math.max(P_.cap,1),fill=e.querySelector('.ruFill'),sf=e.querySelector('.ruSafe');fill.style.width=(Math.min(1,v/top)*100).toFixed(1)+'%';fill.classList.toggle('hot',over);sf.style.left=(Math.min(1,safe/top)*100).toFixed(1)+'%';sf.style.opacity=ctl?1:.25;
 e.querySelector('.ruStress i').style.width=(Math.min(1,RU.stress)*100).toFixed(0)+'%';e.querySelector('.ruStress').classList.toggle('hot',RU.stress>.5);
 RU.hudT-=dt;if(RU.hudT>0)return;RU.hudT=.05;
 const nm=rushName1110(RU.ride),R=RUS.rides[RU.key||rushKey1110(RU.ride)];e.querySelector('.ruT').textContent=fmtR1110(RU.t||0).replace('–','0:00.00');e.querySelector('.ruV').textContent=fV(v);
 e.querySelector('.ruName').textContent=rushMine1120()?'⚡ Rush · your coaster: '+nm:(RU.ride===dailyRide1110()?'📅 Daily Rush · 2× coins · ':'⚡ Rush · ')+nm;
 e.querySelector('.ruBest').textContent=R&&R.b?'Best '+fmtR1110(R.b)+' · '+'★'.repeat(R.st)+'☆'.repeat(3-R.st):'No best time yet';
 e.querySelectorAll('.ruPar span').forEach(sp=>{const k=+sp.dataset.k;sp.querySelector('i').textContent=k===1?'finish':fmtR1110(P_.par[k-1]);sp.classList.toggle('got',!!(R&&R.st>=k));sp.classList.toggle('lost',RU.phase==='run'&&k>1&&(RU.t>P_.par[k-1]||(k===3&&RU.wipes>0)))});
 e.querySelector('.ruState').textContent=RU.phase==='count'?'Get ready':RU.phase==='done'?'Finished':!ctl?(q<sCrest+6&&!ZN?'🔒 Lift hill':'🔒 Automatic'):over?'Too fast!':RU.bK||RU.bP?'Boost':RU.kK||RU.kP?'Braking':'Cruising'}
{const f0=hud;hud=function(dt){f0(dt);if(RU.on)try{rushHud1110(dt);ghostFrame1120()}catch(e){console.warn('10.11 rush hud',e)}}}
{const f0=updateCamera;updateCamera=function(dt){f0(dt);if(RU.on&&RU.shake>0){const k=RU.shake*.35;camera.position.x+=(Math.random()-.5)*k;camera.position.y+=(Math.random()-.5)*k;camera.position.z+=(Math.random()-.5)*k}}}
// ---- keys (only while Rush is on; Space boosts instead of pausing)
const RUKEYS={' ':'b',arrowup:'b',w:'b',arrowdown:'k',s:'k'};
addEventListener('keydown',e=>{if(!RU.on||e.metaKey||e.ctrlKey||e.altKey||isTyping72())return;if(!$('#dlg7').hidden)return;const k=(e.key||'').toLowerCase(),m=RUKEYS[k];
 if(m){e.preventDefault();e.stopImmediatePropagation();if(m==='b')RU.bK=1;else RU.kK=1;return}
 if(k==='r'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();rushGo1110();return}
 if(k==='escape'){e.preventDefault();e.stopImmediatePropagation();if(RU.menu)rushMenuClose1110();else rushLeave1110();return}
 if(k==='enter'&&RU.phase==='done'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();rushGo1110()}},true);
addEventListener('keyup',e=>{const m=RUKEYS[(e.key||'').toLowerCase()];if(!m)return;if(m==='b')RU.bK=0;else RU.kK=0;if(RU.on){e.preventDefault();e.stopImmediatePropagation()}},true);
addEventListener('blur',()=>{RU.bK=RU.kK=RU.bP=RU.kP=0});
// leaving the ride any other way (start screen, builder, My Park, another ride from the menu) ends Rush quietly
{const f0=openStart;openStart=function(){if(RU.on)rushLeave1110(true);return f0.apply(this,arguments)}}
{const f0=selectRide;selectRide=function(i){if(RU.on&&!RU.sel&&i!==RU.ride)rushLeave1110(true);return f0.apply(this,arguments)}}
on72('ride',()=>{if(RU.on&&!RU.sel&&cur!==RU.ride)rushLeave1110(true)});
// ---- result card
function rushResult1110(){const r=RU.res;if(!r)return;let c=$('#ru1110R');if(!c){c=document.createElement('div');c.id='ru1110R';document.body.appendChild(c)}
 const nm=rushName1110(RU.ride),mine=rushMine1120(),R=RUS.rides[RU.key||rushKey1110(RU.ride)]||{},P_=RU.prof,stars=[1,2,3].map(k=>`<i class="${r.st>=k?'on':''}" style="--d:${k*.18}s">★</i>`).join('');
 const next=mine?null:rushNext1110(),dTxt=r.oldB>0?(r.t<=r.oldB?'−':'+')+Math.abs(r.t-r.oldB).toFixed(2)+' s vs your best':'First run on this ride';
 const tip=r.st===3?'Perfect run!':r.st===2?(r.wipes?'No wipeouts for ★★★ (target '+fmtR1110(P_.par[2])+')':'★★★ needs '+fmtR1110(P_.par[2])+' with no wipeouts'):'★★ needs '+fmtR1110(P_.par[1])+'. Boost on straights and drops, brake before red gates.';
 c.innerHTML=`<div class="ruRIn panel"><small>${r.daily?'📅 Daily Rush · ':'⚡ Rush · '}${mine?'your coaster: ':''}${esc(nm)}</small><div class="ruStars">${stars}</div><b class="ruRT">${fmtR1110(r.t)}</b>
<div class="ruRL">${r.best&&r.oldB>0?'<span class="nb">🏅 New best!</span> ':''}${dTxt}${r.wipes?' · 💥 '+r.wipes+' wipeout'+(r.wipes>1?'s':''):' · Clean run'}</div>
${r.coins||r.xp?`<div class="ruRW">+🪙 ${r.coins}${r.xp?' · +'+r.xp+' XP':''}${r.dl?' · 📅 Daily Rush done':''}</div>`:''}
${r.ms.length?`<div class="ruRW ms">🏆 ${r.tot} Rush stars! ${r.ms.map(k=>(MS1110.find(m=>m[1]===k)||[])[3]).join(' · ')}</div>`:''}
${RU.ghSaved?'<div class="ruRL gh">👻 Saved as your ghost: it races you next time</div>':''}
<p class="ruTip">${esc(tip)}${mine?' Your own coasters earn stars and best times (no coins). Change the track and it counts as a new coaster.':''}</p>
<div class="ruRB"><button class="btn primary" data-rr="retry">↻ Retry <kbd>R</kbd></button>${next!=null?`<button class="btn" data-rr="next">Next: ${esc(rushName1110(next))} ▸</button>`:''}${mine?'<button class="btn" data-rr="build">🏗 Back to building</button>':'<button class="btn" data-rr="menu">🎢 All Rush rides</button>'}<button class="btn" data-rr="exit">Done</button></div></div>`;
 c.hidden=false;requestAnimationFrame(()=>c.classList.add('in'));
 c.onclick=ev=>{const b=ev.target.closest('[data-rr]');if(!b)return;const a=b.dataset.rr;if(a==='retry')rushGo1110();else if(a==='next'){rushResultClose1110();RU.sel=1;try{rushStart1110(next)}finally{RU.sel=0}}else if(a==='menu')rushMenu1110();else if(a==='build'){rushLeave1110(true);try{b8Build()}catch(e){}}else rushLeave1110()}}
function rushResultClose1110(){const c=$('#ru1110R');if(c){c.hidden=true;c.classList.remove('in')}}
function rushNext1110(){const L_=rushRides1110(),k=L_.indexOf(RU.ride);for(let j=1;j<=L_.length;j++){const i=L_[(k+j)%L_.length];const R=RUS.rides[rushName1110(i)];if(!R||R.st<3)return i}return L_[(k+1)%L_.length]}
// ---- ride picker
function rushMenu1110(){rushResultClose1110();let m=$('#ru1110M');if(!m){m=document.createElement('div');m.id='ru1110M';m.setAttribute('role','dialog');m.setAttribute('aria-label','Rush');document.body.appendChild(m)}
 const L_=rushRides1110(),max=L_.length*3,tot=RUS.total,dr=dailyRide1110(),dk=dayKey1110(),dd=RUS.daily.d===dk&&RUS.daily.done;
 const msHtml=MS1110.map(([n_,k,c,lab])=>{const need=n_||max;return`<span class="${tot>=need?'got':''}" title="${esc(lab)}"><b>${n_?need:'All'}★</b>${esc(lab)}</span>`}).join('');
 const card=i=>{const nm=rushName1110(i),R=RUS.rides[nm]||{st:0,b:0},d=ride(i);return`<button class="ruCard${i===dr?' daily':''}" data-ri="${i}"><b>${esc(nm)}</b><small>${esc(d.type||'')}</small><span class="ruSt">${'★'.repeat(R.st)}<em>${'★'.repeat(3-R.st)}</em></span><small class="ruBt">${R.b?'Best '+fmtR1110(R.b):'Not raced yet'}</small></button>`};
 m.innerHTML=`<div class="ruMIn panel"><div class="ruMH"><div><b>⚡ Rush</b><small>You drive the coaster. Beat the clock, don't wipe out.</small></div><button class="btn" data-rm="close" aria-label="Close">✕</button></div>
<div class="ruHow"><span><b>⚡</b>Hold <b>Boost</b> on straights and drops</span><span><b>🛑</b><b>Brake</b> before <b class="r">red</b> and <b class="a">orange</b> gates</span><span><b>★</b>Beat the times for 3 stars</span></div>
<div class="ruDaily"><div><small>📅 Today's Daily Rush${dd?' · done ✓':' · 2× coins + 🪙 100 for ★★'}</small><b>${esc(rushName1110(dr))}</b></div><button class="btn primary" data-ri="${dr}">Race it</button></div>
<div class="ruProg"><div class="ruPB"><i style="width:${(Math.min(1,tot/max)*100).toFixed(1)}%"></i></div><small><b>${tot}</b> / ${max} stars</small></div><div class="ruMs">${msHtml}</div>
<div class="ruGrid">${L_.map(card).join('')}</div></div>`;
 m.hidden=false;RU.menu=true;requestAnimationFrame(()=>m.classList.add('in'));
 m.onclick=ev=>{if(ev.target===m||ev.target.closest('[data-rm]')){rushMenuClose1110();return}const b=ev.target.closest('[data-ri]');if(!b)return;rushMenuClose1110();RU.sel=1;try{rushStart1110(+b.dataset.ri)}finally{RU.sel=0}}}
function rushMenuClose1110(){const m=$('#ru1110M');if(m){m.hidden=true;m.classList.remove('in')}RU.menu=false}
// ---- rewards that live in the 7.2 systems: a ⚡ Lightning train (25 stars), a title and a badge
try{SKIN72.lightning=Object.assign({},SKIN72.racing,{n:'Lightning',ic:'⚡',body:'#ffd60a',accent:'#14161c',seat:'#14161c',restraint:'#ffd60a',light:'#fff6b0',glow:'steady'});LOCKS72['skin:lightning']={rush:25}}catch(e){console.warn('10.11 skin',e)}
{const f0=isUnlocked72;isUnlocked72=function(id){const Lk=LOCKS72[id];if(Lk&&Lk.rush&&RUS.total>=Lk.rush)return true;return f0(id)}}
{const f0=lockText72;lockText72=function(id){const Lk=LOCKS72[id];if(Lk&&Lk.rush)return 'Unlock: earn '+Lk.rush+' ⚡ Rush stars';return f0(id)}}
try{TITLES72.rush={n:'Rush Legend',ok:()=>RUS.total>=50,how:'Earn 50 ⚡ Rush stars'};BADGES72.push(['rush10','⚡','Rush: 10 stars',()=>RUS.total>=10])}catch(e){console.warn('10.11 title',e)}
// ---- ways in: a ⚡ Rush button next to 🎢 Rides, and the Park & tools list
{const lay=$('#layout');if(lay&&!$('#ru1110Go')){const b=document.createElement('button');b.className='btn layout ru1110go';b.id='ru1110Go';b.type='button';b.innerHTML='⚡ Rush';b.title='Rush mode: drive the coaster against the clock';b.onclick=()=>rushMenu1110();lay.insertAdjacentElement('afterend',b)}}
try{hubItem72('rush1110','⚡','Rush mode',()=>RUS.total+' / '+rushRides1110().length*3+' stars · Daily: '+rushName1110(dailyRide1110()),()=>{try{closeHub72()}catch(e){}rushMenu1110()},6)}catch(e){}
if(window.__coasterDebug)window.__coasterDebug.rush={RU,RUS,start:i=>rushStart1110(i),leave:()=>rushLeave1110(true),menu:()=>rushMenu1110(),daily:dailyRide1110,rides:rushRides1110,sel:i=>selectRide(i),env:()=>({sCrest,L,BR,ZN:!!ZN,playing,speed,acc,hold7,s,v,cam:camMode,ph:RU.phase}),idx:()=>RU.prof?Math.min(RU.prof.n-1,Math.floor((((s%L)+L)%L)/RU.prof.ds)):0,vel:()=>v,prof:()=>rushProfile1110(),over:(P_,i,vv)=>over1110(P_,i,vv),g:(P_,i,vv)=>gAt1110(P_,i,vv),
 audit:()=>rushRides1110().map(i=>{selectRide(i);const P_=rushProfile1110();const nb=rushSim1110(P_,()=>0),fl=rushSim1110(P_,()=>1);let z=0;for(let k=1;k<P_.n;k++)if(P_.lvl[k]&&!P_.lvl[k-1])z++;return{i,n:rushName1110(i),ok:P_.ok,tN:+P_.tN.toFixed(2),coast:+nb.t.toFixed(2),coastW:nb.w,tB:+P_.tB.toFixed(2),botW:P_.botW,flat:+fl.t.toFixed(2),flatW:fl.w,par:P_.par.map(x=>+x.toFixed(2)),zones:z,ctrl:+(P_.ctrl.reduce((a,b)=>a+b,0)/P_.n).toFixed(2)}})};
// pause is not a thing in a timed run (the play buttons are hidden); a stray Space from another handler must not stop the clock
{const f0=togglePlay;togglePlay=function(){if(RU.on&&RU.phase!=='off')return;return f0.apply(this,arguments)}}
// ---- 3. a simpler title screen: the big three (My Park, Ride now, ⚡ Rush), then the everyday four, everything else under "More"
const ST1110={more:!!LS1110('stMore',false)};
function stRush1110(){const b=$('#st1110Rush');if(!b)return;const L_=rushRides1110(),dk=dayKey1110(),dd=RUS.daily.d===dk&&RUS.daily.done;
 b.querySelector('small').textContent=RUS.total+' / '+L_.length*3+' ★ · Daily: '+rushName1110(dailyRide1110())+(dd?' ✓':' (2× coins)');b.classList.toggle('new1110',!RUS.plays)}
function stLayout1110(){const box=$('#start .stCtas');if(!box)return;
 if(!$('#st1110Rush')){box.insertAdjacentHTML('beforeend','<button class="cta rush1110cta" id="st1110Rush" type="button"><b>⚡ Rush <i>NEW</i></b><small></small></button>');$('#st1110Rush').addEventListener('click',e=>{e.stopPropagation();rushMenu1110()})}
 if(!$('#st1110More')){box.insertAdjacentHTML('beforeend','<button class="cta more1110cta" id="st1110More" type="button" aria-expanded="false"><b>More</b><small>Park HQ, stats, photos, map, credits…</small></button>');
  $('#st1110More').addEventListener('click',e=>{e.stopPropagation();ST1110.more=!ST1110.more;SS1110('stMore',ST1110.more);stTag1110()})}
 stTag1110();stRush1110()}
const ST1110_MAIN=['ty10','ride','rides','build','sketch85'];
function stTag1110(){const box=$('#start .stCtas');if(!box)return;box.classList.add('st1110');box.classList.toggle('more1110',ST1110.more);
 for(const b of box.children){if(b.id==='st1110Rush'||b.id==='st1110More'||b.classList.contains('stk10cta'))continue;b.classList.toggle('m1110',!ST1110_MAIN.includes(b.dataset.go))}
 const m=$('#st1110More');if(m){m.setAttribute('aria-expanded',String(ST1110.more));m.querySelector('b').textContent=ST1110.more?'Less ▴':'More ▾'}}
try{stLayout1110();new MutationObserver(()=>stTag1110()).observe($('#start .stCtas'),{childList:true})}catch(e){console.warn('10.11 start',e)}
{const f0=openStart;openStart=function(){const r=f0.apply(this,arguments);try{stRush1110();stTag1110()}catch(e){}return r}}
// ---- 10.12 👻 GHOST: race your best run. Every run records where the train was each tenth of a second (in Rush time, so
// a wipeout's +1.5 s shows as the ghost waiting). Your best run (or your first, if a ride has no ghost yet) is kept per ride
// in this browser and drawn as a see-through glowing train, with a live "ahead / behind" time under the clock.
const GH1120={on:true,mesh:null,mats:null,geo:null,t:0,last:''};
try{GH1120.on=localStorage.getItem('coasterlab.v1120.ghostOn')!=='0'}catch(e){}
function ghostAll1120(){let o=null;try{o=JSON.parse(localStorage.getItem('coasterlab.v1120.ghost')||'null')}catch(e){}const r={};if(!o||typeof o!=='object')return r;
 for(const k of Object.keys(o).slice(0,60)){if(k==='__proto__'||k==='constructor'||k==='prototype')continue;const g=o[k];if(!g||typeof g!=='object'||!Array.isArray(g.s))continue;const t=+g.t,at=+g.at;
  if(!(t>0&&t<3600)||g.s.length<5||g.s.length>12000)continue;const sv=g.s.map(n=>Math.max(0,Math.round(+n)||0));r[String(k).slice(0,60)]={t,s:sv,at:isFinite(at)?at:0}}return r}
function ghostLoad1120(){const A=ghostAll1120();RU.gh=A[RU.key]||null;RU.ghSaved=false;ghostBtn1120();ghostFrame1120()}
function ghostRec1120(){const r=RU.gRec;if(!r||r.length>12000)return;while(RU.t>=RU.gNext){r.push(Math.round(Math.max(0,s)*10));RU.gNext+=.1}}
function ghostSave1120(best){const r=RU.gRec;if(!r||r.length<5||!RU.key)return;const A=ghostAll1120();if(!best&&A[RU.key])return;
 r.push(Math.round(L*10));A[RU.key]={t:+RU.t.toFixed(2),s:r.slice(),at:Date.now()};const ks=Object.keys(A).sort((a,b)=>A[b].at-A[a].at);ks.slice(40).forEach(k=>delete A[k]);
 try{localStorage.setItem('coasterlab.v1120.ghost',JSON.stringify(A));RU.ghSaved=true}catch(e){/* storage full: keep playing without saving the ghost */}}
function ghostBtn1120(){const b=RU.el&&RU.el.querySelector('.ruGh');if(!b)return;b.classList.toggle('off',!GH1120.on);b.setAttribute('aria-pressed',String(GH1120.on));b.title=GH1120.on?'Ghost on':'Ghost off'}
function ghostToggle1120(){GH1120.on=!GH1120.on;try{localStorage.setItem('coasterlab.v1120.ghostOn',GH1120.on?'1':'0')}catch(e){}ghostBtn1120();say(GH1120.on?(RU.gh?'👻 Ghost on: race your best run':'👻 Ghost on: finish a run and it races you next time'):'👻 Ghost off');ghostFrame1120()}
function ghostMesh1120(){if(GH1120.mesh)return GH1120.mesh;const g=new THREE.Group();g.name='ghost1120';const box=new THREE.BoxGeometry(.78,.5,1.02),edge=new THREE.EdgesGeometry(box);
 const mb=new THREE.MeshBasicMaterial({color:0x7fe9ff,transparent:true,opacity:.22,depthWrite:false,blending:THREE.AdditiveBlending}),ml=new THREE.LineBasicMaterial({color:0xbff6ff,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending});
 const n=Math.max(1,Math.min(8,(typeof cars!=='undefined'&&cars.length)||4));for(let k=0;k<n;k++){const c=new THREE.Group(),a=new THREE.Mesh(box,mb),b=new THREE.LineSegments(edge,ml);a.renderOrder=4;b.renderOrder=4;c.add(a,b);g.add(c)}
 g.visible=false;scene.add(g);GH1120.mesh=g;GH1120.mats=[mb,ml];GH1120.geo=[box,edge];return g}
function ghostHide1120(){if(GH1120.mesh)GH1120.mesh.visible=false;const d=RU.el&&RU.el.querySelector('.ruGd');if(d){d.textContent='';d.className='ruGd'}}
// the ghost's track position at Rush time t, and the ghost's time when it was where the train is now
function ghostS1120(g,t){const f=Math.max(0,t)/.1,i=Math.floor(f),a=f-i,n=g.s.length;if(i>=n-1)return g.s[n-1]/10;return(g.s[i]+(g.s[i+1]-g.s[i])*a)/10}
function ghostT1120(g,q){const x=q*10,S_=g.s;let lo=0,hi=S_.length-1;if(x>=S_[hi])return hi*.1;while(hi-lo>1){const m=(lo+hi)>>1;if(S_[m]<x)lo=m;else hi=m}const d=S_[hi]-S_[lo];return(lo+(d>0?(x-S_[lo])/d:0))*.1}
const _gp20=V(),_gt20=V(),_gu20=V(),_gs20=V(),_gm20=new THREE.Matrix4();
function ghostFrame1120(){const g=RU.gh,show=RU.on&&GH1120.on&&g&&RU.phase!=='off';if(!show){ghostHide1120();return}const M_=ghostMesh1120();
 const t=RU.phase==='count'?0:RU.t,sg=ghostS1120(g,t),done=sg>=L-.5&&RU.phase!=='count';M_.visible=!done||RU.phase==='run';
 M_.children.forEach((c,k)=>{const q=Math.max(0,Math.min(L-.01,sg))-k*1.15;pose(q,_gp20,_gt20,_gu20);_gs20.crossVectors(_gt20,_gu20).normalize();_gm20.makeBasis(_gs20,_gu20,_gt20);c.quaternion.setFromRotationMatrix(_gm20);c.position.copy(_gp20).addScaledVector(_gu20,.42)});
 const pulse=.18+.06*Math.sin(performance.now()*.006);GH1120.mats[0].opacity=pulse;
 const d=RU.el&&RU.el.querySelector('.ruGd');if(!d)return;GH1120.t-=1;if(GH1120.t>0)return;GH1120.t=6;
 let txt='',cls='ruGd';if(RU.phase==='run'&&s>2){const q=((s%L)+L)%L,dt_=RU.t-ghostT1120(g,q);txt='👻 '+(dt_<=0?'−':'+')+Math.abs(dt_).toFixed(2)+' s';cls+=dt_<=0?' ahead':' behind'}else if(RU.phase==='count')txt='👻 Ghost: '+fmtR1110(g.t);
 if(txt!==GH1120.last||d.className!==cls){d.textContent=txt;d.className=cls;GH1120.last=txt}}
if(window.__coasterDebug&&window.__coasterDebug.rush)Object.assign(window.__coasterDebug.rush,{ghost:()=>({on:GH1120.on,has:!!RU.gh,n:RU.gh?RU.gh.s.length:0,t:RU.gh?RU.gh.t:0,vis:!!(GH1120.mesh&&GH1120.mesh.visible),gd:(RU.el&&RU.el.querySelector('.ruGd')||{}).textContent||'',saved:!!RU.ghSaved,rec:RU.gRec?RU.gRec.length:0}),ghostAll:ghostAll1120,key:()=>RU.key,hash:rushHash1120});
