import * as T from 'three';
import {blankRune, combatWeapons, equipment, meleeRange, ports, regions, runeCost, runeEssence, runes, skillLevel as level, spells, starterSpell, talismans, trees, worldRadius} from './world-data.js';
import {buildings, interiorBounds, quests} from './town-data.js';
const $=id=>document.getElementById(id);const scene=new T.Scene();scene.background=new T.Color(0x9eb6a3);scene.fog=new T.Fog(0x9eb6a3,45,110);const worldView = $('world');
const camera = new T.PerspectiveCamera(48, 1, .1, 160);
const renderer = new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
worldView.prepend(renderer.domElement);
function resizeWorld(){
  const width = Math.max(1, worldView.clientWidth);
  const height = Math.max(1, worldView.clientHeight);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}
resizeWorld();
new ResizeObserver(resizeWorld).observe(worldView);
scene.add(new T.HemisphereLight(0xffefd0,0x526044,2));const sun=new T.DirectionalLight(0xffe0ac,2);sun.position.set(-15,25,10);scene.add(sun); renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15; renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap; sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:80}); sun.shadow.bias=-.001; scene.add(sun.target);const mat=c=>new T.MeshStandardMaterial({color:c,flatShading:true});function mesh(g,c,x,y,z,parent=scene){let o=new T.Mesh(g,mat(c));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}const ground=mesh(new T.PlaneGeometry(worldRadius*2,worldRadius*2),0x71854b,0,0,0);ground.rotation.x=-Math.PI/2;const box=(w,h,d,c,x,y,z,p)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p);for(let i=-28;i<=28;i+=4){box(3.9,.025,3.9,(i%8?0x8d9160:0x939568),i,.015,0);box(3.9,.025,3.9,0x969064,0,.016,i)}box(22,.04,9,0x527f91,-11,.03,20);function house(x,z){let g=new T.Group();g.position.set(x,0,z);scene.add(g);box(4.2,.35,4.2,0x77736a,0,.175,0,g);box(4,2.8,4,0xc4b18c,0,1.65,0,g);for(let xx of [-1.95,0,1.95])for(let zz of [-2.03,2.03])box(.16,2.8,.15,0x543b29,xx,1.65,zz,g);for(let zz of [-2.03,2.03])for(let yy of [.45,1.5,2.9])box(4.1,.14,.16,0x543b29,0,yy,zz,g);for(let xx of [-2.03,2.03])for(let yy of [.45,2.9])box(.16,.14,4.1,0x543b29,xx,yy,0,g);for(let side of [-1,1]){let r=box(2.95,.18,4.65,0x824c36,side*1.18,3.7,0,g);r.rotation.z=-side*.62;for(let i=0;i<9;i++){let tile=box(.08,.09,4.65,0x654032,side*(.12+i*.26),4.48-i*.19,0,g);tile.rotation.z=-side*.62}}for(let zz of [-2,2]){let shape=new T.Shape();shape.moveTo(-2,0);shape.lineTo(2,0);shape.lineTo(0,1.5);shape.closePath();let roof=mesh(new T.ShapeGeometry(shape),0xb29a76,0,3,zz,g);roof.material.side=T.DoubleSide;}box(.95,1.9,.12,0x503622,0,1.25,2.1,g);for(let i=0;i<5;i++)box(.025,1.8,.025,0x89613b,-.38+i*.19,1.25,2.18,g);for(let xx of [-1.25,1.25]){box(.85,.85,.12,0x513b29,xx,1.9,2.09,g);box(.65,.65,.13,0x68858a,xx,1.9,2.15,g);box(.06,.65,.15,0x513b29,xx,1.9,2.2,g);box(.65,.06,.15,0x513b29,xx,1.9,2.2,g);}box(.65,1.5,.65,0x77706a,1.2,4, -.9,g);box(.8,.16,.8,0x544e47,1.2,4.8,-.9,g);return g}for(let x of [-10,-5,5,10])house(x,-5);for(let x of [-24])for(let z=-24;z<25;z+=4)box(2,1.4,3.8,0x8d8b78,x,.7,z);const surface=new T.Group(),crypt=new T.Group();for(const o of [...scene.children])if((o.isMesh&&o!==ground)||o.isGroup)surface.add(o);scene.add(surface,crypt);crypt.visible=false;for(let x=36;x<=56;x+=4)for(let z=-16;z<=12;z+=4){box(3.95,.05,3.95,(x+z)%8?0x55535b:0x65616a,x,.03,z,crypt);if(x===36||x===56||z===-16||z===12)box(3.9,2.8,3.9,0x494650,x,1.4,z,crypt)}for(let x of [39,53])for(let z of [-10,7]){box(.4,2,.4,0x67523c,x,1,z,crypt);mesh(new T.ConeGeometry(.3,.7,5),0xff9b36,x,2.3,z,crypt)}const interiors = new Map();
for(const [id,building] of Object.entries(buildings)){
  if(Math.abs(building.x)>10)surface.add(house(building.x,building.z));
  const room=new T.Group();
  const floor=mesh(new T.PlaneGeometry(11.6,8.8),0x856a51,0,0,0,room);
  floor.rotation.x=-Math.PI/2;
  floor.castShadow=false;
  for(let row=-4;row<=4;row++){
    const plank=box(11.45,.018,.92,row%2?0x7c634d:0x886d52,0,.012,row,room);
    plank.castShadow=false;
  }
  box(11.6,2.7,.28,building.color,0,1.35,-4.32,room);
  for(const side of [-1,1]){
    box(.26,1.45,8.5,building.color,side*5.7,.725,0,room);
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

function showZone(zone){
  surface.visible=!zone||zone==='surface';
  crypt.visible=zone==='crypt';
  ground.visible=surface.visible||crypt.visible;
  ground.material.color.set(surface.visible?0x71854b:0x24232b);
  for(const [id,{room}] of interiors)room.visible=id===zone;
}

const targets=[];let seed=123;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=128;const tc=texCanvas.getContext('2d');tc.fillStyle='#a2ad80';tc.fillRect(0,0,128,128);for(let i=0;i<6500;i++){tc.fillStyle=['#849361','#b9b88b','#95a273','#76845b'][Math.floor(rnd()*4)];tc.fillRect(rnd()*128,rnd()*128,1+rnd()*3,1+rnd()*3)}const grassTex=new T.CanvasTexture(texCanvas);grassTex.colorSpace=T.SRGBColorSpace;grassTex.wrapS=grassTex.wrapT=T.RepeatWrapping;grassTex.repeat.set(35,25);ground.material.map=grassTex;ground.material.needsUpdate=true;
const dummy=new T.Object3D();
// Instanced tapered, curved grass blades, with per-instance natural color variation.
const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute([-.055,0,0,.055,0,0,-.035,.22,.035,.035,.22,.035,0,.43,.13],3));blade.setIndex([0,1,2,1,3,2,2,3,4]);blade.computeVertexNormals();
const grass=new T.InstancedMesh(blade,new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide,roughness:1}),18000);let count=0;for(let i=0;i<18000;i++){let x=rnd()*65-30,z=rnd()*60-30;if(Math.abs(x)<2.25||Math.abs(z)<2.25||(x>-23&&x<1&&z>14&&z<26)||([-10,-5,5,10].some(h=>Math.abs(x-h)<2.5)&&Math.abs(z+5)<2.5))continue;dummy.position.set(x,.015,z);dummy.rotation.set(0,rnd()*6.28,0);dummy.scale.setScalar(.45+rnd()*.85);dummy.updateMatrix();grass.setMatrixAt(count,dummy.matrix);grass.setColorAt(count++,new T.Color().setHSL(.20+rnd()*.09,.32+rnd()*.22,.20+rnd()*.18));}grass.count=count;surface.add(grass);grass.receiveShadow=true;
const water=surface.children.find(o=>o.isMesh&&o.geometry.parameters?.width===22);if(water){water.material=new T.MeshStandardMaterial({color:0x397b8c,roughness:.28,metalness:.12});}const ripples=[];for(let i=0;i<24;i++){let r=mesh(new T.PlaneGeometry(.7+rnd()*1.4,.035),0x91c1c3,-21+rnd()*20,.065,16+rnd()*8,surface);r.rotation.x=-Math.PI/2;r.userData.base=r.position.x;ripples.push(r)}

const stoneCanvas=document.createElement('canvas');stoneCanvas.width=stoneCanvas.height=256;const sc=stoneCanvas.getContext('2d');sc.fillStyle='#706650';sc.fillRect(0,0,256,256);for(let y=0;y<8;y++)for(let x=-1;x<8;x++){let xx=x*40+(y%2)*20,yy=y*32;sc.fillStyle=['#b5a58a','#a99a80','#c0b095','#958974'][Math.floor(rnd()*4)];sc.beginPath();sc.roundRect(xx+2,yy+2,36,28,5);sc.fill();sc.strokeStyle='#d0bfa044';sc.stroke();}const roadTex=new T.CanvasTexture(stoneCanvas);roadTex.colorSpace=T.SRGBColorSpace;roadTex.wrapS=roadTex.wrapT=T.RepeatWrapping;const roadMat=new T.MeshStandardMaterial({map:roadTex,roughness:1});for(const o of [...surface.children]){if(o.isMesh&&o.geometry.parameters?.width===3.9&&o.geometry.parameters?.height===.025)surface.remove(o);}
// Continuous intersecting road strips, with real stone texture and dirt shoulders.
function road(w,d,x,z,texture){let shoulder=mesh(new T.PlaneGeometry(w+.55,d+.55),0x776044,x,.018,z,surface);shoulder.rotation.x=-Math.PI/2;let r=mesh(new T.PlaneGeometry(w,d),0xffffff,x,.027,z,surface);r.rotation.x=-Math.PI/2;r.material=new T.MeshStandardMaterial({map:texture,roughness:1,color:0xc6bca6});r.castShadow=false;}
const verticalRoad=roadTex.clone();verticalRoad.repeat.set(1,15);verticalRoad.needsUpdate=true;const horizontalRoad=roadTex.clone();horizontalRoad.repeat.set(15,1);horizontalRoad.needsUpdate=true;road(4,60,0,0,verticalRoad);road(60,4,0,0,horizontalRoad);
// Shared instanced scenery, outside the main roads and water.
const rockGeo=new T.DodecahedronGeometry(1,0);const rocks=new T.InstancedMesh(rockGeo,mat(0x8a8877),160);for(let i=0;i<160;i++){let x=rnd()*58-29,z=rnd()*56-28;if(Math.abs(x)<3||Math.abs(z)<3||(x<1&&x>-24&&z>14&&z<26)){x=28;}dummy.position.set(x,.12,z);dummy.rotation.set(0,rnd()*6.28,0);dummy.scale.set(.12+rnd()*.3,.12+rnd()*.2,.12+rnd()*.3);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix)}surface.add(rocks);rocks.receiveShadow=true;
function lantern(x,z){let g=new T.Group();g.position.set(x,0,z);surface.add(g);box(.14,2.5,.14,0x49372a,0,1.25,0,g);box(.65,.12,.12,0x49372a,.25,2.45,0,g);box(.28,.42,.28,0xe7b75b,.5,2.12,0,g);box(.38,.09,.38,0x38352e,.5,2.37,0,g);box(.38,.09,.38,0x38352e,.5,1.87,0,g)}for(let z of [-12,-4,4,12])lantern(2.5,z);
for(let x of [-24])for(let z=-24;z<25;z+=4){for(let k=0;k<3;k++)box(.18,.18,3.8,0x65645b,x-1.02,.35+k*.45,z,surface);for(let k=0;k<4;k++)box(2.1,.45,.45,0x858378,x,1.62,z-1.5+k,surface);}


// Decorative village scenery, independent of server interaction nodes.
const scenery=new T.Group();surface.add(scenery);
function stall(x,z,color){let g=new T.Group();g.position.set(x,0,z);scenery.add(g);for(let a of [-1,1])for(let b of [-1,1])box(.13,2.4,.13,0x61442d,a,1.2,b*.65,g);box(2.2,.16,1.5,0x795333,0,1,0,g);for(let i=0;i<8;i++){let r=box(.29,.09,1.8,i%2?color:0xe2c9a0,-1.02+i*.29,2.35,0,g);r.rotation.x=.12;}for(let i=0;i<5;i++)mesh(new T.SphereGeometry(.15,8,6),i%2?0xa34c32:0x879b43,-.8+i*.38,1.23,0,g);}
for(let i=0;i<3;i++)stall(5+i*4,5,[0x843c35,0x385c78,0x617449][i]);
const forest=new T.Group();scenery.add(forest);const trunkGeo=new T.CylinderGeometry(.13,.34,3,7), crownGeo=new T.IcosahedronGeometry(1,1);const trunks=new T.InstancedMesh(trunkGeo,mat(0x62442e),64), crowns=new T.InstancedMesh(crownGeo,mat(0xffffff),192);let treeCount=0;for(let i=0;i<120&&treeCount<64;i++){let x=rnd()*58-29,z=rnd()*56-28;if(Math.abs(x)<5||Math.abs(z)<9||(x<2&&z>12)|| (x> -14&&x<15&&z>-12&&z<12))continue;let k=treeCount++;dummy.position.set(x,1.5,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();trunks.setMatrixAt(k,dummy.matrix);for(let j=0;j<3;j++){dummy.position.set(x+Math.cos(j*2.1)*.55,3+j*.42,z+Math.sin(j*2.1)*.55);dummy.scale.set(1.25,1.05,1.25);dummy.updateMatrix();crowns.setMatrixAt(k*3+j,dummy.matrix);crowns.setColorAt(k*3+j,new T.Color([0x41632d,0x567c37,0x71954b][j]));}}trunks.count=treeCount;crowns.count=treeCount*3;forest.add(trunks,crowns);trunks.castShadow=crowns.castShadow=true;trunks.receiveShadow=crowns.receiveShadow=true;
for(let x of [-7,7]){box(1.8,.15,.45,0x795333,x,.65,3,scenery);for(let a of [-.65,.65])box(.15,.65,.35,0x57412c,x+a,.32,3,scenery);}

const assetModules=Promise.all([import('three/addons/loaders/FBXLoader.js'),import('three/addons/loaders/OBJLoader.js'),import('three/addons/utils/SkeletonUtils.js')]);
assetModules.catch(e=>console.warn('Optional asset loaders unavailable',e));
const assetCache=new Map(), textureCache=new Map(), animatedAssets=[];
function assetTexture(name){if(!textureCache.has(name)){let t=new T.TextureLoader().load('./'+name);t.colorSpace=T.SRGBColorSpace;textureCache.set(name,t)}return textureCache.get(name)}
function loadAsset(kind){if(assetCache.has(kind))return assetCache.get(kind);let promise=assetModules.then(async ([{FBXLoader},{OBJLoader},sk])=>{let manager=new T.LoadingManager();manager.setURLModifier(url=>{if(url.startsWith('blob:')||url.startsWith('data:')||/\.(fbx|obj)$/i.test(url))return url;return './'+kind+'-'+url.split(/[\\/]/).pop().replace(/\.png$/i,'.jpg')});let obj=kind==='hyrule'?await new OBJLoader().loadAsync('./hyrule-model.obj'):await new FBXLoader(manager).loadAsync(kind==='castle'?'./castle.fbx':'./'+kind+'-model.fbx');let mats=new Map();obj.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;if(kind==='castle')return;function material(old){let key=kind==='hall'?(old?.name||'').match(/lambert([1-4])/i)?.[1]||'1':'1';if(!mats.has(key)){let file=kind==='hall'?'hall-lambert'+key+'_Base_color.jpg':kind==='dragon'?'dragon-Dragon_Bump_Col2.jpg':kind==='helmet'?'helmet-helm_uw__helm_low_helm_lowdefault_BaseColo.jpg':'hyrule-color.jpg';mats.set(key,new T.MeshStandardMaterial({map:assetTexture(file),roughness:.85,side:T.DoubleSide}));}return mats.get(key)}o.material=Array.isArray(o.material)?o.material.map(material):material(o.material)});return {obj,sk}});assetCache.set(kind,promise);return promise}
async function attachAsset(kind,parent,width,height,old=[],centerY=0){try{let {obj,sk}=await loadAsset(kind);let model=sk.clone(obj);let wrap=new T.Group();wrap.add(model);wrap.updateMatrixWorld(true);let bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());let scale=Math.min(width/Math.max(size.x,size.z,.001),height/Math.max(size.y,.001));if(!Number.isFinite(scale)||scale<=0)return;model.position.sub(center);model.position.y+=size.y/2;wrap.scale.setScalar(scale);wrap.position.y=centerY;parent.add(wrap);for(let o of old)o.visible=false;if(obj.animations?.length){let mixer=new T.AnimationMixer(model);mixer.clipAction(obj.animations[0]).play();animatedAssets.push({mixer,wrap});}return wrap}catch(e){console.warn('Asset fallback',kind,e)}}
new T.TextureLoader().load('./grass.jpg',t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1400,1400);ground.material.map=t;ground.material.needsUpdate=true;});
let lastAssetFrame=0;
function updateAssets(t){let dt=Math.min(.05,(t-lastAssetFrame)/1000||0);lastAssetFrame=t;for(let a of animatedAssets){if(a.wrap.parent?.visible)a.mixer.update(dt)}}

const houses=surface.children.filter(o=>o.isGroup&&o.position.z===-5);if(houses.length){let h=houses[0];attachAsset('hall',h,4.1,5,[...h.children]);let h2=houses[houses.length-1];attachAsset('hyrule',h2,4.1,5,[...h2.children]);}const castleSite=new T.Group();castleSite.position.set(-24,0,-20);surface.add(castleSite);attachAsset('castle',castleSite,7,8);
const treeModels=new Map();

function treeModel(species){
  if(treeModels.has(species))return treeModels.get(species);
  const tree=trees[species]??trees.Common;
  const model=new T.Group();
  const height=tree.height;
  mesh(new T.CylinderGeometry(.12,.34,height*.73,7),tree.bark,0,height*.36,0,model);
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
    const leaves=mesh(new T.IcosahedronGeometry(i===0?1.11:.84,0),tree.leaves[i%3],x,y,z,model);
    leaves.scale.set(willow ? 1.16 : (yew ? .89 : 1.32),yew?1.54:.95,1.1);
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
  const patch=mesh(new T.CircleGeometry(47,12),color,x,.014,z,surface);
  patch.rotation.x=-Math.PI/2;
  patch.castShadow=false;
  const trail=mesh(new T.PlaneGeometry(4,Math.hypot(x,z)),0x99836a,x/2,.021,z/2,surface);
  trail.rotation.x=-Math.PI/2;
  trail.rotation.z=Math.atan2(x,z);
  trail.castShadow=false;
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
  return regions.slice(1).some(region=>{
    const lengthSquared=region.x**2+region.z**2;
    const along=(x*region.x+z*region.z)/lengthSquared;
    return along>=0&&along<=1&&Math.hypot(x-region.x*along,z-region.z*along)<8;
  });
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

function node(n){let g=new T.Group();g.position.set(n.x,0,n.z);scene.add(g);g.userData.zone=n.zone||'surface';g.userData.id=n.id;g.userData.label=n.name||n.type;g.userData.type=n.type;if(n.type==='Woodcutting'){
  g.add(treeModel(n.species).clone());
}else if(n.type==='Door'){
  box(1.24,2.18,.18,0x543b31,0,1.1,0,g);
  box(.94,1.8,.2,0x8c6c4c,0,.95,.09,g);
  box(.28,.21,.05,0xc5a36d,.27,.98,.22,g);
  const marker=mesh(new T.OctahedronGeometry(.13),0xdcc18d,0,2.29,0,g);
  marker.material.emissive.setHex(0x58431f);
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
    mark.material.emissive.setHex(0x544326);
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
}else if(n.type==='Mining'){mesh(new T.DodecahedronGeometry(1),0x777b80,0,.7,0,g);mesh(new T.DodecahedronGeometry(.45),0xb0a18b,.5,1,0,g)}else if(n.type==='Fishing'){mesh(new T.TorusGeometry(.65,.06,5,16),0x9cd4db,0,.1,0,g).rotation.x=Math.PI/2;box(.2,.8,.2,0x79583b,0,.4,0,g)}else if(n.type==='Combat'&&n.dummy){
  box(.82,.14,.63,0x69513a,0,.09,0,g);
  box(.16,1.49,.16,0x6f5437,0,.84,0,g);
  box(.64,.67,.44,0xb28b50,0,1.18,0,g);
  box(1.43,.14,.16,0x8c6b41,0,1.41,0,g);
  mesh(new T.IcosahedronGeometry(.236,0),0xbfa374,0,1.72,0,g);
}
else if(n.type==='Combat'){let c=n.name.includes('keleton')?0xc5c0a9:0x78934b;box(.65,.8,.4,c,0,1,0,g);box(.48,.48,.48,c,0,1.65,0,g);for(let a of [-1,1]){box(.2,.65,.22,c,a*.19,.35,0,g);box(.2,.65,.22,c,a*.46,1,0,g);box(.07,.07,.04,0x201c18,a*.12,1.7,.25,g)}if(n.max>100)g.scale.setScalar(1.5);let bar=new T.Group();bar.position.y=2.2;g.add(bar);box(1,.1,.04,0x702222,0,0,0,bar);g.userData.hpbar=box(1,.08,.05,0x58aa38,0,0,.03,bar);g.userData.bar=bar}else{box(1.7,.85,1.1,0x78512c,0,.43,0,g);box(1.8,.18,1.2,0x9b7647,0,.94,0,g);for(let x of [-.6,.6]){box(.12,1,.08,0x57554b,x,.5,.58,g);box(.12,.12,1.2,0x57554b,x,1.04,0,g)}box(.22,.25,.1,0xc7a55a,0,.7,.62,g)}if(n.name==='Crypt guardian'){let old=g.children.filter(o=>o!==g.userData.bar);attachAsset('dragon',g,3.4,2.7,old);}targets.push(g)}for(let x of [38,56])for(let z of [-27,29]){box(4,7,4,0x77766b,x,3.5,z,surface);mesh(new T.ConeGeometry(3,2,4),0x443b35,x,8,z,surface)}for(let i=0;i<18;i++){let x=36+(i%6)*4,z=-28+Math.floor(i/6)*4;mesh(new T.DodecahedronGeometry(.6),0x77736c,x,.4,z,surface)}const outfitColors = [0x296e79, 0x7a444e, 0x4a6548, 0x536480];

function avatar(){
  const g = new T.Group();
  scene.add(g);
  const tunic = mesh(new T.CylinderGeometry(.31,.23,.68,6),outfitColors[0],0,1.16,0,g);
  const leather = 0x694737;
  const brass = 0xc59856;
  const steel = 0x779197;
  const skin = 0xcba07b;
  const hair = 0x3b2928;
  mesh(new T.CylinderGeometry(.11,.13,.18,6),skin,0,1.53,0,g);
  const head = mesh(new T.SphereGeometry(.23,10,7),skin,0,1.77,0,g);
  head.scale.set(.86,1.13,.88);
  const hairCap = mesh(new T.SphereGeometry(.237,9,5,0,Math.PI*2,0,Math.PI*.43),hair,0,1.82,0,g);
  hairCap.scale.set(.89,1.04,.91);
  const fringe = box(.28,.08,.08,hair,.045,1.94,.15,g);
  fringe.rotation.z = -.22;
  box(.064,.087,.09,skin,0,1.76,.18,g);
  for(const side of [-1,1]){
    box(.034,.026,.025,0x24292b,side*.077,1.82,.183,g);
    mesh(new T.SphereGeometry(.044,6,4),skin,side*.184,1.775,0,g);
  }
  box(.46,.105,.41,leather,0,.83,0,g);
  box(.105,.09,.04,brass,0,.83,.218,g);
  const strap = box(.067,.57,.055,leather,.025,1.17,.25,g);
  strap.rotation.z = -.48;
  const badge = box(.085,.085,.025,brass,-.11,1.37,.27,g);
  badge.rotation.z = Math.PI/4;

  const legs = [];
  const arms = [];
  for(const side of [-1,1]){
    const leg = new T.Group();
    leg.position.set(side*.155,.79,0);
    g.add(leg);
    mesh(new T.CylinderGeometry(.125,.1,.52,6),0x374958,0,-.26,0,leg);
    mesh(new T.CylinderGeometry(.118,.09,.3,6),0x485e66,0,-.5,0,leg);
    box(.15,.17,.06,steel,0,-.405,.09,leg);
    box(.2,.153,.32,0x382e2a,0,-.69,.058,leg);
    legs.push(leg);

    const arm = new T.Group();
    arm.position.set(side*.37,1.44,0);
    g.add(arm);
    mesh(new T.CylinderGeometry(.12,.091,.29,6),0x47636c,0,-.135,0,arm);
    const pauldron = mesh(new T.IcosahedronGeometry(.171,0),steel,0,-.04,0,arm);
    pauldron.scale.set(1,.85,1.15);
    mesh(new T.CylinderGeometry(.094,.074,.21,6),leather,0,-.376,0,arm);
    box(.14,.127,.05,steel,0,-.36,.079,arm);
    mesh(new T.SphereGeometry(.081,6,4),skin,0,-.525,0,arm);
    arms.push(arm);
  }

  const sword = new T.Group();
  sword.position.set(0,-.53,.08);
  sword.rotation.x = -.35;
  arms[1].add(sword);
  const blade = mesh(new T.CylinderGeometry(.053,.065,.60,4),0xc7d5d9,0,-.33,0,sword);
  blade.scale.z = .42;
  mesh(new T.ConeGeometry(.053,.14,4),0xe0e5e5,0,-.69,0,sword).rotation.z = Math.PI;
  box(.26,.065,.07,brass,0,-.02,0,sword);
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
  mesh(new T.SphereGeometry(.246,8,5,0,Math.PI*2,0,Math.PI*.55),steel,0,.047,0,helm);
  const visor = mesh(new T.CylinderGeometry(.221,.177,.165,6,1,true,-Math.PI*.39,Math.PI*.78),0x546e79,0,-.051,0,helm);
  visor.material.side = T.DoubleSide;
  box(.27,.026,.034,brass,0,.028,.185,helm);
  for(const side of [-1,1]){
    box(.084,.19,.13,steel,side*.161,-.079,.125,helm);
    box(.033,.026,.029,0x202b31,side*.057,-.014,.214,helm);
  }
  const crest = mesh(new T.IcosahedronGeometry(.098,0),0x9b4d38,0,.275,-.032,helm);
  crest.scale.set(.52,1.15,1.58);
  const plate = mesh(new T.CylinderGeometry(.33,.24,.53,6),steel,0,1.22,0,g);
  const clasp = mesh(new T.OctahedronGeometry(.074),brass,0,.174,.269,plate);
  clasp.scale.z = .46;
  box(.046,.265,.031,0x4b626e,0,-.02,.251,plate);
  const cape = mesh(new T.PlaneGeometry(.58,.93),0x784d3a,0,1.01,-.26,g);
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
  return {g,legs,arms,sword,shield,helm,plate,cape,bow,staff,tunic,focus,hood,robe,skirt,weaponParts,
    armorColors:[
      ['Weapon',blade,0xc7d5d9],['Weapon',axeBlade,steel],['Weapon',maceHead,steel],['Weapon',bow,0x9c6336],
      ['Weapon',crossPiece,steel],['Weapon',orb,0x58a9d5],['Head',visor,0x546e79],
      ['Head',hood,0x737db1],['Body',plate,steel],['Body',robe,0x737db1],
      ['Offhand',shieldFace,0x225b60],['Offhand',focus,0x8aa0d8],['Legs',skirt,0x737db1],
      ...legs.map(leg=>['Legs',leg.children[2],steel]),
    ]};
}
let ws,id,self={inv:{},bank:{},xp:{},hp:20,quest:0},tab='Inventory',avatars=new Map(),angle=.55,zoom=8.5;function send(o){if(ws?.readyState===1)ws.send(JSON.stringify(o))}function log(s){let d=document.createElement('div');d.textContent=s;$('log').append(d);$('log').scrollTop=$('log').scrollHeight}function itemArt(k){let body=k.endsWith(' rune')?'<path d="M10 4L24 7 28 19 21 28 7 24 4 13Z" fill="#7899a2" stroke="#3d5964"/><path d="M12 9l8 4-7 3 7 5-8 2" fill="none" stroke="#e3e8ce" stroke-width="2"/>':k.includes('staff')||k.includes('wand')||k.includes('scepter')?'<path d="M7 27L23 8" stroke="#b08656" stroke-width="4"/><path d="M23 3l5 5-5 5-5-5Z" fill="#87bfbe" stroke="#41666d"/>':k.includes('bow')?'<path d="M5 6Q27 6 26 27" stroke="#ab7d4d" stroke-width="4" fill="none"/><path d="M5 6l21 21" stroke="#dbc7a4"/>':k.includes('robe')||k.includes('vest')||k.includes('plate')?'<path d="M10 6l6 3 6-3 6 6-4 6-3-2 3 12H8l3-12-3 2-4-6Z" fill="#7f8db1" stroke="#4a5574"/>':k.includes('sword')?'<path d="M7 25L23 5 27 3 25 9 11 27Z" fill="#c5ced0" stroke="#575b60"/><path d="M5 19L15 29" stroke="#c49a4b" stroke-width="3"/><path d="M10 24L4 30" stroke="#80502e" stroke-width="4"/>':k.includes('coins')?'<ellipse cx="12" cy="22" rx="9" ry="5" fill="#ad7528"/><ellipse cx="19" cy="15" rx="10" ry="8" fill="#e9bb50" stroke="#926024"/><ellipse cx="19" cy="15" rx="6" ry="5" fill="none" stroke="#a97827"/>':k.includes('logs')?'<path d="M4 19L20 5 29 14 13 28Z" fill="#80502e"/><ellipse cx="9" cy="23" rx="6" ry="5" fill="#c59a63"/><path d="M8 20L12 24" stroke="#80502e"/>':k.includes('fish')?'<path d="M4 16L1 7 11 12Q22 3 30 16Q22 29 11 20L1 25Z" fill="#81a9b2" stroke="#405b66"/><circle cx="24" cy="14" r="2" fill="#222"/>':k.includes('helm')?'<path d="M5 27V13Q16 -2 27 13V27L20 25V17H12V25Z" fill="#a8aeb1" stroke="#53565b"/>':k.includes('ore')?'<path d="M2 23L7 9 19 4 29 15 26 27 12 30Z" fill="#92999b" stroke="#51575a"/><path d="M7 9L17 18 29 15M17 18L12 30" fill="none" stroke="#c4c9c7"/>':'<path d="M16 3L28 15 16 29 4 15Z" fill="#a4b68a" stroke="#58684c"/>';return '<svg viewBox="0 0 32 32" aria-hidden="true">'+body+'</svg>'}const flightEffects=[];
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
    shooter.releaseAt=performance.now()+250;
  }
  flightEffects.push({shot,projectile,started:performance.now()});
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
      scene.remove(projectile);
      flightEffects.splice(i,1);
      continue;
    }
    if(t>=1){
      if(!effect.burst){
        projectile.clear();
        projectile.add(new T.Mesh(ringGeometry,magicMaterials(shot.color)[2]));
        projectile.position.set(shot.tx,.13,shot.tz);
        effect.burst=true;
      }
      projectile.scale.setScalar(1+(age-shot.duration)/burstTime*1.8);
      continue;
    }
    const lift=shot.kind==='arrow' ? .51 : .27;
    projectile.position.set(T.MathUtils.lerp(shot.x,shot.tx,t),1.25+.1*t+lift*4*t*(1-t),T.MathUtils.lerp(shot.z,shot.tz,t));
    if(shot.kind==='arrow'){
      tangent.set(shot.tx-shot.x,.1+4*lift*(1-2*t),shot.tz-shot.z);
      projectile.quaternion.setFromUnitVectors(forward,tangent.normalize());
    }else projectile.scale.setScalar(1+.18*Math.sin(t*18));
  }
}

function openDirectTrade(){
  const me=avatars.get(id)?.target;
  const people=[...avatars.values()].map(avatar=>avatar.target).filter(other=>
    me&&other&&other.id!==id&&(other.zone||'surface')===(self.zone||'surface')&&
    Math.hypot(other.x-me.x,other.z-me.z)<3);
  const items=Object.keys(self.inv).filter(item=>item!=='Coins');
  if(!people.length||!items.length){
    log('Stand next to another player and bring an item to trade.');
    return;
  }
  const player=$('tradePlayer'), item=$('tradeItem'), qty=$('tradeQty');
  player.replaceChildren(...people.map(other=>new Option(other.name,other.id)));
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

function renderSkills(grid){
  grid.classList.add('skill-grid');
  let total = 0;
  for(const [name,symbol] of Object.entries(skillIcons)){
    const experience = self.xp[name] ?? 0;
    const rank = level(experience);
    total += rank;

    const tile = document.createElement('div');
    tile.className = 'skill-tile';
    tile.title = name + ' • Level ' + rank + ' • ' + experience.toLocaleString() + ' XP';

    const icon = document.createElement('span');
    icon.className = 'skill-icon';
    icon.setAttribute('aria-hidden','true');
    icon.textContent = symbol;

    const label = document.createElement('span');
    label.className = 'skill-name';
    label.textContent = name;

    const value = document.createElement('strong');
    value.className = 'skill-rank';
    value.setAttribute('aria-label','Level '+rank);
    value.textContent = rank;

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
}
function control(text,onClick){
  const button=document.createElement('button');
  button.type='button';
  button.textContent=text;
  button.onclick=onClick;
  return button;
}

function renderExchange(grid){
  grid.classList.add('exchange');
  const refresh=control('Refresh listings',()=>send({type:'market'}));
  grid.append(refresh);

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
    form.append(item,quantity,price,submit);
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
    row.append(item,details);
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
  const map=document.createElement('div');
  map.className='region-map';
  map.setAttribute('aria-label','Eldervale regions');
  for(const region of regions){
    const marker=control('',()=>send({type:'travel',id:region.id}));
    marker.setAttribute('aria-label',region.name);
    marker.style.left=(50+region.x/worldRadius*43)+'%';
    marker.style.top=(50+region.z/worldRadius*43)+'%';
    marker.title=region.tree ? region.tree+' trees · Level '+trees[region.tree].level : 'Grand Exchange';
    map.append(marker);
  }
  const help=document.createElement('p');
  help.textContent='Use a waystone to travel between regions.';
  grid.append(map,help,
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
    for(const [rune,{price}] of Object.entries(runes))cell('10 × '+rune+' · '+price+'c',()=>send({type:'buyRunes',item:rune}));
    return;
  }
  if(shopSection==='Talismans'){
    for(const [name,{price}] of Object.entries(talismans))cell(name+' · '+price+'c',()=>send({type:'buyTalisman',item:name}));
    return;
  }
  if(shopSection==='Supplies'){
    for(const item of ['Ore','Fish','Cooked fish','Bones',...Object.values(trees).map(tree=>tree.item)]){
      cell('Sell '+item,()=>send({type:'sell',item}));
    }
    return;
  }
  for(const [item,piece] of Object.entries(equipment)){
    if(piece.shopPrice&&(piece.category??'Melee')===shopSection){
      const skill=piece.skill??(piece.slot==='Weapon'?'Attack':'Defence');
      cell(item+' · '+piece.shopPrice+'c · '+skill+' '+piece.level,()=>send({type:'buy',item}));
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
    cost.textContent=payable.map(([rune,qty])=>qty+' '+rune+' ('+(self.inv[rune]??0)+' held)').join(' · ');
    if(payable.some(([rune,qty])=>(self.inv[rune]??0)<qty))cost.className='missing-runes';
    button.append(name,details,cost);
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

function renderQuestJournal(grid){
  grid.classList.add('activity-panel');
  for(const [id,quest] of Object.entries(quests)){
    const entry=document.createElement('article');
    const title=document.createElement('strong');
    title.textContent=quest.title;
    const status=document.createElement('small');
    const progress=self.questLog?.[id]??0;
    status.textContent=progress===2?'Complete':progress===1?'In progress':'Not started';
    const objective=document.createElement('p');
    objective.textContent=progress===1?quest.objective:'Speak to '+quest.giver+' at '+buildings[quest.room].name+'.';
    entry.append(title,status);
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

function renderPanel(){let p=$('panel');let scroll=p.scrollTop;p.replaceChildren();p.dataset.tab=tab;let title=document.createElement('b');title.textContent=tab==='Market'?'Grand Exchange':tab;p.append(title);let grid=document.createElement('div');grid.className='slots';p.append(grid);function cell(t,fn){let b=document.createElement('button');b.className='slot';b.textContent=t;if(tab==='Inventory'&&t){b.title=t;b.textContent="";let art=document.createElement("span");art.className="itemart";let key=t.toLowerCase();art.innerHTML=itemArt(key);b.append(art);let count=document.createElement('small');count.textContent=t.match(/×(.*)$/)?.[1]||'';b.append(count);}if(fn)b.onclick=fn;else if(!t){b.disabled=true;b.setAttribute('aria-label','Empty inventory slot')}grid.append(b)}if(tab==='Inventory'){Object.entries(self.inv).forEach(([k,v])=>cell(({Coins:'◉',Logs:'🪵',Ore:'◆',Fish:'🐟','Cooked fish':'🐟',Bones:'🦴',Herb:'🌿'}[k]||(k.includes('sword')?'⚔':k.includes('helm')?'⛑':'◇'))+' '+k+' ×'+v,()=>send({type:['Cooked fish','Smoked fish'].includes(k)?'eat':k==='Bones'?'bury':'equip',item:k})));for(let i=Object.keys(self.inv).length;i<28;i++)cell('')}else if(tab==='Skills'){renderSkills(grid)}else if(tab==='Quest'){renderQuestJournal(grid)}else if(tab==='Bank'){for(let k in self.inv)cell('Deposit '+k,()=>send({type:'bank',item:k}));for(let k in self.bank)cell('Take '+k+' '+self.bank[k],()=>send({type:'bank',item:k,withdraw:true}))}else if(tab==='Shop'){renderShop(grid,cell)}
else if(tab==='Spellbook'){renderSpellbook(grid)}
else if(tab==='Runecrafting'){renderRunecrafting(grid)}
else if(tab==='Sailing'){renderSailing(grid)}
else if(tab==='Equipment'){for(let [k,v] of Object.entries(self.equip||{}))cell(k+': '+v,()=>send({type:'unequip',item:k}));cell('Change outfit',()=>send({type:'appearance'}))}else if(tab==='Combat'){
  const profile=combatWeapons[self.equip?.Weapon];
  if(profile)cell(profile.style+' · '+profile.range+' units');
  else for(const style of ['Attack','Strength','Defence'])cell((self.style===style?'✓ ':'')+style,()=>send({type:'style',style}));
  cell('Spellbook',()=>{tab='Spellbook';renderPanel();});
  cell('Prayer '+(self.prayer?'ON':'OFF'),()=>send({type:'prayer'}));
  cell('PvP nearby',()=>{
    const me=avatars.get(id)?.target;
    if(!me)return;
    const opponent=[...avatars.values()].map(a=>a.target)
      .filter(q=>q&&q.id!==id&&(q.zone||'surface')===(self.zone||'surface')&&
        Math.hypot(q.x-me.x,q.z-me.z)<=(profile?.range??meleeRange))
      .sort((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)-Math.hypot(b.x-me.x,b.z-me.z))[0];
    if(opponent)send({type:'pvp',id:opponent.id});
  });
}else if(tab==='Market'){renderExchange(grid)}else if(tab==='Atlas'){renderAtlas(grid)}else if(tab==='Buildings'){renderBuildings(grid)}else if(tab==='Social'){cell('Clan: '+(self.clan||'None'),()=>{let clan=prompt('Clan name');if(clan!==null)send({type:'clan',clan})});cell('Add friend',()=>{let name=prompt('Character name');if(name)send({type:'friend',name})});for(let f of self.friends||[])cell(f);cell('Trade nearby',openDirectTrade);cell('Rankings',()=>send({type:'leaderboard'}));for(let r of self.rows||[])cell(r.name+' '+r.xp)}p.scrollTop=scroll;}document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;renderPanel();if(tab==='Market')send({type:'market'})});let retry=0,joined=false,reconnectTimer;
function updateVitals(player){
  $('health').textContent='♥ '+self.hp;
  $('prayerPoints').textContent='✦ '+Math.ceil(player.prayerPoints??10);
  $('energy').textContent='⚡ '+Math.floor(player.energy??100);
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
  ws.onerror=()=>{$('error').textContent='Cannot reach world server. Check deployment and retry.'};ws.onclose=()=>{clearTimeout(offerTimer);$('tradeSeller').close();$('tradeBuyer').close();log('Disconnected.');$('error').textContent=joined?'Connection lost. Reconnecting…':'Connection closed. Retry when server is ready.';$('join').style.display='grid';if(joined)reconnectTimer=setTimeout(connect,Math.min(15000,1000*2**Math.min(retry++,4)))};ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.type==='welcome'){joined=true;retry=0;$('error').textContent='';id=m.id;$('join').style.display='none';if(!targets.length)m.nodes.forEach(node);log('Welcome to Eldervale.')}if(m.type==='trade')reviewTrade(m);if(m.type==='projectile')startProjectile(m);if(m.type==='error'){joined=false;$('error').textContent=m.text;}if(m.type==='market'){self.offers=m.offers;renderPanel()}if(m.type==='leaderboard'){self.rows=m.rows;renderPanel()}if(m.type==='self'){self={...self,...m};renderPanel();updateVitals(self);showZone(self.zone)}if(m.type==='panel'){tab=m.panel;renderPanel()}if(m.type==='chat')log(m.name+': '+m.text);if(m.type==='hit'&&m.zone===(self.zone||'surface')){let g=avatars.get(m.id)?.g??targets.find(g=>g.userData.id===m.id);if(g){let d=document.createElement('div');d.className='damage';d.textContent='−'+m.damage;let v=g.position.clone().add(new T.Vector3(0,2.5,0)).project(camera);const bounds=renderer.domElement.getBoundingClientRect();d.style.left=(bounds.left+(v.x+1)*bounds.width/2)+'px';d.style.top=(bounds.top+(1-v.y)*bounds.height/2)+'px';document.body.append(d);setTimeout(()=>d.remove(),800)}}if(m.type==='world'){for(const n of m.resources||[]){const g=targets.find(g=>g.userData.id===n.id);if(g){g.scale.setScalar(n.available?1:.35);}}for(let n of m.monsters||[]){let g=targets.find(g=>g.userData.id===n.id);if(g){g.userData.alive=n.hp>0;g.visible=n.hp>0&&(n.zone||'surface')===(self.zone||'surface');if(g.userData.hpbar)g.userData.hpbar.scale.x=Math.max(0,n.hp/n.max);g.position.x=n.x;g.position.z=n.z}}let seen=new Set();for(let p of m.players){seen.add(p.id);if(!avatars.has(p.id)){let a=avatar();a.g.position.set(p.x,0,p.z);avatars.set(p.id,a)}Object.assign(avatars.get(p.id),{target:p});}for(let [k,a] of avatars)if(!seen.has(k)){scene.remove(a.g);avatars.delete(k)}$('stats').textContent=m.players.length+' online';let me=m.players.find(p=>p.id===id);if(me)updateVitals(me);if(tab==='Sailing'&&nearestPort(me)?.id!==displayedPort)renderPanel();}}};$('chatForm').onsubmit=e=>{e.preventDefault();send({type:'chat',text:$('msg').value});$('msg').value=''};$('left').onclick=()=>angle-=.35;$('right').onclick=()=>angle+=.35;$('plus').onclick=()=>zoom=Math.max(6,zoom-2);$('minus').onclick=()=>zoom=Math.min(28,zoom+2);const ray=new T.Raycaster();let held=0;let fingers=new Map(),gesture=false,lastDist=0;renderer.domElement.addEventListener("pointermove",e=>{if(!fingers.has(e.pointerId))return;let old=fingers.get(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY,old[2],old[3]]);if(fingers.size===2){let [a,b]=[...fingers.values()];let d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(lastDist)zoom=Math.max(6,Math.min(28,zoom*lastDist/d));lastDist=d;gesture=true;}else if(gesture||Math.hypot(e.clientX-old[2],e.clientY-old[3])>12){gesture=true;angle-=(e.clientX-old[0])*.008;} });renderer.domElement.addEventListener("pointercancel",()=>{fingers.clear();gesture=false;lastDist=0;});renderer.domElement.addEventListener('pointerdown',e=>{if(!fingers.size)gesture=false;held=Date.now();fingers.set(e.pointerId,[e.clientX,e.clientY,e.clientX,e.clientY]);if(fingers.size>1)gesture=true;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());renderer.domElement.addEventListener('pointerup',e=>{fingers.delete(e.pointerId);lastDist=0;if(gesture)return;const bounds=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2),camera);let hits=ray.intersectObjects(targets.filter(g=>g.visible),true);if(hits.length){let o=hits[0].object;while(o.userData.id===undefined&&o.parent)o=o.parent;if(e.button===2||Date.now()-held>500){let menu=$('actions');menu.hidden=false;menu.style.left=Math.min(e.clientX,innerWidth-155)+'px';menu.style.top=Math.min(e.clientY,innerHeight-90)+'px';$('interact').textContent='Interact: '+o.userData.label;$('interact').onclick=()=>{send({type:'act',id:o.userData.id});menu.hidden=true};return}send({type:'act',id:o.userData.id});return}let h=ray.intersectObject(interiors.get(self.zone)?.floor??ground)[0];if(h)send({type:'move',x:h.point.x,z:h.point.z})});function updateEquipment(avatar,player){
  const equip=player.equip??{};
  const weapon=equipment[equip.Weapon];
  const model=weapon?.model??(weapon?'sword':null);
  const visibleWeapon={dagger:'sword',greatsword:'sword',wand:'staff'}[model]??model;
  for(const [kind,mesh] of Object.entries(avatar.weaponParts))mesh.visible=kind===visibleWeapon;
  avatar.sword.scale.setScalar(model==='dagger' ? .66 : model==='greatsword' ? 1.38 : 1);
  avatar.staff.scale.setScalar(model==='wand' ? .63 : 1);
  const head=equipment[equip.Head]?.model;
  const body=equipment[equip.Body]?.model;
  const offhand=equipment[equip.Offhand]?.model;
  const legs=equipment[equip.Legs]?.model;
  avatar.helm.visible=!!equip.Head&&head!=='hood'&&head!=='coif';
  avatar.hood.visible=head==='hood'||head==='coif';
  avatar.plate.visible=!!equip.Body&&body!=='robe';
  avatar.plate.scale.setScalar(body==='leather' ? .89 : 1);
  avatar.robe.visible=body==='robe';
  avatar.skirt.visible=legs==='skirt';
  avatar.shield.visible=!!equip.Offhand&&offhand!=='focus';
  avatar.shield.scale.setScalar(offhand==='buckler' ? .73 : 1);
  avatar.focus.visible=offhand==='focus';
  avatar.cape.visible=player.appearance===3;
  avatar.tunic.material.color.setHex(outfitColors[player.appearance]??outfitColors[0]);
  for(const [slot,mesh,fallback] of avatar.armorColors)mesh.material.color.setHex(equipment[equip[slot]]?.color??fallback);
}

function frame(t){requestAnimationFrame(frame);updateAssets(t);updateProjectiles(t);for(let a of avatars.values()){let p=a.target;if(!p)continue;a.g.visible=(p.zone||'surface')===(self.zone||'surface');updateEquipment(a,p);let dx=p.x-a.g.position.x,dz=p.z-a.g.position.z,moving=Math.hypot(dx,dz)>.03;if(moving)a.g.rotation.y=Math.atan2(dx,dz);if(Math.hypot(dx,dz)>12)a.g.position.set(p.x,0,p.z);else{a.g.position.x+=dx*.18;a.g.position.z+=dz*.18;}for(let i=0;i<2;i++){a.legs[i].rotation.x=moving?Math.sin(t*.012+i*Math.PI)*.65:0;a.arms[i].rotation.x=moving?Math.sin(t*.012+i*Math.PI)*-.5:t<(a.releaseAt??0)?-.9:p.action?Math.sin(t*.008)*.7:0}}for(let g of targets){g.visible=g.userData.zone===(self.zone||'surface')&&g.userData.alive!==false&&g.position.distanceToSquared(camera.position)<145**2;if(g.userData.bar)g.userData.bar.quaternion.copy(camera.quaternion)}let pos=avatars.get(id)?.g.position||new T.Vector3();drawMap(pos);const inRoom=interiors.has(self.zone);const distance=inRoom?Math.min(zoom,8):zoom;camera.position.set(pos.x+Math.sin(angle)*distance,pos.y+1+distance*(inRoom ? .62 : .49),pos.z+Math.cos(angle)*distance);camera.lookAt(pos.x,1,pos.z);for(let r of ripples)r.position.x=r.userData.base+Math.sin(t*.001+r.position.z)*.45;sun.position.set(pos.x-15,25,pos.z+10);sun.target.position.copy(pos);renderer.render(scene,camera)}function drawMap(position){
  const canvas = $('map');
  const ctx = canvas.getContext('2d');
  const inCrypt = self.zone === 'crypt';
  const inRoom=interiors.has(self.zone);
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
    area(-2,-30,4,60,'#bdad90');
    area(-30,-2,60,4,'#bdad90');
    area(-22,15.5,22,9,'#567f8b');
    for(const x of [-10,-5,5,10])area(x-2,-7,4,4,'#946b55');
    for(const region of regions.slice(1)){
      ctx.strokeStyle='#98846a';
      ctx.lineWidth=2;
      ctx.beginPath();
      ctx.moveTo(...point(0,0));
      ctx.lineTo(...point(region.x,region.z));
      ctx.stroke();
      marker(region.x,region.z,4,'#d3bc8f');
    }
  }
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
$('run').onclick=()=>send({type:'run'});$('cancel').onclick=()=>{$('actions').hidden=true};$('collapse').setAttribute('aria-expanded','true');$('collapse').onclick=()=>{$('panel').hidden=!$('panel').hidden;$('collapse').setAttribute('aria-expanded',String(!$('panel').hidden))};document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{$('panel').hidden=false;$('collapse').setAttribute('aria-expanded','true')}));$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>{});};requestAnimationFrame(frame);renderPanel();

// Synchronize selected navigation state with the actual panel.
function syncNav(){document.querySelectorAll("[data-tab]").forEach(b=>{const selected=b.dataset.tab===tab&&!$("panel").hidden;b.classList.toggle("active",selected);b.setAttribute("aria-pressed",String(selected));});}
new MutationObserver(syncNav).observe($("panel"),{childList:true,attributes:true,attributeFilter:["hidden"]});syncNav();

$("chatToggle").onclick=()=>{let closed=$("chat").classList.toggle("collapsed");$("chatToggle").textContent=closed?"+":"−";$("chatToggle").setAttribute("aria-expanded",String(!closed));};
