(function(){
"use strict";
var W=256,H=192;
var canvas=document.getElementById('c');
var renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:false});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);
renderer.setClearColor(0x8fd0ff);
var scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x8fd0ff,40,110);
var camera=new THREE.PerspectiveCamera(60,W/H,0.1,200);
scene.add(new THREE.HemisphereLight(0xffffff,0x6f8f5a,0.85));
var sun=new THREE.DirectionalLight(0xfff2d0,0.7);sun.position.set(30,60,20);scene.add(sun);

// ---- 도트 텍스처 ----
function tex(c1,c2,n){
  var cv=document.createElement('canvas');cv.width=cv.height=16;var g=cv.getContext('2d');
  g.fillStyle=c1;g.fillRect(0,0,16,16);g.fillStyle=c2;
  for(var i=0;i<n;i++){g.fillRect((Math.random()*16)|0,(Math.random()*16)|0,2,2);}
  g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,0,16,1);g.fillRect(0,0,1,16);
  var t=new THREE.CanvasTexture(cv);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
var grassT=tex('#5fae48','#4a8f38',40), stoneT=tex('#b9b2a4','#9c9587',30), woodT=tex('#c98f4e','#a8733a',24);

// ---- 맵(회색 박스 테스트용) ----
var boxes=[];
function addBox(x,y,z,w,h,d,t,color){
  var m=t.clone();m.needsUpdate=true;m.repeat.set(Math.max(1,w/4),Math.max(1,d/4));
  var mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({map:m,color:color||0xffffff}));
  mesh.position.set(x,y+h/2,z);scene.add(mesh);
  boxes.push({minx:x-w/2,maxx:x+w/2,miny:y,maxy:y+h,minz:z-d/2,maxz:z+d/2});
  return mesh;
}
var ground=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshLambertMaterial({map:(function(){var t=grassT.clone();t.needsUpdate=true;t.repeat.set(75,75);return t;})()}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
// 높이 테스트 계단 (1, 2, 3, 4.5, 6, 8)
var hs=[1,2,3,4.5,6,8];
for(var i=0;i<hs.length;i++){addBox(10+i*6,0,0,5,hs[i],5,stoneT);}
// 도움닫기 구간 + 구멍 건너기
addBox(-10,0,-14,8,1.2,8,woodT);
addBox(0,0,-14,8,1.2,8,woodT);
addBox(14,0,-14,8,1.2,8,woodT);
addBox(26,0,-14,8,1.2,8,woodT);
// 벽 (벽에 파묻히는 카메라 테스트용)
addBox(-14,0,8,2,6,14,stoneT);
addBox(-6,0,16,14,3,2,stoneT);
// 높은 탑 (3단 점프 목표)
addBox(-24,0,-2,6,7,6,stoneT);
addBox(-24,7,-2,3,1.2,3,woodT);

// ---- 플레이어 (오리지널 캐릭터 "핍") ----
var player=new THREE.Group();scene.add(player);
var body=new THREE.Group();player.add(body);
function mat(c){return new THREE.MeshLambertMaterial({color:c});}
var torso=new THREE.Mesh(new THREE.SphereGeometry(0.62,10,8),mat(0x2ec4b6));torso.position.y=0.75;torso.scale.y=1.05;body.add(torso);
var belly=new THREE.Mesh(new THREE.SphereGeometry(0.4,8,6),mat(0xfff1c9));belly.position.set(0,0.65,0.34);body.add(belly);
var head=new THREE.Mesh(new THREE.SphereGeometry(0.48,10,8),mat(0x2ec4b6));head.position.y=1.5;body.add(head);
var snout=new THREE.Mesh(new THREE.SphereGeometry(0.22,8,6),mat(0xfff1c9));snout.position.set(0,1.4,0.42);body.add(snout);
var nose=new THREE.Mesh(new THREE.SphereGeometry(0.08,6,5),mat(0x222222));nose.position.set(0,1.45,0.62);body.add(nose);
[-1,1].forEach(function(s){
  var eye=new THREE.Mesh(new THREE.SphereGeometry(0.09,6,5),mat(0x111111));eye.position.set(s*0.17,1.58,0.4);body.add(eye);
  var ear=new THREE.Mesh(new THREE.ConeGeometry(0.17,0.5,5),mat(0xff7a59));ear.position.set(s*0.3,2.0,0);ear.rotation.z=-s*0.25;body.add(ear);
});
var cap=new THREE.Mesh(new THREE.SphereGeometry(0.5,10,6,0,Math.PI*2,0,Math.PI/2),mat(0xffc93c));cap.position.y=1.65;cap.scale.set(1.04,0.84,1.04);body.add(cap);
var tail=new THREE.Mesh(new THREE.ConeGeometry(0.15,0.6,5),mat(0xff7a59));tail.position.set(0,0.6,-0.65);tail.rotation.x=-1.9;body.add(tail);
var footL=new THREE.Mesh(new THREE.SphereGeometry(0.2,6,5),mat(0x1d6f8a)),footR=footL.clone();
footL.position.set(-0.25,0.12,0.1);footR.position.set(0.25,0.12,0.1);body.add(footL);body.add(footR);
var shadow=new THREE.Mesh(new THREE.CircleGeometry(0.6,12),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:0.4}));
shadow.rotation.x=-Math.PI/2;scene.add(shadow);

// ---- 적 ----
var enemies=[];
function makeEnemy(x,z){
  var g=new THREE.Group();
  var b=new THREE.Mesh(new THREE.SphereGeometry(0.7,9,7),mat(0xd8353a));b.position.y=0.7;b.scale.y=0.9;g.add(b);
  for(var i=0;i<6;i++){var sp=new THREE.Mesh(new THREE.ConeGeometry(0.12,0.35,4),mat(0xffe08a));var a=i/6*Math.PI*2;sp.position.set(Math.cos(a)*0.55,1.1,Math.sin(a)*0.55);sp.rotation.z=-Math.cos(a)*0.6;sp.rotation.x=Math.sin(a)*0.6;g.add(sp);}
  [-1,1].forEach(function(s){var e=new THREE.Mesh(new THREE.SphereGeometry(0.14,6,5),mat(0xffffff));e.position.set(s*0.25,0.85,0.55);g.add(e);var p=new THREE.Mesh(new THREE.SphereGeometry(0.07,5,4),mat(0x111111));p.position.set(s*0.25,0.85,0.67);g.add(p);});
  scene.add(g);g.position.set(x,0,z);
  var e={g:g,home:new THREE.Vector3(x,0,z),alive:true,t:0,aggro:false,y:0,vy:0};enemies.push(e);return e;
}
makeEnemy(0,12);makeEnemy(-8,-4);

// ---- 상태 ----
var P={x:0,y:0,z:6,vx:0,vz:0,vy:0,r:0.45,h:1.6,ground:true,face:0,
  combo:0,buf:0,air:false,spin:0,landT:99,flip:0,pound:false,poundT:0,jumpHeld:false,hurt:0,stat:''};
var camYaw=0,camPitch=0.45,camDist=9;
var S={stomps:0,bestH:0,maxCombo:0};
var keys={},pressed={};
window.addEventListener('keydown',function(e){
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Tab'].indexOf(e.code)>=0)e.preventDefault();
  if(!keys[e.code])pressed[e.code]=true;keys[e.code]=true;});
window.addEventListener('keyup',function(e){keys[e.code]=false;});
var drag=false,lx=0,ly=0;
canvas.addEventListener('mousedown',function(e){drag=true;lx=e.clientX;ly=e.clientY;});
window.addEventListener('mouseup',function(){drag=false;});
window.addEventListener('mousemove',function(e){if(!drag)return;camYaw-=(e.clientX-lx)*0.008;camPitch+=(e.clientY-ly)*0.006;lx=e.clientX;ly=e.clientY;});
canvas.addEventListener('contextmenu',function(e){e.preventDefault();});
var startEl=document.getElementById('start');
startEl.addEventListener('click',function(){startEl.style.display='none';canvas.focus();});

var msgEl=document.getElementById('msg'),msgTO=0;
function say(t){msgEl.textContent=t;msgEl.style.opacity=1;clearTimeout(msgTO);msgTO=setTimeout(function(){msgEl.style.opacity=0;},900);}

// ---- 저장 / 불러오기 (브라우저 자동저장 + 파일) ----
var SAVE_KEY='pip_jumptest_save_v1';
function snapshot(){return {game:'pip-jumptest',v:1,savedAt:new Date().toISOString(),
  P:{x:P.x,y:P.y,z:P.z,face:P.face},cam:{yaw:camYaw,pitch:camPitch},S:{stomps:S.stomps,bestH:S.bestH,maxCombo:S.maxCombo}};}
function num(v,d){return(typeof v==='number'&&isFinite(v))?v:d;}
function applySave(o){
  if(!o||o.game!=='pip-jumptest'||!o.P)return false;
  P.x=num(o.P.x,0);P.y=Math.max(0,num(o.P.y,0));P.z=num(o.P.z,6);P.face=num(o.P.face,0);
  P.vx=P.vz=P.vy=0;P.combo=0;P.landT=99;P.pound=false;P.ground=false;
  if(o.cam){camYaw=num(o.cam.yaw,0);camPitch=Math.max(-0.35,Math.min(1.45,num(o.cam.pitch,0.45)));}
  if(o.S){S.stomps=num(o.S.stomps,0)|0;S.bestH=num(o.S.bestH,0);S.maxCombo=num(o.S.maxCombo,0)|0;}
  return true;
}
function saveLocal(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(snapshot()));return true;}catch(e){return false;}}
function loadLocal(){try{var s=localStorage.getItem(SAVE_KEY);if(s)return applySave(JSON.parse(s));}catch(e){}return false;}
setInterval(saveLocal,3000);
window.addEventListener('beforeunload',saveLocal);
document.getElementById('bSave').addEventListener('click',function(){
  this.blur();saveLocal();
  var blob=new Blob([JSON.stringify(snapshot(),null,1)],{type:'application/json'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='핍_점프테스트_저장.json';
  document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},500);
  say('저장 파일을 내려받았어요');canvas.focus();});
var fileIn=document.getElementById('fileIn');
document.getElementById('bLoad').addEventListener('click',function(){this.blur();fileIn.click();});
fileIn.addEventListener('change',function(){
  var f=fileIn.files&&fileIn.files[0];if(!f)return;
  var r=new FileReader();r.onload=function(){
    try{say(applySave(JSON.parse(r.result))?'저장 파일을 불러왔어요':'올바른 저장 파일이 아니에요');saveLocal();}catch(e){say('올바른 저장 파일이 아니에요');}
    fileIn.value='';canvas.focus();};
  r.readAsText(f);});
document.getElementById('bReset').addEventListener('click',function(){
  this.blur();try{localStorage.removeItem(SAVE_KEY);}catch(e){}
  S.stomps=0;S.bestH=0;S.maxCombo=0;P.x=0;P.y=0;P.z=6;P.vx=P.vz=P.vy=0;P.combo=0;camYaw=0;camPitch=0.45;
  say('처음부터 다시');canvas.focus();});

// ---- 충돌 ----
function overlap(b){
  return P.x+P.r>b.minx&&P.x-P.r<b.maxx&&P.z+P.r>b.minz&&P.z-P.r<b.maxz&&P.y+P.h>b.miny&&P.y<b.maxy;
}
function surfaceBelow(x,z,y){
  var best=0;
  for(var i=0;i<boxes.length;i++){var b=boxes[i];
    if(x>b.minx&&x<b.maxx&&z>b.minz&&z<b.maxz&&b.maxy<=y+0.01&&b.maxy>best)best=b.maxy;}
  return best;
}
var G=21;
function land(){
  var wasPound=P.pound;
  P.ground=true;P.vy=0;P.air=false;
  if(wasPound){P.pound=false;P.combo=0;P.landT=99;say('엉덩이 찍기!');shake=0.4;
    enemies.forEach(function(e){if(e.alive&&Math.hypot(e.g.position.x-P.x,e.g.position.z-P.z)<3.2)kill(e);});}
  else{P.landT=0;}
}
var shake=0;
function kill(e){e.alive=false;e.t=0;e.g.scale.set(1.3,0.15,1.3);}

function airJump(){   // 공중에서 Space를 한 번 더 누르면 2단 점프 (원작에는 없는 추가 기능)
  P.air=true;P.vy=14;P.combo=2;P.flip=0;P.spin=0.35;
  if(2>S.maxCombo)S.maxCombo=2;
  say('2단 점프!');
}
function jump(){
  // 연속 점프: 착지 후 0.5초 안에 다시 누르면 이어짐. 2단은 제자리에서도 가능, 3단은 달리는 중에만.
  var spd=Math.hypot(P.vx,P.vz),next=1;
  if(P.ground&&P.landT<0.5){
    if(P.combo===1)next=2;
    else if(P.combo===2)next=(spd>=5.6)?3:1;
  }
  P.combo=next;P.air=false;
  if(P.combo>S.maxCombo)S.maxCombo=P.combo;
  var v=[0,11.5,14.5,19][P.combo];
  P.vy=v;P.ground=false;P.flip=0;
  if(P.combo===3){say('트리플 점프!');}else if(P.combo===2){say('2단 점프');}
}

// ---- 업데이트 ----
function update(dt){
  // 카메라 입력
  if(keys.ArrowLeft)camYaw+=1.9*dt;if(keys.ArrowRight)camYaw-=1.9*dt;
  if(keys.ArrowUp)camPitch-=1.4*dt;if(keys.ArrowDown)camPitch+=1.4*dt;
  camPitch=Math.max(-0.35,Math.min(1.45,camPitch));
  if(pressed.KeyR){P.x=0;P.y=0;P.z=6;P.vx=P.vz=P.vy=0;P.combo=0;}
  // 이동
  var ix=(keys.KeyD?1:0)-(keys.KeyA?1:0),iz=(keys.KeyS?1:0)-(keys.KeyW?1:0);
  var len=Math.hypot(ix,iz);
  var tx=0,tz=0;
  if(len>0){ix/=len;iz/=len;
    var sy=Math.sin(camYaw),cy=Math.cos(camYaw);
    var wx=ix*cy+iz*sy, wz=-ix*sy+iz*cy;
    var sp=P.pound?0:(P.ground?9:8);tx=wx*sp;tz=wz*sp;
    P.face=Math.atan2(wx,wz);}
  var acc=P.ground?60:22;
  P.vx+= Math.max(-acc*dt,Math.min(acc*dt,tx-P.vx));
  P.vz+= Math.max(-acc*dt,Math.min(acc*dt,tz-P.vz));
  // 점프
  if(P.ground)P.landT+=dt;
  if(pressed.Space)P.buf=0.15;           // 착지 직전에 눌러도 인정(입력 버퍼)
  if(P.buf>0)P.buf-=dt;
  if(P.ground&&P.buf>0&&P.hurt<=0){jump();P.buf=0;}
  else if(!P.ground&&pressed.Space&&!P.air&&!P.pound&&P.hurt<=0){
    var gh=P.y-surfaceBelow(P.x,P.z,P.y+0.05);
    // 땅 바로 위(1m 이내)에서 내려오는 중이면 공중 점프 대신 착지 연속 점프로 처리
    if(!(P.vy<0&&gh<1.0)){airJump();P.buf=0;}
  }
  P.jumpHeld=!!keys.Space;
  if(!P.ground){
    if(pressed.ShiftLeft||pressed.ShiftRight){if(!P.pound){P.pound=true;P.poundT=0.15;P.vx=P.vz=0;}}
    var g=G;
    if(P.pound){if(P.poundT>0){P.poundT-=dt;P.vy=0;g=0;}else{P.vy=-34;g=0;}}
    else if(P.vy>0&&P.jumpHeld)g=G*0.7;
    P.vy-=g*dt;if(P.vy<-26&&!P.pound)P.vy=-26;
    if(P.combo===3&&!P.pound){P.flip=Math.min(1,P.flip+dt*1.6);}
  }
  // 축별 이동 + 충돌
  P.x+=P.vx*dt;
  for(var i=0;i<boxes.length;i++){var b=boxes[i];if(overlap(b)){if(P.vx>0)P.x=b.minx-P.r-0.001;else if(P.vx<0)P.x=b.maxx+P.r+0.001;P.vx=0;}}
  P.z+=P.vz*dt;
  for(i=0;i<boxes.length;i++){b=boxes[i];if(overlap(b)){if(P.vz>0)P.z=b.minz-P.r-0.001;else if(P.vz<0)P.z=b.maxz+P.r+0.001;P.vz=0;}}
  var wasGround=P.ground;P.ground=false;
  P.y+=P.vy*dt;
  var landed=false;
  for(i=0;i<boxes.length;i++){b=boxes[i];if(overlap(b)){
    if(P.vy<=0){P.y=b.maxy;landed=true;}else{P.y=b.miny-P.h-0.001;P.vy=0;}}}
  if(P.y<=0){P.y=0;landed=true;}
  if(landed&&P.vy<=0){if(wasGround){P.ground=true;P.vy=0;}else land();}
  else if(wasGround&&!landed){P.combo=0;/* 낭떠러지에서 떨어짐 */}
  if(P.ground&&P.landT>0.5)P.combo=0;
  if(P.hurt>0)P.hurt-=dt;
  // 적
  enemies.forEach(function(e){
    var ep=e.g.position;
    if(!e.alive){e.t+=dt;if(e.t>4){e.alive=true;e.g.scale.set(1,1,1);ep.copy(e.home);e.aggro=false;}return;}
    // 수평(XZ) 거리만 사용 -> 점프해도 어그로 유지
    var dx=P.x-ep.x,dz=P.z-ep.z,d=Math.hypot(dx,dz);
    if(!e.aggro&&d<16){e.aggro=true;e.vy=7;say('!');}
    if(e.aggro&&d>40)e.aggro=false;
    if(e.aggro&&d>0.8){ep.x+=dx/d*5.5*dt;ep.z+=dz/d*5.5*dt;e.g.rotation.y=Math.atan2(dx,dz);}
    e.vy-=G*dt;e.y+=e.vy*dt;if(e.y<0){e.y=0;e.vy=e.aggro?5:0;}
    ep.y=e.y+surfaceBelow(ep.x,ep.z,10);
    // 밟기 / 접촉
    if(d<1.0&&Math.abs(P.y-ep.y)<1.5){
      if(P.vy<0&&P.y>ep.y+0.5){kill(e);P.vy=P.jumpHeld?15:11;P.ground=false;say('밟았다!');S.stomps++;}
      else if(P.hurt<=0){P.hurt=0.8;P.vx=-dx/(d||1)*12;P.vz=-dz/(d||1)*12;P.vy=7;P.ground=false;P.combo=0;say('앗!');}
    }
  });
  // 낙하 리셋
  if(P.y>S.bestH)S.bestH=P.y;
  if(P.y<-30){P.x=0;P.y=0;P.z=6;P.vx=P.vz=P.vy=0;}
  pressed={};
}

function draw(dt,t){
  player.position.set(P.x,P.y,P.z);
  var d=P.face-player.rotation.y;
  while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  player.rotation.y+=d*Math.min(1,dt*14);
  var sp=Math.hypot(P.vx,P.vz),sq=1;
  body.rotation.x=0;
  if(P.spin>0){body.rotation.y=(1-P.spin/0.35)*Math.PI*2;P.spin-=dt;}else body.rotation.y=0;
  if(P.combo===3&&!P.ground&&!P.pound)body.rotation.x=-P.flip*Math.PI*2;
  var stretch=P.ground?1:1+Math.min(0.2,Math.abs(P.vy)*0.012);
  body.scale.set(1/Math.sqrt(stretch),stretch,1/Math.sqrt(stretch));
  if(P.ground&&P.landT<0.1)body.scale.set(1.15,0.85,1.15);
  if(P.pound)body.rotation.x=0.4;
  var sw=P.ground?Math.sin(t*14)*Math.min(1,sp/8)*0.25:0;
  footL.position.z=0.1+sw;footR.position.z=0.1-sw;
  tail.rotation.z=Math.sin(t*10)*0.3;
  player.visible=!(P.hurt>0&&((t*20)|0)%2===0);
  // 그림자
  var sy=surfaceBelow(P.x,P.z,P.y+0.05);shadow.position.set(P.x,sy+0.03,P.z);
  var sc=Math.max(0.3,1-(P.y-sy)*0.05);shadow.scale.set(sc,sc,1);
  // 카메라
  var cx=P.x,cy=P.y+1.4,cz=P.z;
  var dx=Math.sin(camYaw)*Math.cos(camPitch),dy=Math.sin(camPitch),dz=Math.cos(camYaw)*Math.cos(camPitch);
  var dist=camDist;
  // 간단한 벽 충돌: 카메라를 플레이어 쪽으로 당김
  for(var s=dist;s>1.5;s-=0.5){
    var px=cx+dx*s,py=cy+dy*s,pz=cz+dz*s,hit=false;
    if(py<0.3){hit=true;}
    for(var i=0;i<boxes.length&&!hit;i++){var b=boxes[i];
      if(px>b.minx-0.3&&px<b.maxx+0.3&&py>b.miny-0.3&&py<b.maxy+0.3&&pz>b.minz-0.3&&pz<b.maxz+0.3)hit=true;}
    if(!hit){dist=s;break;}
    dist=s-0.5;
  }
  dist=Math.max(1.5,dist);
  var jx=shake>0?(Math.random()-0.5)*shake:0,jy=shake>0?(Math.random()-0.5)*shake:0;
  if(shake>0)shake=Math.max(0,shake-dt*1.5);
  camera.position.set(cx+dx*dist+jx,cy+dy*dist+jy,cz+dz*dist);
  camera.lookAt(cx,cy,cz);
  // 적 애니메이션
  enemies.forEach(function(e){if(e.alive){e.g.children[0].scale.y=0.9+Math.sin(t*8)*0.05;}});
  renderer.render(scene,camera);
  var hud=document.getElementById('hud');
  hud.textContent='높이 '+(P.y).toFixed(1)+' m   점프 단계 '+(P.ground?P.combo:P.combo)+(P.combo===3?' (공중제비)':'')+
    '\n속도 '+Math.hypot(P.vx,P.vz).toFixed(1)+'   R: 처음 위치'+
    '\n최고 높이 '+S.bestH.toFixed(1)+' m · 최고 점프 '+S.maxCombo+'단 · 밟은 몬스터 '+S.stomps+'\n자동 저장 중 (브라우저)';
}

var last=performance.now(),acc=0,T=0;
function frame(now){
  var dt=Math.min(0.05,(now-last)/1000);last=now;T+=dt;
  if(startEl.style.display!=='none'){renderer.render(scene,camera);requestAnimationFrame(frame);return;}
  acc+=dt;
  while(acc>=1/60){update(1/60);acc-=1/60;}
  draw(dt,T);requestAnimationFrame(frame);
}
loadLocal();
window.__test={S:S,snapshot:snapshot,applySave:applySave,saveLocal:saveLocal,P:P,update:update,draw:draw,start:function(){startEl.style.display='none';},keys:keys,pressed:pressed,enemies:enemies};
requestAnimationFrame(frame);
})();
