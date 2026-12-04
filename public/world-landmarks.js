import * as T from 'three';
import {regions} from './world-data.js';
import {pixelTexture,ribbon} from './retro-scene.js';
export function createLandmarks(surface){
 const root=new T.Group();surface.add(root);
 const rockGeo=new T.IcosahedronGeometry(1,1),rockMat=new T.MeshStandardMaterial({color:0x77746c,roughness:1,flatShading:true});
 const wood=new T.MeshStandardMaterial({color:0x62452e,roughness:.95});
 const waterMap=pixelTexture(128,128,ctx=>{ctx.fillStyle='#548c99';ctx.fillRect(0,0,128,128);for(let i=0;i<90;i++){ctx.strokeStyle=i%2?'#8dbbc2':'#426f80';ctx.beginPath();ctx.moveTo(i*37%128,i*19%128);ctx.lineTo(i*37%128+2,i*19%128+12);ctx.stroke();}});
 const water=new T.MeshStandardMaterial({map:waterMap,color:0xb5d7dc,roughness:.3,metalness:.1,side:T.DoubleSide});
 const fallsMap=waterMap.clone();fallsMap.needsUpdate=true;
 const fallsMat=water.clone();fallsMat.map=fallsMap;
 const groups=[];
 function mesh(parent,geo,mat,x,y,z){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.receiveShadow=true;parent.add(m);return m;}
 for(const [i,region] of regions.entries()){
 const group=new T.Group();group.position.set(region.x+65,0,region.z+45);root.add(group);groups.push(group);
 for(let j=0;j<14;j++){const angle=j*2.39996;const radius=5+j*.7;const m=mesh(group,rockGeo,rockMat,Math.cos(angle)*radius,1.5+j%4,Math.sin(angle)*radius);m.scale.set(2+j%3,3+j%5,2+j%4);m.rotation.y=angle;}
 if(i===0||region.id==='willowmere'){
 const stream=ribbon([[-15,-5],[-9,-2],[-3,1],[2,4],[8,6],[15,9]],3,.055,water);group.add(stream);
 const cliff=mesh(group,rockGeo,rockMat,-15,2.4,-6);cliff.scale.set(3.2,3.4,2.2);
 const fall=mesh(group,new T.PlaneGeometry(2.3,4.5),fallsMat,-15,2.3,-4.2);
 const bridge=new T.Group();bridge.position.set(2,.22,4);bridge.rotation.y=-.45;group.add(bridge);
 for(let k=0;k<10;k++)mesh(bridge,new T.BoxGeometry(.38,.14,2.2),wood,(k-4.5)*.39,0,0);
 for(const side of [-1,1]){mesh(bridge,new T.BoxGeometry(4,.12,.12),wood,0,.8,side);for(const x of [-1.8,0,1.8])mesh(bridge,new T.BoxGeometry(.12,.85,.12),wood,x,.4,side);}
 }
 }
 return (t,pos)=>{waterMap.offset.y=-t*.00015;fallsMap.offset.y=t*.00045;for(const group of groups)group.visible=Math.hypot(pos.x-group.position.x,pos.z-group.position.z)<120;};
}
