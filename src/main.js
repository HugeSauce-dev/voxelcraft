import * as THREE from 'three';
import './style.css';

const root=document.querySelector('#game');
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x8fc5dc);
scene.fog=new THREE.Fog(0x8fc5dc,32,95);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,180);
camera.rotation.order='YXZ';
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;root.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd8efff,0x52613c,2));
const sun=new THREE.DirectionalLight(0xfff0d0,2.1);sun.position.set(-25,40,20);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-35;sun.shadow.camera.right=35;sun.shadow.camera.top=35;sun.shadow.camera.bottom=-35;scene.add(sun);
const mats={grass:new THREE.MeshStandardMaterial({color:0x6f9f48}),dirt:new THREE.MeshStandardMaterial({color:0x8b6243}),stone:new THREE.MeshStandardMaterial({color:0x858d8d}),wood:new THREE.MeshStandardMaterial({color:0x946b43}),sand:new THREE.MeshStandardMaterial({color:0xc9b574}),leaf:new THREE.MeshStandardMaterial({color:0x477c43})};
const geo=new THREE.BoxGeometry(1,1,1),blocks=[],blockMap=new Map();
const key=(x,y,z)=>x+','+y+','+z;
function addBlock(x,y,z,type='grass'){const k=key(x,y,z);if(blockMap.has(k))return;const m=new THREE.Mesh(geo,mats[type]||mats.dirt);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;m.userData={x,y,z,type};scene.add(m);blocks.push(m);blockMap.set(k,m);return m}
function removeBlock(m){scene.remove(m);blockMap.delete(key(m.userData.x,m.userData.y,m.userData.z));blocks.splice(blocks.indexOf(m),1)}
function heightAt(x,z){return Math.floor(1.5+Math.sin(x*.23)*1.2+Math.cos(z*.2)*1.1+Math.sin((x+z)*.12)*.7)}
for(let x=-24;x<=24;x++)for(let z=-24;z<=24;z++){const h=heightAt(x,z);for(let y=-2;y<=h;y++)addBlock(x,y,z,y===h?(h<1?'sand':'grass'):(y<h-2?'stone':'dirt'))}
for(let i=0;i<35;i++){const x=Math.floor(Math.random()*43-21),z=Math.floor(Math.random()*43-21),y=heightAt(x,z)+1;if(Math.hypot(x,z)<5)continue;for(let j=0;j<3;j++)addBlock(x,y+j,z,'wood');for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=2;dy<=4;dy++)if(Math.abs(dx)+Math.abs(dz)+(dy===4?1:0)<5)addBlock(x+dx,y+dy,z+dz,'leaf')}
const groundY=heightAt(0,0)+.5;camera.position.set(0,groundY+1.2,0);
const ray=new THREE.Raycaster();ray.far=6;
const keys={};let yaw=0,pitch=0,velY=0,onGround=false,playing=false,selected=0,day=0;
const items=['grass','dirt','stone','wood','sand','leaf'];let inventory={grass:24,dirt:24,stone:12,wood:12,sand:8,leaf:8};
const icons={grass:'▰',dirt:'▰',stone:'▰',wood:'▰',sand:'▰',leaf:'▰'};
const bar=document.querySelector('#hotbar');
function renderBar(){bar.innerHTML=items.map((t,i)=>'<div class="slot '+(i===selected?'active':'')+'" data-i="'+i+'"><small>'+(i+1)+'</small><span class="block '+t+'"></span><em>'+inventory[t]+'</em></div>').join('')}
renderBar();
function toast(s){const el=document.querySelector('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1300)}
function select(i){selected=(i+items.length)%items.length;renderBar()}
document.querySelector('#play').addEventListener('click',()=>{playing=true;document.querySelector('#start-screen').style.display='none';renderer.domElement.requestPointerLock?.();toast('Welcome to your world')});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement!==renderer.domElement&&playing){document.querySelector('#start-screen').style.display='grid';playing=false}});
document.addEventListener('mousemove',e=>{if(!playing||document.pointerLockElement!==renderer.domElement)return;yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;pitch=Math.max(-1.48,Math.min(1.48,pitch));camera.rotation.set(pitch,yaw,0)});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(/^Digit[1-6]$/.test(e.code))select(Number(e.code.slice(-1))-1);if(e.code==='Space')e.preventDefault()});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('contextmenu',e=>e.preventDefault());
function targetBlock(){ray.setFromCamera(new THREE.Vector2(0,0),camera);const hits=ray.intersectObjects(blocks,false);return hits[0]||null}
document.addEventListener('mousedown',e=>{if(!playing||document.pointerLockElement!==renderer.domElement)return;const hit=targetBlock();if(!hit)return;const b=hit.object;if(e.button===0){if(b.position.y<=-2)return;const t=b.userData.type;removeBlock(b);inventory[t]=(inventory[t]||0)+1;renderBar()}else if(e.button===2){const n=hit.face.normal,p=b.position.clone().add(n);const x=Math.round(p.x),y=Math.round(p.y),z=Math.round(p.z);if(y< -2||y>18||Math.abs(x)>28||Math.abs(z)>28)return;const t=items[selected];if(inventory[t]<=0){toast('No '+t+' blocks left');return}if(Math.abs(x-camera.position.x)<.8&&Math.abs(z-camera.position.z)<.8&&y>=camera.position.y-1&&y<=camera.position.y+1)return;addBlock(x,y,z,t);inventory[t]--;renderBar()}});
bar.addEventListener('click',e=>{const s=e.target.closest('.slot');if(s)select(Number(s.dataset.i))});
function collides(pos){const px=Math.round(pos.x),pz=Math.round(pos.z);for(let x=px-1;x<=px+1;x++)for(let z=pz-1;z<=pz+1;z++)for(let y=Math.floor(pos.y-1.7);y<=Math.floor(pos.y-.15);y++)if(blockMap.has(key(x,y,z))&&Math.abs(pos.x-x)<.78&&Math.abs(pos.z-z)<.78)return true;return false}
let prev=performance.now();
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-prev)/1000,.04);prev=now;if(playing){const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),move=new THREE.Vector3();if(keys.KeyW||keys.ArrowUp)move.add(forward);if(keys.KeyS||keys.ArrowDown)move.sub(forward);if(keys.KeyD||keys.ArrowRight)move.add(right);if(keys.KeyA||keys.ArrowLeft)move.sub(right);if(move.lengthSq())move.normalize().multiplyScalar(5.5*dt);const next=camera.position.clone().add(move);if(!collides(new THREE.Vector3(next.x,camera.position.y,next.z)))camera.position.x=next.x,camera.position.z=next.z;velY-=19*dt;if(keys.Space&&onGround){velY=7.2;onGround=false}const ny=camera.position.y+velY*dt;const feet=ny-1.65;let floor=-2;const bx=Math.round(camera.position.x),bz=Math.round(camera.position.z);for(let x=bx-1;x<=bx+1;x++)for(let z=bz-1;z<=bz+1;z++)for(let y=-2;y<20;y++)if(blockMap.has(key(x,y,z))&&Math.abs(camera.position.x-x)<.75&&Math.abs(camera.position.z-z)<.75&&y+.5<=feet+.16)floor=Math.max(floor,y+.5);if(feet<=floor){camera.position.y=floor+1.65;velY=0;onGround=true}else camera.position.y=ny;document.querySelector('#coords').textContent='X '+Math.round(camera.position.x)+' · Y '+Math.round(camera.position.y)+' · Z '+Math.round(camera.position.z);day+=dt;const a=.5+Math.sin(day*.025)*.5;sun.intensity=.7+a*1.8;scene.background.setHSL(.54,.42,.35+a*.2);scene.fog.color.copy(scene.background)}renderer.render(scene,camera)}
requestAnimationFrame(animate);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))});
