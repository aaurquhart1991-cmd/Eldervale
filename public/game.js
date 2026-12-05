import {fishingRequirements,supplies,productionRecipes,crops,regionalDungeons} from './world-data.js';
import {ores,fishSpecies,bars,smithRecipes,skillTools} from './world-data.js';
import {prayers,tutorialLessons} from './world-data.js';
import {stackableItem,inventorySlots} from './world-data.js';
import {equipmentCombatStats,itemCombatStats} from './world-data.js';
import {warRewards,warTitle,championshipGear,dungeonGear,guildResearch,dungeonTiers,dungeonTitle} from './world-data.js';
import {siegeEquipment} from './siege-data.js';
import {createSettlement} from './medieval-settlement.js';
import {createLandmarks} from './world-landmarks.js';
import {barkTexture} from './retro-scene.js';
import {createAtmosphere} from './world-atmosphere.js';
import {locomotion,combatMotion,startAttack} from './advanced-motion.js';
import * as T from 'three';
import {startSword,applySword} from './sword-motion.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
const hdLoader=new GLTFLoader(), hdCache=new Map();
function hdModel(file,height){if(!hdCache.has(file))hdCache.set(file,hdLoader.loadAsync(['strong_knight.glb','full-body-armor.glb','male-armor-2.glb','game-ready-armor.glb','spellcaster.glb'].includes(file)?'/'+file:'/assets/models/'+file).then(x=>({scene:x.scene,clips:x.animations})).catch(()=>null));return hdCache.get(file).then(source=>{if(!source)return null;const model=cloneSkeleton(source.scene),bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());if(!size.y)return null;const scale=height/size.y;model.scale.multiplyScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);const group=new T.Group();group.add(model);if(source.clips.length){const mixer=new T.AnimationMixer(model);group.userData.mixer=mixer;group.userData.clips=source.clips;group.userData.actions=Object.fromEntries(source.clips.map(clip=>[clip.name.toLowerCase(),mixer.clipAction(clip)]));}model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return group;});}
function animateHD(group,moving,dt,attacking=false){const u=group?.userData;if(!u?.mixer)return;const entries=Object.entries(u.actions);const match=re=>entries.find(([name])=>re.test(name))?.[1];const action=(attacking?match(/attack|bite|claw|slash|strike|breath/):null)??(moving?match(/walk|run|crawl|fly/):match(/idle|stand|rest/))??Object.values(u.actions)[0];if(action&&u.current!==action){u.current?.fadeOut(.15);action.reset().fadeIn(.15).play();u.current=action;}u.mixer.update(dt);}
function replaceHD(group,file,height){const old=[...group.children];hdModel(file,height).then(model=>{if(!model||!group.parent)return;for(const child of old)if(!child.userData.healthBar)child.visible=false;group.add(model);group.userData.hd=model;});}

import {raidMilestones, raidRewards, bossLoot, capeMastery, blankRune, combatWeapons, equipment, fishingMethods, isWilderness, meleeRange, ports, regions, runeCost, runeEssence, runes, skillLevel as level, spells, starterSpell, talismans, trees, worldRadius} from './world-data.js';
import {buildings, interiorBounds, quests} from './town-data.js';
import {distanceToTrail, millpond, townRoads, trails} from './landscape-data.js';
import {groundGeometry, groundMaterial, masonryTexture, pixelTexture, plasterTexture, ribbon, shingleTexture, trailMaterial} from './retro-scene.js';
import {itemArt,abilityArt} from './item-art.js?v=2';
import {applySkillMotion, destroySkillMotion, startSkillMotion} from './skill-animations.js';
import {initWorldMap} from './world-map.js';
const $=id=>document.getElementById(id);const scene=new T.Scene();scene.background=new T.Color(0x969c7d);scene.fog=new T.Fog(0x969c7d,44,106);const worldView = $('world');
const camera = new T.OrthographicCamera(-6,6,6,-6,.1,160);
const renderer = new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
let viewportAspect=1;
const worldMap=initWorldMap(place=>{if((self.zone||'surface')!=='surface')return;send({type:'move',x:place.x,z:place.z+6});});
$('worldMapOpen').onclick=()=>worldMap.open();
$('atlas').onclick=()=>worldMap.open();
worldView.prepend(renderer.domElement);
function resizeWorld(){
  const width = Math.max(1, worldView.clientWidth);
  const height = Math.max(1, worldView.clientHeight);
  viewportAspect=width/height;
  sizeCamera(7.5);
  renderer.setSize(width, height, false);
}
function sizeCamera(distance){
  const vertical=distance*.72;
  const horizontal=vertical*viewportAspect;
  camera.left=-horizontal;
  camera.right=horizontal;
  camera.top=vertical;
  camera.bottom=-vertical;
  camera.updateProjectionMatrix();
}
resizeWorld();
new ResizeObserver(resizeWorld).observe(worldView);
const ambient=new T.HemisphereLight(0xe1dec5,0x767351,1.62);scene.add(ambient);const sun=new T.DirectionalLight(0xffe9ca,1.68);sun.position.set(-15,25,10);scene.add(sun); renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.25; renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap; sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:80}); sun.shadow.bias=-.0005;sun.shadow.normalBias=.015;sun.shadow.radius=2; scene.add(sun.target);
const qualityProfiles={Low:[1,512,false],Medium:[1.25,512,true],High:[2,1024,true],Ultra:[2.5,2048,true]};
function setGraphicsQuality(name){const [ratio,shadow,enabled]=qualityProfiles[name]??qualityProfiles.High;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,ratio));renderer.shadowMap.enabled=enabled;sun.castShadow=enabled;if(sun.shadow.mapSize.x!==shadow){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(shadow,shadow);}resizeWorld();try{localStorage.setItem('eldervaleGraphics',name)}catch{}}
const qualitySelect=$('graphicsQuality');if(qualitySelect){let saved=matchMedia('(pointer:coarse)').matches?'Medium':'High';try{saved=localStorage.getItem('eldervaleGraphics')||saved}catch{}qualitySelect.value=Object.hasOwn(qualityProfiles,saved)?saved:'High';qualitySelect.onchange=()=>setGraphicsQuality(qualitySelect.value);setGraphicsQuality(qualitySelect.value);}
const updateAtmosphere=createAtmosphere(scene,sun,ambient);const wetGroundTint=new T.Color(0xb5b9b0),dryGroundTint=new T.Color(0xffffff);
const mat=c=>new T.MeshStandardMaterial({color:c,flatShading:true});function mesh(g,c,x,y,z,parent=scene){let o=new T.Mesh(g,mat(c));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}const ground=mesh(groundGeometry(worldRadius),0xffffff,0,0,0);ground.material=groundMaterial(worldRadius);ground.castShadow=false;ground.rotation.x=-Math.PI/2;let worldPreview=null,worldPreviewLoading=false;
async function toggleWorldPreview(){if(worldPreview){worldPreview.visible=!worldPreview.visible;return;}if(worldPreviewLoading)return;worldPreviewLoading=true;const overlay=new T.Group();try{for(let i=1;i<=4;i++){const file='gielinor_part_'+String(i).padStart(2,'0')+'.glb';const asset=await hdLoader.loadAsync('/assets/models/'+file);overlay.add(asset.scene);}overlay.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(overlay),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());const span=Math.max(size.x,size.z);if(!Number.isFinite(span)||span<=0)throw Error('Invalid map bounds');const scale=24/span;overlay.scale.setScalar(scale);overlay.position.set(-center.x*scale,2-bounds.min.y*scale,-center.z*scale);overlay.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;}});const previewScene=new T.Scene();previewScene.background=new T.Color(0x18232a);previewScene.add(overlay,new T.HemisphereLight(0xffffff,0x667788,2));const light=new T.DirectionalLight(0xffffff,2);light.position.set(10,25,10);previewScene.add(light);const dialog=document.createElement('dialog');dialog.style.cssText='width:min(90vw,760px);max-height:90vh;background:#18232a;color:white;padding:12px;border:1px solid #b69a62';const close=document.createElement('button');close.textContent='Close world preview';dialog.append(close);const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:auto;display:block';dialog.append(canvas);document.body.append(dialog);const previewRenderer=new T.WebGLRenderer({canvas,antialias:false});previewRenderer.setSize(640,420,false);const cam=new T.PerspectiveCamera(45,640/420,.1,200);cam.position.set(20,32,30);cam.lookAt(0,2,0);previewRenderer.render(previewScene,cam);close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{previewRenderer.dispose();dialog.remove();overlay.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material]){for(const v of Object.values(m))if(v?.isTexture)v.dispose();m.dispose();}}});},{once:true});dialog.showModal();}catch(e){console.warn('World preview unavailable',e);alert('World preview could not load. Existing gameplay is unchanged.');}finally{worldPreviewLoading=false;}}
const box=(w,h,d,c,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p);const brick=masonryTexture();
const plaster=plasterTexture();
const shingles=shingleTexture();
function house(x,z){let g=new T.Group();g.position.set(x,0,z);scene.add(g);const base=box(4.2,.42,4.2,0x969184,0,.21,0,g);base.material.map=brick;
const wall=box(4,2.72,4,x<0?0xc9b794:0xd1c0a0,0,1.65,0,g);wall.material.map=plaster;
const lower=box(4.1,.92,4.1,0x989085,0,.81,0,g);lower.material.map=brick;for(let xx of [-1.95,0,1.95])for(let zz of [-2.03,2.03])box(.16,2.8,.15,0x543b29,xx,1.65,zz,g);for(let zz of [-2.03,2.03])for(let yy of [.45,1.5,2.9])box(4.1,.14,.16,0x543b29,0,yy,zz,g);for(let xx of [-2.03,2.03])for(let yy of [.45,2.9])box(.16,.14,4.1,0x543b29,xx,yy,0,g);for(let side of [-1,1]){let r=box(2.95,.18,4.65,x<-8?0x766e70:x>12?0x747e6c:0x95664d,side*1.18,3.7,0,g);r.rotation.z=-side*.62;r.material.map=shingles;for(let i=0;i<9;i++){let tile=box(.08,.09,4.65,0x654032,side*(.12+i*.26),4.48-i*.19,0,g);tile.rotation.z=-side*.62}}for(let zz of [-2,2]){let shape=new T.Shape();shape.moveTo(-2,0);shape.lineTo(2,0);shape.lineTo(0,1.5);shape.closePath();let roof=mesh(new T.ShapeGeometry(shape),0xb29a76,0,3,zz,g);roof.material.side=T.DoubleSide;}box(.95,1.9,.12,0x503622,0,1.25,2.1,g);for(let i=0;i<5;i++)box(.025,1.8,.025,0x89613b,-.38+i*.19,1.25,2.18,g);for(let xx of [-1.25,1.25]){box(.85,.85,.12,0x513b29,xx,1.9,2.09,g);box(.65,.65,.13,0x68858a,xx,1.9,2.15,g);box(.06,.65,.15,0x513b29,xx,1.9,2.2,g);box(.65,.06,.15,0x513b29,xx,1.9,2.2,g);}box(.65,1.5,.65,0xa09b8c,1.2,4,-.9,g).material.map=brick;box(.8,.16,.8,0x544e47,1.2,4.8,-.9,g);for(const side of [-1,1]){const brace=box(.13,1.4,.13,0x65452d,side*1.45,2.15,2.15,g);brace.rotation.z=side*.6;box(1.05,.13,.35,0x89765b,side*1.25,1.42,2.22,g);box(.13,.88,.2,0x755032,side*1.73,1.9,2.18,g);}box(1.25,.15,.48,0x8c8170,0,.2,2.22,g);for(const side of [-1,1]){box(.85,.23,.34,0x59402c,side*1.25,1.52,2.36,g);for(let i=0;i<3;i++)mesh(new T.IcosahedronGeometry(.14,1),i%2?0x778e46:0x456a39,side*1.25+(i-1)*.22,1.69,2.36,g);}return g}for(let x of [-10,-5,5,10])house(x,-5);for(let x of [-24])for(let z=-24;z<25;z+=4)box(2,1.4,3.8,0x8d8b78,x,.7,z);const surface=new T.Group(),crypt=new T.Group();for(const o of [...scene.children])if((o.isMesh&&o!==ground)||o.isGroup)surface.add(o);scene.add(surface,crypt);crypt.visible=false;for(const r of regions.slice(1)){for(const [dx,dz] of [[-8,-12],[8,-12],[-15,5]])surface.add(house(r.x+dx,r.z+dz));const river=new T.Mesh(new T.PlaneGeometry(12,58),new T.MeshStandardMaterial({color:0x397e92,roughness:.32}));river.rotation.x=-Math.PI/2;river.position.set(r.x+22,.035,r.z+36);surface.add(river);box(13,.12,3,0x8b6844,r.x+22,.12,r.z+18,surface);for(const side of [-1,1])box(2,3,2,0x77736b,r.x+side*2.5,1.5,r.z-24,surface);box(7,1,2,0x77736b,r.x,3.5,r.z-24,surface);}const updateLandmarks=createLandmarks(surface);const updateSettlement=createSettlement(surface);for(let x=36;x<=56;x+=4)for(let z=-16;z<=12;z+=4){box(3.95,.05,3.95,(x+z)%8?0x55535b:0x65616a,x,.03,z,crypt);if(x===36||x===56||z===-16||z===12)box(3.9,2.8,3.9,0x494650,x,1.4,z,crypt)}for(let x of [39,53])for(let z of [-10,7]){box(.4,2,.4,0x67523c,x,1,z,crypt);mesh(new T.ConeGeometry(.3,.7,5),0xff9b36,x,2.3,z,crypt)}const interiors = new Map();const interiorTiles=pixelTexture(128,128,ctx=>{ctx.fillStyle='#363739';ctx.fillRect(0,0,128,128);for(let y=0;y<4;y++)for(let x=0;x<4;x++){ctx.fillStyle=['#64666a','#595b60','#6b6c70'][(x+y*3)%3];ctx.fillRect(x*32+1,y*32+1,30,30);ctx.fillStyle='#85878a';ctx.fillRect(x*32+2,y*32+2,28,1);}});interiorTiles.repeat.set(3,2);
for(const [id,building] of Object.entries(buildings)){
  if(Math.abs(building.x)>10)surface.add(house(building.x,building.z));
  const room=new T.Group();
  const floor=mesh(new T.PlaneGeometry(11.6,8.8),0x856a51,0,0,0,room);
  floor.rotation.x=-Math.PI/2;
  floor.castShadow=false;floor.material.map=interiorTiles;floor.material.color.setHex(0xffffff);
  for(let row=-4;row<=4;row++){
    const plank=box(11.45,.018,.92,row%2?0x7c634d:0x886d52,0,.012,row,room);
    plank.castShadow=false;plank.visible=false;
  }
  const backWall=box(11.6,2.7,.28,0xb4b1a8,0,1.35,-4.32,room);backWall.material.map=brick;
  for(const side of [-1,1]){
    const sideWall=box(.26,1.45,8.5,0xb4b1a8,side*5.7,.725,0,room);sideWall.material.map=brick;for(let j=0;j<8;j++)box(.32,.22,.42,0x888980,side*5.7,1.55,-3.8+j*1.05,room);
    box(.25,.18,8.5,0x534335,side*5.7,1.48,0,room);
    box(1.55,1.35,.4,0x63513d,side*4.2,.675,-3.95,room);
    for(let i=0;i<3;i++)box(.14,.33,.33,0x9ba18c,side*(3.74+i*.28),1.37,-3.91,room);
    box(1.52,1.1,.08,0x393f38,side*2.75,1.82,-4.12,room);
    box(1.28,.83,.07,0x9caf9d,side*2.75,1.82,-4.05,room);
    box(.075,.88,.07,0x52534a,side*2.75,1.82,-4.01,room);
  }
  box(3.05,.028,2.68,building.color,0,.027,1.15,room);
  box(2.6,.035,2.15,0x987451,0,.035,1.15,room);
  box(2.47,.04,2.03,building.color,0,.04,1.15,room);
  room.visible=false;
  interiors.set(id,{room,floor});
  scene.add(room);
}

let guildHallModel=null,guildHallTheme='';
let dungeonRankings=[];let dungeonModel=null;let homeModel=null,homeKey='';let dungeonActors=[];let audioCtx=null,soundEnabled=false,ambientSource=null;function ambientAudio(){if(!audioCtx)return;if(ambientSource){ambientSource.stop();ambientSource=null;}if(!soundEnabled)return;const length=audioCtx.sampleRate*3,buffer=audioCtx.createBuffer(1,length,audioCtx.sampleRate),samples=buffer.getChannelData(0);let prev=0;for(let i=0;i<length;i++){prev=.96*prev+.04*(Math.random()*2-1);samples[i]=prev;}const source=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=450;gain.gain.value=.12;source.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);source.start();ambientSource=source;}function playGameSound(kind){if(!soundEnabled||!audioCtx||audioCtx.state!=='running')return;const o=audioCtx.createOscillator(),gain=audioCtx.createGain(),now=audioCtx.currentTime;o.type=kind==='hit'?'triangle':'sine';o.frequency.setValueAtTime(kind==='hit'?180:440,now);o.frequency.exponentialRampToValueAtTime(kind==='hit'?65:330,now+.15);gain.gain.setValueAtTime(.035,now);gain.gain.exponentialRampToValueAtTime(.001,now+.18);o.connect(gain);gain.connect(audioCtx.destination);o.start();o.stop(now+.2);}function toggleSound(){soundEnabled=!soundEnabled;if(soundEnabled){try{audioCtx??=new (window.AudioContext||window.webkitAudioContext)();audioCtx.resume();playGameSound('ambient');}catch{soundEnabled=false;}}ambientAudio();log('Sound '+(soundEnabled?'enabled':'disabled'));}function syncHome(zone){const inside=zone?.startsWith('home:');if(!inside){if(homeModel)homeModel.visible=false;return;}const h=self.home??{},key=JSON.stringify(h);if(!homeModel||homeKey!==key){if(homeModel){scene.remove(homeModel);homeModel.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}homeKey=key;homeModel=new T.Group();scene.add(homeModel);const color=h.theme==='royal'?0xc2a46a:h.theme==='stone'?0x777b82:0x88603d;box(12,.2,12,0x6b5b49,0,-.1,0,homeModel);box(12,3,.3,color,0,1.5,-6,homeModel);box(.3,3,12,color,-6,1.5,0,homeModel);box(2,.5,3,0x78482f,-3,.25,-3,homeModel);for(const f of h.furniture??[]){if(f.kind==='crystal'){const crystal=new T.Mesh(new T.OctahedronGeometry(.6),new T.MeshStandardMaterial({color:0x50c7cc,emissive:0x174f55}));crystal.position.set(f.x,.8,f.z);homeModel.add(crystal);}else box(f.kind==='bench'?1.5:.8,f.kind==='statue'?1.5:.5,.8,color,f.x,f.kind==='statue'?.75:.25,f.z,homeModel);}}homeModel.visible=true;}function syncDungeon(zone){const inside=zone?.startsWith('dungeon:');if(inside&&!dungeonModel){dungeonModel=new T.Group();scene.add(dungeonModel);box(12,.2,12,0x45434b,0,-.1,0,dungeonModel);box(12,3,.3,0x33323b,0,1.5,-6,dungeonModel);box(.3,3,12,0x33323b,-6,1.5,0,dungeonModel);for(let i=0;i<3;i++){const actor=new T.Group();dungeonModel.add(actor);box(1.1,1.4,.7,0x398b83,0,1,0,actor);const head=new T.Mesh(new T.IcosahedronGeometry(.42,1),new T.MeshStandardMaterial({color:0x739c93,metalness:.5,roughness:.35}));head.position.y=2;actor.add(head);for(const side of [-1,1]){const horn=new T.Mesh(new T.ConeGeometry(.13,.55,8),new T.MeshStandardMaterial({color:0x263e40}));horn.position.set(side*.35,2.35,0);horn.rotation.z=-side*.35;actor.add(horn);const eye=new T.Mesh(new T.SphereGeometry(.065,8,6),new T.MeshBasicMaterial({color:0x9bffe1}));eye.position.set(side*.13,2.05,.37);actor.add(eye);}for(const x of [-.7,.7]){box(.45,1.2,.5,0x485c59,x,1.1,0,actor);box(.35,.6,.45,0x334b48,x*.5,.3,0,actor);}dungeonActors.push(actor);}}if(dungeonModel){dungeonModel.visible=!!inside;syncDungeonActors(self.dungeon?.enemies??[]);}}
function syncDungeonActors(enemies){for(const [i,a] of dungeonActors.entries()){const e=enemies[i];a.visible=!!e&&e.hp>0;if(e){a.position.set(e.x,0,e.z);a.scale.setScalar(self.dungeon?.stage===3?1.65:1);}}}
function syncGuildHall(zone){const inside=zone?.startsWith('guildhall:');if(!inside){if(guildHallModel)guildHallModel.visible=false;return;}const theme=(self.guild?.hold?.theme??'classic')+'|'+JSON.stringify(self.guild?.hold?.furniture??[]);if(!guildHallModel||guildHallTheme!==theme){if(guildHallModel){scene.remove(guildHallModel);guildHallModel.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}guildHallTheme=theme;const room=guildHallModel=new T.Group();scene.add(room);const color=theme.startsWith('royal|')?0xbca36b:theme.startsWith('forest|')?0x486548:0x786b59;box(12,.2,12,0x68635a,0,-.1,0,room);box(12,3,.3,color,0,1.5,-6,room);box(.3,3,12,color,-6,1.5,0,room);box(3,.08,9,color,0,.04,0,room);for(const x of [-3,3]){box(2,.15,3,0x6c452a,x,.85,0,room);for(const dx of [-.7,.7])for(const z of [-1,1])box(.2,.8,.2,0x50331d,x+dx,.4,z,room);box(.6,.5,3,0x805b37,x+1.4,.25,0,room);}box(1.3,.6,1.3,0x8d683c,0,.3,-4,room);box(1.3,1.6,.3,color,0,1,-4.5,room);for(const f of self.guild?.hold?.furniture??[]){box(f.kind==='bench'?1.5:.7,f.kind==='statue'?1.6:.5,.7,0x9a784c,f.x,f.kind==='statue'?.8:.25,f.z,room);}}guildHallModel.visible=true;}
let duelRoom=null;function syncDuelRoom(zone){if(!duelRoom){duelRoom=new T.Group();scene.add(duelRoom);box(12,.2,12,0x766c58,0,-.1,0,duelRoom);for(const side of [-1,1]){box(.3,1,12,0x51483c,side*6,.5,0,duelRoom);box(12,1,.3,0x51483c,0,.5,side*6,duelRoom);}const ring=new T.Mesh(new T.RingGeometry(3.9,4,64),new T.MeshBasicMaterial({color:0xe4bd6a,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.02;duelRoom.add(ring);}duelRoom.visible=!!zone?.startsWith('duel:');}
let tutorialIsland;let regionalCave;function showZone(zone){if(!regionalCave){regionalCave=new T.Group();scene.add(regionalCave);box(8,.2,8,0x59544d,0,-.1,0,regionalCave);for(const side of [-1,1]){box(.5,2.5,8,0x57514b,side*4,1.25,0,regionalCave);box(8,2.5,.5,0x57514b,0,1.25,side*4,regionalCave);box(.3,.7,.3,0xe9a34e,side*3.5,1.4,-2,regionalCave);} }regionalCave.visible=!!zone?.startsWith('cave:');if(!tutorialIsland){tutorialIsland=new T.Group();scene.add(tutorialIsland);const water=new T.Mesh(new T.CircleGeometry(40,64),new T.MeshStandardMaterial({color:0x377e98,roughness:.24,metalness:.12}));water.rotation.x=-Math.PI/2;water.position.y=-.38;tutorialIsland.add(water);for(const [radius,y,color] of [[7,-.25,0xcbb68a],[6.1,-.12,0x78954b]]){const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,.24,48),new T.MeshStandardMaterial({color,roughness:1}));mesh.position.y=y;tutorialIsland.add(mesh);}box(1.3,.035,8,0xb6a17a,0,.02,0,tutorialIsland);box(8,.035,1.1,0xb6a17a,0,.02,0,tutorialIsland);for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*5.5,z=Math.sin(a)*5.5;box(.22,.85,.22,0x705035,x,.425,z,tutorialIsland);const rock=new T.Mesh(new T.DodecahedronGeometry(.32+(i%3)*.08),new T.MeshStandardMaterial({color:0x777b72,roughness:1}));rock.position.set(Math.cos(a)*6.3,-.03,Math.sin(a)*6.3);tutorialIsland.add(rock);}for(let i=0;i<5;i++)box(1.7,.12,.45,0x98704a,0,.03,5+i*.45,tutorialIsland);}tutorialIsland.visible=zone==='tutorial';syncDuelRoom(zone);syncGuildHall(zone);syncDungeon(zone);syncHome(zone);
  surface.visible=!zone||zone==='surface';
  crypt.visible=zone==='crypt';
  ground.visible=surface.visible||crypt.visible;
  ground.material.color.set(surface.visible?0xffffff:0x4c4950);
  for(const [id,{room}] of interiors)room.visible=id===zone;
}

const targets=[];
const targetsById=new Map();let seed=123;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const dummy=new T.Object3D();
// Instanced tapered, curved grass blades, with per-instance natural color variation.
const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute([-.055,0,0,.055,0,0,-.035,.22,.035,.035,.22,.035,0,.43,.13],3));blade.setIndex([0,1,2,1,3,2,2,3,4]);blade.computeVertexNormals();
const grassMaterial=new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:1});const grassWind={value:0};grassMaterial.onBeforeCompile=shader=>{shader.uniforms.grassTime=grassWind;shader.vertexShader='uniform float grassTime;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed.x += sin(grassTime*1.8 + instanceMatrix[3].x*.31 + instanceMatrix[3].z*.23)*position.y*position.y*.45;');};const grass=new T.InstancedMesh(blade,grassMaterial,7200);grass.castShadow=false;let count=0;for(let i=0;i<7200;i++){let x=rnd()*65-30,z=rnd()*60-30;if(Math.sin(x*.55)*Math.cos(z*.43)<-.35&&rnd()<.75)continue;if(townRoads.some(road=>distanceToTrail(x,z,road)<2.1)||(x>-23&&x<1&&z>14&&z<26)||([-10,-5,5,10].some(h=>Math.abs(x-h)<2.5)&&Math.abs(z+5)<2.5))continue;dummy.position.set(x,.015,z);dummy.rotation.set(0,rnd()*6.28,0);dummy.scale.set(.65+rnd()*.45,.65+rnd()*1.6,.65+rnd()*.45);dummy.updateMatrix();grass.setMatrixAt(count,dummy.matrix);grass.setColorAt(count++,new T.Color().setHSL(.20+rnd()*.09,.32+rnd()*.22,.20+rnd()*.18));}const fullGrassCount=count;grass.material.roughness=.95;grass.material.alphaTest=.2;grass.count=count;surface.add(grass);grass.receiveShadow=true;
const shoreShape=new T.Shape(millpond.map(([x,z])=>new T.Vector2(x,-z)));
const shore=mesh(new T.ShapeGeometry(shoreShape),0x9d9474,-.25,.026,-.25,surface);
shore.rotation.x=-Math.PI/2;shore.scale.set(1.045,1.027,1);shore.castShadow=false;
const pool=mesh(new T.ShapeGeometry(shoreShape),0x76a8a7,0,.039,0,surface);
pool.rotation.x=-Math.PI/2;pool.castShadow=false;
const waterGrain=pixelTexture(64,64,ctx=>{
  ctx.fillStyle='#86a9a1';ctx.fillRect(0,0,64,64);
  for(let i=0;i<430;i++){
    ctx.fillStyle=['#779b94','#8bb0a7','#9eb7ad'][i%3];
    ctx.fillRect((i*37+i*i)%64,(i*19+(i>>2))%64,1+i%5,1+i%2);
  }
});
const poolUv=pool.geometry.getAttribute('uv');
for(let i=0;i<poolUv.count;i++)poolUv.setXY(i,poolUv.getX(i)*.32,poolUv.getY(i)*.32);
pool.material.map=waterGrain;
pool.material.roughness=.29;
pool.material.metalness=.12;
const ripples=[];
for(let i=0;i<32;i++){
  const ripple=mesh(new T.PlaneGeometry(.28+rnd()*.56,.027),0xa6c2b1,-20+rnd()*17,.055,18+rnd()*4,surface);
  ripple.rotation.x=-Math.PI/2;
  ripple.userData.base=ripple.position.x;
  ripple.castShadow=false;
  ripples.push(ripple);
}

const shoreDecor=new T.Group();
surface.add(shoreDecor);
const reedGeometry=new T.ConeGeometry(.062,.65,3);
const reeds=new T.InstancedMesh(reedGeometry,mat(0x77804f),112);
const bankStone=new T.DodecahedronGeometry(.29,0);
const bankStones=new T.InstancedMesh(bankStone,mat(0x8c8b77),36);
for(let i=0;i<112;i++){
  const a=millpond[i%millpond.length],b=millpond[(i+1)%millpond.length];
  const t=rnd();
  const x=T.MathUtils.lerp(a[0],b[0],t),z=T.MathUtils.lerp(a[1],b[1],t);
  dummy.position.set(x+(rnd()-.5)*.48,.2,z+(rnd()-.5)*.45);
  dummy.rotation.set(.2+rnd()*.18,rnd()*Math.PI,.18);
  dummy.scale.setScalar(.55+rnd()*.82);
  dummy.updateMatrix();
  reeds.setMatrixAt(i,dummy.matrix);
  if(i<36){
    dummy.position.set(x,.09,z);
    dummy.rotation.set(0,rnd()*Math.PI,0);
    dummy.scale.set(.7+rnd()*.63,.53+rnd()*.54,.67+rnd()*.38);
    dummy.updateMatrix();
    bankStones.setMatrixAt(i,dummy.matrix);
  }
}
shoreDecor.add(reeds,bankStones);

const pathMaterial=trailMaterial();
const pathEdge=new T.MeshStandardMaterial({color:0x847656,roughness:1,side:T.DoubleSide});
for(const trail of trails){
  surface.add(ribbon(trail.points,4.3,.017,pathEdge),ribbon(trail.points,3.55,.022,pathMaterial));
}
const stone=pixelTexture(384,384,ctx=>{
  ctx.scale(4,4);
  ctx.fillStyle='#65594a';ctx.fillRect(0,0,96,96);
  for(let y=0;y<8;y++)for(let x=-1;x<7;x++){
    const dx=x*16+(y%2)*8,dy=y*12;
    ctx.fillStyle=['#a39274','#a8997e','#998974','#b3a286'][(x+y*3+4)%4];
    const grad=ctx.createLinearGradient(dx,dy,dx+14,dy+10);grad.addColorStop(0,'#c4b69b');grad.addColorStop(.35,ctx.fillStyle);grad.addColorStop(1,'#62594b');ctx.fillStyle=grad;ctx.beginPath();ctx.roundRect(dx+1,dy+1,14,10,2);ctx.fill();for(let k=0;k<12;k++){ctx.fillStyle=k%2?'#e1d4b333':'#493d3033';ctx.fillRect(dx+2+(k*7)%12,dy+2+(k*3)%8,.7,.5);}
    ctx.fillStyle='#d6c6a951';ctx.fillRect(dx+2,dy+1,10,1);
    ctx.fillStyle='#6e635449';ctx.fillRect(dx+4,dy+6,5,1);
  }
});
const stonePath=new T.MeshStandardMaterial({map:stone,bumpMap:stone,bumpScale:.008,roughness:.92,side:T.DoubleSide});
for(const [i,road] of townRoads.entries()){
  surface.add(ribbon(road,i>=2?2.6:4.25,.027+i*.0005,pathEdge),
    ribbon(road,i>=2?2.05:3.4,.035+i*.001,i>=2?pathMaterial:stonePath));
}
// Shared instanced scenery, outside the main roads and water.
const rockGeo=new T.DodecahedronGeometry(1,0);const rocks=new T.InstancedMesh(rockGeo,mat(0x8a8877),160);for(let i=0;i<160;i++){let x=rnd()*58-29,z=rnd()*56-28;if(Math.abs(x)<3||Math.abs(z)<3||(x<1&&x>-24&&z>14&&z<26)){x=28;}dummy.position.set(x,.12,z);dummy.rotation.set(0,rnd()*6.28,0);dummy.scale.set(.12+rnd()*.3,.12+rnd()*.2,.12+rnd()*.3);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix)}surface.add(rocks);rocks.receiveShadow=true;
const lanternFlames=[];
function lantern(x,z){let g=new T.Group();g.position.set(x,0,z);surface.add(g);box(.14,2.5,.14,0x49372a,0,1.25,0,g);box(.65,.12,.12,0x49372a,.25,2.45,0,g);const flame=box(.23,.36,.23,0xe7b75b,.5,2.12,0,g);flame.material.emissive.setHex(0xffa332);flame.material.emissiveIntensity=.9;lanternFlames.push(flame);box(.38,.09,.38,0x38352e,.5,2.37,0,g);box(.38,.09,.38,0x38352e,.5,1.87,0,g)}for(let z of [-12,-4,4,12])lantern(2.5,z);
for(let x of [-24])for(let z=-24;z<25;z+=4){for(let k=0;k<3;k++)box(.18,.18,3.8,0x65645b,x-1.02,.35+k*.45,z,surface);for(let k=0;k<4;k++)box(2.1,.45,.45,0x858378,x,1.62,z-1.5+k,surface);}


// Decorative village scenery, independent of server interaction nodes.
const scenery=new T.Group();surface.add(scenery);
function stall(x,z,color){let g=new T.Group();g.position.set(x,0,z);scenery.add(g);for(let a of [-1,1])for(let b of [-1,1])box(.13,2.4,.13,0x61442d,a,1.2,b*.65,g);box(2.2,.16,1.5,0x795333,0,1,0,g);for(let i=0;i<8;i++){let r=box(.29,.09,1.8,i%2?color:0xe2c9a0,-1.02+i*.29,2.35,0,g);r.rotation.x=.12;}for(let i=0;i<5;i++)mesh(new T.SphereGeometry(.15,8,6),i%2?0xa34c32:0x879b43,-.8+i*.38,1.23,0,g);}
for(let i=0;i<3;i++)stall(5+i*4,5,[0x843c35,0x385c78,0x617449][i]);
const forest=new T.Group();scenery.add(forest);const trunkGeo=new T.CylinderGeometry(.13,.34,3,7), crownGeo=new T.IcosahedronGeometry(1,1);const trunks=new T.InstancedMesh(trunkGeo,mat(0x62442e),64), crowns=new T.InstancedMesh(crownGeo,mat(0xffffff),192);let treeCount=0;for(let i=0;i<120&&treeCount<64;i++){let x=rnd()*58-29,z=rnd()*56-28;if(Math.abs(x)<5||Math.abs(z)<9||(x<2&&z>12)|| (x> -14&&x<15&&z>-12&&z<12))continue;let k=treeCount++;dummy.position.set(x,1.5,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(k,dummy.matrix);for(let j=0;j<3;j++){dummy.position.set(x+Math.cos(j*2.1)*.55,3+j*.42,z+Math.sin(j*2.1)*.55);dummy.scale.set(1.25,1.05,1.25);dummy.updateMatrix();crowns.setMatrixAt(k*3+j,dummy.matrix);crowns.setColorAt(k*3+j,new T.Color([0x41632d,0x567c37,0x71954b][j]));}}trunks.count=treeCount;crowns.count=treeCount*3;forest.add(trunks,crowns);trunks.castShadow=crowns.castShadow=true;trunks.receiveShadow=crowns.receiveShadow=true;
for(let x of [-7,7]){box(1.8,.15,.45,0x795333,x,.65,3,scenery);for(let a of [-.65,.65])box(.15,.65,.35,0x57412c,x+a,.32,3,scenery);}

// Build the old watchtower from the same masonry as the village.
const watchtower=new T.Group();
watchtower.position.set(-24,0,-20);
surface.add(watchtower);
box(4.9,5.2,4.9,0xaaa497,0,2.6,0,watchtower).material.map=brick;
box(5.25,.44,5.25,0x8d897d,0,5.2,0,watchtower).material.map=brick;
for(const side of [-1,1]){
  for(let i=-2;i<=2;i++){
    box(.59,.82,.63,0x989184,i,5.78,side*2.25,watchtower).material.map=brick;
    box(.63,.82,.59,0x989184,side*2.25,5.78,i,watchtower).material.map=brick;
  }
}
box(.95,1.65,.12,0x484235,0,.87,2.48,watchtower);
for(const x of [-1.46,1.46]){
  box(.2,.55,.08,0x403c34,x,3.57,2.48,watchtower);
  box(.15,1.42,.08,0xc4a66d,x,4.48,2.51,watchtower);
  box(.54,1.12,.07,0x5c716e,x,4.44,2.59,watchtower);
}
const treeModels=new Map();const barkMap=barkTexture();

const foliage=new T.IcosahedronGeometry(1,2);
const vertices=foliage.getAttribute('position');
for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i);
  const variation=1+Math.sin(x*8.7+y*7.8+z*4)*.23;
  vertices.setXYZ(i,x*variation,y*variation,z*variation);
}
foliage.computeVertexNormals();

function treeModel(species){
  if(treeModels.has(species))return treeModels.get(species);
  const tree=trees[species]??trees.Common;
  const model=new T.Group();
  const height=tree.height;
  const trunk=mesh(new T.CylinderGeometry(.12,.34,height*.73,12),tree.bark,0,height*.36,0,model);trunk.material.roughness=1;trunk.material.map=barkMap;trunk.material.bumpMap=barkMap;trunk.material.bumpScale=.045;for(let i=0;i<5;i++){const a=i*1.256;const root=mesh(new T.ConeGeometry(.13,.65,5),tree.bark,Math.cos(a)*.23,.16,Math.sin(a)*.23,model);root.rotation.z=Math.PI*.34;root.rotation.y=a;}
  const willow=species==='Willow';
  const yew=species==='Yew';
  for(let i=0;i<7;i++){
    const angle=i*2.39996;
    const radius=i===0?0:(yew ? .72 : 1.08);
    const x=Math.cos(angle)*radius, z=Math.sin(angle)*radius;
    const y=height*(.70+(i%3)*.12);
    const limb=new T.Vector3(x,y-height*.53,z);
    const branch=mesh(new T.CylinderGeometry(.045,.105,limb.length(),5),tree.bark,x*.5,height*.53+limb.y*.5,z*.5,model);
    branch.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),limb.normalize());
    const leaves=mesh(foliage,tree.leaves[i%3],x,y,z,model);
    const spread=i===0?1.16:.87;
    leaves.scale.set(spread*(willow ? 1.21 : (yew ? .88 : 1.28)),spread*(yew?1.5:.94),spread*1.12);
    leaves.rotation.y=angle;leaves.material.flatShading=false;leaves.material.roughness=.95;
    if(i>0&&!willow){
      const tuft=mesh(foliage,tree.leaves[(i+1)%3],x*1.27,y-.21,z*1.27,model);
      tuft.scale.set(.49,.38,.53);
      tuft.rotation.y=angle+.45;
    }
    if(willow&&i>0){
      const droop=mesh(new T.ConeGeometry(.39,height*.53,5),tree.leaves[i%3],x*1.3,y-.87,z*1.3,model);
      droop.rotation.z=Math.PI;
    }
    if(species==='Magic'){
      const seed=mesh(new T.OctahedronGeometry(.13),0x9ce4cd,x*1.25,y-.52,z*1.25,model);
      seed.material.emissive.setHex(0x1e776f);
    }
  }
  treeModels.set(species,model);
  return model;
}

// The eastern verge stays open for combat, with autumn crowns and gaps between rails.
const eastVerge=new T.Group();
surface.add(eastVerge);
for(const [x,z,species,scale] of [
  [8,13.2,'Maple',.86],[12.6,7.7,'Maple',1.04],[21.2,8.4,'Oak',.78],
  [25.6,14,'Maple',1.12],[10.2,20.5,'Willow',.77],[26.8,24.7,'Oak',.86],
]){
  const tree=treeModel(species).clone();
  tree.position.set(x,0,z);
  tree.scale.setScalar(scale);
  tree.rotation.y=x*.9;
  eastVerge.add(tree);
}
for(const line of [
  [[7.5,12],[9,12.6],[10.5,13.5],[12,14.2]],
  [[14.8,10.2],[16.3,11.2],[17.6,12.5]],
  [[20.9,19.7],[22.5,20.6],[24,21.9]],
]){
  for(const [i,[x,z]] of line.entries()){
    box(.14,.81,.15,0x66503a,x,.405,z,eastVerge);
    if(i===0)continue;
    const [px,pz]=line[i-1];
    const rail=box(Math.hypot(x-px,z-pz),.14,.095,0x80694c,(x+px)/2,.48,(z+pz)/2,eastVerge);
    rail.rotation.y=-Math.atan2(z-pz,x-px);
  }
}

const exchangeHall=new T.Group();
surface.add(exchangeHall);
for(const side of [-1,1]){
  for(const x of [-3.75,3.75])box(.28,3.4,.28,0x6c5140,x,1.7,8+side*2.6,exchangeHall);
  box(3.1,1.02,1.4,0x84603c,side*2.25,.51,9,exchangeHall);
  const awning=box(8.4,.15,1.65,side<0?0x426b64:0x51827a,0,3.38,8+side*2.52,exchangeHall);
  awning.rotation.x=side*.2;
}

for(const region of regions.slice(1)){
  const {x,z,color}=region;
  for(let i=0;i<15;i++){
    const angle=i*2.39996;
    const radius=28+(i%4)*3.7;
    const rock=mesh(new T.DodecahedronGeometry(1.2,0),color,x+Math.sin(angle)*radius,.7,z+Math.cos(angle)*radius,surface);
    rock.scale.set(1.4,(i%3+1)*.64,1);
  }
  const waypost=box(.33,2.9,.33,0x665043,x-6,1.45,z+4,surface);
  box(2,.53,.15,color,0,.84,.23,waypost);
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    const px=x+Math.cos(angle)*26, pz=z+Math.sin(angle)*26;
    if(region.tree==='Magic'){
      const crystal=mesh(new T.OctahedronGeometry(.66),0x72a7b0,px,1,pz,surface);
      crystal.scale.y=1.8;
      crystal.material.emissive.setHex(0x254c63);
    }else if(region.id==='cinderwatch'){
      const shard=mesh(new T.DodecahedronGeometry(1.15,0),0x4d433c,px,.85,pz,surface);
      shard.scale.y=1.55;
    }else{
      const groveTree=treeModel(region.tree).clone();
      groveTree.position.set(px,0,pz);
      groveTree.scale.setScalar(.64);
      surface.add(groveTree);
    }
  }
}

// Small instanced woodland sectors keep distant scenery out of the draw list.
const sectorSize=256;
const trunkGeometry=new T.CylinderGeometry(.10,.25,1,5);
const crownGeometry=new T.IcosahedronGeometry(1,0);
const trunkMaterial=mat(0x66503c);
const crownMaterial=mat(0xffffff);
const sceneryTransform=new T.Object3D();

function nearTrail(x,z){
  return trails.some(trail=>distanceToTrail(x,z,trail.points)<7);
}

for(let sx=-worldRadius;sx<worldRadius;sx+=sectorSize){
  for(let sz=-worldRadius;sz<worldRadius;sz+=sectorSize){
    const count=80;
    const trunks=new T.InstancedMesh(trunkGeometry,trunkMaterial,count);
    const crowns=new T.InstancedMesh(crownGeometry,crownMaterial,count);
    const centerX=sx+sectorSize/2, centerZ=sz+sectorSize/2;
    const colors=centerZ<0?[0x466641,0x55704a,0x647c49]:[0x5a7449,0x758653,0x526d50];
    let placed=0;
    for(let i=0;i<count;i++){
      const x=sx+rnd()*sectorSize,z=sz+rnd()*sectorSize;
      if(Math.hypot(x,z)<70||regions.some(r=>Math.hypot(x-r.x,z-r.z)<48)||nearTrail(x,z))continue;
      const height=2.5+rnd()*3.4;
      sceneryTransform.rotation.y=rnd()*Math.PI;
      sceneryTransform.position.set(x,height*.31,z);
      sceneryTransform.scale.set(1,height*.62,1);
      sceneryTransform.updateMatrix();
      trunks.setMatrixAt(placed,sceneryTransform.matrix);
      sceneryTransform.position.y=height*.72;
      sceneryTransform.scale.set(height*.36,height*.46,height*.33);
      sceneryTransform.updateMatrix();
      crowns.setMatrixAt(placed,sceneryTransform.matrix);
      crowns.setColorAt(placed++,new T.Color(colors[i%colors.length]));
    }
    trunks.count=crowns.count=placed;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    surface.add(trunks,crowns);
  }
}

const barBackground=new T.MeshBasicMaterial({color:0x642c27,depthWrite:false});
const barForeground=new T.MeshBasicMaterial({color:0x79b45e,depthWrite:false});
const barFrame=new T.MeshBasicMaterial({color:0x2b271d,depthWrite:false});
const fillGeometry=new T.PlaneGeometry(.82,.078);
const barFacing=new T.Quaternion();

function addHealthBar(group,height){
  const bar=new T.Group();
  const frame=new T.Mesh(new T.PlaneGeometry(.89,.135),barFrame);
  const back=new T.Mesh(fillGeometry,barBackground);
  const fill=new T.Mesh(fillGeometry,barForeground);
  back.position.z=.005;
  fill.position.z=.01;
  bar.position.y=height;
  bar.visible=false;
  bar.add(frame,back,fill);
  group.add(bar);
  group.userData.bar=bar;
  group.userData.hpbar=fill;
}

function updateHealth(group,hp,maxHp){
  const fill=group.userData.hpbar;
  if(!fill)return;
  const ratio=T.MathUtils.clamp(hp/maxHp,0,1);
  fill.scale.x=Math.max(.001,ratio);
  fill.position.x=(ratio-1)*.41;
  group.userData.hpRatio=ratio;
}

function faceHealthBar(group,now){
  const bar=group.userData.bar;
  if(!bar)return;
  bar.visible=group.visible&&((group.userData.tookHitUntil??0)>now||group.userData.hpRatio<1);
  if(!bar.visible)return;
  group.getWorldQuaternion(barFacing);
  bar.quaternion.copy(barFacing.invert().multiply(camera.quaternion));
}

const bossWarnings=[];
function bossWarning(m){if(m.zone!==(self.zone||'surface'))return;const ring=new T.Mesh(new T.RingGeometry(m.radius*.93,m.radius,48),new T.MeshBasicMaterial({color:m.color,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(m.x,.12,m.z);scene.add(ring);bossWarnings.push({ring,end:performance.now()+m.duration,zone:m.zone});}
function animateBossWarnings(t){for(let i=bossWarnings.length-1;i>=0;i--){const w=bossWarnings[i];if(t>=w.end||w.zone!==(self.zone||'surface')){scene.remove(w.ring);w.ring.geometry.dispose();w.ring.material.dispose();bossWarnings.splice(i,1)}else w.ring.material.opacity=.5+.4*Math.sin(t*.018);}}
function buildBoss(g,n){const ash=n.name==='Ashen colossus',color=ash?0x4d3029:0x344467,glow=ash?0xff783b:0x83baff;const body=new T.Group();g.add(body);g.userData.bossBody=body;const core=mesh(new T.IcosahedronGeometry(.85,1),color,0,1.7,0,body);const gem=mesh(new T.OctahedronGeometry(.28),glow,0,1.8,.75,body);gem.material.emissive.setHex(glow);gem.material.emissiveIntensity=1.2;g.userData.bossGem=gem;mesh(new T.IcosahedronGeometry(.45,0),color,0,2.65,0,body);for(const side of [-1,1]){mesh(new T.ConeGeometry(.18,.7,5),color,side*.32,3.12,0,body).rotation.z=-side*.4;mesh(new T.IcosahedronGeometry(.43,0),color,side*.95,2.1,0,body);const arm=mesh(new T.CylinderGeometry(.27,.4,.95,5),color,side*1.05,1.4,0,body);arm.rotation.z=side*.22;mesh(new T.IcosahedronGeometry(.35,0),glow,side*1.17,.85,0,body);mesh(new T.CylinderGeometry(.34,.42,.9,5),color,side*.42,.55,0,body);const eye=box(.13,.08,.05,glow,side*.15,2.7,.39,body);eye.material.emissive.setHex(glow);}addHealthBar(g,3.65);}
function node(n){let g=new T.Group();g.position.set(n.x,0,n.z);scene.add(g);g.userData.zone=n.zone||'surface';g.userData.id=n.id;g.userData.label=n.name||n.type;g.userData.type=n.type;if(n.eventMob){g.userData.alive=n.hp>0;g.visible=n.hp>0;}if(n.type==='Woodcutting'){
  g.add(treeModel(n.species).clone());
  if((n.zone||'surface')==='surface'&&n.species&&Math.abs(Math.round(n.x*13+n.z*7))%11===0){hdModel('os_runescape_style_forest_assets.glb',2.8).then(model=>{if(!model||!g.parent)return;model.position.set(3.8,0,3.8);model.rotation.y=(n.x+n.z)*.1;g.add(model);});}
}else if(n.type==='Door'){
  box(1.24,2.18,.18,0x543b31,0,1.1,0,g);
  box(.94,1.8,.2,0x8c6c4c,0,.95,.09,g);
  box(.28,.21,.05,0xc5a36d,.27,.98,.22,g);
  const marker=mesh(new T.OctahedronGeometry(.13),0xdcc18d,0,2.29,0,g);
  marker.material.emissive.setHex(0x58431f);
}else if(n.route){const coat=n.type==='Shop'?0x80653b:0x526477;box(.48,.65,.32,coat,0,.95,0,g);mesh(new T.IcosahedronGeometry(.21,1),0xc59674,0,1.49,0,g);const legs=[];for(const side of [-1,1]){const pivot=new T.Group();pivot.position.set(side*.13,.65,0);g.add(pivot);box(.18,.58,.22,0x51483c,0,-.29,0,pivot);legs.push(pivot);box(.14,.48,.17,coat,side*.32,.95,0,g);}g.userData.citizenLegs=legs;g.userData.citizenTarget=new T.Vector3(n.x,0,n.z);if(n.type==='Shop')box(.42,.48,.25,0x77543a,0,.98,-.28,g);
}else if((n.type==='Shop'&&n.greeting)||n.type==='QuestGiver'){
  const coat=n.type==='Shop'?0x52706a:0x766578;
  mesh(new T.CylinderGeometry(.23,.29,.73,7),coat,0,.84,0,g);
  mesh(new T.IcosahedronGeometry(.213,1),0xc59674,0,1.49,0,g);
  mesh(new T.CylinderGeometry(.18,.243,.125,7),0x594537,0,1.64,0,g);
  for(const side of [-1,1]){
    box(.145,.42,.15,coat,side*.26,.91,.01,g);
    box(.17,.37,.24,0x51483c,side*.135,.25,.02,g);
  }
  if(n.type==='Shop'){
    box(.33,.56,.058,0xb3a180,0,.83,.244,g);
    box(2.5,.94,.64,0x79543b,.15,.47,.72,g);
    box(2.6,.12,.76,0x92704d,.15,.98,.72,g);
    box(.42,.26,.33,0x766044,.92,1.17,.74,g);
  }else{
    const mark=mesh(new T.OctahedronGeometry(.13),0xdfc57d,0,1.97,0,g);
    mark.material.emissive.setHex(0x544326);const questTag=floatingLabel('!  Quest');questTag.position.y=2.45;g.add(questTag);
  }
}else if(n.type==='Training'||n.type==='Lore'||n.type==='QuestSite'){
  const metal=n.skill==='Smithing'||n.skill==='Cooking';
  box(1.4,.72,1.1,metal?0x625b54:0x75583e,0,.365,0,g);
  box(1.53,.17,1.19,metal?0x857469:0x9c7750,0,.8,0,g);
  if(n.skill==='Smithing'){
    box(.65,.22,.38,0x68717c,0,1.03,0,g);
    box(.94,.12,.44,0x9b9b97,0,1.19,0,g);
  }else if(n.skill==='Cooking'||n.skill==='Herblore'){
    mesh(new T.CylinderGeometry(.21,.18,.23,7),metal?0x4f5759:0x789785,0,.99,0,g);
  }else{
    const parchment=box(.51,.04,.37,0xcab890,0,.92,0,g);
    parchment.rotation.y=.19;
  }
}else if(n.type==='Waystone'){
  const stone=mesh(new T.CylinderGeometry(.22,.49,2.5,5),0x51656e,0,1.25,0,g);
  stone.rotation.y=.3;
  const beacon=mesh(new T.OctahedronGeometry(.32),0x9cdbc7,0,2.75,0,g);
  beacon.material.emissive.setHex(0x2a796f);
}else if(n.type==='Essence'){
  for(const [x,y,z,color] of [[0,.62,0,0x9dded9],[-.48,.3,.14,0x70aca8],[.44,.4,-.1,0xafddcd]]){
    const crystal=mesh(new T.OctahedronGeometry(y*.85),color,x,y,z,g);
    crystal.scale.y=1.5;
    crystal.material.emissive.setHex(0x235452);
  }
}else if(n.type==='Runecrafting'){
  mesh(new T.CylinderGeometry(1,.74,.22,8),0x567074,0,.12,0,g);
  mesh(new T.CylinderGeometry(.62,.69,.66,6),0x5b5966,0,.53,0,g);
  const seal=mesh(new T.OctahedronGeometry(.27),0xacd4c5,0,1.14,0,g);
  seal.material.emissive.setHex(0x346d63);
}else if(n.type==='Sailing'){
  const tidalPool=mesh(new T.CircleGeometry(5.8,14),0x4f7e86,0,.025,2.5,g);
  tidalPool.rotation.x=-Math.PI/2;
  tidalPool.castShadow=false;
  for(let i=0;i<9;i++)box(1.9,.16,.39,0x876343,0,.18,i*.4-1.5,g);
  for(const side of [-1,1])box(.19,1.1,.19,0x60472f,side*.93,.48,1.8,g);
  const sailboat=new T.Group();
  sailboat.position.set(2.3,.25,.8);
  g.add(sailboat);
  const hull=mesh(new T.CylinderGeometry(1,.74,.36,6),0x664636,0,0,0,sailboat);
  hull.scale.set(.65,1,1.68);
  box(.07,1.7,.08,0x694b32,0,.84,0,sailboat);
  const sail=new T.Shape();
  sail.moveTo(0,.35);sail.lineTo(.67,.35);sail.lineTo(0,1.57);sail.closePath();
  const canvas=mesh(new T.ShapeGeometry(sail),0xd2c18d,0,0,0,sailboat);
  canvas.material.side=T.DoubleSide;
}else if(n.type==='Mining'){mesh(new T.DodecahedronGeometry(1),0x777b80,0,.7,0,g);mesh(new T.DodecahedronGeometry(.45),ores[n.ore]?.[2]??0xb0a18b,.5,1,0,g)}else if(n.type==='Fishing'){
  g.userData.castPoint=new T.Vector3(Math.max(-21.8,n.x),.085,n.z+2.75);
  const rippling=mesh(new T.TorusGeometry(.39,.027,4,14),0x83b8ab,0,.09,0,g);
  rippling.rotation.x=Math.PI/2;
  const post=box(.105,.48,.105,0x736148,0,.245,0,g);
  box(.22,.078,.14,0xadc1a5,0,.258,.04,post);
}else if(n.type==='Combat'&&n.dummy){
  box(.82,.14,.63,0x69513a,0,.09,0,g);
  box(.16,1.49,.16,0x6f5437,0,.84,0,g);
  box(.64,.67,.44,0xb28b50,0,1.18,0,g);
  box(1.43,.14,.16,0x8c6b41,0,1.41,0,g);
  mesh(new T.IcosahedronGeometry(.236,0),0xbfa374,0,1.72,0,g);
}
else if(n.type==='Combat'&&['Ashen colossus','Astral revenant'].includes(n.name)){buildBoss(g,n)}else if(n.type==='Combat'){let c=n.name.includes('keleton')||n.name.includes('Bone')?0xc5c0a9:n.name.includes('Ash')?0x985e46:n.name.includes('Crystal')?0x648caa:0x78934b;mesh(new T.SphereGeometry(.34,10,8),c,0,1.65,0,g);for(const side of [-1,1])mesh(new T.ConeGeometry(.1,.28,6),0x514334,side*.23,1.95,0,g);box(.65,.8,.4,c,0,1,0,g);box(.48,.48,.48,c,0,1.65,0,g);for(let a of [-1,1]){box(.2,.65,.22,c,a*.19,.35,0,g);box(.2,.65,.22,c,a*.46,1,0,g);box(.07,.07,.04,0x201c18,a*.12,1.7,.25,g)}if(n.max>100)g.scale.setScalar(1.5);if(n.name.toLowerCase().includes('skeleton'))replaceHD(g,'pixellabs-skeleton-warrior-4237.glb',2.1);if(/dragon|drake/i.test(n.name))replaceHD(g,'king_black_dragon.glb',2.1);addHealthBar(g,2.25)}else{box(1.7,.85,1.1,0x78512c,0,.43,0,g);box(1.8,.18,1.2,0x9b7647,0,.94,0,g);for(let x of [-.6,.6]){box(.12,1,.08,0x57554b,x,.5,.58,g);box(.12,.12,1.2,0x57554b,x,1.04,0,g)}box(.22,.25,.1,0xc7a55a,0,.7,.62,g)}if(n.name==='Crypt guardian'){
  const shoulder=new T.DodecahedronGeometry(.34,0);
  for(const side of [-1,1]){
    mesh(shoulder,0x756d59,side*.46,1.34,0,g);
    const horn=mesh(new T.ConeGeometry(.11,.48,4),0xc2ac77,side*.19,1.97,0,g);
    horn.rotation.z=-side*.38;
  }
}targets.push(g);targetsById.set(n.id,g)}for(let x of [38,56])for(let z of [-27,29]){box(4,7,4,0x77766b,x,3.5,z,surface);mesh(new T.ConeGeometry(3,2,4),0x443b35,x,8,z,surface)}for(let i=0;i<18;i++){let x=36+(i%6)*4,z=-28+Math.floor(i/6)*4;mesh(new T.DodecahedronGeometry(.6),0x77736c,x,.4,z,surface)}const outfitColors = [0x497786,0x7a4846,0x55684b,0x575f83,0xc5b89b,0x343434,0x8a6744,0x9b8448,0x777777,0xe1ded0];

const rodWood=new T.MeshStandardMaterial({color:0x9d784d,roughness:.85,flatShading:true});
const lineMaterial=new T.LineBasicMaterial({color:0xdfd9ab,transparent:true,opacity:.84});
const floatMaterial=new T.MeshBasicMaterial({color:0xe5b57c});
const floatGeometry=new T.OctahedronGeometry(.065,0);
const lineStart=new T.Vector3();

function makeFishingRig(arm){
  const rod=new T.Group();
  rod.position.set(.015,-.49,.065);
  arm.add(rod);
  const shaft=new T.Mesh(new T.CylinderGeometry(.015,.033,1.36,4),rodWood);
  shaft.position.set(0,.47,.44);
  shaft.rotation.x=.76;
  const tip=new T.Object3D();
  tip.position.set(0,.96,.91);
  rod.add(shaft,tip);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(9),3));
  const line=new T.Line(geometry,lineMaterial);
  line.frustumCulled=false;
  const float=new T.Mesh(floatGeometry,floatMaterial);
  rod.visible=line.visible=float.visible=false;
  scene.add(line,float);
  return {rod,tip,line,float};
}

function updateFishing(avatar,player,moving,time){
  const {rod,tip,line,float}=avatar.fishing;
  const spot=player.action==='Fishing'?targetsById.get(player.actionTarget):null;
  const end=spot?.userData.castPoint;
  const active=!!end&&avatar.g.visible&&!moving&&Math.hypot(player.x-spot.position.x,player.z-spot.position.z)<1.95;
  const usingRod=active&&(player.fishingMethod??'rod')==='rod';
  rod.visible=line.visible=float.visible=usingRod;
  if(!active)return;
  avatar.g.rotation.y=Math.atan2(end.x-player.x,end.z-player.z);
  if(!usingRod)return;
  for(const weapon of Object.values(avatar.weaponParts))weapon.visible=false;
  if(avatar.skillMotion?.skill!=='Fishing')avatar.arms[1].rotation.x=-.32+Math.sin(time*.003)*.055;
  tip.getWorldPosition(lineStart);
  float.position.set(end.x,end.y+Math.sin(time*.006)*.023,end.z);
  const points=line.geometry.getAttribute('position');
  points.setXYZ(0,lineStart.x,lineStart.y,lineStart.z);
  points.setXYZ(1,(lineStart.x+end.x)/2,(lineStart.y+end.y)/2-.12,(lineStart.z+end.z)/2);
  points.setXYZ(2,end.x,float.position.y,end.z);
  points.needsUpdate=true;
}

let clothMap;function clothDetail(){if(clothMap)return clothMap;const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='#999';ctx.fillRect(0,0,64,64);for(let i=0;i<64;i+=4){ctx.fillStyle='#777';ctx.fillRect(i,0,1,64);ctx.fillRect(0,i,64,1);ctx.fillStyle='#bbb';ctx.fillRect(i+1,0,1,64);ctx.fillRect(0,i+1,64,1);}clothMap=new T.CanvasTexture(canvas);clothMap.wrapS=clothMap.wrapT=T.RepeatWrapping;clothMap.repeat.set(3,3);return clothMap;}
function armorSocket(a,slot,bone,offset,size){if(!bone)return;const socket=new T.Group();bone.add(socket);bone.updateWorldMatrix(true,false);const scale=bone.getWorldScale(new T.Vector3());socket.scale.set(1/Math.max(.00001,Math.abs(scale.x)),1/Math.max(.00001,Math.abs(scale.y)),1/Math.max(.00001,Math.abs(scale.z)));const material=new T.MeshStandardMaterial({color:0x9ba9b6,metalness:.22,roughness:.48,emissive:0x303840,emissiveIntensity:.25});const piece=new T.Mesh(new T.SphereGeometry(1,24,16),material);piece.scale.set(...size);piece.position.set(...offset);piece.castShadow=true;socket.add(piece);const trim=new T.Mesh(new T.TorusGeometry(1,.055,8,24),material);trim.scale.set(size[0],size[2],size[1]);trim.rotation.x=Math.PI/2;trim.position.set(offset[0],offset[1]-size[1]*.55,offset[2]);socket.add(trim);if(slot==='Body'||slot==='Legs'){for(let j=0;j<3;j++){const ridge=new T.Mesh(new T.SphereGeometry(1,16,8),material);ridge.scale.set(size[0]*.94,size[1]*.24,size[2]*1.05);ridge.position.set(offset[0],offset[1]+size[1]*(j-1)*.45,offset[2]);socket.add(ridge);}}socket.visible=false;(a.wearable??=[]).push({slot,socket,material});}
function installKnight(a){const g=a.g;const base=[...g.children].filter(o=>!o.userData.healthBar&&o!==a.cape);hdModel('strong_knight.glb',2.05).then(hd=>{if(!hd||!g.parent)return;g.add(hd);g.userData.knight=hd;const fill=new T.PointLight(0xffeed8,2.2,4,2);fill.position.set(.6,2.1,1.3);g.add(fill);g.userData.knightFill=fill;fill.visible=false;const rig={};hd.traverse(o=>{if(o.isBone)rig[o.name]=o;if(['Maul','dagger','daggercase'].includes(o.name))o.visible=false;});hd.userData.rig=rig;hd.userData.restPose=Object.fromEntries(Object.entries(rig).map(([name,bone])=>[name,bone.quaternion.clone()]));hd.userData.armorMaterials=[];hd.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m.color){m.color.lerp(new T.Color(0xffffff),.24);if(m.isMeshStandardMaterial){m.metalness=.08;m.metalnessMap=null;m.roughness=.65;m.roughnessMap=null;m.aoMapIntensity=.2;m.emissive.setHex(0x8797ad);m.emissiveMap=null;m.emissiveIntensity=.38;m.toneMapped=false;m.needsUpdate=true;}hd.userData.armorMaterials.push({material:m,base:m.color.clone()});}}});for(const part of base)part.visible=false;const wrist=rig.R_wrist_041??Object.values(rig).find(b=>/right.*(hand|wrist)|^r[_ .].*(hand|wrist)/i.test(b.name)),left=rig.L_wrist_017??Object.values(rig).find(b=>/left.*(hand|wrist)|^l[_ .].*(hand|wrist)/i.test(b.name));for(const [parts,bone] of [[Object.values(a.weaponParts),wrist],[[a.shield,a.focus],left]]){const socket=new T.Group();(bone??g).add(socket);if(!bone)socket.position.set(parts.includes(a.shield)?-.43:.43,.85,.15);socket.updateWorldMatrix(true,false);const scale=socket.getWorldScale(new T.Vector3());socket.scale.set(1/Math.max(.00001,Math.abs(scale.x)),1/Math.max(.00001,Math.abs(scale.y)),1/Math.max(.00001,Math.abs(scale.z)));for(const part of parts){socket.add(part);part.position.set(0,0,.1);}}for(const [slot,name,offset,size] of [['Head','head',[0,.09,0],[.23,.24,.22]],['Body','chest',[0,.08,.10],[.30,.32,.16]],['Legs','L_knee_03',[0,-.08,0],[.12,.23,.13]],['Legs','R_knee_08',[0,-.08,0],[.12,.23,.13]],['Hands','L_wrist_017',[0,0,0],[.10,.13,.10]],['Hands','R_wrist_041',[0,0,0],[.10,.13,.10]],['Feet','L_ankle',[0,-.03,.06],[.12,.10,.20]],['Feet','R_ankle',[0,-.03,.06],[.12,.10,.20]]]){const bone=rig[name]??Object.values(rig).find(b=>b.name.toLowerCase().startsWith(name.toLowerCase()));armorSocket(a,slot,bone,offset,size);}animateHD(hd,false,0);a.eqKey=null;a.onKnightReady?.();}).catch(console.warn);}
function knightMotion(a,p,moving,t,dt){const hd=a.g.userData.knight;if(!hd)return;const rig=hd.userData.rig;for(const [name,bone] of Object.entries(rig))bone.quaternion.copy(hd.userData.restPose[name]);animateHD(hd,false,dt);const u=hd.userData;u.stride=T.MathUtils.lerp(u.stride??0,moving?1:0,Math.min(1,dt*10));u.phase=(u.phase??0)+dt*(p.run?14:9);const phase=u.phase,swing=Math.sin(phase)*(p.run?.65:.48)*u.stride;rig.chest_013?.rotateY(Math.sin(phase)*.07*u.stride);for(const [name,angle] of [['L_leg_02',swing],['R_leg_07',-swing],['L_knee_03',moving?Math.max(0,-swing)*.9:0],['R_knee_08',moving?Math.max(0,swing)*.9:0],['L_arm_015',-swing*.5],['R_arm_039',swing*.5]]){const bone=rig[name];if(bone)bone.rotateX(angle);}if(a.knightAttackUntil>t){const progress=1-(a.knightAttackUntil-t)/650;const phaseAttack=Math.max(0,Math.min(1,progress));const pulse=Math.sin(phaseAttack*Math.PI);const melee=!['Magic','Ranged'].includes(a.knightStyle);rig.R_arm_039?.rotateZ(melee?Math.sin(phaseAttack*Math.PI*2)*.38:0);rig.R_arm_039?.rotateX(-pulse*(a.knightStyle==='Magic'?1.65:1.25));rig.L_arm_015?.rotateX(-pulse*(a.knightStyle==='Ranged'?1.1:.35));rig.chest_013?.rotateY(pulse*(a.knightStyle==='Ranged'?.45:melee?.48:.25));rig.chest_013?.rotateX(-pulse*(a.knightStyle==='Magic'?.12:.06));}if(a.knightSkillUntil>t&&!moving){const wave=Math.sin((a.knightSkillUntil-t)/1100*Math.PI*2);const heavy=['Mining','Woodcutting','Smithing'].includes(a.knightSkill);rig.R_arm_039?.rotateX(-.65-wave*(heavy?.85:.25));rig.L_arm_015?.rotateX(-.4-wave*.25);rig.chest_013?.rotateX(.12+wave*.08);}hd.position.y=Math.abs(Math.sin(phase))*(p.run?.055:.035)*u.stride;hd.rotation.x=(p.run?.055:.025)*u.stride;if(a.recoilUntil>t)hd.rotation.x-=.13*Math.sin((a.recoilUntil-t)/300*Math.PI);}
function installDefaultPlayer(a){const g=a.g;const keep=new Set([a.cape,a.helm,a.hood,a.plate,a.robe,a.skirt,a.crimsonPanels,a.shield,a.focus,...Object.values(a.weaponParts)]);hdModel('default_osrs_model.glb',2.05).then(model=>{if(!model||!g.parent)return;const preserve=o=>keep.has(o)||o.userData.healthBar;function hideBody(o){if(preserve(o))return;if(o.isMesh){o.layers.disable(0);return;}for(const c of o.children)hideBody(c);}for(const c of g.children)hideBody(c);g.add(model);g.userData.hd=model;}).catch(console.warn);}
function avatar(parent=scene){
  const g = new T.Group();
  parent.add(g);
  const tunic = mesh(new T.CylinderGeometry(.29,.22,.68,24),outfitColors[0],0,1.16,0,g);tunic.material.bumpMap=clothDetail();tunic.material.bumpScale=.025;
  const leather = 0x6b4d3e;
  const brass = 0xc59856;
  const steel = 0x869ca7;
  const skin = 0xcba07b;
  const hair = 0x3b2928;
  mesh(new T.CylinderGeometry(.11,.13,.18,6),skin,0,1.53,0,g);
  const head = mesh(new T.SphereGeometry(.23,32,24),skin,0,1.77,0,g);
  head.scale.set(.78,1.02,.83);head.material.flatShading=false;head.material.roughness=.84;tunic.material.flatShading=false;tunic.material.roughness=.88;
  const hairCap = mesh(new T.SphereGeometry(.237,20,12,0,Math.PI*2,0,Math.PI*.43),hair,0,1.82,0,g);
  hairCap.scale.set(.89,1.04,.91);
  const fringe = box(.28,.08,.08,hair,.045,1.94,.15,g);
  fringe.rotation.z = -.22;
  const nose=mesh(new T.SphereGeometry(.045,12,8),skin,0,1.76,.174,g);nose.scale.set(.65,1.1,1.1);box(.078,.012,.018,0x88594a,0,1.68,.163,g);
  for(const side of [-1,1]){
    box(.055,.024,.018,0xded4c5,side*.067,1.81,.168,g);box(.022,.024,.021,0x354044,side*.067,1.81,.179,g);const brow=box(.066,.015,.02,hair,side*.067,1.845,.17,g);brow.rotation.z=side*.12;
    mesh(new T.SphereGeometry(.036,12,8),skin,side*.184,1.775,0,g);
  }
  box(.46,.105,.41,leather,0,.83,0,g);
  box(.105,.09,.04,brass,0,.83,.218,g);
  const strap = box(.067,.57,.055,leather,.025,1.17,.25,g);
  strap.rotation.z = -.48;
  const badge = box(.085,.085,.025,brass,-.11,1.37,.27,g);
  badge.rotation.z = Math.PI/4;

  for(let i=0;i<7;i++){const lock=mesh(new T.SphereGeometry(.065,10,7),hair,(i-3)*.045,1.93,.12,g);lock.scale.set(.7,1,.8);lock.rotation.z=-.25;}
  const faceParts={skin:[],hair:[],eyes:[]};
  g.traverse(o=>{if(o.isMesh){const c=o.material.color.getHex();if(c===skin)faceParts.skin.push(o);if(c===hair)faceParts.hair.push(o);if(c===0x354044)faceParts.eyes.push(o);}});
  const beard=mesh(new T.SphereGeometry(.13,16,10),hair,0,1.64,.10,g);beard.scale.set(.85,.55,.65);beard.visible=false;
  const longHair=mesh(new T.SphereGeometry(.235,16,12),hair,0,1.65,-.10,g);longHair.scale.set(.86,1.35,.65);longHair.visible=false;faceParts.hair.push(longHair);const ponytail=mesh(new T.SphereGeometry(.13,12,10),hair,0,1.65,-.24,g);ponytail.scale.set(.65,1.6,.7);ponytail.visible=false;faceParts.hair.push(ponytail);strap.visible=badge.visible=false;
  const legs = [];
  const arms = [];
  for(const side of [-1,1]){
    const leg = new T.Group();
    leg.position.set(side*.155,.79,0);
    g.add(leg);
    mesh(new T.CylinderGeometry(.125,.1,.52,12),0x374958,0,-.26,0,leg);
    mesh(new T.CylinderGeometry(.118,.09,.3,12),0x485e66,0,-.5,0,leg);
    box(.15,.17,.06,steel,0,-.405,.09,leg);
    box(.2,.153,.32,0x382e2a,0,-.69,.058,leg);
    legs.push(leg);

    const arm = new T.Group();
    arm.position.set(side*.37,1.44,0);
    g.add(arm);
    mesh(new T.CylinderGeometry(.12,.091,.29,12),0x47636c,0,-.135,0,arm);
    const pauldron = mesh(new T.IcosahedronGeometry(.15,2),steel,0,-.04,0,arm);
    pauldron.scale.set(1,.85,1.15);
    mesh(new T.CylinderGeometry(.094,.074,.21,12),leather,0,-.376,0,arm);
    box(.14,.127,.05,steel,0,-.36,.079,arm);
    faceParts.skin.push(mesh(new T.SphereGeometry(.075,12,8),skin,0,-.525,0,arm));
    arms.push(arm);
  }

  const sword = new T.Group();
  sword.position.set(0,-.53,.08);
  sword.rotation.x = -.35;
  arms[1].add(sword);
  const blade = mesh(new T.CylinderGeometry(.053,.065,.60,4),0xc7d5d9,0,-.33,0,sword);
  blade.scale.z = .42;
  mesh(new T.ConeGeometry(.053,.14,4),0xe0e5e5,0,-.69,0,sword).rotation.z = Math.PI;
  blade.material.metalness=.55;blade.material.roughness=.32;box(.018,.48,.026,0x71828b,0,-.31,.022,sword);box(.26,.065,.07,brass,0,-.02,0,sword);mesh(new T.SphereGeometry(.045,10,8),brass,0,.15,0,sword);
  box(.069,.15,.071,leather,0,.064,0,sword);
  const shield = new T.Group();
  shield.position.set(0,-.31,.17);
  shield.rotation.y = -.18;
  arms[0].add(shield);
  const shieldOutline = new T.Shape();
  shieldOutline.moveTo(-.24,.19);
  shieldOutline.lineTo(-.13,.25);
  shieldOutline.lineTo(.13,.25);
  shieldOutline.lineTo(.24,.19);
  shieldOutline.lineTo(.19,-.12);
  shieldOutline.lineTo(0,-.28);
  shieldOutline.lineTo(-.19,-.12);
  shieldOutline.closePath();
  mesh(new T.ExtrudeGeometry(shieldOutline,{depth:.07,bevelEnabled:false}),brass,0,0,0,shield);
  const shieldFace = mesh(new T.ShapeGeometry(shieldOutline),0x225b60,0,0,.079,shield);
  shieldFace.scale.set(.83,.83,1);
  const boss = mesh(new T.OctahedronGeometry(.087),steel,0,.012,.092,shield);
  boss.scale.z = .44;
  for(const side of [-1,1]){
    box(.034,.036,.017,brass,side*.145,.124,.088,shield);
  }

  const helm = new T.Group();
  helm.position.y = 1.83;
  g.add(helm);
  mesh(new T.SphereGeometry(.246,24,16,0,Math.PI*2,0,Math.PI*.55),steel,0,.047,0,helm);
  const visor = mesh(new T.CylinderGeometry(.221,.177,.165,6,1,true,-Math.PI*.39,Math.PI*.78),0x546e79,0,-.051,0,helm);
  visor.material.side = T.DoubleSide;
  box(.27,.026,.034,brass,0,.028,.185,helm);
  for(const side of [-1,1]){
    box(.084,.19,.13,steel,side*.161,-.079,.125,helm);
    box(.033,.026,.029,0x202b31,side*.057,-.014,.214,helm);
  }
  const crest = mesh(new T.IcosahedronGeometry(.098,0),0x9b4d38,0,.275,-.032,helm);
  crest.scale.set(.52,1.15,1.58);
  const plate = mesh(new T.CylinderGeometry(.32,.24,.53,20),steel,0,1.22,0,g);
  plate.material.metalness=.65;plate.material.roughness=.34;plate.material.flatShading=false;
  for(let i=0;i<3;i++){const band=mesh(new T.CylinderGeometry(.255+i*.012,.25+i*.012,.045,20),steel,0,-.23+i*.055,0,plate);band.material.metalness=.55;band.material.roughness=.4;}
  const clasp = mesh(new T.OctahedronGeometry(.074),brass,0,.174,.269,plate);
  clasp.scale.z = .46;
  box(.046,.265,.031,0x4b626e,0,-.02,.251,plate);
  const crimsonPanels=new T.Group();g.add(crimsonPanels);crimsonPanels.visible=false;for(const side of [-1,1]){const shape=new T.Shape();shape.moveTo(-.13,.25);shape.lineTo(.13,.25);shape.lineTo(.16,-.34);shape.lineTo(.04,-.27);shape.lineTo(-.04,-.39);shape.lineTo(-.16,-.28);shape.closePath();const panel=mesh(new T.ShapeGeometry(shape),0x79201d,side*.15,.79,.24,crimsonPanels);panel.material.side=T.DoubleSide;panel.rotation.z=side*.09;for(const x of [-.11,.11]){const edge=box(.018,.54,.018,0xa58a54,x,-.02,.014,panel);edge.rotation.z=x>0?-.035:.035;}}const cape = mesh(new T.PlaneGeometry(.58,.93,4,8),0x784d3a,0,1.01,-.26,g);
  cape.material.side = T.DoubleSide;
  cape.rotation.x = .15;
  const bow = mesh(new T.TorusGeometry(.43,.045,5,12,Math.PI),0x9c6336,0,-.4,.15,arms[1]);
  const staff = box(.09,1.5,.09,0x795334,0,-.45,.15,arms[1]);
  const orb=mesh(new T.IcosahedronGeometry(.13),0x58a9d5,0,.77,0,staff);
  const crossbow=new T.Group();
  crossbow.position.set(0,-.53,.16);
  arms[1].add(crossbow);
  const crossPiece=box(.64,.058,.095,steel,0,0,.26,crossbow);
  box(.095,.1,.58,leather,0,0,.14,crossbow);

  const axe=box(.08,.68,.08,leather,0,-.76,.13,arms[1]);
  const axeBlade=mesh(new T.CylinderGeometry(.19,.19,.075,5),steel,.14,-.25,0,axe);
  axeBlade.rotation.x=Math.PI/2;
  const mace=box(.067,.61,.067,leather,0,-.76,.13,arms[1]);
  const maceHead=mesh(new T.IcosahedronGeometry(.154,0),steel,0,-.32,0,mace);
  const focus=mesh(new T.OctahedronGeometry(.17),0x8aa0d8,0,-.47,.19,arms[0]);
  const hood=mesh(new T.SphereGeometry(.256,8,5,0,Math.PI*2,0,Math.PI*.52),0x737db1,0,1.86,-.018,g);
  const robe=mesh(new T.CylinderGeometry(.32,.26,.62,7),0x737db1,0,1.16,0,g);
  const skirt=mesh(new T.CylinderGeometry(.235,.37,.56,7),0x737db1,0,.52,0,g);
  const trim=mesh(new T.CylinderGeometry(.362,.374,.05,7),brass,0,-.255,0,skirt);
  trim.material.roughness=.45;
  const weaponParts={sword,axe,mace,bow,staff,crossbow};
  for(const piece of [...Object.values(weaponParts),shield,helm,plate,cape,focus,hood,robe,skirt])piece.visible=false;
  addHealthBar(g,2.2);
  const fishing=makeFishingRig(arms[1]);
  // Keep the articulated avatar visible; static imported meshes cannot follow limb animations.
  const result={g,faceParts,beard,hairCap,fringe,longHair,ponytail,legs,arms,fishing,sword,shield,helm,plate,cape,bow,staff,tunic,focus,hood,robe,skirt,weaponParts,
    crimsonPanels,armorColors:[
      ['Weapon',blade,0xc7d5d9],['Weapon',axeBlade,steel],['Weapon',maceHead,steel],['Weapon',bow,0x9c6336],
      ['Weapon',crossPiece,steel],['Weapon',orb,0x58a9d5],['Head',visor,0x546e79],
      ['Head',hood,0x737db1],['Body',plate,steel],['Body',robe,0x737db1],
      ['Offhand',shieldFace,0x225b60],['Offhand',focus,0x8aa0d8],['Legs',skirt,0x737db1],
      ...legs.map(leg=>['Legs',leg.children[2],steel]),
    ]};return result;
}
let ws,id,self={inv:{},bank:{},xp:{},hp:20,quest:0},tab='Inventory',avatars=new Map(),angle=.56,zoom=3.8;function send(o){if(ws?.readyState===1)ws.send(JSON.stringify(o))}let chatChannel='all';function log(s,channel='game'){let d=document.createElement('div');d.dataset.channel=channel;d.textContent=s;d.hidden=chatChannel!=='all'&&chatChannel!==channel;$('log').append(d);while($('log').children.length>500)$('log').firstElementChild.remove();$('log').scrollTop=$('log').scrollHeight}document.querySelectorAll('#chatChannels button').forEach(b=>b.onclick=()=>{chatChannel=b.dataset.channel;document.querySelectorAll('#chatChannels button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));for(const row of $('log').children)row.hidden=chatChannel!=='all'&&row.dataset.channel!==chatChannel;$('msg').placeholder=['guild','party'].includes(chatChannel)?'Message '+chatChannel+'…':'Chat…';$('log').scrollTop=$('log').scrollHeight;});const flightEffects=[];
const forward=new T.Vector3(0,0,1);
const tangent=new T.Vector3();
const shaftGeometry=new T.BoxGeometry(.044,.044,.62);
const pointGeometry=new T.ConeGeometry(.066,.17,4).rotateX(Math.PI/2);
const tailGeometry=new T.BoxGeometry(.15,.037,.15);
const lightGeometry=new T.IcosahedronGeometry(.15,0);
const haloGeometry=new T.IcosahedronGeometry(.36,1);
const ringGeometry=new T.RingGeometry(.34,.46,18).rotateX(-Math.PI/2);
const shaftMaterial=new T.MeshBasicMaterial({color:0xdac399});
const pointMaterial=new T.MeshBasicMaterial({color:0xf5f2da});
const tailMaterial=new T.MeshBasicMaterial({color:0xf1b971});
const lightMaterial=new T.MeshBasicMaterial({color:0xe4fff3});
const haloMaterial=new T.MeshBasicMaterial({color:0x46dcd4,transparent:true,opacity:.32,depthWrite:false});
const spellMaterials=new Map();
const ringMaterial=new T.MeshBasicMaterial({color:0x8bf4e0,transparent:true,opacity:.68,depthWrite:false});

function magicMaterials(color){
  if(!Number.isInteger(color))return [lightMaterial,haloMaterial,ringMaterial];
  if(!spellMaterials.has(color)){
    spellMaterials.set(color,[
      lightMaterial.clone(),
      haloMaterial.clone(),
      ringMaterial.clone(),
    ]);
    for(const material of spellMaterials.get(color))material.color.setHex(color);
  }
  return spellMaterials.get(color);
}

const impactGeometry=new T.SphereGeometry(.045,6,4);
function startProjectile(shot){
  if(shot.zone!==(self.zone||'surface'))return;
  const projectile=new T.Group();
  if(shot.kind==='arrow'){
    const shaft=new T.Mesh(shaftGeometry,shaftMaterial);
    const point=new T.Mesh(pointGeometry,pointMaterial);
    point.position.z=.38;
    const tail=new T.Mesh(tailGeometry,tailMaterial);
    tail.position.z=-.32;
    projectile.add(shaft,point,tail);
  }else{
    const [core,halo]=magicMaterials(shot.color);
    projectile.add(new T.Mesh(lightGeometry,core),new T.Mesh(haloGeometry,halo));
  }
  projectile.position.set(shot.x,1.25,shot.z);
  scene.add(projectile);
  const shooter=avatars.get(shot.from);
  if(shooter){
    shooter.g.rotation.y=Math.atan2(shot.tx-shot.x,shot.tz-shot.z);
    shooter.releaseAt=performance.now()+250;shooter.knightStyle=shot.kind==='arrow'?'Ranged':'Magic';shooter.knightAttackUntil=performance.now()+650;if(shot.kind!=='arrow')spawnImmersionBurst(shooter.g.position,shot.color??0x83baff);
  }
  const sparks=new T.Group();const sparkMaterial=new T.MeshBasicMaterial({color:shot.color??0xe6c18a,transparent:true,opacity:.85,depthWrite:false});for(let i=0;i<8;i++){const spark=new T.Mesh(impactGeometry,sparkMaterial);sparks.add(spark);}projectile.add(sparks);
  flightEffects.push({shot,projectile,sparks,sparkMaterial,started:performance.now()});
}

function updateProjectiles(now){
  for(let i=flightEffects.length-1;i>=0;i--){
    const effect=flightEffects[i];
    const {shot,projectile,started}=effect;
    const inZone=shot.zone===(self.zone||'surface');
    const age=Math.max(0,now-started);
    const t=age/shot.duration;
    const burstTime=260;
    if(!inZone||age>=shot.duration+burstTime||(t>=1&&shot.kind==='arrow')){
      scene.remove(projectile);effect.sparkMaterial?.dispose();
      flightEffects.splice(i,1);
      continue;
    }
    if(t>=1){
      if(!effect.burst){
        projectile.clear();
        projectile.add(new T.Mesh(ringGeometry,magicMaterials(shot.color)[2]));
        projectile.position.set(shot.tx,.13,shot.tz);
        projectile.add(effect.sparks);effect.burst=true;
      }
      const f=(age-shot.duration)/burstTime;projectile.scale.setScalar(1+f*1.8);effect.sparkMaterial.opacity=1-f;effect.sparks.children.forEach((p,i)=>{const a=i*Math.PI/4;p.position.set(Math.cos(a)*f*.8,Math.sin(f*Math.PI)*.5,Math.sin(a)*f*.8);});
      continue;
    }
    const lift=shot.kind==='arrow' ? .51 : .27;
    projectile.position.set(T.MathUtils.lerp(shot.x,shot.tx,t),1.25+.1*t+lift*4*t*(1-t),T.MathUtils.lerp(shot.z,shot.tz,t));
    if(shot.kind==='arrow'){
      tangent.set(shot.tx-shot.x,.1+4*lift*(1-2*t),shot.tz-shot.z);
      projectile.quaternion.setFromUnitVectors(forward,tangent.normalize());
    }else projectile.scale.setScalar(1+.18*Math.sin(t*18));
    effect.sparks.children.forEach((p,i)=>{const a=i*Math.PI/4+t*12;p.position.set(Math.cos(a)*.18,Math.sin(a)*.18,-i*.065);});
  }
}

let pendingTrade=null,partyView={members:[]};const dropModels=new Map();
function messagePlayer(other){socialDialog('Private message • '+other.name,d=>{const input=document.createElement('textarea');input.maxLength=160;input.placeholder='Write a message';d.append(input,control('Send',()=>{if(input.value.trim()){send({type:'whisper',id:other.id,text:input.value});d.close();}}));});}
function socialDialog(title,build){const d=document.createElement('dialog');d.className='social-dialog';const h=document.createElement('h3');h.textContent=title;d.append(h);build(d);d.append(control('Close',()=>d.close()));d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d;}
function openMultiTrade(id){socialDialog('Multi-item trade',d=>{const rows=[[],[]];for(let side=0;side<2;side++){const h=document.createElement('h4');h.textContent=side?'Request from player':'Your offer';d.append(h);const wrap=document.createElement('div');d.append(wrap);const addRow=()=>{if(rows[side].length>=8)return;const row=document.createElement('div'),item=document.createElement(side?'input':'select'),qty=document.createElement('input');if(side)item.placeholder='Exact item name';else for(const k of Object.keys(self.inv))item.add(new Option(k,k));qty.type='number';qty.min='1';qty.value='1';const entry={item,qty};rows[side].push(entry);row.append(item,qty,control('Remove',()=>{rows[side]=rows[side].filter(x=>x!==entry);row.remove();}));wrap.append(row);};addRow();d.append(control('Add item',addRow));}d.append(control('Send offer',()=>{const lines=rows.map(r=>r.map(x=>({item:x.item.value.trim(),qty:Number(x.qty.value)})));send({type:'multiOffer',id,give:lines[0],get:lines[1]});d.close();}));});}
function reviewMulti(m){socialDialog(m.stage===2?'Final trade confirmation':'Trade offer from '+m.from,d=>{for(const [label,items] of [['You receive',m.give],['You give',m.get]]){const h=document.createElement('h4');h.textContent=label;d.append(h);for(const [k,n] of Object.entries(items)){const p=document.createElement('p');p.textContent=n+' × '+k;d.append(p);}}d.append(control(m.stage===2?'Confirm final exchange':'Review and accept',()=>{send({type:'multiConfirm',id:m.id,accept:true});d.close();}),control('Decline',()=>{send({type:'multiConfirm',id:m.id,accept:false});d.close();}));});}
function floatingLabel(text){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=64;const ctx=canvas.getContext('2d');ctx.fillStyle='#17191ddd';ctx.fillRect(0,0,512,64);ctx.font='bold 28px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f3dba6';ctx.fillText(text,256,32,490);const sprite=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),depthTest:false}));sprite.scale.set(3.2,.4,1);return sprite;}function syncDrops(rows){const seen=new Set();for(const d of rows??[]){if(d.zone!==(self.zone||'surface'))continue;seen.add(d.id);if(dropModels.has(d.id))continue;const o=new T.Mesh((/Coins/i.test(d.item)?new T.CylinderGeometry(.18,.18,.07,16):/sword/i.test(d.item)?new T.BoxGeometry(.12,.1,.65):/ore|gem/i.test(d.item)?new T.DodecahedronGeometry(.19):new T.BoxGeometry(.3,.2,.3)),new T.MeshStandardMaterial({color:/Coins/i.test(d.item)?0xe6bd50:/ore|sword/i.test(d.item)?0x9ba9b1:0x9b7145,roughness:.6,metalness:/Coins|sword/i.test(d.item)?.65:.1}));o.position.set(d.x,.12,d.z);o.userData.drop=d;const label=floatingLabel(d.item+' × '+d.qty);label.position.y=.65;o.add(label);scene.add(o);dropModels.set(d.id,o);const runeFile={'Air rune':'air_rune_-_runescape.glb','Air talisman':'air_talisman_-_runescape.glb'}[d.item];if(runeFile)hdModel(runeFile,.35).then(model=>{if(!model||dropModels.get(d.id)!==o)return;o.add(model);o.material.colorWrite=false;o.material.depthWrite=false;o.castShadow=false;});}for(const [id,o] of dropModels)if(!seen.has(id)){o.removeFromParent();for(const child of o.children){if(child.isSprite){child.material.map?.dispose();child.material.dispose();}}o.geometry.dispose();o.material.dispose();dropModels.delete(id);}}
function openBarter(recipient){const d=document.createElement('dialog'),form=document.createElement('form');const title=document.createElement('h3');title.textContent='Offer barter';const item=document.createElement('select');for(const [name,qty] of Object.entries(self.inv))item.add(new Option(name+' ('+qty+')',name));const qty=document.createElement('input'),want=document.createElement('input'),wantQty=document.createElement('input');for(const x of [qty,wantQty]){x.type='number';x.min='1';x.step='1';x.value='1';x.required=true;}want.placeholder='Exact requested item name or Coins';want.required=true;const label=(text,input)=>{const l=document.createElement('label');l.textContent=text;l.append(input);return l;};const submit=document.createElement('button');submit.textContent='Send offer';form.append(title,label('Offer item',item),label('Offer quantity',qty),label('Request item',want),label('Request quantity',wantQty),submit,control('Cancel',()=>d.close()));form.onsubmit=e=>{e.preventDefault();send({type:'barter',id:recipient,item:item.value,qty:Number(qty.value),want:want.value.trim(),wantQty:Number(wantQty.value)});d.close();};d.append(form);document.body.append(d);d.onclose=()=>d.remove();d.showModal();}
function openDirectTrade(recipient){
  const me=avatars.get(id)?.target;
  const people=[...avatars.values()].map(avatar=>avatar.target).filter(other=>
    me&&other&&other.id!==id&&(other.zone||'surface')===(self.zone||'surface')&&
    Math.hypot(other.x-me.x,other.z-me.z)<3);
  const items=Object.keys(self.inv).filter(item=>item!=='Coins');
  if(typeof recipient==='string'&&!people.some(other=>other.id===recipient)){log('Move closer to that player to trade.');return;}
  if(!people.length||!items.length){
    log('Stand next to another player and bring an item to trade.');
    return;
  }
  const player=$('tradePlayer'), item=$('tradeItem'), qty=$('tradeQty');
  player.replaceChildren(...people.map(other=>new Option(other.name,other.id)));
  if(typeof recipient==='string'&&people.some(other=>other.id===recipient))player.value=recipient;
  item.replaceChildren(...items.map(name=>new Option(name+' ('+self.inv[name]+')',name)));
  item.onchange=()=>{qty.max=String(self.inv[item.value]);qty.value='1';};
  item.onchange();
  $('tradePrice').value='';
  $('tradeSeller').showModal();
}

let offerTimer;
function reviewTrade(offer){
  const dialog=$('tradeBuyer');
  $('tradeTerms').textContent=offer.from+' offers '+offer.qty+' × '+offer.item+' for '+offer.price.toLocaleString()+' coins.';
  dialog.dataset.offer=offer.id;
  if(!dialog.open)dialog.showModal();
  clearTimeout(offerTimer);
  offerTimer=setTimeout(()=>{if(dialog.open){dialog.close();log('Trade offer expired.');}},30000);
}

function respondToTrade(accept){
  const dialog=$('tradeBuyer');
  clearTimeout(offerTimer);
  send({type:accept?'acceptTrade':'declineTrade',offerId:dialog.dataset.offer});
  dialog.close();
}

$('tradeSellerForm').onsubmit=event=>{
  event.preventDefault();
  send({type:'trade',id:$('tradePlayer').value,item:$('tradeItem').value,
    qty:Number($('tradeQty').value),price:Number($('tradePrice').value)});
  $('tradeSeller').close();
};
$('tradeSellerCancel').onclick=()=>$('tradeSeller').close();
$('tradeAccept').onclick=()=>respondToTrade(true);
$('tradeDecline').onclick=()=>respondToTrade(false);
$('tradeBuyer').oncancel=event=>{event.preventDefault();respondToTrade(false);};

const skillIcons = {
  Attack:'⚔', Strength:'✊', Defence:'⛨', Ranged:'🏹', Magic:'✶', Prayer:'✦',
  Woodcutting:'🪓', Mining:'⛏', Fishing:'🐟', Cooking:'♨', Smithing:'⚒',
  Hitpoints:'♥', Agility:'↟', Thieving:'◈', Crafting:'✂', Herblore:'🌿',
  Farming:'🌱', Slayer:'☠', Firemaking:'🔥', Fletching:'➶', Runecrafting:'ᚱ',
  Hunter:'🐾', Construction:'⚙', Sailing:'⛵'
};

let bankSearch='',bankCategory='All',bankQuantity='All';
function carriedPouch(){return self.inv?.['Divine rune pouch']?4:self.inv?.['Rune pouch']?3:0;}
function heldRunes(name){return (self.inv?.[name]??0)+(carriedPouch()?(self.runePouch?.[name]??0):0);}
function renderRunePouch(grid){
 const cap=carriedPouch(),stored=self.runePouch??{};
 grid.classList.add('activity-panel');
 const heading=document.createElement('p');heading.textContent=cap?Object.keys(stored).length+' / '+cap+' rune types • 16,000 per type':'Carry your rune pouch to access stored runes.';grid.append(heading);
 if(!cap)return;
 const slots=document.createElement('div');slots.style.cssText='display:grid;grid-template-columns:repeat('+cap+',minmax(0,1fr));gap:5px;grid-column:1/-1;';
 const transfer=(name,withdraw)=>{const max=withdraw?stored[name]??0:self.inv[name]??0;const qty=Number(prompt('Quantity of '+name,String(Math.min(max,16000))));if(Number.isSafeInteger(qty)&&qty>0&&qty<=16000)send({type:'pouchTransfer',item:name,qty,withdraw});};
 for(const [name,count] of Object.entries(stored)){const b=control('',()=>transfer(name,true));b.style.cssText='background:#3e3427;border:1px solid #ad905b;padding:5px;color:#ffe2a0;min-width:0;';const art=document.createElement('span');art.className='itemart';art.innerHTML=itemArt(name);const label=document.createElement('small');label.textContent=name+' • '+count.toLocaleString();b.append(art,label);slots.append(b);}
 for(let i=Object.keys(stored).length;i<cap;i++){const empty=document.createElement('div');empty.style.cssText='min-height:55px;border:1px dashed #88724d;';slots.append(empty);}
 grid.append(slots);
 for(const name of Object.keys(runes))if(self.inv[name])grid.append(control('Store '+name+' ('+self.inv[name]+')',()=>transfer(name,false)));
 grid.append(control('Back to inventory',()=>{tab='Inventory';renderPanel();}));
}
function renderBank(grid){
 grid.append(control('Claim rune pouch (1 quest point)',()=>send({type:'pouchAcquire'})),control('Upgrade divine pouch (5 QP, 5,000 coins)',()=>send({type:'pouchUpgrade'})));if(carriedPouch())grid.append(control('Manage rune pouch',()=>{tab='Rune pouch';renderPanel();}));
 grid.classList.add('classic-bank');
 const tools=document.createElement('div');tools.className='bank-tools';
 const search=document.createElement('input');search.placeholder='Search bank';search.value=bankSearch;
 const category=document.createElement('select');for(const name of ['All','Equipment','Resources'])category.add(new Option(name,name));category.value=bankCategory;
 const quantity=document.createElement('select');for(const n of ['1','5','10','All'])quantity.add(new Option(n,n));quantity.value=bankQuantity;
 tools.append(search,category,quantity);grid.append(tools);
 const contents=document.createElement('div');contents.className='bank-contents';grid.append(contents);
 function draw(){contents.replaceChildren();for(const [heading,items,withdraw] of [['Deposit',self.inv,false],['Withdraw',self.bank,true]]){const h=document.createElement('strong');h.textContent=heading;contents.append(h);for(const [name,count] of Object.entries(items||{})){if(!name.toLowerCase().includes(bankSearch.toLowerCase())||(bankCategory==='Equipment'&&!equipment[name])||(bankCategory==='Resources'&&equipment[name]))continue;const b=control('',()=>send({type:'bank',item:name,withdraw,qty:bankQuantity==='All'?undefined:Number(bankQuantity)}));b.className='classic-item';b.title=heading+' '+itemDetails(name);b.dataset.rarity=rarityOf(name); b.setAttribute('aria-label',b.title);const art=document.createElement('span');art.innerHTML=itemArt(name);const label=document.createElement('small');label.textContent=count; b.append(art,label);contents.append(b)}}}
 search.oninput=()=>{bankSearch=search.value;draw()};category.onchange=()=>{bankCategory=category.value;draw()};quantity.onchange=()=>{bankQuantity=quantity.value};draw();
}
const armorGallery=[['Equipped character',null],['Game-ready armor','game-ready-armor.glb'],['Male armor II','male-armor-2.glb'],['Full body armor','full-body-armor.glb'],['Spellcaster armor','spellcaster.glb']];let equipmentPreview=null,previewAngle=.4,previewZoom=1,armorGalleryChoice=0;
function renderEquipmentPreview(grid){
 const wrap=document.createElement('div');wrap.className='equipment-preview';grid.append(wrap);
 if(!equipmentPreview){try{
 const stage=new T.Scene();stage.background=new T.Color(0x302c26);
 stage.add(new T.HemisphereLight(0xffead0,0x666b7a,2.2));const light=new T.DirectionalLight(0xffe3b3,2);light.position.set(3,5,4);stage.add(light);
 const model=avatar(stage);const cam=new T.PerspectiveCamera(35,1,.1,30);const view=new T.WebGLRenderer({antialias:true});view.setPixelRatio(Math.min(devicePixelRatio,2));view.setSize(240,210);view.outputColorSpace=T.SRGBColorSpace;
 equipmentPreview={stage,model,cam,view};
 }catch(e){wrap.textContent='3D preview unavailable on this device.';return}}
 const {stage,model,cam,view}=equipmentPreview;wrap.append(view.domElement);
 function draw(){updateEquipment(model,self);model.g.visible=armorGalleryChoice===0||!equipmentPreview.gallery;model.g.rotation.y=previewAngle;if(equipmentPreview.gallery){equipmentPreview.gallery.visible=armorGalleryChoice!==0;equipmentPreview.gallery.rotation.y=previewAngle;}cam.position.set(0,1.15,4.5/previewZoom);cam.lookAt(0,1.02,0);cam.aspect=240/210;cam.updateProjectionMatrix();view.render(stage,cam)}
 const picker=document.createElement('select');picker.setAttribute('aria-label','Armor model preview');for(const [i,[label]] of armorGallery.entries()){const option=document.createElement('option');option.value=String(i);option.textContent=label;picker.append(option);}picker.value=String(armorGalleryChoice);const note=document.createElement('small');note.textContent='Armor gallery • static fitting preview, not equipped gear';wrap.append(picker,note);picker.onchange=async()=>{const choice=Number(picker.value);armorGalleryChoice=choice;equipmentPreview.gallery?.removeFromParent();equipmentPreview.gallery=null;draw();if(!choice)return;note.textContent='Loading armor…';const asset=await hdModel(armorGallery[choice][1],2.05);if(armorGalleryChoice!==choice)return;if(!asset){note.textContent='Armor unavailable; showing equipped character.';return;}equipmentPreview.gallery?.removeFromParent();equipmentPreview.gallery=asset;stage.add(asset);note.textContent=choice===4?'Rigged spellcaster preview • not yet wearable':'Static armor preview • not equipped gear';draw();};model.onKnightReady=draw;let last=null;view.domElement.onpointerdown=e=>{last=e.clientX;view.domElement.setPointerCapture(e.pointerId)};view.domElement.onpointermove=e=>{if(last!==null){previewAngle+=(e.clientX-last)*.018;last=e.clientX;draw()}};view.domElement.onpointerup=view.domElement.onpointercancel=()=>{last=null};
 const controls=document.createElement('div');controls.className='preview-controls';controls.append(control('↶',()=>{previewAngle-=.5;draw()}),control('−',()=>{previewZoom=Math.max(.75,previewZoom-.1);draw()}),control('+',()=>{previewZoom=Math.min(1.4,previewZoom+.1);draw()}),control('↷',()=>{previewAngle+=.5;draw()}));wrap.append(controls);draw();
}
function renderAchievements(grid){const r=self.raid??{};for(const m of raidMilestones){const claimed=r.milestones?.includes(m.title);const b=control(m.title+' • '+Math.min(r.wins??0,m.wins)+'/'+m.wins+' • '+(claimed?'Claimed':m.coins+' coins'),()=>send({type:'raidMilestone',item:m.title}));b.style.gridColumn='1/-1';b.disabled=claimed||(r.wins??0)<m.wins;grid.append(b);}grid.append(control('Raid leaderboard',()=>{tab='Raid leaderboard';send({type:'raidLeaderboard'});renderPanel()}));}
function updatePrestigeEffects(a,p,t){
 const champion=p.title?.startsWith('Season '),legendary=/^(Depthforged|Champion|Warforged|Dawnguard|Cryptforged|Ashbound|Astralbound) /.test(p.equip?.Weapon??'');
 if(!a.prestigeFx){const ring=new T.Mesh(new T.TorusGeometry(.72,.025,6,32),new T.MeshBasicMaterial({color:0xe6c45b,transparent:true,opacity:.7,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.08;a.g.add(ring);const spark=new T.Mesh(new T.SphereGeometry(.07,8,8),new T.MeshBasicMaterial({color:0xffd77a}));a.g.add(spark);a.prestigeFx={ring,spark};}
 const f=a.prestigeFx;f.ring.visible=!!champion||/^(Depthforged|Champion|Warforged) /.test(p.equip?.Body??'');f.ring.scale.setScalar(1+.12*Math.sin(t*.004));f.spark.visible=legendary;f.spark.position.set(.55+Math.sin(t*.009)*.2,1.1+Math.cos(t*.009)*.35,.15);
}
const victoryFx=[];
function spawnVictory(m){if(victoryFx.length>=12)return;const ring=new T.Mesh(new T.TorusGeometry(1,.06,8,48),new T.MeshBasicMaterial({color:0xffd36a,transparent:true,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(m.x,.2,m.z);surface.add(ring);victoryFx.push({ring,start:performance.now()});}
function tickVictory(t){for(let i=victoryFx.length-1;i>=0;i--){const f=victoryFx[i],p=(t-f.start)/2400;f.ring.scale.setScalar(1+p*9);f.ring.material.opacity=Math.max(0,1-p);if(p>=1){surface.remove(f.ring);f.ring.geometry.dispose();f.ring.material.dispose();victoryFx.splice(i,1);}}}
function updatePrestige(a,p,t){const key=p.name+'|'+(p.title??'')+'|'+(p.combatLevel??'?');if(a.prestigeKey!==key){a.prestigeKey=key;if(a.nameSprite){a.g.remove(a.nameSprite);a.nameSprite.material.map.dispose();a.nameSprite.material.dispose();}const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='rgba(20,17,13,.82)';ctx.fillRect(0,0,512,128);ctx.strokeStyle=p.title?'#c9a45c':'#716655';ctx.lineWidth=5;ctx.strokeRect(3,3,506,122);ctx.textAlign='center';ctx.fillStyle='#fff0d4';ctx.font='bold 38px serif';ctx.fillText(p.name+' • Lv '+(p.combatLevel??'?'),256,p.title?48:78,480);if(p.title){ctx.fillStyle='#e8c477';ctx.font='28px serif';ctx.fillText(p.title,256,100,480);}const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;a.nameSprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));a.nameSprite.position.y=2.42;a.nameSprite.scale.set(1.25,.3125,1);a.nameSprite.material.depthTest=false;a.nameSprite.material.toneMapped=false;a.g.add(a.nameSprite);}const champion=p.title?.startsWith('Season ');a.nameSprite.material.opacity=champion?.85+.15*Math.sin(t*.004):1;a.nameSprite.scale.set(1.25*(champion?1+.035*Math.sin(t*.004):1),.3125,1);updatePrestigeEffects(a,p,t);}
function renderRaidRewards(grid){const r=self.raid??{tokens:0,wins:0,damage:0,claimed:{}};const title=document.createElement('strong');title.style.gridColumn='1/-1';title.textContent='Tokens: '+r.tokens+' • Victories: '+r.wins+' • Damage: '+r.damage;grid.append(title);const hint=document.createElement('small');hint.style.gridColumn='1/-1';hint.textContent='Redeem rewards near the Grand Exchange. Title unlocked: '+(r.wins>=50?'Dawnguard Champion':r.wins>=10?'Gate Defender':r.wins>=1?'Raid Survivor':'None');grid.append(hint);for(const [name,cost] of Object.entries(raidRewards)){const b=control('',()=>send({type:'raidRedeem',item:name}));b.className='skill-tile';const art=document.createElement('span');art.innerHTML=itemArt(name);art.style.width='40px';const label=document.createElement('small');label.textContent=name+' • '+cost+' tokens • Redeemed '+(r.claimed?.[name]??0);b.append(art,label);b.disabled=r.tokens<cost;grid.append(b);}}
function renderBossLog(grid){for(const [name,table] of Object.entries(bossLoot)){const record=self.bossLog?.[name];const h=document.createElement('strong');h.textContent=name+' • '+(record?.kills??0)+' kills • '+Math.round(table.chance*100)+'% set drop chance';h.style.gridColumn='1/-1';grid.append(h);for(const item of table.items){const b=document.createElement('div');b.className='skill-tile';const art=document.createElement('span');art.innerHTML=itemArt(item);art.style.width='32px';const label=document.createElement('small');label.textContent=item+' × '+(record?.drops?.[item]??0);b.append(art,label);grid.append(b)}}}
function renderEquipment(grid){
 grid.classList.add('classic-equipment');renderEquipmentPreview(grid);const layout=document.createElement('div');layout.className='paperdoll';grid.append(layout);
 const positions={Head:[2,1],Cape:[1,2],Neck:[2,2],Ammo:[3,2],Weapon:[1,3],Body:[2,3],Offhand:[3,3],Legs:[2,4],Hands:[1,5],Feet:[2,5],Ring:[3,5]};
 for(const [slot,[x,y]] of Object.entries(positions)){const name=self.equip?.[slot];const b=control('',()=>{if(name)send({type:'unequip',item:slot})});b.className='equip-square';b.style.gridColumn=x;b.style.gridRow=y;b.title=name?itemDetails(name):slot;if(name)b.dataset.rarity=rarityOf(name);b.setAttribute('aria-label',name?'Unequip '+name:slot+' empty');b.disabled=!name;const art=document.createElement('span');if(name)art.innerHTML=itemArt(name);else art.textContent=({Head:'♜',Cape:'▱',Neck:'◇',Ammo:'➶',Weapon:'⚔',Body:'♟',Offhand:'⛨',Legs:'Ⅱ',Hands:'✊',Feet:'▰',Ring:'○'})[slot];const label=document.createElement('small');label.textContent=({Hands:'Gloves',Feet:'Boots',Head:'Helmet',Neck:'Amulet',Offhand:'Shield'})[slot]??slot;b.append(art,label);layout.append(b)}
 const stats=document.createElement('div');stats.className='equip-stats';const weapon=equipment[self.equip?.Weapon];const defence=Object.entries(self.equip||{}).filter(([slot])=>slot!=='Weapon').reduce((sum,[,name])=>sum+(equipment[name]?.bonus||0),0);const totals=equipmentCombatStats(self.equip);stats.textContent='Attack: Stab '+totals.stab+' / Slash '+totals.slash+' / Crush '+totals.crush+' / Magic '+totals.magic+' / Ranged '+totals.ranged+' • Defence: Stab '+totals.stabDef+' / Slash '+totals.slashDef+' / Crush '+totals.crushDef+' / Magic '+totals.magicDef+' / Ranged '+totals.rangedDef+' • Strength '+totals.strength+' / Ranged strength '+totals.rangedStrength;grid.append(control('Enhance weapon +'+(self.enhancement?.[self.equip?.Weapon]??0),()=>send({type:'enhance'})),control('Flame enchantment — 5,000 coins',()=>send({type:'enchant'})));grid.append(stats,control('Weapons',()=>{tab='Weapons';renderPanel()}),control('Customize appearance',openAppearance),control('Boss collection log',()=>{tab='Boss log';renderPanel()}),control('Raid rewards',()=>{tab='Raid rewards';renderPanel()}),control('Achievements',()=>{tab='Achievements';renderPanel()}));
}
const classicSkillStyle=document.createElement('style');classicSkillStyle.textContent='#panel .skill-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:5px;background:#403b30;border:2px ridge #85785d}#panel .skill-grid .skill-tile{display:grid;grid-template-columns:30px 1fr;grid-template-rows:1fr 1fr;align-items:center;min-height:44px;padding:3px;background:linear-gradient(145deg,#726b56,#4a463a);border:1px ridge #a09577;border-radius:2px;color:#f7df63}#panel .skill-grid .skill-icon{grid-row:1/3;font-size:23px}#panel .skill-grid .skill-rank{grid-row:1/3;white-space:pre-line;text-align:right;font-size:13px;line-height:1.05;color:#ffe66b}#panel .skill-grid .skill-name,#panel .skill-grid .skill-xp{display:none}#panel .skill-grid .skill-total{grid-column:1/-1;display:flex;justify-content:center;gap:8px;background:#201d15;min-height:28px}#panel .skill-grid>button:not(.skill-tile){grid-column:1/-1}';document.head.append(classicSkillStyle);
function renderSkills(grid){
  grid.classList.add('skill-grid');
  let total = 0;
  for(const [name,symbol] of Object.entries(skillIcons)){
    const experience = self.xp[name] ?? 0;
    const rank = level(experience);
    total += rank;

    const tile=control('',()=>{if(name==='Fishing'){tab='Fishing';renderPanel();}else{log(name+' • Level '+rank+' • '+experience.toLocaleString()+' XP');}});
    if(name==='Fishing')tile.setAttribute('aria-label','Fishing methods');
    tile.className = 'skill-tile skills-table';
    tile.setAttribute('aria-label',name+' level '+rank+' — '+experience.toLocaleString()+' XP');
    tile.title = name + ' • Level ' + rank + ' • ' + experience.toLocaleString() + ' XP';

    const icon = document.createElement('span');
    icon.className = 'skill-icon';
    icon.setAttribute('aria-hidden','true');
    icon.textContent = symbol;

    const label = document.createElement('span');
    label.className = 'skill-name';
    label.textContent = name;

    const value = document.createElement('strong');
    value.className = 'skill-rank skills-cell';
    value.setAttribute('aria-label','Level '+rank);
    value.textContent = (name==='Prayer'?Math.ceil(self.prayerPoints??rank):rank) + '\n/ '+rank;

    const xpLabel = document.createElement('span');
    xpLabel.className = 'skill-xp';
    xpLabel.textContent = experience.toLocaleString() + ' XP';
    tile.append(icon,value,label,xpLabel);
    grid.append(tile);
  }

  const summary = document.createElement('div');
  summary.className = 'skill-tile skill-total';
  const label = document.createElement('span');
  label.textContent = 'Total level';
  const value = document.createElement('strong');
  value.textContent = total.toLocaleString();
  summary.append(label,value);
  grid.append(summary);
  for(const name of Object.keys(skillIcons).filter(name=>level(self.xp[name]??0)===99)){const b=control('Claim '+name+' cape',()=>send({type:'claimCape',item:name+' cape'}));b.style.gridColumn='1/-1';grid.append(b)}
  if(capeMastery(self.xp)===24){const b=control('Claim Max cape',()=>send({type:'claimCape',item:'Max cape'}));b.style.gridColumn='1/-1';grid.append(b)}
}
function control(text,onClick){
  const button=window.EldervaleReactUI?.button(text)??document.createElement('button');
  button.type='button';
  if(button.textContent!==text)button.textContent=text;
  button.onclick=onClick;
  return button;
}

const spriteStyle=document.createElement('style');spriteStyle.textContent=`#panel[data-tab="Shop"] .slot,#panel[data-tab="Prayer"] .slot,#panel .spell-list button,#panel .exchange article{background:linear-gradient(145deg,#40382c,#251f19);border:1px solid #8c7449;border-radius:5px;color:#ead9b4;box-shadow:inset 0 1px #ffffff12;padding:7px;}#panel .itemart{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;}#panel .itemart img,#panel .itemart svg{max-width:100%;max-height:100%;object-fit:contain;}#panel [aria-pressed="true"]{outline:1px solid #e6bd64;box-shadow:inset 0 0 8px #d5aa4844;}#panel button:disabled{opacity:.55;}#panel .exchange article{margin:3px 0;} `;document.head.append(spriteStyle);
function graphic(markup){const art=document.createElement('span');art.className='itemart';art.style.cssText='display:inline-block;width:32px;height:32px;flex:none;vertical-align:middle;';art.innerHTML=markup;return art;}
function renderExchange(grid){
  grid.classList.add('exchange');
  const refresh=control('Refresh listings',()=>send({type:'market'}));
  grid.append(refresh);grid.append(control('Post buy order',()=>{const item=prompt('Exact item name');if(!item)return;const qty=Number(prompt('Quantity','1')),price=Number(prompt('Coins each','10'));send({type:'buyOrder',item,qty,price});}));for(const o of self.buyOrders??[]){const row=document.createElement('article');row.textContent='Buy order: '+o.qty+' × '+o.item+' @ '+o.price+'c';row.prepend(graphic(itemArt(o.item)));row.append(control(o.mine?'Cancel':'Sell 1',()=>send({type:o.mine?'cancelBuy':'fillBuy',id:o.id,qty:1})));grid.append(row);}grid.append(control('Price history',()=>socialDialog('Recent exchange sales',d=>{for(const r of [...(self.priceHistory??[])].reverse()){const line=document.createElement('p');line.textContent=r.item+' · '+r.price+'c × '+r.qty+' · '+new Date(r.at).toLocaleDateString();d.append(line);}})));

  const items=Object.keys(self.inv).filter(item=>item!=='Coins');
  if(items.length){
    const form=document.createElement('form');
    const item=document.createElement('select');
    item.setAttribute('aria-label','Item to sell');
    for(const name of items)item.add(new Option(name+' ('+self.inv[name]+')',name));
    const quantity=document.createElement('input');
    quantity.type='number';quantity.min='1';quantity.max='1000';quantity.value='1';
    quantity.setAttribute('aria-label','Quantity');
    const price=document.createElement('input');
    price.type='number';price.min='1';price.max='1000000';price.placeholder='Coins each';price.required=true;
    price.setAttribute('aria-label','Coins per item');
    const submit=document.createElement('button');
    submit.textContent='Post listing';
    const preview=graphic(itemArt(item.value));item.addEventListener('change',()=>{preview.innerHTML=itemArt(item.value)});form.append(preview,item,quantity,price,submit);
    form.onsubmit=event=>{
      event.preventDefault();
      send({type:'list',item:item.value,qty:Number(quantity.value),price:Number(price.value)});
    };
    grid.append(form);
  }

  const listings=[...(self.offers??[])].sort((a,b)=>a.item.localeCompare(b.item)||a.price-b.price);
  if(!listings.length){
    const empty=document.createElement('p');
    empty.textContent='No listings. Trade at Elder’s Cross.';
    grid.append(empty);
  }
  for(const offer of listings){
    const row=document.createElement('article');
    const item=document.createElement('strong');
    item.textContent=offer.qty+' × '+offer.item;
    const details=document.createElement('small');
    details.textContent=offer.price.toLocaleString()+' coins each · '+offer.owner;
    row.append(graphic(itemArt(offer.item)),item,details);
    if(offer.mine)row.append(control('Cancel',()=>send({type:'cancelListing',id:offer.id})));
    else{
      row.append(control('Buy 1',()=>send({type:'purchase',id:offer.id,qty:1})));
      if(offer.qty>1)row.append(control('Buy stack',()=>send({type:'purchase',id:offer.id,qty:offer.qty})));
    }
    grid.append(row);
  }
}

function renderAtlas(grid){
  grid.classList.add('world-atlas');
  const help=document.createElement('p');
  help.textContent='Use a waystone to travel between regions.';
  grid.append(control('Open world map',()=>worldMap.open()),help,
    control('Town buildings',()=>{tab='Buildings';renderPanel();}),
    control('Sailing routes',()=>{tab='Sailing';renderPanel();}));
  for(const region of regions){
    const button=control(region.name+(region.tree?' · '+region.tree+' Lv '+trees[region.tree].level:''),()=>send({type:'travel',id:region.id}));
    grid.append(button);
  }
}

let shopSection='Melee';

function renderShop(grid,cell){
  const filter=document.createElement('select');
  filter.className='shop-filter';
  filter.setAttribute('aria-label','Shop category');
  for(const section of ['Melee','Ranged','Magic','Runes','Talismans','Supplies']){
    filter.add(new Option(section,section,false,section===shopSection));
  }
  filter.onchange=()=>{shopSection=filter.value;renderPanel();};
  grid.append(filter);

  if(shopSection==='Runes'){
    for(const [rune,{price}] of Object.entries(runes))cell('10 × '+rune+' · '+price+'c',()=>send({type:'buyRunes',item:rune}),rune);
    return;
  }
  if(shopSection==='Talismans'){
    for(const [name,{price}] of Object.entries(talismans))cell(name+' · '+price+'c',()=>send({type:'buyTalisman',item:name}),name);
    return;
  }
  if(shopSection==='Supplies'){for(const [name,price] of Object.entries(supplies))cell(name+' · '+price+'c each',()=>send({type:'buySupply',item:name}),name);for(const [name,t] of Object.entries(skillTools))cell(name+' · '+t[2]+'c',()=>send({type:'buyTool',item:name}),name);
    for(const item of ['Ore','Fish','Cooked fish','Bones',...Object.values(trees).map(tree=>tree.item)]){
      cell('Sell '+item,()=>send({type:'sell',item}),item);
    }
    return;
  }
  for(const [item,piece] of Object.entries(equipment)){
    if(piece.shopPrice&&(piece.category??'Melee')===shopSection){
      const skill=piece.skill??(piece.slot==='Weapon'?'Attack':'Defence');
      cell(item+' · '+piece.shopPrice+'c · '+skill+' '+piece.level,()=>send({type:'buy',item}),item);
    }
  }
}

function renderSpellbook(grid){
  grid.classList.add('spell-list');
  const magicLevel=level(self.xp.Magic??0);
  const weapon=self.equip?.Weapon;
  const element=combatWeapons[weapon]?.element;
  const equipped=document.createElement('p');
  equipped.textContent=combatWeapons[weapon]?.style==='Magic'
    ? weapon+(element?' supplies '+element.replace(' rune','').toLowerCase()+' runes.':'.')
    : 'Equip a staff or wand to cast.';
  grid.append(equipped);
  const effects={root:'Roots the target briefly',slow:'Slows the target',leech:'Restores some of your health'};
  for(const [key,spell] of Object.entries(spells)){
    const button=control('',()=>send({type:'spell',id:key}));
    const selected=(self.spell??starterSpell)===key;
    button.setAttribute('aria-pressed',String(selected));
    button.disabled=magicLevel<spell.level;
    const name=document.createElement('strong');
    name.textContent=spell.name;
    name.style.color='#'+spell.color.toString(16).padStart(6,'0');
    const details=document.createElement('span');
    details.textContent='Magic '+spell.level+(spell.pvp?' · Wilderness PvP':'');
    const cost=document.createElement('small');
    const payable=runeCost(spell,weapon);
    cost.textContent=payable.map(([rune,qty])=>qty+' '+rune+' ('+heldRunes(rune)+' held)').join(' · ');
    if(payable.some(([rune,qty])=>heldRunes(rune)<qty))cost.className='missing-runes';
    button.append(graphic(abilityArt('spell',key)),name,details,cost);
    if(spell.effect){
      const effect=document.createElement('small');
      effect.textContent=effects[spell.effect];
      button.append(effect);
    }
    grid.append(button);
  }
}

function renderRunecrafting(grid){
  grid.classList.add('activity-panel');
  const essence=self.inv[runeEssence]??0;
  const blanks=self.inv[blankRune]??0;
  const rank=level(self.xp.Runecrafting??0);
  const instructions=document.createElement('p');
  instructions.textContent='Mine essence in the eastern quarry. Shape it here, then use the matching talisman from the shop to attune each blank.';
  const balance=document.createElement('p');
  balance.textContent=essence+' essence · '+blanks+' blank runes';
  const shape=control('Shape blank runes',()=>send({type:'shapeRune',qty:Math.min(essence,1000)}));
  shape.disabled=essence===0;
  grid.append(instructions,balance,shape);
  for(const [name,rune] of Object.entries(runes)){
    const talisman=name.replace(' rune',' talisman');
    const hasTalisman=(self.inv[talisman]??0)>0;
    const action=control('',()=>send({type:'craftRune',item:name,qty:Math.min(blanks,1000)}));
    action.disabled=blanks===0||rank<rune.level||!hasTalisman;
    const title=document.createElement('strong');
    title.textContent='Attune '+name;
    const detail=document.createElement('small');
    detail.textContent='Level '+rune.level+' · '+(hasTalisman?'Talisman ready':talisman+' required');
    action.append(title,detail);
    grid.append(action);
  }
}

function nearestPort(player){
  return player&&(player.zone??'surface')==='surface'
    ?ports.find(port=>Math.hypot(player.x-port.x,player.z-port.z)<3)
    :undefined;
}

let displayedPort;
function renderSailing(grid){
  grid.classList.add('activity-panel');
  const rank=level(self.xp.Sailing??0);
  const origin=nearestPort(avatars.get(id)?.target);
  displayedPort=origin?.id;
  const status=document.createElement('p');
  status.textContent=self.voyage?'Sailing to '+self.voyage+'…':origin
    ?'Departing from '+origin.name+'.'
    :'Visit Elder’s Landing, south of town, to start sailing.';
  grid.append(status);
  for(const port of ports){
    if(port===origin)continue;
    const required=Math.max(port.level,origin?.level??1);
    const seconds=Math.max(port.seconds,origin?.seconds??0);
    const experience=Math.max(port.xp,origin?.xp??0);
    const action=control('',()=>send({type:'sail',id:port.id}));
    action.disabled=!origin||!!self.voyage||rank<required;
    const name=document.createElement('strong');
    name.textContent=port.name;
    const detail=document.createElement('small');
    detail.textContent='Level '+required+' · '+seconds+'s · '+experience+' Sailing XP';
    action.append(name,detail);
    grid.append(action);
  }
}

function renderBuildings(grid){
  grid.classList.add('activity-panel');
  for(const building of Object.values(buildings)){
    const door=targets.find(target=>target.userData.zone==='surface'&&target.userData.label==='Enter '+building.name);
    const button=control(building.name,()=>send({type:'act',id:door.userData.id}));
    button.disabled=!door||(self.zone??'surface')!=='surface';
    grid.append(button);
  }
}

const questRewardQueue=[];let questRewardOpen=false;
function showQuestReward(reward){
 if(reward)questRewardQueue.push(reward);
 if(questRewardOpen||!questRewardQueue.length)return;
 const m=questRewardQueue.shift();questRewardOpen=true;
 const d=document.createElement('dialog');d.setAttribute('aria-label','Quest completed');d.style.cssText='position:fixed;inset:0;margin:auto;width:min(420px,90vw);max-height:85dvh;overflow:auto;box-sizing:border-box;padding:24px;color:#50321b;background:radial-gradient(ellipse,#f8e6b8,#d2a96c);border:5px double #8c6135;border-radius:9px;box-shadow:0 12px 50px #000b;text-align:center;font-family:Georgia,serif;';
 const heading=document.createElement('h2');heading.textContent='Congratulations!';heading.style.color='#713b20';
 const art=document.createElement('div');art.style.cssText='width:75px;height:75px;margin:0 auto;';
 const quest=quests[m.id];const icon=Object.keys(quest?.items??{})[0]??'Bones';art.innerHTML=itemArt(icon);
 const title=document.createElement('h3');title.textContent='You have completed '+m.title+'!';
 const label=document.createElement('p');label.textContent='You are awarded:';
 const list=document.createElement('div');list.style.cssText='border-block:1px solid #a7834c;padding:12px;line-height:1.6;';
 const lines=[m.points+' Quest Point'+(m.points===1?'':'s'),...(m.coins?[Number(m.coins).toLocaleString()+' Coins']:[]),...Object.entries(m.xp??{}).map(([skill,xp])=>Number(xp).toLocaleString()+' '+skill+' XP')];
 for(const line of lines){const p=document.createElement('div');p.textContent=line;list.append(p);}
 const total=document.createElement('h3');total.textContent='Total Quest Points: '+m.totalPoints;
 const button=control('Continue',()=>d.close());button.style.cssText='background:#654529;color:#fff0c9;border:1px solid #9c7849;padding:12px 30px;border-radius:4px;cursor:pointer;';
 d.append(heading,art,title,label,list,total,button);document.body.append(d);
 d.onclose=()=>{d.remove();questRewardOpen=false;showQuestReward();};d.showModal();button.focus();
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)d.animate?.([{opacity:0,transform:'translateY(12px) scale(.96)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
 if(soundEnabled&&audioCtx?.state==='running'){const now=audioCtx.currentTime;[392,494,587,784].forEach((hz,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=now+i*.12;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.045,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.26);});}
}
function renderQuestJournal(grid){
  grid.classList.add('activity-panel');const summary=document.createElement('p');summary.textContent='Quest points: '+(self.questPoints??0)+' • Completed: '+Object.keys(quests).filter(id=>self.questLog?.[id]===2).length+'/'+Object.keys(quests).length;grid.append(summary);
  for(const [id,quest] of Object.entries(quests)){
    const entry=document.createElement('article');
    const title=document.createElement('strong');
    title.textContent=quest.title;
    const status=document.createElement('small');
    const progress=self.questLog?.[id]??0;
    status.textContent=progress===2?'Complete':progress===1?'In progress':quest.previous&&self.questLog?.[quest.previous]!==2?'Locked':'Not started';
    const objective=document.createElement('p');
    objective.textContent=progress===1?quest.objective:'Speak to '+quest.giver+' at '+buildings[quest.room].name+'.';
    entry.append(title,status);const rewards=document.createElement('small');rewards.textContent='Rewards: '+(quest.points??1)+' quest point(s), '+quest.rewards.coins+' coins, '+Object.entries(quest.rewards.xp).map(([skill,xp])=>xp+' '+skill+' XP').join(', ');entry.append(rewards);if(quest.previous&&self.questLog?.[quest.previous]!==2){const req=document.createElement('small');req.textContent='Requires: '+quests[quest.previous].title;entry.append(req);}
    if(progress!==2)entry.append(objective);
    if(progress===1&&quest.clues){
      const count=document.createElement('small');
      count.textContent=(self.questClues?.[id]?.length??0)+' / '+quest.clues.length+' objectives';
      entry.append(count);
    }
    grid.append(entry);
  }
  const legacy=document.createElement('p');
  legacy.textContent='First harvest: '+self.quest+'/5 logs · Elder: '+(['Speak to the Elder','Bring 3 Bones','Defeat Crypt guardian','Return to Elder','Complete'][self.story||0])+' · Slayer remaining: '+(self.assignment||0);
  grid.append(legacy);
}

function renderFishingMethods(grid){
  grid.classList.add('activity-panel');
  const rank=level(self.xp.Fishing??0);
  const current=self.fishingMethod??'rod';
  for(const [method,{name,level:required,description}] of Object.entries(fishingMethods)){
    const option=control('',()=>send({type:'fishingMethod',id:method}));
    option.disabled=rank<required;
    option.setAttribute('aria-pressed',String(method===current));
    const title=document.createElement('strong');
    title.textContent=name;
    const info=document.createElement('small');
    info.textContent='Fishing '+required+' · '+description;
    option.append(title,info);
    grid.append(option);
  }
  grid.append(control('Back to skills',()=>{tab='Skills';renderPanel();}));
}

let guildInfo={invites:[],rows:[],sites:[]},liveSieges=[];
const siegeShots=[],siegeMachines=[];const holdModels=new Map(),holdColors=[0x9b3038,0x345b9b,0x39734b,0xc49a43];
function syncStrongholds(rows){const seen=new Set();for(const h of rows){seen.add(h.id);const key=[h.level,h.banner,h.defense,h.skin,...(h.trophies??[])].join('|');let old=holdModels.get(h.id);if(old?.key===key){old.protectedUntil=h.protectedUntil;old.name=h.name;continue;}if(old){surface.remove(old.group);old.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}else if(o.isSprite){o.material.map?.dispose();o.material.dispose();}});}const group=new T.Group();group.position.set(h.x,0,h.z);surface.add(group);const height=2+h.level*.65;const stone=h.skin==='royal'?0xc7b78e:h.skin==='obsidian'?0x383745:0x89847b;box(7,.35,7,0x68645c,0,.175,0,group);box(4,height,4,stone,0,height/2,0,group);for(const x of [-2.7,2.7])for(const z of [-2.7,2.7]){box(1.4,height+.8,1.4,stone,x,(height+.8)/2,z,group);for(const dx of [-.48,.48])for(const dz of [-.48,.48])box(.38,.45,.38,0xaaa398,x+dx,height+1,z+dz,group);}box(1.1,1.7,.12,0x483526,0,.85,2.05,group);box(.1,2,.1,0x53422c,0,height+1,0,group);const flag=new T.Mesh(new T.PlaneGeometry(1.2,.7,12,4),new T.MeshStandardMaterial({color:h.trophies?.includes(1)?0xe6c45b:holdColors[h.banner]??holdColors[0],side:T.DoubleSide}));flag.position.set(.6,height+1.55,0);group.add(flag);for(const [i,rank] of (h.trophies??[]).entries()){const color=[0,0xe6bd51,0xc1c9d1,0xb47c49][rank]??0xe6bd51;const x=(i-1)*1.2;box(.7,.5,.7,0x38332d,x,.25,3.8,group);const cup=new T.Mesh(new T.CylinderGeometry(.35,.15,.45,16),new T.MeshStandardMaterial({color,metalness:.65,roughness:.3}));cup.position.set(x,.95,3.8);group.add(cup);box(.12,.25,.12,color,x,.62,3.8,group);}const walls=[];for(const side of [-1,1])for(let i=-2;i<=2;i++){const wall=new T.Mesh(new T.BoxGeometry(.9,1.35,.35),new T.MeshStandardMaterial({color:0x817b70}));wall.position.set(i, .675,side*3.15);group.add(wall);walls.push(wall);}const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;const texture=new T.CanvasTexture(canvas);const bar=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false}));bar.position.y=height+2.8;bar.scale.set(5,1.25,1);bar.visible=false;group.add(bar);const shield=new T.Mesh(new T.SphereGeometry(5.5,24,16),new T.MeshBasicMaterial({color:0x70baff,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide}));shield.position.y=1.8;group.add(shield);shield.visible=false;for(let i=0;i<(h.defense??0);i++){const x=[-2.7,2.7,-2.7][i],z=[-2.7,-2.7,2.7][i];const archer=new T.Mesh(new T.CylinderGeometry(.18,.24,.8,8),new T.MeshStandardMaterial({color:0x52633b}));archer.position.set(x,height+1.25,z);group.add(archer);const head=new T.Mesh(new T.SphereGeometry(.17,8,8),new T.MeshStandardMaterial({color:0xc7a078}));head.position.set(x,height+1.8,z);group.add(head);}holdModels.set(h.id,{key,group,walls,bar,canvas,texture,last:'',shield,flag,protectedUntil:h.protectedUntil,name:h.name});}for(const [id,old] of holdModels)if(!seen.has(id)){surface.remove(old.group);old.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}else if(o.isSprite){o.material.map?.dispose();o.material.dispose();}});holdModels.delete(id);}}

function updateSiegeVisuals(t){for(let i=siegeMachines.length-1;i>=0;i--){const q=siegeMachines[i],f=Math.min(1,(t-q.start)/1800);q.arm.rotation.x=-.7+Math.sin(f*Math.PI)*1.8;if(q.kind==='Ram')q.arm.position.z=Math.sin(f*Math.PI)*.65;if(f>=1){surface.remove(q.group);q.group.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});siegeMachines.splice(i,1);}}for(const [id,h] of holdModels){const fp=h.flag.geometry.attributes.position;for(let j=0;j<fp.count;j++)fp.setZ(j,Math.sin(t*.006+fp.getX(j)*5)*.13*(fp.getX(j)+.6));fp.needsUpdate=true;const w=liveSieges.find(v=>v.site===id);h.shield.visible=(h.protectedUntil??0)>Date.now();h.shield.material.opacity=.10+.04*Math.sin(t*.003);const ratio=w?w.hp/w.max:1;h.bar.visible=!!w;h.walls.forEach((wall,i)=>{wall.visible=ratio>i*.075;});const key=w?w.hp+'/'+w.max:'';if(w&&h.last!==key){const ctx=h.canvas.getContext('2d');ctx.clearRect(0,0,256,64);ctx.fillStyle='#171719';ctx.fillRect(4,20,248,32);ctx.fillStyle='#b33838';ctx.fillRect(8,24,240*ratio,24);ctx.fillStyle='white';ctx.font='bold 20px sans-serif';ctx.textAlign='center';ctx.fillText(key,128,43);h.texture.needsUpdate=true;}h.last=key;}for(let i=siegeShots.length-1;i>=0;i--){const q=siegeShots[i],f=Math.min(1,(t-q.start)/650);q.mesh.position.lerpVectors(q.from,q.to,f);q.mesh.position.y+=Math.sin(f*Math.PI)*3;q.mesh.scale.setScalar(f>.85?1+(f-.85)*6:1);if(f>=1){surface.remove(q.mesh);q.mesh.geometry.dispose();q.mesh.material.dispose();siegeShots.splice(i,1);}}}
function spawnSiegeMachine(m,h){if(!siegeEquipment[m.kind]||siegeMachines.length>=20)return;const group=new T.Group();group.position.set(m.x,0,m.z);group.rotation.y=Math.atan2(h.group.position.x-m.x,h.group.position.z-m.z);surface.add(group);const part=(parent,w,h,d,x,y,z,color=0x725035)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));o.position.set(x,y,z);parent.add(o);return o;};part(group,1.8,.25,2.5,0,.3,0);for(const x of [-1,1])for(const z of [-.8,.8]){const wheel=new T.Mesh(new T.CylinderGeometry(.42,.42,.22,12),new T.MeshStandardMaterial({color:0x483728}));wheel.rotation.z=Math.PI/2;wheel.position.set(x,.42,z);group.add(wheel);}const arm=new T.Group();group.add(arm);if(m.kind==='Ram'){arm.position.y=.9;part(arm,.45,.45,2.6,0,0,0);part(arm,.55,.55,.35,0,0,1.4,0x777777);}else{const height=m.kind==='Trebuchet'?2.5:1.4;for(const x of [-.65,.65])part(group,.2,height,.25,x,height/2,0);arm.position.y=height;part(arm,.18,.2,2.8,0,0,.5);part(arm,.5,.45,.5,0,0,-.8,0x777777);}siegeMachines.push({group,arm,kind:m.kind,start:performance.now()});}
function siegeImpact(m){const h=holdModels.get(m.site);if(!h||siegeShots.length>=40)return;spawnSiegeMachine(m,h);const mesh=new T.Mesh(new T.SphereGeometry(.18,8,8),new T.MeshStandardMaterial({color:0xff9a32,emissive:0xff5511,emissiveIntensity:2}));const from=new T.Vector3(m.x,1.2,m.z),to=h.group.position.clone();to.y=1.8;mesh.position.copy(from);surface.add(mesh);siegeShots.push({mesh,from,to,start:performance.now()});}
let warBoard={rows:[],history:[],sites:[]};let battlefieldView=null;let battlefieldMarker=null;function renderWarBoard(grid){grid.classList.add('war-command');const c=self.guild;const line=t=>{const e=document.createElement('div');e.style.gridColumn='1/-1';e.textContent=t;grid.append(e);};const action=(label,fn)=>grid.append(control(label,fn));action('Refresh war board',()=>send({type:'warBoard'}));action('Back to guild',()=>{tab='Guilds';send({type:'guildInfo'});renderPanel();});action('Territory atlas',()=>worldMap.open());action('Attack battlefield rival',()=>{const me=avatars.get(id)?.target;if(!me)return;const q=[...avatars.values()].map(a=>a.target).filter(q=>q&&q.id!==id&&q.clan&&q.clan!==self.clan&&Math.hypot(q.x-75,q.z-75)<=8).sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0];if(q)send({type:'pvp',id:q.id});});if(c?.hold){action(self.zone?.startsWith('guildhall:')?'Exit guild hall':'Enter guild hall',()=>send({type:self.zone?.startsWith('guildhall:')?'hallExit':'hallEnter'}));line('Territory stock: '+Object.entries(c.hold.resources??{}).map(([k,n])=>k+' '+n).join(' • '));if(c.role==='Leader'){action('Collect territory materials',()=>send({type:'holdResources'}));for(const theme of ['classic','royal','forest'])action('Hall theme: '+theme,()=>send({type:'hallDecor',theme}));}}const battle=document.createElement('div');battle.id='battlefieldStatus';battle.style.gridColumn='1/-1';grid.append(battle);action('Navigate to battlefield',()=>{if((self.zone||'surface')==='surface')send({type:'move',x:75,z:75});});line('Season '+(warBoard.season??'Loading')+' • Ends '+(warBoard.ends?new Date(warBoard.ends).toISOString().slice(0,10)+' UTC':'—'));const status=document.createElement('div');status.id='siegeStatus';status.style.gridColumn='1/-1';status.textContent='Waiting for live siege status';grid.append(status);if(c?.hold){action('Strike castle',()=>send({type:'siegeStrike'}));action('Repair castle (100 coins)',()=>send({type:'siegeRepair'}));for(const [kind,spec] of Object.entries(siegeEquipment)){line(kind+' • '+(c.engines?.[kind]??0)+' available');if(c.role!=='Member')action('Craft '+kind+' ('+spec.cost+')',()=>send({type:'siegeCraft',kind}));action('Deploy '+kind,()=>send({type:'siegeStrike',kind}));}if(c.role==='Leader')for(const site of warBoard.sites)if(site.owner&&site.owner!==c.name)action('Declare war: '+site.owner,()=>{if(confirm('Declare siege for 2000 coins?'))send({type:'siegeDeclare',name:site.owner});});}line('Personal defenses: '+(self.warRewards?.defenses??0)+' • HP repaired: '+(self.warRewards?.repaired??0)+' • Tokens: '+(self.warRewards?.tokens??0));line('Season rankings');for(const [i,r] of warBoard.rows.entries())line((i+1)+'. '+r.name+' • '+r.division+' • '+r.points+' pts • '+r.wins+'W / '+r.losses+'L');line('Championship medals: '+(self.championship?.medals??0)+' • '+(self.championship?.title||'No title'));for(const [name,cost] of Object.entries(championshipGear)){const b=control(name+' • '+cost+' medals',()=>send({type:'championRedeem',item:name}));b.disabled=(self.championship?.medals??0)<cost;grid.append(b);}line('Redeem at Grand Exchange');if(c?.hold&&c.role==='Leader')for(const skin of ['classic','royal','obsidian'])action('Stronghold skin: '+skin,()=>send({type:'holdSkin',skin}));line('Guild trophies');for(const t of warBoard.trophies??[])line(t.season+' • Rank '+t.rank+' • '+t.points+' points');line('Archived seasons');for(const a of warBoard.archives??[]){const details=document.createElement('details');details.style.gridColumn='1/-1';const summary=document.createElement('summary');summary.textContent=a.season+' standings';details.append(summary);for(const [i,r] of a.rows.entries()){const e=document.createElement('div');e.textContent=(i+1)+'. '+r.name+' • '+r.points+' points • '+r.division;details.append(e);}grid.append(details);}line('War history');for(const w of warBoard.history){line(new Date(w.ended).toISOString().slice(0,10)+' • '+w.attacker+' vs '+w.defender+' • Winner: '+w.winner);for(const [name,amount] of w.attack??[])line(name+' • '+amount+' damage');for(const [name,amount] of w.defense??[])line(name+' • '+amount+' repaired');}}function renderGuilds(grid){const c=self.guild;const line=t=>{const e=document.createElement('div');e.style.gridColumn='1/-1';e.textContent=t;grid.append(e);};const action=(label,fn)=>grid.append(control(label,fn));const ask=(label,type,extra={})=>{const name=prompt(label);if(name)send({type,name,...extra});};if(!c){action('Create guild',()=>ask('Guild name','guildCreate'));for(const name of guildInfo.invites)action('Join '+name,()=>send({type:'guildJoin',name}));}else{line(c.name+' • '+c.role+' • Level '+c.level+' • '+c.xp+' XP');line('Treasury: '+c.bank+' coins • Raid mission '+c.mission+'/10');line('Allies: '+(c.allies??[]).join(', '));line('Guild dungeon quest: '+(c.dungeonQuest??0)+'/10');if(c.role==='Leader'){action('Claim dungeon quest',()=>send({type:'guildDungeonQuest'}));for(const name of c.allianceInvites??[])action('Accept alliance: '+name,()=>send({type:'guildDiplomacy',action:'accept',name}));for(const name of c.allies??[])action('End alliance: '+name,()=>send({type:'guildDiplomacy',action:'remove',name}));action('Invite alliance',()=>ask('Guild name','guildDiplomacy',{action:'invite'}));}for(const [key,spec] of Object.entries(guildResearch)){line(key+' • '+(c.research?.[key]?'Unlocked':spec.cost+' coins'));if(c.role==='Leader'&&!c.research?.[key])action('Research '+key,()=>send({type:'guildResearch',key}));}if(c.hold&&c.role==='Leader'){action('Upgrade territory production ('+((c.hold.production??0)+1)*3000+')',()=>send({type:'territoryUpgrade'}));if(self.zone?.startsWith('guildhall:'))for(const kind of ['chest','statue','bench'])action('Place/remove '+kind,()=>{const me=avatars.get(id)?.target;if(me)send({type:'hallFurniture',kind,x:Math.round(me.x),z:Math.round(me.z)});});}if(c.hold){line('Stronghold level '+c.hold.level+' • '+(c.hold.level*100)+' coins/hour');line('Archer defense tier '+(c.hold.defense??0)+'/3');if(c.role==='Leader'&&(c.hold.defense??0)<3)action('Upgrade defense: '+((c.hold.defense??0)+1)*3000+' coins',()=>send({type:'holdDefense'}));if(c.role==='Leader'){if(c.hold.level<5)action('Upgrade: '+c.hold.level*5000+' coins',()=>send({type:'holdUpgrade'}));action('Collect production',()=>send({type:'holdCollect'}));for(const [color,name] of ['Crimson','Azure','Forest','Gold'].entries())action(name+' banner',()=>send({type:'holdBanner',color}));}}else if(c.role==='Leader'){for(const site of guildInfo.sites??[])if(!site.owner)action('Claim site '+(site.id+1)+' (5000 coins)',()=>send({type:'holdClaim',site:site.id}));}for(const [name,role] of Object.entries(c.members))line(name+' — '+role);if(c.role!=='Member')action('Invite player',()=>ask('Character name','guildInvite'));if(c.role==='Leader'){for(const role of ['Officer','Member','Leader','Remove'])action(role==='Leader'?'Transfer leadership':role==='Remove'?'Remove member':'Set '+role,()=>ask('Character name','guildRole',{role}));}for(const withdraw of [false,true])if(!withdraw||c.role==='Leader')action(withdraw?'Withdraw coins':'Deposit coins',()=>{const raw=prompt('Coins (at bank)');if(raw)send({type:'guildBank',qty:Number(raw),withdraw});});action('Leave guild',()=>{if(confirm('Leave your guild?'))send({type:'guildLeave'});});}action('Seasonal war board',()=>{tab='War board';send({type:'warBoard'});renderPanel();});action('Refresh guilds',()=>send({type:'guildInfo'}));if(c?.hold){const status=document.createElement('div');status.id='siegeStatus';status.style.gridColumn='1/-1';status.textContent='Siege status';grid.append(status);action('Strike enemy castle',()=>send({type:'siegeStrike'}));for(const [kind,spec] of Object.entries(siegeEquipment)){line(kind+' • '+(c.engines?.[kind]??0)+' available • '+spec.damage+' damage • '+spec.range+' tiles');if(c.role!=='Member')action('Craft '+kind+' ('+spec.cost+' coins)',()=>send({type:'siegeCraft',kind}));action('Deploy '+kind,()=>send({type:'siegeStrike',kind}));}action('Repair castle (100 coins)',()=>send({type:'siegeRepair'}));if(c.role==='Leader')for(const site of guildInfo.sites??[])if(site.owner&&site.owner!==c.name)action('Declare war: '+site.owner,()=>{if(confirm('Declare siege for 2000 coins?'))send({type:'siegeDeclare',name:site.owner});});}if(c?.lastSiege?.length){line('Last siege contributions');for(const [name,damage] of c.lastSiege)line(name+' — '+damage+' damage');}const rewards=self.warRewards??{tokens:0,wins:0,damage:0};line('War rewards • '+rewards.tokens+' tokens • '+rewards.wins+' victories');line('War title: '+(warTitle(rewards.wins)||'None')+' • Redeem at Grand Exchange');for(const [name,cost] of Object.entries(warRewards)){const b=control('',()=>send({type:'warRedeem',item:name}));b.className='skill-tile';const art=document.createElement('span');art.innerHTML=itemArt(name);art.style.width='40px';const label=document.createElement('small');label.textContent=name+' • '+cost+' tokens';b.append(art,label);b.disabled=rewards.tokens<cost;grid.append(b);}action('Open territory atlas',()=>worldMap.open());line('Territory sites');for(const site of guildInfo.sites??[])line('Site '+(site.id+1)+' ('+site.x+', '+site.z+'): '+(site.owner??'Unclaimed'));line('Guild rankings');for(const [i,r] of guildInfo.rows.entries())line((i+1)+'. '+r.name+' • '+r.xp+' XP • '+(r.wins??0)+' siege wins • '+r.members+' members');}
let inventoryLayout=[],inventoryOwner=null,inventorySelected=-1;
function renderInventoryGrid(grid){
 const owner=id;if(inventoryOwner!==owner){inventoryLayout=[];inventorySelected=-1;inventoryOwner=owner;}
 const entries=Object.entries(self.inv??{}).filter(([k,v])=>Number.isSafeInteger(v)&&v>0).flatMap(([k,v])=>stackableItem(k)?[{key:k+'|0',name:k,qty:v}]:Array.from({length:Math.min(v,28)},(_,i)=>({key:k+'|'+i,name:k,qty:1})));
 const remaining=new Map(entries.map(e=>[e.key,e]));inventoryLayout=Array.from({length:Math.max(28,entries.length)},(_,i)=>{const e=remaining.get(inventoryLayout[i]);if(e)remaining.delete(e.key);return e?.key??null;});
 for(const key of remaining.keys()){const i=inventoryLayout.indexOf(null);if(i>=0)inventoryLayout[i]=key;else inventoryLayout.push(key);}
 const byKey=new Map(entries.map(e=>[e.key,e]));
 grid.style.gridTemplateColumns='repeat(4,minmax(0,1fr))';grid.style.gap='5px';
 const status=document.createElement('small');status.style.gridColumn='1/-1';status.textContent=inventorySlots(self.inv)+' / 28 slots • Tap item for actions';grid.append(status);
 function move(from,to){if(from===to||!inventoryLayout[from])return;[inventoryLayout[from],inventoryLayout[to]]=[inventoryLayout[to],inventoryLayout[from]];inventorySelected=-1;renderPanel();}
 inventoryLayout.forEach((key,i)=>{const e=byKey.get(key),b=createInventorySlot({item:e?{name:e.name,quantity:e.qty}:null,selected:inventorySelected===i,index:i});
 b.ondragover=ev=>ev.preventDefault();b.ondrop=ev=>{ev.preventDefault();const raw=ev.dataTransfer.getData('application/x-eldervale-slot');if(/^\d+$/.test(raw)&&Number(raw)<inventoryLayout.length)move(Number(raw),i);};
 if(e){const k=e.name;b.setAttribute('aria-expanded','false');b.setAttribute('aria-controls','actions');b.title=itemDetails(k);b.dataset.rarity=rarityOf(k);b.draggable=true;b.ondragstart=ev=>ev.dataTransfer.setData('application/x-eldervale-slot',String(i));
 const actions=ev=>{ev.preventDefault();const options=[];if(k==='Rune pouch'||k==='Divine rune pouch')options.push({label:'Open rune pouch',run:()=>{tab='Rune pouch';renderPanel();}});if(equipment[k])options.push({label:'Equip',run:()=>send({type:'equip',item:k})});if(k.startsWith('Cooked ')||k==='Smoked fish')options.push({label:'Eat',run:()=>send({type:'eat',item:k})});if(k==='Bones')options.push({label:'Bury',run:()=>send({type:'bury',item:k})});options.push({label:'Move item',run:()=>{inventorySelected=i;renderPanel();}},{label:'View details',run:()=>showItemDetails(k,e.qty)},{label:'Drop item',danger:true,run:()=>{const qty=Number(prompt('Quantity to drop','1'));if(Number.isSafeInteger(qty)&&qty>0&&qty<=(self.inv[k]??0)&&confirm('Drop '+qty+' × '+k+'?'))send({type:'dropItem',item:k,qty});}});showActions(ev,k,options);};b.oncontextmenu=actions;b.onclick=ev=>{if(inventorySelected>=0){move(inventorySelected,i);return;}actions(ev);};
 }else b.onclick=()=>{if(inventorySelected>=0)move(inventorySelected,i);};grid.append(b);});
}
function renderInterfaceBreadcrumb(panel,label){
 const parents={'Minigames':'','Boss log':'Equipment','Raid rewards':'Equipment','Achievements':'Equipment','Rune pouch':'Inventory','Skilling':'Skills','Recurring quests':'Quest','Weapons':'Equipment'};
 const names={'Skills':'Stats','Spellbook':'Magic','Market':'Grand Exchange'};
 const nav=document.createElement('nav');nav.className='interface-breadcrumb';nav.setAttribute('aria-label','Breadcrumb');
 const add=(name,target)=>{const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>{tab=target;renderPanel()};nav.append(b)};
 const sep=()=>{const s=document.createElement('span');s.className='breadcrumb-separator';s.textContent='›';s.setAttribute('aria-hidden','true');nav.append(s)};
 if(tab!=='Inventory'){add('Home','Inventory');sep()}
 if(parents[tab]){add(names[parents[tab]]??parents[tab],parents[tab]);sep()}
 const current=document.createElement('span');current.className='breadcrumb-current';current.setAttribute('aria-current','page');current.textContent=tab==='Inventory'?'Home / Inventory':label;nav.append(current);panel.append(nav);
}
function renderWeaponsPanel(grid){
 const name=self.equip?.Weapon;const info=document.createElement('div');info.className='equip-stats';info.textContent=name?itemDetails(name):'No weapon equipped';grid.append(info);
 if(name){grid.append(control('Unequip '+name,()=>send({type:'unequip',item:'Weapon'})),control('Enhance weapon +'+(self.enhancement?.[name]??0),()=>send({type:'enhance'})),control('Flame enchantment — 5,000 coins',()=>send({type:'enchant'})))}
 grid.append(control('Open inventory',()=>{tab='Inventory';renderPanel()}));
}
function renderPanel(){closeActions();let p=$('panel');let scroll=p.scrollTop;p.replaceChildren();p.dataset.tab=tab;document.querySelectorAll('#tabs button[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-pressed',String(b.dataset.tab===tab));});document.querySelectorAll('[data-nav-target]').forEach(b=>{const active=b.dataset.navTarget===tab;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});let title=document.createElement('b');title.textContent=tab==='Market'?'Grand Exchange':tab==='Skills'?'Stats':tab==='Spellbook'?'Magic':tab;p.setAttribute('aria-label',title.textContent+' panel');renderInterfaceBreadcrumb(p,title.textContent);p.append(title);let grid=document.createElement('div');grid.className='slots';p.append(grid);function cell(t,fn,item){let b=document.createElement('button');b.className='slot';b.textContent=t;if(tab==='Inventory'&&t){b.title=itemDetails(item)+' ×'+(t.match(/×(.*)$/)?.[1]||'');b.dataset.rarity=rarityOf(item);b.textContent="";let art=document.createElement("span");art.className="itemart";art.innerHTML=itemArt(item);b.append(art);let count=document.createElement('small');count.textContent=t.match(/×(.*)$/)?.[1]||'';b.append(count);}if(tab==='Shop'&&item)b.prepend(graphic(itemArt(item)));if(tab==='Inventory'&&item)b.oncontextmenu=e=>{e.preventDefault();showActions(e,item,[{label:'Use / equip',run:fn},{label:'Drop item',run:()=>{const qty=Number(prompt('Quantity to drop','1'));if(Number.isSafeInteger(qty)&&qty>0&&confirm('Drop '+qty+' × '+item+'?'))send({type:'dropItem',item,qty});}}]);};if(tab==='Inventory'&&item)b.onclick=e=>b.oncontextmenu(e);else if(fn)b.onclick=fn;else if(!t){b.disabled=true;b.setAttribute('aria-label','Empty inventory slot')}grid.append(b)}if(tab==='Rune pouch'){renderRunePouch(grid)}else if(tab==='Inventory'){renderInventoryGrid(grid)}else if(tab==='Skills'){renderSkills(grid);cell('Skilling guide & recipes',()=>{tab='Skilling';renderPanel();});}else if(tab==='Skilling'){for(const [name,r] of Object.entries(productionRecipes))cell(name+' · '+r[0]+' '+r[1],()=>send({type:'produce',item:name}));for(const [name,c] of Object.entries(crops))cell('Plant '+name+' · Lv '+c[0],()=>send({type:'plant',item:name}));cell(self.crop?'Harvest '+self.crop.seed:'Harvest crop',()=>send({type:'harvest'}));for(const [name,r] of Object.entries(fishingRequirements))cell(name+' · '+r.slice(0,2).filter(Boolean).join(' + '));for(const [name,t] of Object.entries(ores))cell(name+' · Mining '+t[0]+' · '+t[1]+' XP');for(const [name,t] of Object.entries(fishSpecies))cell('Cook '+name+' · Lv '+t[2],()=>send({type:'processSkill',action:'cook',item:name}));for(const [name,t] of Object.entries(bars))cell('Smelt '+name+' · Lv '+t[0]+' · '+Object.entries(t[2]).map(([k,v])=>v+' '+k).join(', '),()=>send({type:'processSkill',action:'smelt',item:name}));for(const [name,t] of Object.entries(smithRecipes))cell('Smith '+name+' · Lv '+t[0]+' · '+t[1]+' '+t[2],()=>send({type:'processSkill',action:'smith',item:name}));}else if(tab==='Quest'){renderQuestJournal(grid)}else if(tab==='Bank'){renderBank(grid)}else if(tab==='Shop'){renderShop(grid,cell)}
else if(tab==='Spellbook'){renderSpellbook(grid)}
else if(tab==='Runecrafting'){renderRunecrafting(grid)}
else if(tab==='Sailing'){renderSailing(grid)}
else if(tab==='Fishing'){renderFishingMethods(grid)}
else if(tab==='Boss log'){renderBossLog(grid)}else if(tab==='Raid rewards'){renderRaidRewards(grid)}else if(tab==='Achievements'){renderAchievements(grid)}else if(tab==='Raid leaderboard'){for(const [i,r] of (self.raidRows??[]).entries()){const line=document.createElement('div');line.style.gridColumn='1/-1';line.textContent=(i+1)+'. '+r.name+' • '+r.wins+' wins • '+r.damage+' damage';grid.append(line);}grid.append(control('Refresh',()=>send({type:'raidLeaderboard'})));}else if(tab==='Weapons'){renderWeaponsPanel(grid)}else if(tab==='Equipment'){renderEquipment(grid)}else if(tab==='Tutorial'){for(const [skill,task] of tutorialLessons)cell((self.tutorial?.done?.includes(skill)?'✓ ':'')+task);for(const item of ['Bronze sword','Bronze dagger','Bronze mace'])cell('Choose '+item,()=>send({type:'tutorialStarter',item}));cell('Leave island',()=>send({type:'tutorialFinish'}));}else if(tab==='Prayer'){cell('Prayer points: '+Math.ceil(self.prayerPoints??10));for(const [name,q] of Object.entries(prayers)){const active=!!self.activePrayers?.includes(name);const b=control((active?'✓ ':'')+name+' · Lv '+q.level,()=>send({type:'prayer',name}));b.className='slot';b.setAttribute('aria-pressed',String(active));b.disabled=level(self.xp.Prayer??0)<q.level;b.prepend(graphic(abilityArt('prayer',name)));grid.append(b);}cell('Restore at rune altar',()=>send({type:'prayerRestore'}));}else if(tab==='Account'){cell('Character appearance',openAppearance);cell('Inventory',()=>{tab='Inventory';renderPanel()});cell('Skills',()=>{tab='Skills';renderPanel()});cell('Social',()=>{tab='Social';renderPanel()});cell('Settings',()=>{tab='Settings';renderPanel()});}else if(tab==='Minigames'){for(const [label,target] of [['Dungeons','Dungeons'],['Boss log','Boss log'],['Raid rewards','Raid rewards'],['Raid leaderboard','Raid leaderboard'],['War board','War board']])cell(label,()=>{tab=target;renderPanel()});}else if(tab==='Settings'){cell('Tutorial',()=>{tab='Tutorial';renderPanel();});cell('Character appearance',openAppearance);cell('Toggle sound',toggleSound);cell('Rotate left',()=>angle-=.35);cell('Rotate right',()=>angle+=.35);cell('Zoom in',()=>zoom=Math.max(3.2,zoom-1));cell('Zoom out',()=>zoom=Math.min(28,zoom+1));cell('Preview Gielinor world',toggleWorldPreview);for(const quality of ['Low','Medium','High','Ultra'])cell('Graphics: '+quality,()=>{qualitySelect.value=quality;setGraphicsQuality(quality);});}else if(tab==='Combat'){
  const profile=combatWeapons[self.equip?.Weapon];
  if(profile)cell(profile.style+' · '+profile.range+' units');
  else for(const style of ['Attack','Strength','Defence'])cell((self.style===style?'✓ ':'')+style,()=>send({type:'style',style}));
  cell('Spellbook',()=>{tab='Spellbook';renderPanel();});
  cell('Prayer '+(self.prayer?'ON':'OFF'),()=>send({type:'prayer'}));
  cell('PvP nearby',()=>{
    const me=avatars.get(id)?.target;
    if(!isWilderness(me)){log('Enter the wilderness to attack another player.');return;}
    const opponent=[...avatars.values()].map(a=>a.target)
      .filter(q=>q&&q.id!==id&&isWilderness(q)&&
        Math.hypot(q.x-me.x,q.z-me.z)<=(profile?.range??meleeRange))
      .sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0];
    if(opponent)send({type:'pvp',id:opponent.id});
    else log('No player is in range. Tap a player to choose a target.');
  });
}else if(tab==='Market'){renderExchange(grid)}else if(tab==='Atlas'){renderAtlas(grid)}else if(tab==='Buildings'){renderBuildings(grid)}else if(tab==='War board'){renderWarBoard(grid)}else if(tab==='Guilds'){renderGuilds(grid)}else if(tab==='Dungeons'){cell('Dungeon victories: '+(self.dungeonWins??0)+' • '+dungeonTitle(self.dungeonWins??0));if(self.dungeon){cell(self.dungeon.tier+' • Stage '+self.dungeon.stage+'/3');cell('Enemy HP: '+self.dungeon.health+'/'+self.dungeon.max);for(const e of self.dungeon.enemies??[])if(e.hp>0)cell('Attack enemy '+(e.id+1)+' • '+e.hp+' HP',()=>send({type:'dungeonAttack',enemy:e.id}));cell('Leave dungeon',()=>send({type:'dungeonExit'}));}else if(self.dungeonQueued)cell('Cancel matchmaking',()=>send({type:'dungeonCancel'}));else for(const [tier,spec] of Object.entries(dungeonTiers))cell(tier+' • '+Math.round(spec.loot*100)+'% rare loot',()=>send({type:'dungeonQueue',tier}));for(const name of dungeonGear)cell(name+' • '+(self.dungeonLog?.[name]??0)+' found');cell('Dungeon rankings',()=>send({type:'dungeonRankings'}));for(const r of dungeonRankings)cell(r.name+' • '+r.wins+' clears');for(const n of [1,10,50])cell((self.dungeonWins??0)>=n?'Achievement unlocked: '+n+' clears':'Achievement: '+n+' clears');}else if(tab==='Housing'){if(!self.home)cell('Buy home — 2,000 coins',()=>send({type:'homeBuy'}));else{cell('Home level '+self.home.level);if(self.zone?.startsWith('home:')){cell('Exit home',()=>send({type:'homeExit'}));cell('Upgrade home',()=>send({type:'homeUpgrade'}));for(const theme of ['oak','stone','royal'])cell(theme+' theme',()=>send({type:'homeTheme',theme}));for(const kind of ['bench','chest','statue','crystal'])cell('Place/remove '+kind,()=>{const me=avatars.get(id)?.target;if(me)send({type:'homeFurniture',kind,x:Math.round(me.x),z:Math.round(me.z)});});}else cell('Enter home at Construction station',()=>send({type:'homeEnter'}));}}else if(tab==='Recurring quests'){for(const key of ['daily','weekly']){const r=self.recurring?.[key];if(r)cell(key+' clears '+r.progress+'/'+r.goal+(r.claimed?' • Claimed':''),()=>send({type:'recurringClaim',period:key}));}}else if(tab==='Social'){cell('Trade history',()=>send({type:'tradeHistory'}));cell('Guild chat',()=>socialDialog('Guild chat',d=>{const input=document.createElement('textarea');input.maxLength=160;d.append(input,control('Send',()=>{send({type:'guildChat',text:input.value});d.close();}));}));cell('Duel ring',()=>send({type:'move',x:22,z:22}));cell('Forfeit duel',()=>send({type:'duelForfeit'}));for(const member of partyView.members){const q=avatars.get(member.id)?.target;cell('Party: '+member.name+' • HP '+(q?.hp??'?')+'/'+(q?.maxHp??'?'));}if(partyView.members.length){cell('Party chat',()=>socialDialog('Party chat',d=>{const input=document.createElement('textarea');input.maxLength=160;d.append(input,control('Send',()=>{send({type:'partyChat',text:input.value});d.close();}));}));for(const tier of ['Normal','Heroic','Legendary'])cell('Queue party: '+tier,()=>send({type:'partyDungeon',tier}));}if(partyView.members.length)cell('Leave party',()=>send({type:'partyLeave'}));cell('Toggle sound',toggleSound);cell('Housing',()=>{tab='Housing';renderPanel();});cell('Daily & weekly quests',()=>{tab='Recurring quests';renderPanel();});cell('World boss: Obsidian Titan',()=>{if((self.zone||'surface')==='surface')send({type:'move',x:65,z:45});});cell('Dungeons',()=>{tab='Dungeons';renderPanel();});cell('Guilds: '+(self.clan||'None'),()=>{tab='Guilds';send({type:'guildInfo'});renderPanel()});cell('Add friend',()=>{let name=prompt('Character name');if(name)send({type:'friend',name})});for(let f of self.friends||[]){const q=[...avatars.values()].map(a=>a.target).find(q=>q?.name?.toLowerCase()===f.toLowerCase());cell(f+(q?' • Online':' • Offline'),q?()=>messagePlayer(q):undefined);}cell('Trade nearby',openDirectTrade);cell('Rankings',()=>send({type:'leaderboard'}));for(let r of self.rows||[])cell(r.name+' '+r.xp)}p.scrollTop=scroll;}const interfaceTabs=Object.freeze([{id:'stats',label:'Stats',panel:'Skills'},{id:'inventory',label:'Inventory',panel:'Inventory'},{id:'equipment',label:'Equipment',panel:'Equipment'},{id:'prayer',label:'Prayer',panel:'Prayer'},{id:'magic',label:'Magic',panel:'Spellbook'}]);
function setInterfaceTab(value){const target=interfaceTabs.find(t=>t.id===value)?.panel??value;if(!document.querySelectorAll('button[data-tab]').length||!Array.from(document.querySelectorAll('button[data-tab]')).some(b=>b.dataset.tab===target))return;tab=target;renderPanel();if(tab==='Market')send({type:'market'});}
document.querySelectorAll('button[data-tab]').forEach(b=>b.onclick=()=>setInterfaceTab(b.dataset.tab));
$('tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)||!e.target.matches('button[data-tab]'))return;const buttons=Array.from($('tabs').querySelectorAll('button[data-tab]:not(:disabled)'));const i=buttons.indexOf(e.target);if(i<0)return;e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;buttons[next].focus();});
window.EldervaleInterface=Object.freeze({tabs:interfaceTabs,get value(){return interfaceTabs.find(t=>t.panel===tab)?.id??tab;},setTab:setInterfaceTab});let retry=0,joined=false,reconnectTimer;
function updateVitals(player){
 window.dispatchEvent(new CustomEvent('eldervale:vitals',{detail:{hp:self.hp??20,maxHp:player.maxHp??20,prayer:Math.ceil(player.prayerPoints??10),maxPrayer:player.maxPrayer??Math.max(10,Math.ceil(player.prayerPoints??10)),energy:Math.floor(player.energy??100)}}));
  $('health').textContent='♥ '+self.hp;
  $('prayerPoints').textContent='✦ '+Math.ceil(player.prayerPoints??10);
  $('energy').textContent='⚡ '+Math.floor(player.energy??100);
}
let seenSkillSnapshot=false;
let xpTimeout,levelTimeout;

function updateSkillFeedback(previous,current){
  const hadSnapshot=seenSkillSnapshot;
  seenSkillSnapshot=true;
  if(!hadSnapshot)return;
  const increases=Object.entries(current).filter(([name,amount])=>amount>(previous[name]??0));
  if(!increases.length)return;
  window.dispatchEvent(new CustomEvent('eldervale:xp',{detail:increases.map(([name,amount])=>({name,amount:amount-(previous[name]??0),key:performance.now()}))}));
  const recovery=$('xpDrop');
  recovery.textContent=increases.map(([name,amount])=>'+'+(amount-(previous[name]??0)).toLocaleString()+' '+name+' XP').join(' · ');
  recovery.hidden=false;
  clearTimeout(xpTimeout);
  xpTimeout=setTimeout(()=>{recovery.hidden=true;},1800);

  const levels=increases.filter(([name,amount])=>level(amount)>level(previous[name]??0));
  if(!levels.length)return;
  const milestone=$('levelNotice');
  milestone.textContent='Level up · '+levels.map(([name,amount])=>name+' '+level(amount)).join(' · ');
  milestone.hidden=false;const hero=avatars.get(id);if(hero)spawnImmersionBurst(hero.g.position,0xffd36a, true);
  clearTimeout(levelTimeout);
  levelTimeout=setTimeout(()=>{milestone.hidden=true;},4200);
}

const immersionBursts=[];const burstGeometry=new T.SphereGeometry(.045,5,4);function spawnImmersionBurst(position,color,levelUp=false){if(immersionBursts.length>=16)return;const group=new T.Group();group.position.copy(position);const material=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false});const count=levelUp?24:10;for(let i=0;i<count;i++){const particle=new T.Mesh(burstGeometry,material);group.add(particle);}scene.add(group);immersionBursts.push({group,material,start:performance.now(),zone:self.zone||'surface',duration:levelUp?1500:450,levelUp});}function tickImmersionBursts(t){for(let i=immersionBursts.length-1;i>=0;i--){const f=immersionBursts[i],p=(t-f.start)/f.duration;if(p>=1||f.zone!==(self.zone||'surface')){f.group.removeFromParent();f.material.dispose();immersionBursts.splice(i,1);continue;}f.material.opacity=1-p;f.group.children.forEach((o,j)=>{const a=j*2.399+p*2,r=(.25+p*(f.levelUp?1.1:.6));o.position.set(Math.cos(a)*r,(f.levelUp?.2:1.1)+p*(f.levelUp?2.5:.5)+Math.sin(j)*.2,Math.sin(a)*r);});}}
const meleeArcs=[];const meleeArcGeometry=new T.RingGeometry(.48,1.12,32,1,0,Math.PI*.85);
function spawnMeleeArc(actor,target){if(meleeArcs.length>=20)return;const material=new T.MeshBasicMaterial({color:0xffe1a0,transparent:true,opacity:.65,side:T.DoubleSide,depthWrite:false});const arc=new T.Mesh(meleeArcGeometry,material);actor.getWorldPosition(arc.position);arc.position.y+=1.05;arc.rotation.set(-Math.PI/2,0,-actor.rotation.y);scene.add(arc);meleeArcs.push({arc,material,start:performance.now(),zone:self.zone||'surface'});}
function tickMeleeArcs(t){for(let i=meleeArcs.length-1;i>=0;i--){const f=meleeArcs[i],p=(t-f.start)/320;if(p>=1||f.zone!==(self.zone||'surface')){f.arc.removeFromParent();f.material.dispose();meleeArcs.splice(i,1);continue;}f.material.opacity=.65*(1-p);f.arc.rotateZ(.06);f.arc.scale.setScalar(.75+p*.5);}}
const trackedTrails=[];
function trackWeapon(a){const entry=Object.entries(a.weaponParts??{}).find(([kind,o])=>o.visible&&['sword','axe','mace'].includes(kind));const weapon=entry?.[1];const tip=entry?.[0]==='axe'?new T.Vector3(.14,-.43,0):entry?.[0]==='mace'?new T.Vector3(0,-.47,0):new T.Vector3(0,-.76,0);if(!weapon||trackedTrails.length>=16)return;const geometry=new T.BufferGeometry(),positions=new Float32Array(12*6);geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geometry.setDrawRange(0,0);const material=new T.LineBasicMaterial({color:0xffdf9b,transparent:true,opacity:.85,depthWrite:false});const line=new T.LineSegments(geometry,material);line.frustumCulled=false;scene.add(line);trackedTrails.push({weapon,tip,line,geometry,material,positions,samples:[],start:performance.now(),zone:self.zone||'surface'});}
function tickTrackedTrails(t){for(let i=trackedTrails.length-1;i>=0;i--){const f=trackedTrails[i],p=(t-f.start)/650;if(p>=1||f.zone!==(self.zone||'surface')||!f.weapon.visible){f.line.removeFromParent();f.geometry.dispose();f.material.dispose();trackedTrails.splice(i,1);continue;}f.weapon.updateWorldMatrix(true,false);const tip=f.weapon.localToWorld(f.tip.clone());f.samples.push(tip);if(f.samples.length>13)f.samples.shift();let n=0;for(let j=1;j<f.samples.length;j++){f.samples[j-1].toArray(f.positions,n);f.samples[j].toArray(f.positions,n+3);n+=6;}f.geometry.setDrawRange(0,n/3);f.geometry.attributes.position.needsUpdate=true;f.material.opacity=.85*(1-p);}}
function showHit(event){
  if(event.zone!==(self.zone||'surface'))return;if(event.id===id||event.from===id)playGameSound('hit');
  const attacker=avatars.get(event.from);
  const weapon=equipment[attacker?.target?.equip?.Weapon];
  if(attacker&&weapon&&['sword','greatsword','dagger'].includes(weapon.model??'sword')&&!['Ranged','Magic'].includes(event.style))startSword(attacker,performance.now());
  if(attacker){const kind=['Magic','Ranged'].includes(event.style)?event.style:weapon?.model??(weapon?'sword':'unarmed');if(kind!=='sword'&&kind!=='dagger')startAttack(attacker,kind,performance.now());}
  const group=avatars.get(event.id)?.g??targets.find(target=>target.userData.id===event.id);
  if(!group)return;
  if(attacker&&!['Magic','Ranged'].includes(event.style)){spawnMeleeArc(attacker.g,group);trackWeapon(attacker);}
  const monsterAttacker=targets.find(o=>o.userData.id===event.from);if(monsterAttacker){monsterAttacker.userData.attackPulse=performance.now()+420;spawnMeleeArc(monsterAttacker,group);}
  if(event.defeated)spawnImmersionBurst(group.getWorldPosition(new T.Vector3()),0xb4a38b,true);else if(!['Magic','Ranged'].includes(event.style))spawnImmersionBurst(group.getWorldPosition(new T.Vector3()),0xe7b46a);
  const now=performance.now();
  group.userData.tookHitUntil=now+1450;if(event.style==='Magic'||event.style==='Ranged')spawnImmersionBurst(group.position,event.style==='Magic'?0x83baff:0xe9c17c);
  const figure=avatars.get(event.id);
  if(figure){figure.recoilUntil=now+300;if(event.defeated)figure.defeatUntil=now+650;startSkillMotion(figure,'Hitpoints','flinch',now);}
  const position=new T.Vector3();
  group.getWorldPosition(position).y+=2.45;
  position.project(camera);
  if(Math.abs(position.x)>1.08||Math.abs(position.y)>1.08||Math.abs(position.z)>1)return;
  const chip=document.createElement('div');
  chip.className='damage '+(event.id===id?'damage-received':'damage-dealt');
  Object.assign(chip.style,{position:'absolute',width:'32px',height:'32px',display:'grid',placeItems:'center',background:event.damage>0?'radial-gradient(circle,#f42c19 0%,#b80000 48%,#570000 85%)':'radial-gradient(circle,#438dd1,#123c78)',clipPath:'polygon(50% 0%,58% 19%,73% 4%,76% 25%,96% 16%,88% 39%,100% 50%,83% 59%,97% 80%,74% 76%,73% 98%,54% 83%,40% 100%,33% 80%,12% 91%,19% 67%,0% 55%,17% 43%,4% 22%,27% 28%,30% 6%,43% 22%)',color:'#fff',font:'bold 15px Arial,sans-serif',textShadow:'1px 1px #000,-1px -1px #000,1px -1px #000,-1px 1px #000',border:'0',borderRadius:'0',padding:'0',transform:'translate(-50%,-50%)',animation:'none',pointerEvents:'none',zIndex:'15'});
  chip.textContent=String(event.damage);
  chip.setAttribute('aria-hidden','true');
  chip.style.left=(position.x+1)*50+'%';
  chip.style.top=(1-position.y)*50+'%';
  $('world').append(chip);
  setTimeout(()=>chip.remove(),800);
}

const walkGeometry=new T.RingGeometry(.2,.34,4);
walkGeometry.rotateX(-Math.PI/2);
walkGeometry.rotateY(Math.PI/4);
const walkMarker=new T.Mesh(walkGeometry,new T.MeshBasicMaterial({color:0xf6ce7b,transparent:true,opacity:.9,depthWrite:false}));
walkMarker.visible=false;
scene.add(walkMarker);
let walkUntil=0;

function markGround(point){
  walkMarker.position.set(point.x,.065,point.z);
  walkMarker.visible=true;
  walkUntil=performance.now()+680;
}

function signIn(){
  $('error').textContent='Signing in…';
  send({type:'join',name:$('name').value,password:$('password').value});
}
$('play').onclick=connect;
function connect(){
  clearTimeout(reconnectTimer);
  if(ws?.readyState===WebSocket.OPEN){
    if($('join').style.display!=='none')signIn();
    return;
  }
  if(ws?.readyState===WebSocket.CONNECTING)return;
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host);
  $('error').textContent='Connecting to world…';
  ws.onopen=signIn;
  ws.onerror=()=>{$('error').textContent='Cannot reach world server. Check deployment and retry.'};ws.onclose=()=>{clearTimeout(offerTimer);$('tradeSeller').close();$('tradeBuyer').close();log('Disconnected.');$('error').textContent=joined?'Connection lost. Reconnecting…':'Connection closed. Retry when server is ready.';$('join').style.display='grid';if(joined)reconnectTimer=setTimeout(connect,Math.min(15000,1000*2**Math.min(retry++,4)))};ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.type==='welcome'){joined=true;retry=0;$('error').textContent='';id=m.id;seenSkillSnapshot=false;$('join').style.display='none';if(!targets.length)m.nodes.forEach(node);log('Welcome to Eldervale.')}if(m.type==='skillMotion'){
  const figure=avatars.get(m.id);
  if(figure&&m.zone===(self.zone||'surface')){startSkillMotion(figure,m.skill,m.method,performance.now());figure.knightSkill=m.skill;figure.knightSkillUntil=performance.now()+1100;}
}if(m.type==='questReward')showQuestReward(m);if(m.type==='trade')reviewTrade(m);if(m.type==='projectile')startProjectile(m);if(m.type==='bossWarning')bossWarning(m);if(m.type==='error'){joined=false;$('error').textContent=m.text;}if(m.type==='market'){self.offers=m.offers;self.buyOrders=m.buyOrders;self.priceHistory=m.history;renderPanel()}if(m.type==='dungeonEnemies'){if(self.dungeon&&self.zone===m.zone){self.dungeon.enemies=m.enemies;self.dungeon.health=m.health;self.dungeon.max=m.max;syncDungeonActors(m.enemies);if(tab==='Dungeons')renderPanel();}}if(m.type==='dungeonRankings'){dungeonRankings=m.rows;if(tab==='Dungeons')renderPanel();}if(m.type==='warBoard'){warBoard=m;if(tab==='War board')renderPanel();}if(m.type==='guildInfo'){guildInfo=m;if(tab==='Guilds')renderPanel();}if(m.type==='raidLeaderboard'){self.raidRows=m.rows;if(tab==='Raid leaderboard')renderPanel();}if(m.type==='leaderboard'){self.rows=m.rows;renderPanel()}if(m.type==='self'){updateSkillFeedback(self.xp??{},m.xp??{});if(self.zone!==m.zone)walkUntil=0;self={...self,...m};renderPanel();updateVitals(self);showZone(self.zone);if(!self.look&&!self.wardrobePrompted){self.wardrobePrompted=true;openAppearance();}}if(m.type==='panel'){tab=m.panel;renderPanel()}if(m.type==='duelInvite')socialDialog('Duel challenge from '+m.from,d=>d.append(control('Accept',()=>{send({type:'duelAccept',accept:true});d.close();}),control('Decline',()=>{send({type:'duelAccept',accept:false});d.close();})));if(m.type==='multiReview')reviewMulti(m);if(m.type==='partyInvite')socialDialog('Party invitation from '+m.from,d=>d.append(control('Accept',()=>{send({type:'partyAccept',accept:true});d.close();}),control('Decline',()=>{send({type:'partyAccept',accept:false});d.close();})));if(m.type==='partyView'){partyView=m;if(tab==='Social')renderPanel();}if(m.type==='tradeHistory')socialDialog('Trade history',d=>{for(const r of m.rows){const p=document.createElement('p');p.textContent=new Date(r.at).toLocaleString()+' • '+r.with+' • Gave '+JSON.stringify(r.give)+' • Received '+JSON.stringify(r.get);d.append(p);}});if(m.type==='barterOffer'){const dialog=$('tradeBuyer');$('tradeTerms').textContent=m.from+' offers '+m.qty+' × '+m.item+' in exchange for '+m.wantQty+' × '+m.want+'.';dialog.dataset.offer=m.id;if(!dialog.open)dialog.showModal();clearTimeout(offerTimer);offerTimer=setTimeout(()=>{if(dialog.open)dialog.close();},30000);}if(m.type==='inspection'){const d=document.createElement('dialog');const title=document.createElement('h3');title.textContent=m.name;d.append(title);for(const [key,value] of [...Object.entries(m.equip??{}),...Object.entries(m.xp??{}).map(([k,v])=>[k,'Level '+level(v)])]){const row=document.createElement('p');row.textContent=key+': '+value;d.append(row);}d.append(control('Close',()=>d.close()));d.onclose=()=>d.remove();document.body.append(d);d.showModal();}if(m.type==='chat')log(m.name+': '+m.text,m.channel??'game');if(m.type==='questOffer'){socialDialog(m.giver,d=>{const line=document.createElement('p');line.textContent=m.title+' — '+m.intro+' '+m.objective;d.append(line,control('Accept quest',()=>{send({type:'questAccept',id:m.id});d.close();}),control('Not now',()=>d.close()));});}if(m.type==='citizenDialogue'){socialDialog(m.name,d=>{const line=document.createElement('p');let index=0;line.textContent=m.lines[0]??'Greetings, traveller.';d.append(line,control('Tell me more',()=>{index=(index+1)%Math.max(1,m.lines.length);line.textContent=m.lines[index]??'Safe travels.';}),control('Goodbye',()=>d.close()));});}if(m.type==='hit'){showHit(m);const attacker=avatars.get(m.from);if(attacker){attacker.knightAttackUntil=performance.now()+650;attacker.knightStyle=m.style;}}if(m.type==='towerShot'){const h=holdModels.get(m.site);if(h&&siegeShots.length<40){const mesh=new T.Mesh(new T.CylinderGeometry(.035,.035,.65,6),new T.MeshStandardMaterial({color:0xc3a06a}));const from=h.group.position.clone();from.y=4;const to=new T.Vector3(m.x,1,m.z);mesh.position.copy(from);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.clone().sub(from).normalize());surface.add(mesh);siegeShots.push({mesh,from,to,start:performance.now()});}}if(m.type==='prestigeVictory')spawnVictory(m);if(m.type==='siegeImpact')siegeImpact(m);if(m.type==='world'){syncDrops(m.drops);if(pendingTrade){const me=m.players.find(p=>p.id===id),q=m.players.find(p=>p.id===pendingTrade);if(!me||!q||me.zone!==q.zone){pendingTrade=null;}else if(Math.hypot(me.x-q.x,me.z-q.z)<2.5){const target=pendingTrade;pendingTrade=null;send({type:'stopFollow'});openMultiTrade(target);}}if(m.titan)self.titan=m.titan;if(m.battlefield){battlefieldView=m.battlefield;const b=m.battlefield;if(!battlefieldMarker){battlefieldMarker=new T.Mesh(new T.RingGeometry(7.7,8,48),new T.MeshBasicMaterial({color:0xe6c45b,side:T.DoubleSide,transparent:true,opacity:.65}));battlefieldMarker.rotation.x=-Math.PI/2;battlefieldMarker.position.set(b.x,.08,b.z);surface.add(battlefieldMarker);}battlefieldMarker.visible=!!b.end;const el=document.getElementById('battlefieldStatus');if(el)el.textContent=(b.end?'Battlefield ends in ':'Next battlefield in ')+Math.max(0,Math.ceil(((b.end||b.next)-Date.now())/1000))+'s • '+b.rows.map(r=>r.name+': '+r.score).join(' / ');}if(m.strongholds){syncStrongholds(m.strongholds);worldMap.updateTerritories(m.strongholds,m.sieges??[]);}if(m.sieges){liveSieges=m.sieges;const el=document.getElementById('siegeStatus');if(el){const w=liveSieges.find(w=>w.attacker===self.guild?.name||w.defender===self.guild?.name);el.textContent=w?w.attacker+' vs '+w.defender+' • '+w.hp+'/'+w.max+' HP • '+Math.max(0,Math.ceil((w.end-Date.now())/1000))+'s':'No active siege';}}if(m.event){let status=document.getElementById('worldEventStatus');if(!status){status=document.createElement('div');status.id='worldEventStatus';status.style.cssText='font-size:12px;color:#e8c88a;padding:4px 8px;background:#30271f;border:1px solid #8b7049;border-radius:4px;pointer-events:none';$('stats').insertAdjacentElement('afterend',status);}const seconds=m.event.remaining;const timer=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');status.textContent=m.event.active?m.event.site+' • Wave '+m.event.wave+'/3 • '+m.event.alive+'/5 • '+timer+(m.event.leaders?.length?' • '+m.event.leaders[0].name+': '+m.event.leaders[0].damage+' dmg':''):'Next raid: '+timer;}for(const n of m.citizens||[]){const figure=targetsById.get(n.id);if(figure?.userData.citizenTarget)figure.userData.citizenTarget.set(n.x,0,n.z);}for(const n of m.resources||[]){const g=targets.find(g=>g.userData.id===n.id);if(g){g.scale.setScalar(n.available?1:.35);}}for(let n of m.monsters||[]){let g=targets.find(g=>g.userData.id===n.id);if(g){g.userData.alive=n.hp>0;g.visible=n.hp>0&&(n.zone||'surface')===(self.zone||'surface');updateHealth(g,n.hp,n.max);if(g.userData.bossBody){g.userData.enraged=n.hp<n.max/2;const dx=n.x-g.position.x,dz=n.z-g.position.z;if(Math.hypot(dx,dz)>.02)g.rotation.y=Math.atan2(dx,dz);}g.position.x=n.x;g.position.z=n.z}}let seen=new Set();for(let p of m.players){seen.add(p.id);if(!avatars.has(p.id)){let a=avatar();a.g.position.set(p.x,0,p.z);avatars.set(p.id,a);/* Use the same customizable animated avatar as the wardrobe preview. */}const figure=avatars.get(p.id);
      figure.target=p;
      figure.g.userData.playerId=p.id;
      if(Number.isFinite(p.hp)&&p.maxHp>0)updateHealth(figure.g,p.hp,p.maxHp);}for(let [k,a] of avatars)if(!seen.has(k)){scene.remove(a.g,a.fishing.line,a.fishing.float);a.fishing.line.geometry.dispose();destroySkillMotion(a);if(a.nameSprite){a.nameSprite.material.map.dispose();a.nameSprite.material.dispose();}avatars.delete(k)}$('stats').textContent=m.players.length+' online';let me=m.players.find(p=>p.id===id);if(me){updateVitals(me);worldMap.update(me,self.zone);$('wildernessFlag').hidden=!isWilderness(me);}if(tab==='Sailing'&&nearestPort(me)?.id!==displayedPort)renderPanel();}}};$('chatForm').onsubmit=e=>{e.preventDefault();if(['private','trade','game'].includes(chatChannel)){log('Use player interactions for private messages and trades, or select Public to chat.',chatChannel);return;}send({type:chatChannel==='guild'?'guildChat':chatChannel==='party'?'partyChat':'chat',text:$('msg').value});$('msg').value=''};$('left').onclick=()=>angle-=.35;$('right').onclick=()=>angle+=.35;$('plus').onclick=()=>zoom=Math.max(3.2,zoom-2);$('minus').onclick=()=>zoom=Math.min(28,zoom+2);const ray=new T.Raycaster();let held=0;let fingers=new Map(),gesture=false,lastDist=0;renderer.domElement.addEventListener("pointermove",e=>{if(!fingers.has(e.pointerId))return;let old=fingers.get(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY,old[2],old[3]]);if(fingers.size===2){let [a,b]=[...fingers.values()];let d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(lastDist)zoom=Math.max(3.2,Math.min(28,zoom*lastDist/d));lastDist=d;gesture=true;}else if(gesture||Math.hypot(e.clientX-old[2],e.clientY-old[3])>12){gesture=true;angle-=(e.clientX-old[0])*.008;} });renderer.domElement.addEventListener("pointercancel",()=>{fingers.clear();gesture=false;lastDist=0;});renderer.domElement.addEventListener('pointerdown',e=>{if(!fingers.size)gesture=false;held=Date.now();fingers.set(e.pointerId,[e.clientX,e.clientY,e.clientX,e.clientY]);if(fingers.size>1)gesture=true;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());renderer.domElement.addEventListener('pointerup',event=>{
  fingers.delete(event.pointerId);
  lastDist=0;
  if(gesture||event.button===1)return;
  const contextClick=event.button===2||(event.pointerType==='touch'&&Date.now()-held>=450);
  const bounds=renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2(
    (event.clientX-bounds.left)/bounds.width*2-1,
    1-(event.clientY-bounds.top)/bounds.height*2
  ),camera);
  const figures=[...avatars.entries()].filter(([key,avatar])=>key!==id&&avatar.g.visible).map(([,avatar])=>avatar.g);
  const hit=ray.intersectObjects([...targets.filter(g=>g.visible),...figures,...dropModels.values()],true).find(intersection=>{
    for(let node=intersection.object;node;node=node.parent)if(!node.visible)return false;
    return true;
  });
  if(hit){
    let object=hit.object;if(object.userData.drop){const d=object.userData.drop;showActions(event,d.item+' × '+d.qty,[{label:'Pick up',run:()=>send({type:'pickupDrop',id:d.id})},{label:'Walk here',run:()=>send({type:'move',x:d.x,z:d.z})}]);return;}
    while(object.userData.id===undefined&&object.userData.playerId===undefined&&object.parent)object=object.parent;
    const other=avatars.get(object.userData.playerId)?.target;
    if(other){
      selectTarget(object);
      const me=avatars.get(id)?.target;
      const near=me&&Math.hypot(other.x-me.x,other.z-me.z)<3;
      showActions(event,other.name+' • Combat '+(other.combatLevel??'?'),[
        {label:'Trade with '+other.name,run:()=>openDirectTrade(other.id),disabled:!near},
        {label:'Multi-item trade',run:()=>{if(near)openMultiTrade(other.id);else{pendingTrade=other.id;send({type:'follow',id:other.id});log('Approaching player for trade.');}}},
        {label:'Invite to party',run:()=>send({type:'partyInvite',id:other.id})},{label:'Challenge to duel',run:()=>send({type:'duelInvite',id:other.id})},
        {label:'Barter items / coins',disabled:!near,run:()=>openBarter(other.id)},
        {label:'Follow player',run:()=>send({type:'follow',id:other.id})},
        {label:'Stop following',run:()=>send({type:'stopFollow'})},
        {label:'Private message',run:()=>messagePlayer(other)},
        {label:'Invite to guild',run:()=>send({type:'guildInvite',name:other.name})},
        {label:'Walk to player',run:()=>send({type:'move',x:other.x,z:other.z+1})},
        {label:'Add friend',run:()=>send({type:'friend',name:other.name})},
        {label:'Examine player',run:()=>send({type:'inspectPlayer',id:other.id})},
        {label:'Attack '+other.name,run:()=>send({type:'pvp',id:other.id})}
      ]);
      return;
    }
    if(object.userData.id!==undefined){
      selectTarget(object);const data=object.userData, type=data.type;
      const verbs={Combat:'Attack',Woodcutting:'Chop',Mining:'Mine',Fishing:'Fish',Shop:'Shop',Bank:'Open bank',Citizen:'Talk to',Waystone:'Travel',Smithing:'Smith',Cooking:'Cook',Runecrafting:'Craft runes',Construction:'Build',Market:'Open market'};
      const options=[{label:(verbs[type]??'Interact with')+' '+data.label,run:()=>send({type:'act',id:data.id})}];
      if(type==='Fishing')options.push({label:'Fishing methods',run:()=>{tab='Fishing';$('panel').hidden=false;renderPanel();}});
      options.push({label:'Walk here',run:()=>send({type:'move',x:object.position.x,z:object.position.z})},{label:'Examine',run:()=>log(data.label+' • '+type)});
      showActions(event,data.label,options);
      return;
    }
  }
  $('actions').hidden=true;pendingTrade=null;
  const groundHit=ray.intersectObject(interiors.get(self.zone)?.floor??ground)[0];
  if(groundHit){
    const walk=()=>{markGround(groundHit.point);send({type:'move',x:groundHit.point.x,z:groundHit.point.z});};
    if(contextClick)showActions(event,'Ground',[{label:'Walk here',run:walk}]);else walk();
  }
});

renderer.domElement.addEventListener('contextmenu',event=>event.preventDefault());
let selectedRing=null;function selectTarget(object){if(selectedRing){selectedRing.removeFromParent();selectedRing.geometry.dispose();selectedRing.material.dispose();}const ring=new T.Mesh(new T.RingGeometry(.55,.65,32),new T.MeshBasicMaterial({color:0xe9c46a,side:T.DoubleSide,transparent:true,opacity:.85}));ring.rotation.x=-Math.PI/2;ring.position.y=.06;object.add(ring);selectedRing=ring;setTimeout(()=>{if(selectedRing===ring){ring.removeFromParent();ring.geometry.dispose();ring.material.dispose();selectedRing=null;}},2500);}
let actionTrigger=null;
function closeActions(restore=false){const menu=$('actions');menu.hidden=true;if(actionTrigger){actionTrigger.setAttribute('aria-expanded','false');if(restore&&actionTrigger.isConnected)actionTrigger.focus();}actionTrigger=null;}
function showActions(event,name,options){
 const menu=$('actions');const trigger=event.currentTarget;
 if(!menu.hidden&&actionTrigger===trigger){closeActions(true);return;}
 closeActions();actionTrigger=trigger instanceof HTMLElement?trigger:null;
 if(actionTrigger){actionTrigger.setAttribute('aria-expanded','true');actionTrigger.setAttribute('aria-controls','actions');}
 menu.replaceChildren();menu.setAttribute('role','group');menu.setAttribute('aria-label',name+' actions');
 const title=document.createElement('strong');title.textContent='Choose Option';menu.append(title);const subject=document.createElement('div');subject.className='context-subject';const match=name.match(/^(.*?) • Combat (.*)$/);if(match){subject.append(document.createTextNode(match[1]+' '));const rank=document.createElement('span');rank.textContent='(level-'+match[2]+')';const own=avatars.get(id)?.target?.combatLevel;rank.className=Number.isFinite(own)?(Number(match[2])>own?'higher':Number(match[2])<own?'lower':'equal'):'equal';subject.append(rank);}else subject.textContent=name;menu.append(subject);
 if(match){const groups=[['Trade',/trade|barter/i],['Social',/party|guild|friend|message/i],['Movement',/follow|walk/i]];const remaining=[...options];options=groups.map(([label,re])=>({label:label+' ›',children:remaining.filter(o=>re.test(o.label))})).filter(o=>o.children.length).concat(remaining.filter(o=>!groups.some(([,re])=>re.test(o.label))));}
 for(const option of [...options,{label:'Cancel',run:()=>{}}]){
  const button=control(option.label,()=>{if(option.children){const anchor={currentTarget:actionTrigger,clientX:menu.getBoundingClientRect().left,clientY:menu.getBoundingClientRect().top,detail:1};closeActions();showActions(anchor,option.label.replace(' ›',''),option.children);return;}closeActions(true);option.run();});button.disabled=!!option.disabled;if(option.danger)button.classList.add('item-action-danger');menu.append(button);
 }
 menu.hidden=false;
 const rect=actionTrigger?.getBoundingClientRect();const x=event.detail===0&&rect?rect.left:event.clientX;const y=event.detail===0&&rect?rect.bottom:event.clientY;
 menu.style.left=Math.max(4,Math.min(x,innerWidth-menu.offsetWidth-4))+'px';
 menu.style.top=Math.max(4,Math.min(y,innerHeight-menu.offsetHeight-4))+'px';
 menu.querySelector('button:not(:disabled)')?.focus();
}
document.addEventListener('pointerdown',e=>{const menu=$('actions');if(!menu.contains(e.target)&&!actionTrigger?.contains(e.target))closeActions();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('actions').hidden){e.preventDefault();closeActions(true);}});
window.addEventListener('resize',()=>closeActions());
function showItemDetails(name,qty){const d=document.createElement('dialog');d.className='trade-dialog item-details-dialog';const title=document.createElement('h2');title.textContent=name;const details=document.createElement('p');details.textContent=itemDetails(name)+' • Quantity: '+qty;const close=control('Close',()=>d.close());d.append(title,details,close);d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);d.showModal();}
 
const capeTextures=new Map();
function capeTexture(name,color,trimmed){const key=name+'|'+trimmed;if(capeTextures.has(key))return capeTextures.get(key);const c=document.createElement('canvas');c.width=128;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#'+color.toString(16).padStart(6,'0');ctx.fillRect(0,0,128,256);ctx.fillStyle=trimmed?'#e2bd56':'#40382d';ctx.fillRect(0,0,12,256);ctx.fillRect(116,0,12,256);ctx.fillRect(0,244,128,12);ctx.font='bold 58px serif';ctx.textAlign='center';ctx.fillStyle='#eee0b7';ctx.fillText(name==='Max cape'?'✦':skillIcons[name.replace(' cape','')]||'✦',64,125);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;capeTextures.set(key,texture);return texture;}
function rarityOf(name){return equipment[name]?.rarity??(name?.startsWith('Gilded ')?'Gilded':name?.startsWith('Silverbound ')||name?.startsWith('Emberbound ')?'Rare':equipment[name]?.model==='skillcape'?'Mastery':'Common')}
function itemDetails(name){const d=equipment[name];return d?name+' • '+rarityOf(name)+' • '+(d.skill??(d.slot==='Weapon'?'Attack':'Defence'))+' '+d.level+' • Bonus '+d.bonus:name}
function updateEnchantment(avatar,equip,t){
 const legendary=Object.values(equip).some(name=>equipment[name]?.rarity==='Legendary');
 if(legendary&&!avatar.enchantment){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(36),3));const points=new T.Points(geometry,new T.PointsMaterial({color:0xcba2ff,size:.065,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending}));points.frustumCulled=false;avatar.g.add(points);avatar.enchantment=points;}
 if(avatar.enchantment){avatar.enchantment.visible=legendary;if(legendary){const pos=avatar.enchantment.geometry.attributes.position;for(let i=0;i<12;i++){const phase=t*.0018+i*Math.PI/6;pos.setXYZ(i,Math.cos(phase)*.55,.15+((t*.0004+i/12)%1)*1.8,Math.sin(phase)*.55)}pos.needsUpdate=true;}}
}
const lookPalettes={skin:[0xcba07b,0xf0c6a5,0xd9ad83,0xa87650,0x815337,0x503326],hair:[0x3b2928,0x181719,0x795034,0xd0ac64,0x9b4931,0xb8b7b1,0xe6d7a5,0x694039,0x777777,0xeeeae0],eyes:[0x354044,0x426b8c,0x55794a,0x765137,0x898b91]};
function applyLook(a,look){
 look={skin:0,hair:0,eyes:0,style:0,beard:0,body:0,outfit:0,trousers:5,...look};const key=JSON.stringify(look);if(a.lookKey===key)return;a.lookKey=key;
 for(const k of ['skin','hair','eyes'])for(const part of a.faceParts[k])part.material.color.setHex(lookPalettes[k][look[k]]??lookPalettes[k][0]);
 a.hairCap.visible=look.style!==3;a.fringe.visible=look.style===0||look.style===2;
 for(const part of a.faceParts.hair)if(part!==a.hairCap&&part!==a.fringe&&part.geometry.type==='SphereGeometry')part.visible=look.style===0||look.style===2;
 a.hairCap.scale.y=look.style===2?1.22:1.04;
 a.longHair.visible=look.style===4;a.ponytail.visible=look.style===5;a.beard.visible=look.body===0&&look.beard>0;a.beard.scale.y=look.beard===2?.85:.42;a.beard.material.color.setHex(lookPalettes.hair[look.hair]??lookPalettes.hair[0]);
 a.g.scale.x=look.body===1?.88:1;a.tunic.scale.x=look.body===1?.92:1;for(const arm of a.arms)arm.position.x=Math.sign(arm.position.x)*(look.body===1?.33:.37);
}
function openAppearance(){
 const d=document.createElement('dialog');d.className='trade-dialog';const form=document.createElement('form');d.append(form);const title=document.createElement('h2');title.textContent='Character wardrobe';form.append(title);
 const fields={skin:['Warm','Fair','Tan','Bronze','Brown','Deep'],hair:['Brown','Black','Chestnut','Blond','Red','Silver','Light blond','Auburn','Grey','White'],eyes:['Grey','Blue','Green','Brown','Silver'],style:['Swept','Short','Full','Shaved','Long','Ponytail'],beard:['None','Short','Full'],body:['Male','Female'],outfit:['Blue','Red','Green','Violet','Cream','Black','Brown','Gold','Grey','White'],trousers:['Blue','Red','Green','Violet','Cream','Black','Brown','Gold','Grey','White']};
 const look={skin:0,hair:0,eyes:0,style:0,beard:0,body:0,outfit:self.appearance??0,trousers:5,...self.look};
 let preview=null;try{const stage=new T.Scene();stage.background=new T.Color(0x302c26);stage.add(new T.HemisphereLight(0xffead0,0x666b7a,2.2));const light=new T.DirectionalLight(0xffe3b3,2);light.position.set(3,5,4);stage.add(light);const model=avatar(stage),cam=new T.PerspectiveCamera(35,1,.1,30),view=new T.WebGLRenderer({antialias:true});view.setSize(180,180);cam.position.set(2,1.5,4);cam.lookAt(0,1,0);form.append(view.domElement);preview={stage,model,cam,view};}catch{}
 const redraw=()=>{if(preview){updateEquipment(preview.model,{...self,equip:{},look,appearance:look.outfit});preview.view.render(preview.stage,preview.cam);}};
 for(const [k,options] of Object.entries(fields)){const label=document.createElement('label');label.textContent=({body:'Character',outfit:'Shirt colour',trousers:'Trouser colour',style:'Hairstyle',hair:'Hair colour',skin:'Skin tone',eyes:'Eye colour',beard:'Facial hair'})[k]??k;const select=document.createElement('select');options.forEach((v,i)=>select.add(new Option(v,i)));select.value=look[k];select.onchange=()=>{look[k]=Number(select.value);redraw();};label.append(select);form.append(label);}
 const save=document.createElement('button');save.textContent='Save appearance';save.type='submit';const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancel';cancel.onclick=()=>d.close();form.append(save,cancel);form.onsubmit=e=>{e.preventDefault();send({type:'appearance',look:{...look}});d.close();};d.onclose=()=>{if(preview){preview.stage.traverse(o=>{if(o.isMesh){/* shared geometry retained */}});preview.view.dispose();}d.remove();};document.body.append(d);d.showModal();redraw();
}
function uploadedGear(part,file,height,active,offset=0){if(!part)return;const u=part.userData.uploadedGear??=( {original:part.children.slice(),models:new Map(),selected:null});if(active)u.selected=file;else if(u.selected===file)u.selected=null;const refresh=()=>{const selected=u.models.get(u.selected);for(const c of u.original)c.visible=!selected;for(const [key,m] of u.models)if(m)m.visible=key===u.selected;};if(active&&!u.models.has(file)){u.models.set(file,null);hdModel(file,height).then(m=>{if(!m)return;m.position.y=offset;part.add(m);u.models.set(file,m);refresh();});}refresh();}
function updateEquipment(avatar,player){
  applyLook(avatar,player.look);
  const equip=player.equip??{};
  const weapon=equipment[equip.Weapon];
  const model=weapon?.model??(weapon?'sword':null);
  const visibleWeapon={dagger:'sword',greatsword:'sword',spear:'sword',wand:'staff'}[model]??model;
  for(const [kind,mesh] of Object.entries(avatar.weaponParts))mesh.visible=kind===visibleWeapon;
  avatar.sword.scale.setScalar(model==='dagger' ? .66 : model==='greatsword' ? 1.38 : 1);
  avatar.staff.scale.setScalar(model==='wand' ? .63 : 1);
  uploadedGear(avatar.weaponParts.sword,'dragon_spear.glb',1.45,equip.Weapon==='Dragon spear',-.5);
  uploadedGear(avatar.weaponParts.sword,'dragon_scimitar.glb',.85,equip.Weapon==='Dragon scimitar',-.15);
  uploadedGear(avatar.weaponParts.sword,'armadyl_godsword_spec_pure.glb',1.05,equip.Weapon==='Armadyl godsword',-.2);
  uploadedGear(avatar.staff,'an_infernal_staff_from_runescape.glb',1.2,equip.Weapon==='Infernal staff',-.3);
  uploadedGear(avatar.shield,'rune_sq_shield.glb',.72,equip.Offhand==='Rune square shield',-.3);
  uploadedGear(avatar.shield,'rune_kiteshield.glb',.72,/^Rune (kite)?shield$/.test(equip.Offhand??''),-.3);
  if(equip.Neck==='Sapphire necklace'&&!avatar.neckModel&&!avatar.neckLoading){avatar.neckLoading=true;hdModel('sapphire_necklace.glb',.28).then(m=>{if(m){m.position.set(0,1.35,.23);avatar.g.add(m);avatar.neckModel=m;m.visible=avatar.neckWanted;}});}avatar.neckWanted=equip.Neck==='Sapphire necklace';if(avatar.neckModel)avatar.neckModel.visible=avatar.neckWanted;
  uploadedGear(avatar.weaponParts.sword,'rune_scimitar.glb',.85,/^Rune scimitar$/i.test(equip.Weapon??''),-.15);uploadedGear(avatar.weaponParts.crossbow,'rune_cross_bow.glb',.48,/^Rune crossbow$/i.test(equip.Weapon??''),-.12);
  const head=equipment[equip.Head]?.model;
  const body=equipment[equip.Body]?.model;
  const offhand=equipment[equip.Offhand]?.model;
  const legs=equipment[equip.Legs]?.model;
  avatar.helm.visible=!!equip.Head&&head!=='hood'&&head!=='coif';uploadedGear(avatar.helm,'rune_medium_helm.glb',.48,/^Rune (medium )?helm$/i.test(equip.Head??''),-.12);
  avatar.hood.visible=head==='hood'||head==='coif';
  avatar.plate.visible=!!equip.Body&&body!=='robe';
  if(avatar.crimsonPanels)avatar.crimsonPanels.visible=!!equip.Body&&body!=='robe'&&body!=='leather';
  avatar.plate.scale.setScalar(body==='leather' ? .89 : 1);
  avatar.robe.visible=body==='robe';
  avatar.skirt.visible=legs==='skirt';
  avatar.shield.visible=!!equip.Offhand&&offhand!=='focus';
  avatar.shield.scale.setScalar(offhand==='buckler' ? .73 : 1);
  avatar.focus.visible=offhand==='focus';
  const capeData=equipment[equip.Cape];avatar.cape.visible=!!capeData;
  const capeKey=capeData?equip.Cape+'|'+(capeMastery(player.xp)>=2):'outfit';
  if(avatar.cape.userData.key!==capeKey){avatar.cape.userData.key=capeKey;const material=avatar.cape.material;material.map=capeData?capeTexture(equip.Cape,capeData.color,capeMastery(player.xp)>=2):null;material.color.setHex(capeData?0xffffff:0x784d3a);material.needsUpdate=true;}
  const shirt=outfitColors[player.look?.outfit??player.appearance]??outfitColors[0],pants=outfitColors[player.look?.trousers??5]??outfitColors[5];avatar.tunic.material.color.setHex(shirt);for(const arm of avatar.arms){arm.children[0].material.color.setHex(shirt);arm.children[1].visible=!!equip.Body&&body!=='robe'&&body!=='leather';arm.children[2].material.color.setHex(shirt);arm.children[3].visible=!!equip.Hands;if(equip.Hands)arm.children[3].material.color.setHex(equipment[equip.Hands]?.color??0x869ca7);}for(const leg of avatar.legs){leg.children[0].material.color.setHex(pants);leg.children[1].material.color.setHex(pants);leg.children[2].visible=!!equip.Legs&&legs!=='skirt';leg.children[3].material.color.setHex(equipment[equip.Feet]?.color??0x382e2a);}for(const part of avatar.faceParts.hair)if(equip.Head)part.visible=false;if(!equip.Head&&avatar.lastHead){avatar.lookKey=null;applyLook(avatar,player.look);}avatar.lastHead=!!equip.Head;
  for(const [slot,mesh,fallback] of avatar.armorColors){const data=equipment[equip[slot]];mesh.material.color.setHex(data?.color??fallback);if(mesh.material.emissive){mesh.material.emissive.setHex(data?.rarity==='Legendary'?0x8d3ad6:0);mesh.material.emissiveIntensity=data?.rarity==='Legendary'?.35+.25*Math.sin(performance.now()*.004):0;}}
 updateEnchantment(avatar,equip,performance.now());const knight=avatar.g.userData.knight;if(knight){for(const piece of avatar.wearable??[]){const data=equipment[equip[piece.slot]];piece.socket.visible=!!data;if(piece.slot==='Head')uploadedGear(piece.socket,'rune_medium_helm.glb',.48,/^Rune (medium )?helm$/i.test(equip.Head??''),-.12);piece.material.color.setHex(data?.color??0x9ba9b6);piece.material.metalness=data?.model==='robe'||data?.model==='hood'||data?.skill==='Magic'?.05:.65;piece.material.roughness=piece.material.metalness===.05?.9:.34;}const color=equipment[equip.Body]?.color;for(const {material,base} of knight.userData.armorMaterials??[]){material.color.copy(base);if(color!=null&&material.metalness>.05)material.color.lerp(new T.Color(color),.14);}for(const part of [avatar.helm,avatar.hood,avatar.plate,avatar.robe,avatar.skirt])part.visible=false;}
 if(avatar.g.userData.hd){for(const part of avatar.g.userData.baseParts)part.visible=false;const key=model==='dagger'?'pixellabs-dagger-3178.glb':model==='axe'?'plaggy_cc0-axe-472.glb':model==='greatsword'?null:null;if(avatar.g.userData.weaponKey!==key){avatar.g.userData.weaponKey=key;avatar.g.userData.hdWeapon?.removeFromParent();avatar.g.userData.hdWeapon=null;if(key)hdModel(key,.75).then(w=>{if(!w||avatar.g.userData.weaponKey!==key)return;w.position.set(.55,.65,.15);avatar.g.add(w);avatar.g.userData.hdWeapon=w;});}if(!key){avatar.arms[1].visible=true;for(const child of avatar.arms[1].children)if(!Object.values(avatar.weaponParts).includes(child))child.visible=false;} }
}

let lastFrame=0;function frame(t){requestAnimationFrame(frame);if(document.hidden){if(audioCtx?.state==='running')audioCtx.suspend();return;}if(soundEnabled&&audioCtx?.state==='suspended')audioCtx.resume();if(t-lastFrame<15)return;const frameDt=Math.min(.05,(t-lastFrame)/1000);lastFrame=t;for(const a of dungeonActors){if(a.visible&&dungeonModel?.visible)a.position.y=.035*Math.sin(t*.006+a.position.x);}updateProjectiles(t);animateBossWarnings(t);updateSiegeVisuals(t);tickVictory(t);tickImmersionBursts(t);tickMeleeArcs(t);for(let a of avatars.values()){let p=a.target;if(!p)continue;a.g.visible=(p.zone||'surface')===(self.zone||'surface');if(!a.g.visible)continue;if(a.g.position.distanceToSquared(camera.position)>180**2&&a.target.id!==id){a.g.position.set(p.x,0,p.z);a.g.visible=false;continue;}const eqKey=JSON.stringify([p.equip,p.look,p.appearance]);if(a.eqKey!==eqKey){a.eqKey=eqKey;updateEquipment(a,p);}updatePrestige(a,p,t);let dx=p.x-a.g.position.x,dz=p.z-a.g.position.z,moving=Math.hypot(dx,dz)>.03;if(moving)a.g.rotation.y=Math.atan2(dx,dz);if(Math.hypot(dx,dz)>12)a.g.position.set(p.x,0,p.z);else{a.g.position.x+=dx*.18;a.g.position.z+=dz*.18;}locomotion(a,p,moving,t);
if(a.g.userData.hd){animateHD(a.g.userData.hd,moving,frameDt);if(!a.g.userData.hd.userData.mixer){a.g.userData.hd.position.y=moving?Math.abs(Math.sin(t*.012))*.06:0;a.g.userData.hd.rotation.z=moving?Math.sin(t*.012)*.025:0;}}
if(a.cape.visible)a.cape.rotation.x=.15+(moving?.22:0)+Math.sin(t*.006)*.045;
const swordData=equipment[p.equip?.Weapon];
applySword(a,t,moving,!!swordData&&['sword','greatsword','dagger'].includes(swordData.model??'sword'));
applySkillMotion(a,p,moving,t);if(a.skillRig?.prop==='axe'&&a.skillRig.anchor.visible){uploadedGear(a.skillRig.anchor.children[0],'rune_axe.glb',.85,p.id===id&&!!self.inv?.['Rune hatchet']&&level(self.xp?.Woodcutting??0)>=41,0);}if(a.skillRig?.prop==='pick'&&a.skillRig.anchor.visible){const tool=a.skillRig.anchor.children[0];uploadedGear(tool,'rune_pickaxe.glb',.85,p.id===id&&!!self.inv?.['Rune pickaxe']&&level(self.xp?.Mining??0)>=41,0);}
combatMotion(a,p,moving,t);
updateFishing(a,p,moving,t);if(a.g.userData.knight){a.g.userData.knightFill.visible=p.id===id&&qualitySelect?.value!=='Low';const near=a.g.position.distanceToSquared(camera.position)<45**2||p.id===id;if(near||t-(a.lastKnightFrame??0)>100){knightMotion(a,p,moving,t,Math.min(.12,(t-(a.lastKnightFrame??t))/1000||frameDt));a.lastKnightFrame=t;}}}for(let g of targets){if(g.visible&&g.userData.hd){const hd=g.userData.hd;animateHD(hd,!!g.userData.citizenTarget,frameDt,(g.userData.attackPulse??0)>t);if(g.userData.hpbar){const pulse=Math.max(0,(g.userData.attackPulse??0)-t)/420;const label=String(g.userData.label??'').toLowerCase(),beast=/wolf|rat|bear|spider/.test(label),dragon=/dragon/.test(label);hd.rotation.x=-Math.sin(Math.min(1,pulse)*Math.PI)*(beast?.25:dragon?.10:.16);hd.position.y=Math.sin(t*(beast?.006:dragon?.002:.003)+g.position.x)*(dragon?.07:.025);}}const dest=g.userData.citizenTarget;if(dest){const dx=dest.x-g.position.x,dz=dest.z-g.position.z,moving=Math.hypot(dx,dz)>.002;if(moving)g.rotation.y=Math.atan2(dx,dz);g.position.lerp(dest,.15);for(const [i,leg] of g.userData.citizenLegs.entries())leg.rotation.x=moving?Math.sin(t*.006+i*Math.PI)*.22:0;}g.visible=g.userData.zone===(self.zone||'surface')&&g.userData.alive!==false&&g.position.distanceToSquared(camera.position)<145**2;}let pos=avatars.get(id)?.g.position||new T.Vector3();const climate=updateAtmosphere(t,pos,self.zone,qualitySelect?.value??'High');const wet=climate.weather==='Rain'||climate.weather==='Thunderstorm';ground.material.roughness=T.MathUtils.lerp(ground.material.roughness,wet?.48:.96,.025);ground.material.color.lerp(wet?wetGroundTint:dryGroundTint,.025);updateLandmarks(t,pos);updateSettlement(t,pos,qualitySelect?.value??'High');grass.visible=(self.zone||'surface')==='surface'&&Math.abs(pos.x)<95&&Math.abs(pos.z)<95;grassWind.value=t*.001;grass.count=Math.floor(fullGrassCount*({Low:.25,Medium:.55,High:1,Ultra:1}[qualitySelect?.value]??1));drawMap(pos);const inRoom=interiors.has(self.zone)||self.zone?.startsWith('guildhall:')||self.zone?.startsWith('dungeon:')||self.zone?.startsWith('home:')||self.zone?.startsWith('duel:');const distance=inRoom?Math.min(zoom,8):zoom;sizeCamera(distance);
camera.position.set(pos.x+Math.sin(angle)*15,pos.y+(inRoom?15:11),pos.z+Math.cos(angle)*15);
camera.lookAt(pos.x,inRoom ? .59 : .87,pos.z);
walkMarker.visible=t<walkUntil;
if(walkMarker.visible)walkMarker.material.opacity=Math.min(.9,(walkUntil-t)/350);
for(const g of targets){faceHealthBar(g,t);if(g.visible&&g.userData.bossBody){g.userData.bossBody.position.y=Math.sin(t*.003)*.07;g.userData.bossGem.rotation.y=t*.002;g.userData.bossGem.material.emissiveIntensity=(g.userData.enraged?1.8:.9)+.4*Math.sin(t*.006);}}
for(const a of avatars.values())faceHealthBar(a.g,t);
for(let r of ripples)r.position.x=r.userData.base+Math.sin(t*.001+r.position.z)*.45;sun.position.set(pos.x-15,25,pos.z+10);sun.target.position.copy(pos);waterGrain.offset.set(t*.000018,t*.000009);for(let i=0;i<lanternFlames.length;i++)lanternFlames[i].material.emissiveIntensity=.85+.25*Math.sin(t*.009+i*2);tickTrackedTrails(t);renderer.render(scene,camera)}function drawMap(position){
  const canvas = $('map');
  const ctx = canvas.getContext('2d');
  const inCrypt = self.zone === 'crypt';
  const inRoom=interiors.has(self.zone)||/^(home:|guildhall:|dungeon:)/.test(self.zone??'');
  const originX=inRoom?0:inCrypt?46:position.x;
  const originZ=inRoom?0:inCrypt?-2:position.z;
  const scale=inRoom?13:inCrypt?4.4:1.65;
  const point = (x,z)=>[canvas.width/2+(x-originX)*scale,canvas.height/2+(z-originZ)*scale];
  function area(x,z,width,depth,color){
    ctx.fillStyle = color;
    ctx.fillRect(...point(x,z),width*scale,depth*scale);
  }
  function marker(x,z,radius,color){
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(...point(x,z),radius,0,Math.PI*2);
    ctx.fill();
  }

  ctx.fillStyle=inCrypt||inRoom?'#33363e':'#596845';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  if(inRoom){
    area(-interiorBounds.x,-interiorBounds.z,interiorBounds.x*2,interiorBounds.z*2,'#9c8569');
  }else if(inCrypt){
    area(34,-18,24,32,'#8c887e');
    area(38,-14,16,24,'#5d5e66');
  }else{
    area(-24,-25,2,50,'#a09c83');
    const outline=points=>{
      ctx.beginPath();
      points.forEach(([x,z],i)=>i?ctx.lineTo(...point(x,z)):ctx.moveTo(...point(x,z)));
    };
    ctx.lineCap='round';
    ctx.lineJoin='round';
    for(const trail of trails){
      outline(trail.points);
      ctx.strokeStyle='#a69473';
      ctx.lineWidth=4.3;
      ctx.stroke();
    }
    for(const road of townRoads){
      outline(road);ctx.strokeStyle='#bdad90';ctx.lineWidth=5.7;ctx.stroke();
    }
    outline(millpond);ctx.closePath();ctx.fillStyle='#567f8b';ctx.fill();
    for(const house of Object.values(buildings))area(house.x-2,house.z-2,4,4,'#946b55');
  }
  if(!inCrypt&&!inRoom)for(const [site,h] of holdModels){const [x,y]=point(h.group.position.x,h.group.position.z);ctx.fillStyle=liveSieges.some(w=>w.site===site)?'#ff7045':h.protectedUntil>Date.now()?'#79d5ff':'#e4bc70';ctx.fillRect(x-3,y-3,6,6);}
  for(const target of targets){
    if(target.userData.zone===(self.zone||'surface')&&target.visible){
      marker(target.position.x,target.position.z,1.55,target.userData.hpbar?'#d77c68':(['Sailing','Essence','Runecrafting','Door'].includes(target.userData.type)?'#9be0db':'#edc984'));
    }
  }
  for(const [playerId,avatar] of avatars){
    if(!avatar.g.visible)continue;
    const {x,z}=avatar.g.position;
    if(playerId===id)marker(x,z,4.2,'#243033');
    marker(x,z,playerId===id?2.9:2.1,playerId===id?'#fff0cb':'#a7d4e1');
  }
}
$('run').onclick=()=>send({type:'run'});$('cancel').onclick=()=>{$('actions').hidden=true};$('collapse').setAttribute('aria-expanded','true');$('collapse').onclick=()=>{$('panel').hidden=!$('panel').hidden;$('collapse').setAttribute('aria-expanded',String(!$('panel').hidden))};document.querySelectorAll('button[data-tab]').forEach(b=>b.addEventListener('click',()=>{$('panel').hidden=false;$('collapse').setAttribute('aria-expanded','true')}));$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});};requestAnimationFrame(frame);renderPanel();

// Synchronize selected navigation state with the actual panel.
function syncNav(){document.querySelectorAll("button[data-tab]").forEach(b=>{const selected=b.dataset.tab===tab&&!$("panel").hidden;b.classList.toggle("active",selected);b.setAttribute("aria-pressed",String(selected));});}
new MutationObserver(syncNav).observe($("panel"),{childList:true,attributes:true,attributeFilter:["hidden"]});syncNav();

function setChatCollapsed(closed){
  $('chat').classList.toggle('collapsed',closed);
  $('chatToggle').textContent=closed?'+':'−';
  $('chatToggle').setAttribute('aria-expanded',String(!closed));
}

$('chatToggle').onclick=()=>setChatCollapsed(!$('chat').classList.contains('collapsed'));
if(matchMedia('(max-width:650px) and (orientation:portrait)').matches){
  setChatCollapsed(true);
  $('panel').hidden=true;
  $('collapse').setAttribute('aria-expanded','false');
}

const hudPolish=document.createElement('style');hudPolish.textContent=`
#panel,#chat{background-image:repeating-linear-gradient(115deg,#ffffff03 0 1px,transparent 1px 5px),linear-gradient(145deg,#3d3022,#191612);border-color:#9e8050;box-shadow:inset 0 0 0 2px #211a12,0 4px 16px #0007;}
button[data-tab]{border-color:#80653e;min-height:36px;}button[data-tab].active{background:linear-gradient(#80623a,#3a2a19);color:#fff0c9;}
#panel button:focus-visible,button[data-tab]:focus-visible{outline:2px solid #e5c17a;outline-offset:2px;}
@media(pointer:coarse){button[data-tab],#panel button{min-height:44px;}#panel input,#panel select{font-size:16px;max-width:100%;}#panel{overscroll-behavior:contain;max-height:70dvh;overflow:auto;}#chat{max-width:95vw;}}
@media(max-height:500px) and (orientation:landscape){#panel{max-height:75dvh;max-width:46vw;}button[data-tab]{min-height:36px;}}
`;document.head.append(hudPolish);

/* Responsive interface navigation */
const mobileNavigation=$('mobileNavigation');
const compactNavigation=matchMedia('(max-width: 700px), (max-height: 560px) and (orientation: landscape)');
function setMobileNavigation(open){$('tabs').classList.toggle('mobile-open',open);mobileNavigation.setAttribute('aria-expanded',String(open));}
mobileNavigation.addEventListener('click',()=>setMobileNavigation(mobileNavigation.getAttribute('aria-expanded')!=='true'));
$('tabs').addEventListener('click',e=>{if(compactNavigation.matches&&e.target.closest('button[data-tab]')){setMobileNavigation(false);mobileNavigation.focus();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&compactNavigation.matches&&mobileNavigation.getAttribute('aria-expanded')==='true'){setMobileNavigation(false);mobileNavigation.focus();}});
compactNavigation.addEventListener('change',()=>setMobileNavigation(false));
document.querySelectorAll('.skip-navigation').forEach(link=>link.addEventListener('click',e=>{const target=document.querySelector(link.getAttribute('href'));if(!target)return;e.preventDefault();if(target.id==='panel'){target.hidden=false;$('collapse').setAttribute('aria-expanded','true');}target.focus();}));

document.querySelectorAll('[data-nav-target]').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.navTarget;$('panel').hidden=false;$('collapse').setAttribute('aria-expanded','true');renderPanel();if(tab==='Market')send({type:'market'});if(compactNavigation.matches&&b.closest('#categoryNavigation'))$('categoryNavigation').open=false;}));
for(const nav of document.querySelectorAll('#primaryNavigation,#categoryLinks,#contextNavigation'))nav.addEventListener('keydown',e=>{const vertical=nav.id==='categoryLinks';const keys=vertical?['ArrowUp','ArrowDown','Home','End']:['ArrowLeft','ArrowRight','Home','End'];if(!keys.includes(e.key))return;const buttons=[...nav.querySelectorAll('button')];const i=buttons.indexOf(e.target);if(i<0)return;e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(['ArrowRight','ArrowDown'].includes(e.key)?1:-1)+buttons.length)%buttons.length].focus();});

/* Reusable native inventory slot; gameplay actions are attached by the renderer. */
function createInventorySlot({item=null,selected=false,index=0}={}){
 const nativeSlot=window.EldervaleReactUI?.inventorySlot({selected,quantity:item?.quantity,label:item?itemDetails(item.name):'Empty inventory slot '+(index+1)});
 const b=nativeSlot??document.createElement('button');b.type='button';b.classList.add('slot');
 b.setAttribute('aria-pressed',String(selected));
 b.setAttribute('aria-label',item?itemDetails(item.name)+' ×'+item.quantity:'Empty inventory slot '+(index+1));
 if(!item)return b;
 const art=document.createElement('span');art.className='itemart';
 if(item.image){
  const img=document.createElement('img');img.alt='';img.src=item.image;
  img.addEventListener('error',()=>{art.innerHTML=itemArt(item.name);},{once:true});art.append(img);
 }else art.innerHTML=itemArt(item.name);
 b.append(art);
 if(!nativeSlot&&(stackableItem(item.name)||item.quantity>1)){
  const count=document.createElement('small');const q=item.quantity;
  count.textContent=q>=1000000?Math.floor(q/1000000)+'M':q>=10000?Math.floor(q/1000)+'K':String(q);b.append(count);
 }
 return b;
}
window.EldervaleInventorySlot=Object.freeze({create:createInventorySlot});
