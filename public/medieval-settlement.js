import * as T from 'three';
import {buildings} from './town-data.js';
import {masonryTexture,pixelTexture} from './retro-scene.js';
export function createSettlement(surface){
 const town=new T.Group();surface.add(town);
 const stone=new T.MeshStandardMaterial({color:0xa7a29a,map:masonryTexture(),roughness:.95});
 const timber=new T.MeshStandardMaterial({color:0x67452d,roughness:1});
 const iron=new T.MeshStandardMaterial({color:0x42474a,metalness:.55,roughness:.55});
 const cloth=[0x943e36,0x355d78,0xa28b43].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide}));
 const smoke=[],banners=[],guards=[];
 function box(parent,w,h,d,mat,x,y,z){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
 for(const side of [-1,1]){
 for(let x=5;x<=29;x+=4){box(town,4,3,1.1,stone,x*side,1.5,-35);for(let k=0;k<3;k++)box(town,.7,.65,1.15,stone,x*side+(k-1)*1.3,3.3,-35);}
 const tower=box(town,3.4,5.2,3.4,stone,side*3.5,2.6,-35);
 for(let k=0;k<4;k++)box(town,.7,.7,3.5,stone,side*3.5+(k-1.5)*.85,5.5,-35);
 box(town,.22,4.4,.22,timber,side*1.9,2.2,-35);
 }
 box(town,4,1.05,1.2,stone,0,4.1,-35);
 for(let i=0;i<3;i++){
 const stall=new T.Group();stall.position.set(8+i*4,0,5.5);town.add(stall);
 box(stall,2.6,.85,1.4,timber,0,.45,0);
 for(const x of [-1.2,1.2])for(const z of [-.65,.65])box(stall,.12,2.3,.12,timber,x,1.15,z);
 const roof=box(stall,2.85,.08,1.8,cloth[i],0,2.3,0);roof.rotation.x=.13;
 for(let j=0;j<5;j++)box(stall,.28,.25,.32,j%2?timber:iron,(j-2)*.45,1.02,0);
 }
 for(const [i,b] of Object.values(buildings).entries()){
 const signTexture=pixelTexture(256,96,ctx=>{ctx.fillStyle='#563b25';ctx.fillRect(0,0,256,96);ctx.strokeStyle='#d4b77b';ctx.lineWidth=5;ctx.strokeRect(5,5,246,86);ctx.fillStyle='#f0dfb3';ctx.font='bold 19px serif';ctx.textAlign='center';ctx.fillText(b.name,128,55,235);});
 const sign=new T.Mesh(new T.PlaneGeometry(1.9,.65),new T.MeshStandardMaterial({map:signTexture,side:T.DoubleSide}));sign.position.set(b.x,2.85,b.z+2.26);town.add(sign);
 const banner=box(town,.55,1.1,.035,cloth[i%3],b.x+1.65,2.55,b.z+2.4);banners.push(banner);
 const puff=new T.Mesh(new T.SphereGeometry(.25,7,5),new T.MeshBasicMaterial({color:0xb8b4a7,transparent:true,opacity:.25,depthWrite:false}));puff.position.set(b.x+1.2,5,b.z-.9);town.add(puff);smoke.push(puff);
 }
 for(const side of [-1,1]){
 const guard=new T.Group();town.add(guard);guard.position.set(side*4,0,-31);
 box(guard,.48,.65,.3,iron,0,.95,0);box(guard,.32,.32,.32,stone,0,1.48,0);box(guard,.2,.6,.2,timber,-.14,.3,0);box(guard,.2,.6,.2,timber,.14,.3,0);box(guard,.12,1.9,.12,timber,.4,.95,0);guards.push({guard,side});
 }
 return (t,pos,quality)=>{town.visible=Math.hypot(pos.x,pos.z)<115;if(!town.visible)return;for(const [i,p] of smoke.entries()){const f=(t*.00035+i*.17)%1;p.visible=quality!=='Low';p.position.y=5+f*2;p.scale.setScalar(.7+f*2);p.material.opacity=.25*(1-f);}for(const [i,b] of banners.entries())b.rotation.y=Math.sin(t*.002+i)*.18;for(const {guard,side} of guards){guard.position.z=-31+Math.sin(t*.0005+side)*2;guard.rotation.y=Math.cos(t*.0005+side)>0?0:Math.PI;}};
}
