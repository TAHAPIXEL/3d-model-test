import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import './style.css';

const $ = (id) => document.getElementById(id);
const mobile = matchMedia('(pointer: coarse)').matches;
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xa6a9bd, 0.0035);
const camera = new THREE.PerspectiveCamera(57, innerWidth / innerHeight, 0.1, 900);
const renderer = new THREE.WebGLRenderer({ antialias: !mobile, powerPreference: 'high-performance', alpha: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.4 : 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.45;
// A small prefiltered studio map gives the car's metallic paint useful reflections.
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = .55;
pmrem.dispose();
$('scene').appendChild(renderer.domElement);

const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({side:THREE.BackSide, depthWrite:false, fog:false, uniforms:{top:{value:new THREE.Color('#405879')}, middle:{value:new THREE.Color('#c99b9b')}, bottom:{value:new THREE.Color('#efe0ca')}}, vertexShader:'varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader:'varying vec3 vPos; uniform vec3 top; uniform vec3 middle; uniform vec3 bottom; void main(){ float h=normalize(vPos).y; vec3 c=mix(bottom,middle,smoothstep(-.12,.19,h)); c=mix(c,top,smoothstep(.1,.75,h)); gl_FragColor=vec4(c,1.); }'}));
scene.add(sky);
scene.add(new THREE.HemisphereLight(0xe7ecff, 0x818169, 2.15));
const sunLight = new THREE.DirectionalLight(0xffd1a4, 3.3); sunLight.position.set(-90,110,-90); scene.add(sunLight);
const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.MeshBasicMaterial({color:0xffdfb8,fog:false})); sunDisk.position.set(-205,85,-370); scene.add(sunDisk);

const asphalt = new THREE.MeshStandardMaterial({color:0x414b59,roughness:0.97});
const laneMat = new THREE.MeshBasicMaterial({color:0xf4d6a3,transparent:true,opacity:0.68,depthWrite:false});
const edgeMat = new THREE.MeshBasicMaterial({color:0xdedbd1,transparent:true,opacity:0.34,depthWrite:false});
const ground = new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),new THREE.MeshStandardMaterial({color:0x918c7b,roughness:1})); ground.rotation.x=-Math.PI/2; ground.position.y=-.065; scene.add(ground);
// Streets are static and batched: two grids of asphalt with instanced road markings.
const roadGeo = new THREE.PlaneGeometry(15,940);
for(let i=-5;i<=5;i++){
  const x=i*80;
  const road=new THREE.Mesh(roadGeo,asphalt); road.rotation.x=-Math.PI/2; road.position.set(x,0,0);scene.add(road);
  const cross=new THREE.Mesh(roadGeo,asphalt);cross.rotation.x=-Math.PI/2;cross.rotation.z=Math.PI/2;cross.position.set(0,.005,x);scene.add(cross);
}
const dashGeo = new THREE.PlaneGeometry(.14,4.1);
const dashCount=11*92*2;
const dashes=new THREE.InstancedMesh(dashGeo,laneMat,dashCount);
const dummy=new THREE.Object3D();let di=0;
for(let i=-5;i<=5;i++)for(let j=-46;j<46;j++){
 const n=i*80, p=j*10+5;
 dummy.position.set(n,.025,p);dummy.rotation.set(-Math.PI/2,0,0);dummy.updateMatrix();dashes.setMatrixAt(di++,dummy.matrix);
 dummy.position.set(p,.028,n);dummy.rotation.set(-Math.PI/2,0,Math.PI/2);dummy.updateMatrix();dashes.setMatrixAt(di++,dummy.matrix);
}dashes.instanceMatrix.needsUpdate=true;scene.add(dashes);
const edges = new THREE.Group();
for(let i=-5;i<=5;i++)for(let s of [-1,1]){
 const e1=new THREE.Mesh(new THREE.PlaneGeometry(.13,940),edgeMat);e1.rotation.x=-Math.PI/2;e1.position.set(i*80+s*7,.022,0);edges.add(e1);
 const e2=new THREE.Mesh(new THREE.PlaneGeometry(.13,940),edgeMat);e2.rotation.set(-Math.PI/2,0,Math.PI/2);e2.position.set(0,.023,i*80+s*7);edges.add(e2);
}scene.add(edges);

let seed=72541;function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const buildingMats=[0x8d9193,0x747d88,0x9c918c,0x6c7982,0xb6a99d,0x606f7b].map(color=>new THREE.MeshStandardMaterial({color,roughness:.91,metalness:.03}));
const windowCanvas=document.createElement('canvas');windowCanvas.width=128;windowCanvas.height=256;const ctx=windowCanvas.getContext('2d');
ctx.fillStyle='#666c76';ctx.fillRect(0,0,128,256);
for(let row=0;row<12;row++)for(let col=0;col<5;col++){
 ctx.fillStyle=random()>.71?'#d9bd93':'#343f4a';ctx.fillRect(8+col*25,7+row*21,11,13);
 ctx.fillStyle='#8796a0';ctx.fillRect(8+col*25,7+row*21,11,2);
}
const windowTex=new THREE.CanvasTexture(windowCanvas);windowTex.colorSpace=THREE.SRGBColorSpace;
const facadeMat=new THREE.MeshStandardMaterial({map:windowTex,roughness:1,side:THREE.DoubleSide});
const buildings=[]; const skyline=new THREE.Group();scene.add(skyline);
const unitBox=new THREE.BoxGeometry(1,1,1);
for(let gx=-5;gx<5;gx++)for(let gz=-5;gz<5;gz++){
 for(let k=0;k<3;k++){
  let bx=gx*80+21+(k%2)*29+(random()-.5)*8;
  let bz=gz*80+20+Math.floor(k/2)*33+(random()-.5)*9;
  const w=13+random()*14,d=13+random()*15,h=7+Math.pow(random(),2)*47;
  if(Math.abs(bx)<53 && Math.abs(bz)<53)continue;
  let mesh=new THREE.Mesh(unitBox,buildingMats[Math.floor(random()*buildingMats.length)]);
  mesh.scale.set(w,h,d);mesh.position.set(bx,h/2,bz);skyline.add(mesh);
  if(random()>.33){
   const face=new THREE.Mesh(new THREE.PlaneGeometry(w*.86,h*.88),facadeMat);
   face.position.set(bx,h/2,bz+d/2+.02);skyline.add(face);
   const face2=new THREE.Mesh(new THREE.PlaneGeometry(d*.86,h*.88),facadeMat);
   face2.rotation.y=Math.PI/2;face2.position.set(bx+w/2+.02,h/2,bz);skyline.add(face2);
  }
  buildings.push({x:bx,z:bz,w:w+2,d:d+2});
 }
}
// Lightweight streetlights, repeated along the central boulevard.
const poleMat=new THREE.MeshStandardMaterial({color:0x555d62,metalness:.65,roughness:.5});
const lampMat=new THREE.MeshBasicMaterial({color:0xffd7a0});
const poleGeo=new THREE.CylinderGeometry(.06,.09,6,5), bulbGeo=new THREE.BoxGeometry(.7,.15,.32);
for(let z=-370;z<=370;z+=39)for(const s of [-1,1]){
 const pole=new THREE.Mesh(poleGeo,poleMat);pole.position.set(s*9.5,3,z);scene.add(pole);
 const bulb=new THREE.Mesh(bulbGeo,lampMat);bulb.position.set(s*9,5.95,z);scene.add(bulb);
}

const car = new THREE.Group();scene.add(car);
const carVisual = new THREE.Group();car.add(carVisual);
const modelHolder = new THREE.Group();carVisual.add(modelHolder);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(1.35,32),new THREE.MeshBasicMaterial({color:0x111723,transparent:true,opacity:.26,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.scale.set(1,1.75,1);shadow.position.y=.037;car.add(shadow);
const lampGlow=new THREE.MeshBasicMaterial({color:0xffe9c8,transparent:true,opacity:.76});
const headLights=[];
for(const side of [-1,1]){
 const light=new THREE.SpotLight(0xffe9ca,12,42,.43,.58,1.7);light.position.set(side*.76,.58,2.03);light.target.position.set(side*1.1,-.4,19);car.add(light,light.target);headLights.push(light);
 const dot=new THREE.Mesh(new THREE.SphereGeometry(.08,8,8),lampGlow);dot.position.set(side*.77,.58,2.07);car.add(dot);
}
const loader=new GLTFLoader();
let modelReady=false;
const brakeMaterials=[];
loader.load('/models/r8/r8.glb', (gltf)=>{
 // The uploaded KeyShot OBJ is Y-up and uses millimeters. Its 169,840
 // vertices / 72,202 faces and 20 material groups were preserved in the GLB.
 const model=gltf.scene;
 model.traverse((obj)=>{if(obj.isMesh){
   obj.frustumCulled=true;
   const mats=Array.isArray(obj.material)?obj.material:[obj.material];
   for(const mat of mats){if(mat?.name==='Emissive Warm #3')brakeMaterials.push(mat);}
 }});
 modelHolder.add(model);modelHolder.position.y=.025;
 modelReady=true;$('startBtn').disabled=false;$('startLabel').textContent='شروع رانندگی';
},(progress)=>{if(progress.total){$('startLabel').textContent=`در حال بارگذاری مدل... ${Math.min(99,Math.round(progress.loaded/progress.total*100))}٪`;}},(err)=>{
 console.error('R8 model failed to load',err);$('startLabel').textContent='بارگذاری ناموفق — تلاش دوباره';$('startBtn').disabled=false;
 $('startBtn').onclick=()=>location.reload();
 $('errorMessage').textContent='مدل سه‌بعدی بارگذاری نشد. اتصال اینترنت را بررسی و صفحه را دوباره باز کنید.';$('errorMessage').classList.remove('hidden');
});

const input={gas:false,brake:false,left:false,right:false,handbrake:false};
const keyMap={KeyW:'gas',ArrowUp:'gas',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'handbrake'};
const pressed=new Set();
function syncKeys(){for(const key of Object.keys(input))input[key]=[...pressed].some(code=>keyMap[code]===key)||document.querySelector(`[data-control="${key}"].pressed`)?.classList.contains('pressed')||false;}
window.addEventListener('keydown',(event)=>{if(keyMap[event.code]){event.preventDefault();pressed.add(event.code);syncKeys();}if(event.repeat)return;if(event.code==='KeyC')changeCamera();if(event.code==='Escape'||event.code==='KeyP')togglePause();});
window.addEventListener('keyup',(event)=>{pressed.delete(event.code);syncKeys();});
window.addEventListener('blur',()=>{pressed.clear();document.querySelectorAll('.touch-button').forEach(b=>b.classList.remove('pressed'));syncKeys();});
for(const btn of document.querySelectorAll('[data-control]')){
 const release=(e)=>{e.preventDefault();btn.classList.remove('pressed');try{btn.releasePointerCapture(e.pointerId)}catch{}syncKeys();};
 btn.addEventListener('pointerdown',(e)=>{e.preventDefault();btn.setPointerCapture(e.pointerId);btn.classList.add('pressed');syncKeys();});
 btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',()=>{btn.classList.remove('pressed');syncKeys();});
}
let started=false,paused=false, speed=0, heading=0, cameraMode=0, clock=new THREE.Clock(), time=0;
const cameraTarget=new THREE.Vector3();const targetPosition=new THREE.Vector3();
function start(){if(!modelReady)return;started=true;paused=false;$('intro').classList.add('hidden');$('hud').classList.remove('hidden');$('footer').classList.add('hidden');$('pauseOverlay').classList.add('hidden');clock.getDelta();}
$('startBtn').addEventListener('click',start);
$('pauseBtn').addEventListener('click',togglePause);$('resumeBtn').addEventListener('click',togglePause);
$('restartBtn').addEventListener('click',()=>{car.position.set(0,0,0);speed=0;heading=0;car.rotation.y=0;paused=false;$('pauseOverlay').classList.add('hidden');});
function togglePause(){if(!started)return;paused=!paused;$('pauseOverlay').classList.toggle('hidden',!paused);pressed.clear();syncKeys();}
function changeCamera(){cameraMode=(cameraMode+1)%3;}
$('cameraBtn').addEventListener('click',changeCamera);
let audioCtx=null,soundOn=false,osc=null,gain=null;
$('soundBtn').addEventListener('click',()=>{
 soundOn=!soundOn;$('soundBtn').querySelector('span').textContent=`صدا: ${soundOn?'روشن':'خاموش'}`;
 if(soundOn){try{audioCtx ??= new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();osc??=audioCtx.createOscillator();gain??=audioCtx.createGain();osc.type='sawtooth';osc.connect(gain);gain.connect(audioCtx.destination);gain.gain.value=0;osc.start();}catch{soundOn=false;}}else if(gain)gain.gain.setTargetAtTime(0,audioCtx.currentTime,.08);
});
function roadDistance(v){return Math.abs(v-Math.round(v/80)*80);}
function update(dt){
 time+=dt;
 if(!started){carVisual.rotation.y=Math.sin(time*.55)*.025;return;}
 if(paused)return;
 const onRoad=roadDistance(car.position.x)<7.8 || roadDistance(car.position.z)<7.8;
 const acceleration=onRoad?11:5;
 if(input.gas)speed+=acceleration*dt;
 if(input.brake)speed-= (speed>1?22:7)*dt;
 if(input.handbrake)speed*=Math.pow(.25,dt*2);
 if(!input.gas&&!input.brake)speed*=Math.pow(onRoad?.984:.96,dt*60);
 speed=THREE.MathUtils.clamp(speed,-10,onRoad?43:19);
 if(Math.abs(speed)<.025)speed=0;
 const steer=(Number(input.left)-Number(input.right));
 if(Math.abs(speed)>.15)heading+=steer*dt*(.32+1.32/(1+Math.abs(speed)*.072))*Math.sign(speed)*(input.handbrake?1.5:1);
 car.rotation.y=heading;
 let nx=car.position.x+Math.sin(heading)*speed*dt,nz=car.position.z+Math.cos(heading)*speed*dt;
 const blocked=buildings.some(b=>Math.abs(nx-b.x)<b.w/2+1.12&&Math.abs(nz-b.z)<b.d/2+2.3);
 if(blocked){speed*=-.16;}else{car.position.x=THREE.MathUtils.clamp(nx,-465,465);car.position.z=THREE.MathUtils.clamp(nz,-465,465);}
 carVisual.rotation.z=THREE.MathUtils.lerp(carVisual.rotation.z,-steer*Math.min(Math.abs(speed)/40,1)*.045,dt*5);
 carVisual.rotation.x=THREE.MathUtils.lerp(carVisual.rotation.x,input.brake?.018:input.gas?-.012:0,dt*5);
 carVisual.position.y=Math.sin(time*21)*Math.min(Math.abs(speed)/150,.012);
 for(const mat of brakeMaterials)mat.emissiveIntensity=THREE.MathUtils.lerp(mat.emissiveIntensity,input.brake?2.5:1,Math.min(1,dt*9));
 const kph=Math.round(Math.abs(speed)*3.6);$('speed').textContent=kph;$('gear').textContent=speed<-.5?'R':speed<.5?'N':Math.min(5,Math.ceil(kph/35));$('speedFill').style.width=`${Math.min(100,kph/155*100)}%`;
 if(soundOn&&audioCtx&&gain){osc.frequency.setTargetAtTime(35+Math.abs(speed)*2.6,audioCtx.currentTime,.12);gain.gain.setTargetAtTime(started&&!paused?.008+Math.abs(speed)*.00013:0,audioCtx.currentTime,.12);}
}
const desiredLook=new THREE.Vector3();
function updateCamera(dt){
 if(!started){
  const orbit=time*.065;camera.position.set(-8.5+Math.sin(orbit)*1.6,4.8,-12.5+Math.cos(orbit)*.6);
  camera.lookAt(innerWidth<650?0.5:4.0,1.1,.5);return;
 }
 const offset = cameraMode===0?new THREE.Vector3(0,3.25,-9.4):cameraMode===1?new THREE.Vector3(0,1.85,1.05):new THREE.Vector3(-6.2,3.35,-7.3);
 offset.applyAxisAngle(THREE.Object3D.DEFAULT_UP,heading);
 targetPosition.copy(car.position).add(offset);
 camera.position.lerp(targetPosition,1-Math.exp(-dt*(cameraMode===1?9:4.2)));
 desiredLook.set(car.position.x+Math.sin(heading)*(cameraMode===1?15:6),cameraMode===1?1.5:1.35,car.position.z+Math.cos(heading)*(cameraMode===1?15:6));
 cameraTarget.lerp(desiredLook,1-Math.exp(-dt*5));camera.lookAt(cameraTarget);
 camera.fov=THREE.MathUtils.lerp(camera.fov,57+Math.min(12,Math.abs(speed)*.28),dt*2);camera.updateProjectionMatrix();
}
function frame(){requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),.05);update(dt);updateCamera(dt);sky.position.copy(camera.position);renderer.render(scene,camera);}frame();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.4:1.8));});
