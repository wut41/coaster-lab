// ---- [1110 early] 10.11 light riders: defined before the first ride is built (see v1110.js for the rest of 10.11)
const V1110={ver:'10.11.0'};
const LS1110=(k,d)=>{try{const r=localStorage.getItem('coasterlab.v1110.'+k);return r==null?d:JSON.parse(r)}catch(e){return d}},SS1110=(k,v)=>{try{localStorage.setItem('coasterlab.v1110.'+k,JSON.stringify(v))}catch(e){}};
// ---- 1. light riders ------------------------------------------------------------------------------------------
const LR1110={built:0,full:0};
function lightRiders1110(){try{const f=LS1110('riders','auto');if(f==='full')return false;if(f==='light')return true;return !!(mobile||gq==='low'||(LOWEND10107&&LOWEND10107.weak&&gq!=='high'&&gq!=='ultra'))}catch(e){return false}}
function bodyGeoMid1110(n){const key='b1110|'+n;let g=HD105.geo.get(key);if(g)return g;const L=look105(n),hm=new THREE.Matrix4().makeRotationX(-.06).setPosition(0,.962,-.12+.004),parts=[];
 for(const p of body105(L,true))parts.push([p,new THREE.Matrix4()]);for(const p of headParts105(L,true))parts.push([p,hm]);g=mergeGeo(parts);HD105.geo.set(key,g);return g}
function armGeoMid1110(n,sd){const key='a1110|'+n+'|'+sd;let g=HD105.geo.get(key);if(g)return g;g=mergeGeo(arm105(look105(n),sd,true).map(p=>[p,new THREE.Matrix4()]));HD105.geo.set(key,g);return g}
function riderMid1110(car,s,n,RD,AR){const a=RD.length,nn=n%24,M_=riderMat105(),body=new THREE.Mesh(bodyGeoMid1110(nn),M_);
 body.position.set(s,0,0);body.castShadow=false;body.userData.rider=1;body.userData.lite1110=1;car.add(body);RD.push(body);
 for(const ax of[-.122,.122]){const pv=new THREE.Group();pv.position.set(s+ax,.8,-.12+.02);const sd=ax<0?1:-1,am=new THREE.Mesh(armGeoMid1110(nn,sd),M_);am.castShadow=false;am.userData.rider=1;pv.add(am);
  pv.userData={t:0,sd,brave:n%2===0};pv.rotation.x=1.95;car.add(pv);RD.push(pv);AR.push(pv)}
 for(let i=a;i<RD.length;i++){RD[i].position.y+=RIDER1010.dy;RD[i].position.z+=RIDER1010.dz}}
{const f0=makeRider;makeRider=function(car,s,n,RD,AR){if(RIDER1010.mode==='v105'&&HD105.on&&lightRiders1110()){const a=RD.length,b=AR.length;try{riderMid1110(car,s,n,RD,AR);LR1110.built++;return}catch(e){console.warn('10.11 light rider',e);RD.splice(a).forEach(o=>car.remove(o));AR.splice(b)}}LR1110.full++;return f0(car,s,n,RD,AR)}}

