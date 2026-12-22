(() => {
'use strict';
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const ui={health:$('health-bar'),healthText:$('health-text'),rage:$('rage-bar'),rageText:$('rage-text'),score:$('score-text'),count:$('count-text'),objective:$('objective-text'),toast:$('toast'),center:$('center-message'),start:$('start-overlay'),end:$('end-overlay')};
let W=innerWidth,H=innerHeight,DPR=1;
function resize(){DPR=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;canvas.width=Math.floor(W*DPR);canvas.height=Math.floor(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0)}addEventListener('resize',resize);resize();
const V=(x=0,y=0,z=0)=>({x,y,z}), add=(a,b)=>V(a.x+b.x,a.y+b.y,a.z+b.z), sub=(a,b)=>V(a.x-b.x,a.y-b.y,a.z-b.z), mul=(a,s)=>V(a.x*s,a.y*s,a.z*s), dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z, len=a=>Math.hypot(a.x,a.y,a.z), norm=a=>mul(a,1/(len(a)||1));
function meshBox(){let v=[V(-.5,-.5,-.5),V(.5,-.5,-.5),V(.5,.5,-.5),V(-.5,.5,-.5),V(-.5,-.5,.5),V(.5,-.5,.5),V(.5,.5,.5),V(-.5,.5,.5)];return{v,f:[[0,1,2,3,'#'],[4,7,6,5,'#'],[0,4,5,1,'#'],[3,2,6,7,'#'],[0,3,7,4,'#'],[1,5,6,2,'#']]}}
function meshSphere(segments=8,rings=5){let v=[],f=[];for(let j=0;j<=rings;j++){let p=Math.PI*j/rings;for(let i=0;i<segments;i++){let t=2*Math.PI*i/segments;v.push(V(Math.sin(p)*Math.cos(t),Math.cos(p),Math.sin(p)*Math.sin(t)))}}for(let j=0;j<rings;j++)for(let i=0;i<segments;i++){let a=j*segments+i,b=j*segments+(i+1)%segments,c=(j+1)*segments+(i+1)%segments,d=(j+1)*segments+i;f.push([a,d,c,'#'],[a,c,b,'#'])}return{v,f}}
function meshCylinder(n=8){let v=[],f=[];for(let y of [-.5,.5])for(let i=0;i<n;i++){let a=i*2*Math.PI/n;v.push(V(Math.cos(a),y,Math.sin(a)))}for(let i=0;i<n;i++){let j=(i+1)%n;f.push([i,j,n+j,n+i,'#'],[0,j,i,'#'],[n,n+i,n+j,'#'])}return{v,f}}
const BOX=meshBox(),SPHERE=meshSphere(9,6),CYL=meshCylinder();let objects=[],staticObjects=[],enemies=[],projectiles=[],particles=[],props=[];
function obj(geo,pos,scale,color,rot=V(),opts={}){return{geo,pos,scale,color,rot,alpha:opts.alpha??1,kind:opts.kind||'prop',seed:Math.random()*5,visible:true}}
const COLORS={concrete:'#667078',dark:'#29353b',glass:'#526873',glassLit:'#b8b88b',green:'#98dc56',greenDark:'#4c8c3d',skin:'#4f9e3f',navy:'#253747',orange:'#f2a04b',red:'#f25e4b',gold:'#ffd36d'};
function addBox(pos,scale,color,rot=V(),target=staticObjects){let o=obj(BOX,pos,scale,color,rot);target.push(o);return o}
function addSphere(pos,scale,color,target=staticObjects){let o=obj(SPHERE,pos,scale,color);target.push(o);return o}
function addCyl(pos,scale,color,rot=V(),target=staticObjects){let o=obj(CYL,pos,scale,color,rot);target.push(o);return o}
function rnd(a,b){return a+Math.random()*(b-a)}
function buildCity(){
  addBox(V(0,-.45,0),V(96,.8,96),'#3f4a4b');
  // asphalt lanes and cross streets
  addBox(V(0,-.025,0),V(9,.08,96),'#252f34');addBox(V(0,-.018,0),V(96,.08,9),'#293338');
  for(let z=-44;z<48;z+=7){addBox(V(0,.035,z),V(.14,.02,3.2),'#b2a987')}
  for(let x=-44;x<48;x+=7){addBox(V(x,.04,0),V(3.2,.02,.14),'#b2a987')}
  // blocks around a walkable central battle zone
  const positions=[[-18,-20],[-8,-24],[9,-22],[20,-17],[-23,-7],[23,-5],[-21,12],[22,14],[-16,25],[-4,24],[12,25],[27,27],[-31,-29],[32,-30],[-33,3],[34,0],[-34,28],[35,28]];
  positions.forEach(([x,z],i)=>{let w=rnd(5,9),d=rnd(5,9),h=rnd(8,19);let base=['#48575a','#4d5a5d','#596267','#38494e'][i%4];addBox(V(x,h/2,z),V(w,h,d),base);
    addBox(V(x,h+.12,z),V(w+.45,.25,d+.45),i%3?'#79817a':'#d18b53');
    // windows painted on the front plane
    let rows=Math.floor(h/2.5),cols=Math.max(2,Math.floor(w/1.7));for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){let wx=x-w/2+.8+c*(w-1.6)/Math.max(1,cols-1),wy=1.5+r*2.15;let lit=Math.random()>.45;addBox(V(wx,wy,z+d/2+.015),V(.72,.92,.035),lit?(Math.random()>.5?'#b59d71':'#6e8885'):'#344750');if(Math.random()>.72)addBox(V(wx,wy,z+d/2+.038),V(.1,.94,.02),'#d0b779')}
    addBox(V(x,h+.32,z),V(w*.22,.12,d*.22),'#343f40');
  });
  // planters, barriers, trees, street lamps
  for(let i=0;i<18;i++){let x=rnd(-38,38),z=rnd(-38,38);if(Math.abs(x)<11&&Math.abs(z)<11)continue;if(Math.random()>.5){addBox(V(x,.38,z),V(1.7,.75,1.7),'#67736b');addCyl(V(x,.85,z),V(.22,2.1,.22),'#66584b');addSphere(V(x,2.15,z),V(1.15,1.3,1.15),'#527650')}else{addCyl(V(x,2.2,z),V(.14,4.4,.14),'#455054');addBox(V(x,4.35,z),V(.8,.22,.65),'#efc477')}}
  // busted cars for throwable scenery
  for(let i=0;i<7;i++){let x=rnd(-10,10),z=rnd(-18,18);if(Math.abs(x)<4&&Math.abs(z)<5)continue;let car={pos:V(x,.65,z),scale:V(2.5,1.15,4.3),color:['#bb674c','#4f8291','#c4a84e','#606d7a'][i%4],taken:false};props.push(car);makeCar(car)}
}
function makeCar(car){let p=car.pos,c=car.color;let start=staticObjects.length;addBox(V(p.x,p.y,p.z),car.scale,c,V(),staticObjects);addBox(V(p.x,p.y+.72,p.z-.2),V(1.75,.65,2.1),'#405057',V(),staticObjects);for(let dx of [-1,1])for(let dz of [-1.25,1.25])addCyl(V(p.x+dx*1.15,p.y-.25,p.z+dz),V(.62,.65,.25),'#1c2429',V(Math.PI/2,0,0),staticObjects);car.parts=staticObjects.slice(start)}
const hero={pos:V(0,0,0),vel:V(),yaw:0,health:100,rage:0,score:0,alive:true,attack:0,dash:0,invuln:0,anim:0,throwCd:0};
function heroParts(t){let p=hero.pos,walk=Math.sin(hero.anim*9)*.35, rage=hero.rage>=100;
  // mighty but original moss-green titan; dark utility shorts and warm glowing seams
  const addP=(geo,x,y,z,sx,sy,sz,col,rot=V())=>{let o=obj(geo,V(p.x+x,p.y+y,p.z+z),V(sx,sy,sz),col,rot,{kind:'hero'});objects.push(o)};
  addP(BOX,0,2.15,0,1.25,1.42,.72,'#368c55',V(0,hero.yaw,0));
  addP(SPHERE,0,3.18,.03,.77,.78,.72,'#54ad60');
  addP(BOX,0,1.25,0,1.13,.72,.72,'#253b43');addP(BOX,0,1.12,.38,.48,.16,.08,'#d58a45');
  // chest armor/ridge and face accents
  addP(BOX,0,2.35,.385,.8,.18,.05,'#8bd065');addP(BOX,-.19,3.28,.65,.13,.09,.06,'#ffd56d');addP(BOX,.19,3.28,.65,.13,.09,.06,'#ffd56d');addP(BOX,0,3.02,.68,.22,.055,.04,'#325c4a');
  // shoulders and swinging arms
  for(let s of [-1,1]){let swing=Math.sin(hero.anim*9+s*Math.PI)*.34;addP(SPHERE,s*.82,2.75,0,.47,.48,.47,'#4eaa5e');addP(BOX,s*(.98),2.16+swing*.55,.02,.48,.98,.48,'#45a058',V(0,0,s*swing));addP(SPHERE,s*1.02,1.6+swing,.04,.37,.38,.37,'#388d4d');addP(BOX,s*1.02,1.3+swing,.13,.5,.45,.48,'#377f47');
   let legSwing=Math.sin(hero.anim*9+s*Math.PI)*.22;addP(BOX,s*.34,.68,legSwing*.5,.48,.98,.55,'#263944',V(legSwing,0,0));addP(BOX,s*.36,.16,.22+legSwing,.55,.3,.85,'#273b41');}
  if(hero.attack>0)addP(SPHERE,0,2.1,.85,1.8,1.6,1.8,'rgba(188,255,90,.18)');
}
function droneModel(enemy,t){let p=enemy.pos,rot=t*1.8+enemy.id;let addE=(g,x,y,z,sx,sy,sz,c,r=V())=>objects.push(obj(g,V(p.x+x,p.y+y,p.z+z),V(sx,sy,sz),c,r,{kind:'enemy'}));
  addE(SPHERE,0,0,0,1.15,.85,1.15,'#566973');addE(SPHERE,0,.06,.65,.42,.3,.18,'#ff553f');addE(BOX,0,-.52,0,.82,.22,.9,'#35454c');
  for(let i=0;i<4;i++){let a=rot+i*Math.PI/2,dx=Math.cos(a)*1.12,dz=Math.sin(a)*1.12;addE(BOX,dx,.05,dz,.85,.13,.17,'#809094',V(0,a,0));addE(CYL,dx,.22,dz,.18,.1,.18,'#f1ae56',V(0,rot*2+i,0))}
  addE(CYL,0,-.72,0,.1,.65,.1,'#aab5aa');addE(SPHERE,0,-1.08,0,.2,.2,.2,'#ff9b50');
}
function createEnemies(){let pts=[[-12,-11],[13,-13],[-14,2],[14,3],[-9,15],[9,17],[2,-19],[19,10]];enemies=pts.map((q,i)=>({id:i,pos:V(q[0],3,q[1]),hp:2,alive:true,attack:0,phase:Math.random()*7,stun:0}));}
function cameraBasis(){let target=V(hero.pos.x,1.65,hero.pos.z),cam=V(hero.pos.x,12.8,hero.pos.z-17.5),forward=norm(sub(target,cam)),right=norm(V(forward.z,0,-forward.x)),up=norm(V(-forward.x*forward.y,1-forward.y*forward.y,-forward.z*forward.y));return{cam,right,up,forward,f:Math.min(W,H)*.92}}
function project(p,c){let d=sub(p,c.cam),z=dot(d,c.forward);if(z<.4)return null;return{x:W/2+dot(d,c.right)*c.f/z,y:H*.49-dot(d,c.up)*c.f/z,z}}
function transform(o,v){let x=v.x*o.scale.x,y=v.y*o.scale.y,z=v.z*o.scale.z;
  // yaw then pitch then roll
  let cy=Math.cos(o.rot.y),sy=Math.sin(o.rot.y);[x,z]=[x*cy+z*sy,-x*sy+z*cy];let cx=Math.cos(o.rot.x),sx=Math.sin(o.rot.x);[y,z]=[y*cx-z*sx,y*sx+z*cx];let cz=Math.cos(o.rot.z),sz=Math.sin(o.rot.z);[x,y]=[x*cz-y*sz,x*sz+y*cz];return add(o.pos,V(x,y,z))}
function shade(hex,k){if(hex.startsWith('rgba'))return hex;let h=hex.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');let n=parseInt(h,16);let r=Math.max(0,Math.min(255,((n>>16)&255)*k|0)),g=Math.max(0,Math.min(255,((n>>8)&255)*k|0)),b=Math.max(0,Math.min(255,(n&255)*k|0));return`rgb(${r},${g},${b})`}
function drawWorld(t){let c=cameraBasis(),faces=[];for(let o of objects){if(!o.visible)continue;let verts=o.geo.v.map(v=>transform(o,v));for(let face of o.geo.f){let indices=face.slice(0,-1),faceColor=face[face.length-1],ps=indices.map(i=>project(verts[i],c));if(ps.length<3||ps.some(x=>!x))continue;let z=ps.reduce((a,b)=>a+b.z,0)/ps.length;let a=verts[indices[0]],b=verts[indices[1]],d=verts[indices[2]],normal=norm(V((b.y-a.y)*(d.z-a.z)-(b.z-a.z)*(d.y-a.y),(b.z-a.z)*(d.x-a.x)-(b.x-a.x)*(d.z-a.z),(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x)));let light=Math.max(.35,dot(normal,norm(V(-.4,.9,-.35)))*.52+.58);let col=faceColor==='#'?shade(o.color,light):shade(faceColor,light);faces.push({ps,z,col,alpha:o.alpha})}}
 faces.sort((a,b)=>b.z-a.z);for(let f of faces){ctx.globalAlpha=f.alpha;ctx.beginPath();ctx.moveTo(f.ps[0].x,f.ps[0].y);for(let i=1;i<f.ps.length;i++)ctx.lineTo(f.ps[i].x,f.ps[i].y);ctx.closePath();ctx.fillStyle=f.col;ctx.fill();ctx.strokeStyle='rgba(8,16,19,.16)';ctx.lineWidth=.55;ctx.stroke()}ctx.globalAlpha=1;
}
const keys=new Set();let running=false,last=0,elapsed=0,toastTimer=0,soundOn=true,audio;
function sound(freq=180,duration=.08,type='sawtooth',gain=.035){if(!soundOn)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(Math.max(35,freq*.55),audio.currentTime+duration);g.gain.setValueAtTime(gain,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
function showToast(text){ui.toast.textContent=text;ui.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>ui.toast.classList.remove('show'),1400)}
function burst(pos,color='#c8ff6a',n=16,power=5){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=rnd(1,power);particles.push({pos:V(pos.x,pos.y,pos.z),vel:V(Math.cos(a)*s,rnd(1,power),Math.sin(a)*s),life:rnd(.35,.8),max:.8,color,size:rnd(2,6)})}}
function nearestEnemy(range){let best=null,dist=range;for(let e of enemies){if(!e.alive)continue;let d=len(V(e.pos.x-hero.pos.x,0,e.pos.z-hero.pos.z));if(d<dist){dist=d;best=e}}return best}
function damageEnemy(e,n=1,force=8){e.hp-=n;e.stun=.38;e.pos.x+=Math.sign(e.pos.x-hero.pos.x)*force*.08;e.pos.z+=Math.sign(e.pos.z-hero.pos.z)*force*.08;burst(V(e.pos.x,e.pos.y,e.pos.z),'#ffd36d',10,3);hero.rage=Math.min(100,hero.rage+13);hero.score+=100;hero.attack=.25;sound(100,.16,'square',.06);if(e.hp<=0){e.alive=false;hero.score+=900;hero.rage=Math.min(100,hero.rage+10);burst(e.pos,'#a9ff66',32,8);showToast('DRONE DISABLED  +1,000');sound(75,.3,'sawtooth',.09);updateHud()}}
function smash(){if(!running||!hero.alive)return;if(hero.attack>.12)return;let mega=hero.rage>=100;hero.attack=.42;hero.rage=mega?0:hero.rage;let target=nearestEnemy(mega?8:4.7);if(target){damageEnemy(target,mega?3:1,mega?15:8);if(mega){for(let e of enemies)if(e.alive&&e!==target&&len(sub(e.pos,target.pos))<8)damageEnemy(e,3,14);showToast('RAGE BREAKER!');burst(V(hero.pos.x,1,hero.pos.z), '#ffd36d',55,11);sound(65,.45,'sawtooth',.14)}}else{hero.score+=10;showToast(mega?'RAGE BREAKER!':'GROUND POUND');burst(V(hero.pos.x,1,hero.pos.z),'#b8ff5d',mega?42:16,mega?9:4);sound(95,.14,'square',.07)}updateHud()}
function dash(){if(!running||!hero.alive||hero.dash>0)return;hero.dash=.65;hero.invuln=.55;let dx=0,dz=0;if(keys.has('KeyW')||keys.has('ArrowUp'))dz+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))dz-=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))dx-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))dx+=1;if(stickInput.x||stickInput.y){dx=stickInput.x;dz=-stickInput.y}if(!dx&&!dz){dx=Math.sin(hero.yaw);dz=Math.cos(hero.yaw)}let d=Math.hypot(dx,dz)||1;hero.vel.x+=dx/d*17;hero.vel.z+=dz/d*17;hero.yaw=Math.atan2(dx,dz);if(hero.rage>=100){hero.rage=0;setTimeout(()=>{if(running)smash()},120);showToast('RAGE CHARGED · SLAM!')}burst(V(hero.pos.x,1,hero.pos.z),'#b8ff5d',18,5);sound(230,.16,'triangle',.04)}
function throwCar(){if(!running||!hero.alive||hero.throwCd>0)return;let car=props.find(c=>!c.taken&&Math.hypot(c.pos.x-hero.pos.x,c.pos.z-hero.pos.z)<4.2);if(!car){showToast('GET CLOSER TO A VEHICLE');return}car.taken=true;car.parts.forEach(o=>o.visible=false);hero.throwCd=.8;let dir=V(Math.sin(hero.yaw),.15,Math.cos(hero.yaw));projectiles.push({pos:V(hero.pos.x,2.1,hero.pos.z),vel:mul(dir,22),life:2.5,damage:2,kind:'car',color:car.color,scale:car.scale});showToast('VEHICLE LAUNCHED');sound(120,.23,'sawtooth',.08)}
function updateHud(){ui.health.style.width=Math.max(0,hero.health)+'%';ui.healthText.textContent=Math.max(0,Math.ceil(hero.health))+'%';ui.rage.style.width=hero.rage+'%';ui.rageText.textContent=Math.floor(hero.rage)+'%';ui.score.textContent=String(hero.score).padStart(6,'0');let dead=enemies.filter(e=>!e.alive).length;ui.count.textContent=`${dead} / ${enemies.length}`;ui.objective.textContent=dead===enemies.length?'Sector cleared':'Drones disabled'}
function enemyFire(e){let dir=norm(sub(V(hero.pos.x,1.3,hero.pos.z),e.pos));projectiles.push({pos:V(e.pos.x,e.pos.y-.8,e.pos.z),vel:mul(dir,12),life:2.4,damage:8,kind:'bolt',color:'#ff654f',scale:V(.28,.28,.28)});sound(320,.07,'square',.02)}
function update(dt){if(!running)return;elapsed+=dt;hero.anim+=dt*8;hero.attack=Math.max(0,hero.attack-dt);hero.dash=Math.max(0,hero.dash-dt);hero.invuln=Math.max(0,hero.invuln-dt);hero.throwCd=Math.max(0,hero.throwCd-dt);
  let x=0,z=0;if(keys.has('KeyW')||keys.has('ArrowUp'))z+=1;if(keys.has('KeyS')||keys.has('ArrowDown'))z-=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))x-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))x+=1;if(stickInput.x||stickInput.y){x=stickInput.x;z=-stickInput.y}let m=Math.hypot(x,z);if(m>1){x/=m;z/=m}let speed=hero.dash>0?1:7;hero.vel.x+=(x*speed-hero.vel.x)*Math.min(1,dt*9);hero.vel.z+=(z*speed-hero.vel.z)*Math.min(1,dt*9);if(m>.08)hero.yaw=Math.atan2(x,z);hero.pos.x=Math.max(-20,Math.min(20,hero.pos.x+hero.vel.x*dt));hero.pos.z=Math.max(-21,Math.min(21,hero.pos.z+hero.vel.z*dt));
  for(let e of enemies){if(!e.alive)continue;e.phase+=dt;e.stun=Math.max(0,e.stun-dt);let d=Math.hypot(hero.pos.x-e.pos.x,hero.pos.z-e.pos.z);if(e.stun<=0&&d>2.8){let s=1.6;e.pos.x+=(hero.pos.x-e.pos.x)/Math.max(d,.01)*s*dt;e.pos.z+=(hero.pos.z-e.pos.z)/Math.max(d,.01)*s*dt}e.pos.y=2.8+Math.sin(e.phase*2)*.24;e.attack-=dt;if(d<2.8&&e.attack<=0){e.attack=1.25;if(hero.invuln<=0){hero.health-=8;hero.invuln=.45;hero.rage=Math.min(100,hero.rage+6);showToast('IMPACT · VITALS -8');sound(80,.2,'square',.06);burst(V(hero.pos.x,1.7,hero.pos.z),'#ff654f',9,3);if(hero.health<=0)finish(false)}}else if(d>5&&d<17&&e.attack<=0){e.attack=rnd(1.5,2.5);enemyFire(e)}}
  for(let p of projectiles){p.life-=dt;p.pos=add(p.pos,mul(p.vel,dt));if(p.kind==='car'){for(let e of enemies)if(e.alive&&len(sub(e.pos,p.pos))<2.3){damageEnemy(e,p.damage,13);p.life=0;break}}else if(len(sub(V(hero.pos.x,1.5,hero.pos.z),p.pos))<1.3&&hero.invuln<=0){hero.health-=p.damage;hero.invuln=.5;p.life=0;burst(p.pos,'#ff654f',9,3);sound(90,.12,'square',.05);if(hero.health<=0)finish(false)}}projectiles=projectiles.filter(p=>p.life>0);
  for(let p of particles){p.life-=dt;p.pos=add(p.pos,mul(p.vel,dt));p.vel.y-=9*dt}particles=particles.filter(p=>p.life>0);if(enemies.every(e=>!e.alive)&&running)finish(true);updateHud()}
function finish(win){if(!running)return;running=false;ui.center.textContent='';$('end-title').textContent=win?'CITY SECURED':'GIANT DOWN';$('end-copy').textContent=win?'The streets are quiet again. Sector 09 is yours.':'The drone squad overwhelmed you. The city still needs you.';$('final-score').textContent=String(hero.score).padStart(6,'0');ui.end.classList.remove('hidden');sound(win?520:70,.45,'triangle',.1)}
function drawFX(){let c=cameraBasis();for(let p of projectiles){let s=project(p.pos,c);if(!s)continue;let r=p.kind==='car'?14:Math.max(3,10/s.z*12);ctx.save();ctx.shadowBlur=18;ctx.shadowColor=p.color;ctx.fillStyle=p.color;if(p.kind==='car'){ctx.translate(s.x,s.y);ctx.rotate(-.25);ctx.fillRect(-r,-r*.45,r*2,r*.9)}else{ctx.beginPath();ctx.arc(s.x,s.y,r,0,Math.PI*2);ctx.fill()}ctx.restore()}
  for(let p of particles){let s=project(p.pos,c);if(!s)continue;ctx.globalAlpha=Math.max(0,p.life/p.max);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(s.x,s.y,Math.max(1,p.size/s.z*12),0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
  // soft contact shadows and target rings
  for(let e of enemies)if(e.alive){let s=project(V(e.pos.x,.06,e.pos.z),c);if(s){ctx.globalAlpha=.45;ctx.strokeStyle='#ff674d';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(s.x,s.y,Math.max(6,23/s.z*12),Math.max(2,7/s.z*10),0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1}}
  let h=project(V(hero.pos.x,.06,hero.pos.z),c);if(h){ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(h.x,h.y,Math.max(10,36/h.z*11),Math.max(3,11/h.z*10),0,0,Math.PI*2);ctx.fill()}
}
function render(t){let grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#4d6065');grad.addColorStop(.38,'#718077');grad.addColorStop(1,'#24343a');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  // distant atmospheric skyline strips
  ctx.globalAlpha=.32;for(let i=0;i<17;i++){let x=i*W/15-35,h=65+(i*37%105);ctx.fillStyle=i%2?'#25373d':'#34464a';ctx.fillRect(x,H*.36-h,W/18,h)}ctx.globalAlpha=1;
  objects=staticObjects.filter(o=>o.visible);for(let e of enemies)if(e.alive)droneModel(e,t);heroParts(t);drawWorld(t);drawFX();
  if(hero.invuln>0&&Math.floor(t*22)%2===0){ctx.fillStyle='rgba(255,87,68,.08)';ctx.fillRect(0,0,W,H)}
}
let stickInput={x:0,y:0},stickActive=false,stickPointer=null;
function resetGame(){hero.pos=V(0,0,0);hero.vel=V();hero.yaw=0;hero.health=100;hero.rage=0;hero.score=0;hero.alive=true;hero.attack=0;hero.dash=0;hero.invuln=0;hero.anim=0;hero.throwCd=0;heroParts(0);for(let c of props){c.taken=false;c.parts.forEach(o=>o.visible=true)}createEnemies();projectiles=[];particles=[];ui.end.classList.add('hidden');ui.start.classList.add('hidden');ui.center.textContent='';running=true;elapsed=0;updateHud();showToast('SECTOR 09 · TAKE THEM OUT');sound(420,.18,'triangle',.05)}
function frame(now){let dt=Math.min(.035,(now-last)/1000||0);last=now;update(dt);render(now/1000);requestAnimationFrame(frame)}
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='Space')smash();if(e.code==='ShiftLeft'||e.code==='ShiftRight')dash();if(e.code==='KeyE')throwCar()});addEventListener('keyup',e=>keys.delete(e.code));
$('start-btn').addEventListener('click',resetGame);$('restart-btn').addEventListener('click',resetGame);
$('sound-btn').addEventListener('click',()=>{soundOn=!soundOn;$('sound-btn').innerHTML=`♫ <span>SOUND ${soundOn?'ON':'OFF'}</span>`;if(soundOn)sound(420,.1,'triangle',.04)});
document.querySelectorAll('.mobile-actions button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();if(b.dataset.action==='smash')smash();if(b.dataset.action==='dash')dash();if(b.dataset.action==='throw')throwCar()}));
const zone=$('stick-zone'),stick=$('stick');function stickMove(e){let r=zone.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),max=33,d=Math.hypot(dx,dy);if(d>max){dx*=max/d;dy*=max/d}stick.style.transform=`translate(${dx}px,${dy}px)`;stickInput={x:dx/max,y:dy/max}}
zone.addEventListener('pointerdown',e=>{e.preventDefault();stickPointer=e.pointerId;zone.setPointerCapture(e.pointerId);stickMove(e)});zone.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)stickMove(e)});function stickEnd(e){if(e.pointerId!==stickPointer)return;stickPointer=null;stickInput={x:0,y:0};stick.style.transform=''}zone.addEventListener('pointerup',stickEnd);zone.addEventListener('pointercancel',stickEnd);
buildCity();createEnemies();updateHud();requestAnimationFrame(frame);
})();
