import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = id => document.getElementById(id);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050817);
scene.fog = new THREE.FogExp2(0x10152a, 0.009);

const camera = new THREE.PerspectiveCamera(70, innerWidth/innerHeight, .1, 500);
const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x9bcaff,0x11111c,1.5));

const sun = new THREE.DirectionalLight(0xffffff,2);
sun.position.set(-30,50,20);
sun.castShadow=true;
scene.add(sun);

const material = (c,m=0,r=.5) =>
 new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r});

const neon = [
  0x00dfff,0xff24bd,0x974cff,0x00ffb7,0xff8b32
].map(c=>new THREE.MeshStandardMaterial({
 color:c,emissive:c,emissiveIntensity:2
}));

const road=material(0x111a27,.3,.25);
const buildings=[0x111d32,0x18243c,0x20243a,0x182b38]
 .map(c=>material(c,.2,.6));

function cube(parent,w,h,d,x,y,z,mat){
 const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 o.position.set(x,y,z);
 o.castShadow=true;
 o.receiveShadow=true;
 parent.add(o);
 return o;
}

const floor=new THREE.Mesh(
 new THREE.PlaneGeometry(420,420),
 material(0x080e19,.2,.4)
);
floor.rotation.x=-Math.PI/2;
scene.add(floor);

// CITY: 12 reusable building styles
const city=new THREE.Group();
scene.add(city);

for(let x=-150;x<=150;x+=30){
 for(let z=-150;z<=150;z+=30){
  if(Math.abs(x)<12||Math.abs(z)<12)continue;

  const w=9+(Math.abs(x+z)%4)*2;
  const h=15+(Math.abs(x*z)%5)*5;
  const d=10+(Math.abs(x-z)%4)*2;

  const g=new THREE.Group();
  g.position.set(x,0,z);
  city.add(g);

  cube(g,w,h,d,0,h/2,0,
   buildings[Math.abs(x+z)%4]);

  // glowing windows
  for(let yy=2;yy<h-2;yy+=3){
   for(let xx=-w/2+1;xx<w/2-1;xx+=2){
    if(Math.random()>.25){
     cube(g,.65,.8,.06,xx,yy,-d/2-.05,
      neon[Math.floor(Math.random()*5)]);
    }
   }
  }

  // fictional neon shop sign
  cube(g,Math.min(w*.7,5),.6,.1,0,3,-d/2-.1,
   neon[Math.floor(Math.random()*5)]);
 }
}

// MAIN ROADS
for(let i=-5;i<=5;i++){
 const p=i*30;
 cube(city,420,.1,13,0,0,p,road);
 cube(city,13,.1,420,p,0,0,road);

 for(let q=-200;q<200;q+=10){
  cube(city,3,.025,.14,q,.07,p,material(0xffffff));
  cube(city,.14,.025,3,p,.07,q,material(0xffffff));
 }
}

// BRIDGE AND WATERFRONT
const water=new THREE.Mesh(
 new THREE.PlaneGeometry(420,20),
 new THREE.MeshStandardMaterial({
  color:0x06405b,metalness:.8,roughness:.15
 })
);
water.rotation.x=-Math.PI/2;
water.position.set(0,.02,95);
city.add(water);

cube(city,55,.8,9,0,1,95,material(0x657080,.6));

// TREES AND STREET LIGHTS
for(let x=-150;x<=150;x+=30){
 for(let z=-150;z<=150;z+=30){
  if(Math.abs(x)<15||Math.abs(z)<15)continue;

  cube(city,.15,5,.15,x+9,2.5,z+9,material(0x687888));
  cube(city,1,.15,.15,x+9,5,z+9,neon[0]);

  const tree=new THREE.Mesh(
   new THREE.SphereGeometry(1.1,8,6),
   material(0x12604a)
  );
  tree.position.set(x+11,2.5,z+9);
  city.add(tree);
 }
}

// FOUR ORIGINAL CARS
const specs=[
 {name:'VORTEX S',color:0x27b8d4,power:30,grip:1},
 {name:'RAZOR GT',color:0xd92b40,power:38,grip:.95},
 {name:'PHANTOM X',color:0x2858e8,power:32,grip:.7},
 {name:'TITAN RS',color:0x242a35,power:24,grip:1.3}
];

let selected=0,car,wheels=[];
let speed=0,yaw=0,driftScore=0;
let velocity=new THREE.Vector3();
let cameraMode=0,tour=false,tourTime=0;

function makeCar(spec){
 const root=new THREE.Group();
 scene.add(root);
 const paint=material(spec.color,.8,.2);

 cube(root,4.2,.65,1.9,0,.55,0,paint);
 cube(root,2,.5,1.5,0,1,0,paint);

 // Glass
 cube(root,1.65,.43,1.4,0,1.35,0,
  material(0x123b50,.6,.15));

 // Lights
 cube(root,.08,.12,.65,-2.12,.65,-.6,neon[0]);
 cube(root,.08,.12,.65,-2.12,.65,.6,neon[0]);
 cube(root,.08,.12,.8,2.12,.65,0,neon[1]);

 // Wheels
 wheels=[];
 for(const x of [-1.4,1.4]){
  for(const z of [-1,1]){
   const pivot=new THREE.Group();
   pivot.position.set(x,.4,z*.95);
   root.add(pivot);

   const tyre=new THREE.Mesh(
    new THREE.CylinderGeometry(.4,.4,.25,24),
    material(0x080a0e)
   );
   tyre.rotation.x=Math.PI/2;
   pivot.add(tyre);

   const rim=new THREE.Mesh(
    new THREE.CylinderGeometry(.24,.24,.27,12),
    material(0xaabac7,.9,.2)
   );
   rim.rotation.x=Math.PI/2;
   pivot.add(rim);
   wheels.push(pivot);
  }
 }

 // Dashboard and seats
 cube(root,.9,.16,1.3,-.2,.95,0,material(0x111820));
 cube(root,.5,.5,.4,.5,.9,-.4,material(0x26313c));
 cube(root,.5,.5,.4,.5,.9,.4,material(0x26313c));
 const steering=new THREE.Mesh(
  new THREE.TorusGeometry(.2,.025,8,20),
  material(0xcccccc)
 );
 steering.position.set(-.7,1,-.35);
 steering.rotation.y=Math.PI/2;
 root.add(steering);

 return root;
}

function chooseCar(i){
 selected=i;
 document.querySelectorAll('.car-choice').forEach((b,n)=>
  b.classList.toggle('active',i===n)
 );
}

specs.forEach((s,i)=>{
 const b=document.createElement('button');
 b.className='car-choice'+(i===0?' active':'');
 b.innerHTML=`<span class="swatch" style="background:#${s.color.toString(16)}"></span>${s.name}`;
 b.onclick=()=>chooseCar(i);
 $('carChoices').appendChild(b);
});

function start(){
 if(car)scene.remove(car);
 car=makeCar(specs[selected]);
 car.position.set(0,0,0);
 speed=0;yaw=0;driftScore=0;
 velocity.set(0,0,0);
 $('menu').hidden=true;
 $('hud').hidden=false;
 $('pause').hidden=true;
 setWeather($('weather').value);
}

$('start').onclick = () => {
  $('loading').style.display = 'none';
  $('loading').hidden = true;

  try {
    start();
  } catch (error) {
    console.error('Game startup failed:', error);
    $('loading').hidden = false;
    $('loading').style.display = 'grid';
    $('loading').textContent = 'GAME ERROR — CHECK CONSOLE';
  }
};

$('resume').onclick = () => {
  $('pause').hidden = true;
};

$('back').onclick = () => {
  $('pause').hidden = true;
  $('hud').hidden = true;
  $('menu').hidden = false;
};

addEventListener('keydown', e => {
  keys[e.code] = true;

  if (e.code === 'KeyC') {
    cameraMode = (cameraMode + 1) % 4;
  }

  if (e.code === 'KeyT') {
    tour = !tour;
    tourTime = 0;
  }

  if (e.code === 'Escape') {
    if (!$('menu').hidden) return;
    $('pause').hidden = !$('pause').hidden;
  }
});

addEventListener('keyup', e => {
  keys[e.code] = false;
});


// WEATHER
let rain,weather='light';
function setWeather(w){
 weather=w;
 scene.remove(rain);
 rain=null;
 scene.fog.density=w==='heavy'?.018:.009;
 $('weatherLabel').textContent=w.toUpperCase()+' WEATHER';

 if(w==='clear')return;

 const positions=[];
 for(let i=0;i<(w==='heavy'?2500:900);i++){
  positions.push(
   (Math.random()-.5)*150,
   Math.random()*50,
   (Math.random()-.5)*150
  );
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',
  new THREE.Float32BufferAttribute(positions,3));
 rain=new THREE.Points(geo,
  new THREE.PointsMaterial({
   color:0x9bdcff,size:.09,transparent:true,opacity:.6
  })
 );
 scene.add(rain);
}
setWeather('light');

// TRAFFIC
const traffic=[];
for(let i=0;i<16;i++){
 const g=new THREE.Group();
 cube(g,2.8,.6,1.3,0,.6,0,
  material([0x20aabb,0xff9933,0x9955ff][i%3]));
 scene.add(g);
 traffic.push({g,x:-180+i*24,z:i%2?4:-4,dir:i%2?1:-1});
}

// PEOPLE
for(let i=0;i<30;i++){
 const p=new THREE.Group();
 cube(p,.35,1,.3,0,1,0,neon[i%5]);
 const head=new THREE.Mesh(
  new THREE.SphereGeometry(.16,8,8),
  material(0xd49a78)
 );
 head.position.y=1.6;p.add(head);
 p.position.set((Math.random()-.5)*280,0,
  (Math.random()-.5)*280);
 scene.add(p);
}

// PROCEDURAL SOUND
let audio;
function startAudio(){
 if(audio)return;
 audio=new AudioContext();
 const osc=audio.createOscillator();
 const gain=audio.createGain();
 osc.type='sawtooth';
 gain.gain.value=.025;
 osc.connect(gain).connect(audio.destination);
 osc.start();
 window.engine=osc;
}
$('start').addEventListener('click',startAudio);

function update(dt){
 if(!car)return;

 const s=specs[selected];
 const throttle=keys.KeyW||keys.ArrowUp?1:0;
 const brake=keys.KeyS||keys.ArrowDown?1:0;
 const steer=(keys.KeyA||keys.ArrowLeft?1:0)-
             (keys.KeyD||keys.ArrowRight?1:0);
 const hand=keys.Space?1:0;

 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));

 let f=velocity.dot(forward);
 let side=velocity.dot(right);

 f+=throttle*s.power*dt;
 f-=brake*35*dt;
 f*=1-.65*dt;
 f=THREE.MathUtils.clamp(f,-12,60);

 const turn=steer*(.6+Math.min(Math.abs(f)/22,1));
 side*=1-dt*(hand?1:5*s.grip);
 side+=turn*Math.abs(f)*dt*(hand?1.3:.12);

 velocity.copy(forward.multiplyScalar(f))
  .add(right.multiplyScalar(side));

 yaw+=turn*dt*.8;
 car.position.addScaledVector(velocity,dt);
 car.rotation.y=yaw;

 speed=velocity.length();
 const drift=Math.abs(side);

 if(hand&&speed>8)driftScore+=drift*speed*dt*2;
 else driftScore=Math.max(0,driftScore-dt*5);

 wheels.forEach((w,i)=>{
  w.rotation.x+=speed*dt*2;
  if(i<2)w.rotation.y=steer*.3;
 });

 if(window.engine)
  window.engine.frequency.setTargetAtTime(
   55+speed*2, audio.currentTime,.08
  );

 traffic.forEach(t=>{
  t.x+=t.dir*12*dt;
  if(t.x>210)t.x=-210;
  if(t.x<-210)t.x=210;
  t.g.position.set(t.x,0,t.z);
 });

 if(rain){
  const a=rain.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   let y=a.getY(i)-dt*35;
   if(y<0)y=50;
   a.setY(i,y);
  }
  a.needsUpdate=true;
  rain.position.set(car.position.x,0,car.position.z);
 }

 $('speed').textContent=String(Math.round(speed*3.6)).padStart(3,'0');
 $('drift').textContent=Math.floor(driftScore);
 $('cameraName').textContent=['CHASE','HOOD','COCKPIT','CINEMA'][cameraMode];
 $('district').textContent=car.position.x<-30?'IRON DOCKS':
  car.position.x>30?'NEON QUARTER':'GLASS DISTRICT';

 // Camera
 if(tour){
  tourTime+=dt;
  camera.position.lerp(
   new THREE.Vector3(Math.sin(tourTime*.08)*55,20,
    Math.cos(tourTime*.08)*55),dt
  );
  camera.lookAt(0,0,0);
 }else{
  const fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const target=car.position.clone();
  let offset;
  if(cameraMode===0)offset=fwd.clone().multiplyScalar(-8).add(new THREE.Vector3(0,4,0));
  if(cameraMode===1)offset=fwd.clone().multiplyScalar(1.5).add(new THREE.Vector3(0,1.4,0));
  if(cameraMode===2)offset=new THREE.Vector3(0,1.6,0);
  if(cameraMode===3)offset=new THREE.Vector3(12,9,12);
  camera.position.lerp(target.clone().add(offset),Math.min(1,dt*5));
  camera.lookAt(target.clone().add(fwd.multiplyScalar(3)));
 }
}

let last=performance.now();
function animate(now){
 requestAnimationFrame(animate);
 const dt=Math.min((now-last)/1000,.04);
 last=now;
if(!$('hud').hidden && $('pause').hidden) update(dt);
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);

addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
});
