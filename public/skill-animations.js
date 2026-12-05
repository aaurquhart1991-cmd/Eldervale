import * as T from 'three';

// Keyframes store time, left arm, right arm, left leg, right leg and body lift.
const swing=[[0,-.1,-.2,0,0,0],[.26,-.65,-2.18,-.12,.08,.04],[.54,.2,.73,.09,-.1,0],[1,0,0,0,0,0]];
const work=[[0,-.34,-.2,0,0,0],[.3,-.52,-1.08,0,0,0],[.55,-.48,-.28,0,0,0],[.73,-.52,-.9,0,0,0],[1,0,0,0,0,0]];
const clips={
  Attack:{ms:530,frames:[[0,0,-.22,0,0,0],[.29,-.26,-1.5,0,.14,0],[.56,.26,.52,.13,-.16,0],[1,0,0,0,0,0]]},
  Strength:{ms:720,frames:swing},
  Defence:{ms:610,frames:[[0,-.1,-.2,0,0,0],[.3,-1.4,-.43,-.2,.2,0],[.73,-1.21,-.31,-.15,.16,0],[1,0,0,0,0,0]]},
  Ranged:{ms:610,frames:[[0,-.55,-.49,0,0,0],[.32,-1.05,-1.38,0,0,0],[.57,-1.08,-.7,0,0,0],[1,0,0,0,0,0]]},
  Magic:{ms:790,color:0xb0cfeb,ring:true,frames:[[0,-.38,-.4,0,0,0],[.38,-1.2,-2,0,0,.07],[.67,-.8,-.71,0,0,.035],[1,0,0,0,0,0]]},
  Hitpoints:{ms:660,color:0xbae2a9,frames:[[0,0,0,0,0,0],[.26,-.7,-1.58,-.07,.09,0],[.65,-.38,-1.11,0,0,0],[1,0,0,0,0,0]]},
  Prayer:{ms:850,prop:'charm',color:0xf0da97,ring:true,frames:[[0,-.18,-.18,0,0,0],[.34,-1.24,-1.25,.09,-.09,-.08],[.7,-1.18,-1.15,.09,-.09,-.09],[1,0,0,0,0,0]]},
  Woodcutting:{ms:950,prop:'axe',color:0xb18458,frames:swing},
  Mining:{ms:870,prop:'pick',color:0xbfad92,frames:[[0,-.51,-.57,0,0,0],[.27,-1.5,-2.38,.14,-.16,.055],[.52,-.51,.67,.15,-.16,0],[.74,-.39,.1,0,0,0],[1,0,0,0,0,0]]},
  Fishing:{ms:760,color:0xa4ceca,frames:[[0,0,-.26,0,0,0],[.34,0,-.93,0,0,0],[.63,0,-.55,0,0,0],[1,0,-.26,0,0,0]]},
  Cooking:{ms:970,prop:'pan',color:0xe0b889,frames:[[0,-.2,-.52,0,0,0],[.3,-.38,-.82,0,0,0],[.53,-.58,-1.4,0,0,.04],[.74,-.35,-.59,0,0,0],[1,0,0,0,0,0]]},
  Smithing:{ms:940,prop:'hammer',color:0xf1b97e,frames:[[0,-.8,-.38,0,0,0],[.27,-.85,-2,0,0,.03],[.55,-.86,.42,0,0,0],[.78,-.87,-1.1,0,0,0],[1,0,0,0,0,0]]},
  Agility:{ms:830,frames:[[0,-.22,-.18,.15,-.19,0],[.29,-1.18,-.63,-.9,.73,.17],[.54,-.55,-1.01,.61,-.67,.25],[.78,-.31,.42,-.3,.4,.05],[1,0,0,0,0,0]]},
  Thieving:{ms:720,prop:'pouch',frames:[[0,-.12,0,0,0,0],[.32,-.42,-.98,-.2,.2,-.1],[.62,-.22,-.39,-.2,.19,-.07],[1,0,0,0,0,0]]},
  Crafting:{ms:930,prop:'chisel',color:0xcdb995,frames:work},
  Herblore:{ms:1030,prop:'vial',color:0xaacb92,frames:[[0,-.5,-.32,0,0,0],[.31,-.9,-1.08,0,0,0],[.68,-.64,-1.6,0,0,0],[1,0,0,0,0,0]]},
  Farming:{ms:960,prop:'hoe',color:0xb4bc7b,frames:[[0,-.4,-.26,0,0,0],[.22,-.39,-1.6,0,0,.02],[.52,-.61,.72,.12,-.13,-.05],[.83,-.33,-.36,0,0,0],[1,0,0,0,0,0]]},
  Slayer:{ms:810,prop:'scroll',color:0xe0c48f,frames:[[0,-.38,-.38,0,0,0],[.37,-.91,-1.04,0,0,0],[.73,-.9,-1.03,0,0,0],[1,0,0,0,0,0]]},
  Firemaking:{ms:1000,prop:'torch',color:0xffa86a,frames:[[0,-.15,-.2,0,0,0],[.33,-.76,-.79,-.21,.2,-.09],[.59,-.83,-1.38,.03,-.03,.02],[1,0,0,0,0,0]]},
  Fletching:{ms:920,prop:'knife',color:0xcda875,frames:[[0,-.9,-.4,0,0,0],[.29,-.95,-.97,0,0,0],[.49,-.95,-.47,0,0,0],[.76,-.95,-.93,0,0,0],[1,0,0,0,0,0]]},
  Runecrafting:{ms:1010,prop:'rune',color:0xa6e5dc,ring:true,frames:[[0,-.25,-.25,0,0,0],[.39,-1.28,-1.34,0,0,.09],[.71,-.79,-1.01,0,0,.02],[1,0,0,0,0,0]]},
  Hunter:{ms:1010,prop:'snare',frames:[[0,-.41,-.39,0,0,0],[.36,-.93,-.98,-.25,.25,-.14],[.67,-.52,-.47,-.25,.25,-.11],[1,0,0,0,0,0]]},
  Construction:{ms:970,prop:'mallet',color:0xc6a77f,frames:[[0,-.66,-.31,0,0,0],[.26,-.66,-1.91,0,0,.02],[.47,-.62,.5,.11,-.12,0],[.68,-.64,-1.45,0,0,0],[.86,-.63,.45,.11,-.12,0],[1,0,0,0,0,0]]},
  Sailing:{ms:1450,prop:'oar',frames:[[0,-.58,-.39,.1,-.1,.01],[.25,-.88,-1.1,.1,-.1,.04],[.65,-.4,.57,.1,-.1,.012],[1,-.58,-.39,.1,-.1,.01]]},
};

const net={ms:1150,prop:'net',color:0xa8d9d2,frames:[[0,-.47,-.32,0,0,0],[.3,-1.08,-1.9,0,0,.09],[.55,-.89,-.43,.12,-.12,0],[.8,-.94,-.94,.14,-.14,-.04],[1,0,0,0,0,0]]};
const spear={ms:860,prop:'spear',color:0xa8d9d2,frames:[[0,-.34,-.43,0,0,0],[.3,-.71,-1.78,-.16,.17,.065],[.58,-.29,.64,.23,-.2,0],[.81,-.31,-.17,.13,-.12,0],[1,0,0,0,0,0]]};
const flinch={ms:410,frames:[[0,0,0,0,0,0],[.25,.48,.64,-.21,.26,.04],[.67,-.24,-.36,.12,-.12,0],[1,0,0,0,0,0]]};

const weaponClips={
  spear:{ms:690,frames:[[0,-.45,-.5,0,0,0],[.25,-.7,-.8,-.1,.12,0],[.48,-1.3,-1.65,.18,-.15,.03],[.72,-.7,-.8,0,0,0],[1,0,0,0,0,0]]},
  dagger:{ms:400,frames:[[0,-.2,-.19,0,0,0],[.32,-.32,-.56,0,-.13,0],[.55,.1,-1.49,.16,-.28,.03],[1,0,0,0,0,0]]},
  axe:{ms:790,frames:[[0,-.34,-.34,0,0,0],[.35,-.64,-2.4,.09,-.14,.06],[.59,-.29,.72,.17,-.18,0],[1,0,0,0,0,0]]},
  mace:{ms:670,frames:[[0,-.38,-.21,0,0,0],[.3,-1.09,-1.82,-.05,.05,.03],[.58,-.81,.29,-.1,.12,-.06],[1,0,0,0,0,0]]},
  greatsword:{ms:940,frames:[[0,-.65,-.66,0,0,0],[.32,-1.25,-1.96,-.12,.13,.055],[.57,.02,.68,.23,-.22,0],[.8,-.38,-.29,-.1,.1,0],[1,0,0,0,0,0]]},
  crossbow:{ms:730,frames:[[0,-.41,-.5,0,0,0],[.34,-1.46,-1.38,0,0,0],[.56,-1.21,-1.54,.08,-.12,.018],[.75,-.92,-1,0,0,0],[1,0,0,0,0,0]]},
  wand:{ms:570,color:0xb0cfeb,frames:[[0,-.15,-.51,0,0,0],[.32,-.31,-1.68,0,0,.045],[.63,-.24,-.91,0,0,.01],[1,0,0,0,0,0]]},
};

function getClip(skill,method){
  if(skill==='Fishing'&&method==='pot')return {...net,ms:1450,frames:[[0,-.3,-.3,0,0,0],[.3,-1.2,-1.2,.2,-.2,-.12],[.7,-.8,-.8,0,0,.05],[1,0,0,0,0,0]]};if(skill==='Fishing'&&method==='net')return net;
  if(skill==='Fishing'&&method==='spear')return spear;
  if(skill==='Hitpoints'&&method==='flinch')return flinch;
  if(skill==='Ranged'&&method==='crossbow')return weaponClips.crossbow;
  if(skill==='Magic'&&method==='wand')return weaponClips.wand;
  if((skill==='Attack'||skill==='Strength')&&Object.hasOwn(weaponClips,method))return weaponClips[method];
  return clips[skill];
}

const templates=new Map();
const wood=new T.MeshStandardMaterial({color:0x8d6847,roughness:1});
const iron=new T.MeshStandardMaterial({color:0xb1b4a0,roughness:.78});
const bronze=new T.MeshStandardMaterial({color:0xb79668,roughness:.88});
const cloth=new T.MeshStandardMaterial({color:0xa69a75,roughness:1});
const stone=new T.MeshStandardMaterial({color:0x81abac,roughness:.82});
const herbs=new T.MeshStandardMaterial({color:0x789961,roughness:.83});
const ember=new T.MeshBasicMaterial({color:0xffaa62});
const rope=new T.LineBasicMaterial({color:0xc8b884});

function propMesh(group,geometry,material,x=0,y=0,z=0){
  const part=new T.Mesh(geometry,material);
  part.position.set(x,y,z);
  group.add(part);
  return part;
}
function block(group,w,h,d,material,x=0,y=0,z=0){
  return propMesh(group,new T.BoxGeometry(w,h,d),material,x,y,z);
}
function handle(group,length){
  propMesh(group,new T.CylinderGeometry(.022,.035,length,5),wood,0,length*.38);
}

function makeProp(kind){
  if(templates.has(kind))return templates.get(kind).clone();
  const group=new T.Group();
  if(kind==='axe'||kind==='pick'||kind==='hoe'){
    handle(group,.84);
    const shape=new T.Shape();
    if(kind==='pick'){
      shape.moveTo(-.34,-.15);shape.lineTo(-.17,.07);shape.lineTo(.11,.08);shape.lineTo(.32,-.14);
      shape.lineTo(.13,-.04);shape.lineTo(-.14,-.05);
    }else if(kind==='hoe'){
      shape.moveTo(-.18,-.03);shape.lineTo(.28,-.025);shape.lineTo(.27,-.13);shape.lineTo(-.17,-.11);
    }else{
      shape.moveTo(-.17,.04);shape.lineTo(.31,.13);shape.lineTo(.27,-.23);shape.lineTo(-.17,-.09);
    }
    shape.closePath();
    propMesh(group,new T.ExtrudeGeometry(shape,{depth:.062,bevelEnabled:false}),iron,0,.66,-.031);
  }else if(kind==='hammer'||kind==='mallet'){
    handle(group,.52);
    block(group,.35,.16,.16,kind==='hammer'?iron:wood,.05,.44);
    block(group,.065,.16,.166,bronze,-.1,.44);
  }else if(kind==='knife'||kind==='chisel'){
    handle(group,.24);
    const edge=propMesh(group,new T.ConeGeometry(.055,.26,4),iron,0,.24);
    edge.scale.z=.39;
  }else if(kind==='oar'||kind==='spear'||kind==='torch'){
    handle(group,kind==='torch' ? .45 : 1.25);
    if(kind==='spear')propMesh(group,new T.ConeGeometry(.069,.27,4),iron,0,1.15);
    if(kind==='oar')block(group,.21,.32,.049,wood,0,1.02);
    if(kind==='torch')propMesh(group,new T.OctahedronGeometry(.13,0),ember,0,.49).scale.y=1.46;
  }else if(kind==='net'||kind==='snare'){
    const points=[];
    const radius=kind==='net' ? .36 : .21;
    const sides=kind==='net'?10:8;
    for(let i=0;i<sides;i++){
      const angle=i/sides*Math.PI*2;
      const next=(i+1)/sides*Math.PI*2;
      const x=Math.cos(angle)*radius,z=Math.sin(angle)*radius;
      points.push(x,.17,z,Math.cos(next)*radius,.17,Math.sin(next)*radius);
      points.push(x,.17,z,0,-.14,0);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    group.add(new T.LineSegments(geometry,rope));
  }else if(kind==='pan'){
    propMesh(group,new T.CylinderGeometry(.22,.2,.048,9),iron,0,.13,.22);
    block(group,.075,.04,.27,wood,0,.13,-.02);
  }else if(kind==='vial'){
    propMesh(group,new T.SphereGeometry(.118,7,5),herbs,0,.12);
    propMesh(group,new T.CylinderGeometry(.04,.055,.12,5),stone,0,.242);
    block(group,.081,.055,.081,wood,0,.306);
  }else if(kind==='pouch'){
    propMesh(group,new T.DodecahedronGeometry(.14,0),cloth,0,.045).scale.y=1.2;
    propMesh(group,new T.CylinderGeometry(.071,.098,.055,6),bronze,0,.17);
  }else if(kind==='scroll'){
    block(group,.31,.2,.045,cloth,0,.12);
    const roll=propMesh(group,new T.CylinderGeometry(.043,.043,.34,7),bronze,0,.225);
    roll.rotation.z=Math.PI/2;
  }else{
    const rune=propMesh(group,new T.OctahedronGeometry(.14,0),kind==='rune'?stone:bronze,0,.13);
    rune.scale.z=.41;
  }
  templates.set(kind,group);
  return group.clone();
}

const sparkGeometry=new T.OctahedronGeometry(.045,0);
const ringGeometry=new T.RingGeometry(.34,.39,18).rotateX(-Math.PI/2);

function makeRig(avatar){
  const anchor=new T.Group();
  anchor.position.set(0,-.52,.081);
  avatar.arms[1].add(anchor);
  const effect=new T.Group();
  const material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide});
  const ring=new T.Mesh(ringGeometry,material);
  ring.position.y=.07;
  effect.add(ring);
  const sparks=Array.from({length:6},()=>new T.Mesh(sparkGeometry,material));
  effect.add(...sparks);
  effect.visible=false;
  avatar.g.add(effect);
  return {anchor,effect,ring,sparks,material,prop:null};
}

export function startSkillMotion(avatar,skill,method,now){
  const clip=getClip(skill,method);
  if(!clip)return;
  if(avatar.skillMotion&&now<avatar.skillMotion.started+avatar.skillMotion.clip.ms){
    if(skill==='Slayer')avatar.queuedSkill={clip,skill};
    if(method==='flinch'||skill==='Slayer')return;
  }
  avatar.skillMotion={clip,skill,started:now};
}

function pose(actor,frames,progress){
  const i=frames.findIndex(frame=>frame[0]>=progress);
  const after=frames[i<0?frames.length-1:i];
  const before=frames[Math.max(0,(i<0?frames.length-1:i)-1)];
  const mix=after[0]===before[0]?0:(progress-before[0])/(after[0]-before[0]);
  actor.arms[0].rotation.x=T.MathUtils.lerp(before[1],after[1],mix);
  actor.arms[1].rotation.x=T.MathUtils.lerp(before[2],after[2],mix);
  actor.legs[0].rotation.x=T.MathUtils.lerp(before[3],after[3],mix);
  actor.legs[1].rotation.x=T.MathUtils.lerp(before[4],after[4],mix);
  actor.g.position.y=T.MathUtils.lerp(before[5],after[5],mix);
}

export function applySkillMotion(actor,player,moving,now){
  actor.g.position.y=0;
  let motion=actor.skillMotion;
  if(motion&&now-motion.started>=motion.clip.ms){
    motion=actor.queuedSkill?{...actor.queuedSkill,started:now}:null;
    actor.skillMotion=motion;
    actor.queuedSkill=null;
  }
  const sailing=player.sailing&&!motion;
  if(sailing)motion={clip:clips.Sailing,started:now-now%clips.Sailing.ms};
  let rig=actor.skillRig;
  if(!motion||moving||!actor.g.visible){
    if(rig){rig.anchor.visible=false;rig.effect.visible=false}
    return;
  }

  rig??=actor.skillRig=makeRig(actor);
  const {clip,started}=motion;
  const progress=T.MathUtils.clamp((now-started)/clip.ms,0,1);
  pose(actor,clip.frames,progress);
  if(rig.prop!==clip.prop){
    rig.anchor.clear();
    if(clip.prop)rig.anchor.add(makeProp(clip.prop));
    rig.prop=clip.prop;
  }
  rig.anchor.visible=!!clip.prop;
  if(clip.prop)for(const weapon of Object.values(actor.weaponParts))weapon.visible=false;
  rig.anchor.scale.setScalar(clip.prop==='net'?1+Math.sin(Math.PI*progress)*.36:1);

  rig.effect.visible=!!clip.color&&progress>.4;
  if(!rig.effect.visible)return;
  const spread=(progress-.4)/.6;
  rig.material.color.setHex(clip.color);
  rig.material.opacity=.85*(1-spread);
  rig.ring.visible=!!clip.ring;
  rig.ring.scale.setScalar(.7+spread*2.2);
  for(const [i,spark] of rig.sparks.entries()){
    const angle=i/rig.sparks.length*Math.PI*2;
    const radius=.22+spread*.6;
    spark.position.set(Math.sin(angle)*radius,.4+spread*(.4+i*.13),Math.cos(angle)*radius);
  }
}

export function destroySkillMotion(actor){
  actor.skillRig?.material.dispose();
}
