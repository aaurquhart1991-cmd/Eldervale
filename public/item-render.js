import * as T from 'three';
import {equipment} from './world-data.js';
let renderer,scene,camera,failed=false;
const cache=new Map();
function init(){
 renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(160,160,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 scene=new T.Scene();camera=new T.OrthographicCamera(-1.5,1.5,1.5,-1.5,.1,20);
 scene.add(new T.HemisphereLight(0xffeed5,0x657080,2.1));
 for(const [x,y,z,c,i] of [[3,5,4,0xffe6c3,4],[-4,2,1,0xaacfff,2],[0,3,-4,0xffffff,3]]){const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);}
}
function build(name){
 const data=equipment[name],g=new T.Group(),tier=Math.min(1,(data?.level||1)/80);
 const metal=new T.MeshStandardMaterial({color:data?.color??0xa9b1b4,metalness:.72,roughness:.38-tier*.15});
 const edge=new T.MeshStandardMaterial({color:tier>.7?0xe8bd6b:0xd7dce0,metalness:.65,roughness:.25});
 const leather=new T.MeshStandardMaterial({color:0x493021,roughness:.88});
 const gold=new T.MeshStandardMaterial({color:0xd6a132,metalness:.7,roughness:.28});
 function mesh(geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m;}
 function box(w,h,d,mat,x=0,y=0,z=0){return mesh(new T.BoxGeometry(w,h,d),mat,x,y,z);}
 function shape(points,depth,mat,x=0,y=0,z=0){const s=new T.Shape();points.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();return mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,steps:1}),mat,x,y,z);}
 const kind=data?.model??({Weapon:'sword',Head:'helm',Body:'plate',Legs:'greaves',Offhand:'shield'}[data?.slot]);
 if(['sword','dagger','greatsword'].includes(kind)){
 const h=kind==='dagger'?.78:kind==='greatsword'?1.85:1.4,w=.14+tier*.09;
 shape([[-w,0],[-w,h*.78],[0,h],[w,h*.78],[w,0]],.07,metal,0,-.3);
 shape([[0,0],[0,h], [w,h*.78],[w,0]],.018,edge,0,-.3,.075);
 box(.55+tier*.3,.09,.17,gold,0,-.38);
 mesh(new T.CylinderGeometry(.075,.075,.43,12),leather,0,-.65);
 for(let i=0;i<7;i++)mesh(new T.TorusGeometry(.078,.012,5,16),edge,0,-.48-i*.055).rotation.x=Math.PI/2;
 mesh(new T.SphereGeometry(.12,12,8),gold,0,-.9);
 g.rotation.z=-.68;
 }else if(kind==='axe'||kind==='mace'||kind==='staff'||kind==='wand'){
 mesh(new T.CylinderGeometry(.07,.09,1.9,12),leather,0,-.1);
 if(kind==='axe')shape([[-.05,-.25],[.48,-.42],[.62,-.05],[.55,.42],[-.05,.22]],.13,metal,0,.65);
 else mesh(new T.IcosahedronGeometry(.32,kind==='mace'?0:1),metal,0,.85);
 for(let i=0;i<5;i++)mesh(new T.TorusGeometry(.08,.018,6,16),edge,0,-.7+i*.07).rotation.x=Math.PI/2;
 g.rotation.z=-.6;
 }else if(kind==='helm'){
 mesh(new T.SphereGeometry(.64,32,20,0,Math.PI*2,0,Math.PI*.57),metal,0,.12);
 shape([[-.61,.3],[.61,.3],[.52,-.5],[.18,-.64],[.13,-.14],[-.13,-.14],[-.18,-.64],[-.52,-.5]],.12,metal,0,0,.38);
 box(1.05,.08,.08,leather,0,.08,.54);box(.1,.65,.12,edge,0,-.05,.57);
 }else if(kind==='shield'){
 shape([[-.68,.7],[.68,.7],[.6,-.25],[0,-.85],[-.6,-.25]],.13,edge);
 shape([[-.55,.57],[.55,.57],[.48,-.2],[0,-.67],[-.48,-.2]],.08,metal,0,0,.14);
 mesh(new T.SphereGeometry(.22,20,12),gold,0,.04,.24).scale.z=.45;
 }else if(kind==='plate'){
 shape([[-.45,.65],[-.8,.35],[-.53,.04],[-.45,-.65],[.45,-.65],[.53,.04],[.8,.35],[.45,.65],[.2,.48],[-.2,.48]],.3,metal);
 for(let i=0;i<4;i++)box(.83,.07,.1,edge,0,-.22-i*.12,.34);
 for(const s of [-1,1])mesh(new T.SphereGeometry(.28,16,12),metal,s*.65,.38,.12).scale.set(1,.65,.8);
 }else if(kind==='greaves'){
 for(const s of [-1,1]){shape([[-.27,.8],[.27,.8],[.22,-.65],[-.22,-.65]],.22,metal,s*.32);mesh(new T.SphereGeometry(.25,16,12),edge,s*.32,.02,.23).scale.set(1,.75,.45);box(.44,.2,.5,metal,s*.32,-.72,.12);}
 }else if(name==='Coins'){
 for(let i=0;i<7;i++){const m=mesh(new T.CylinderGeometry(.42,.42,.09,40),gold,-.28,i*.09-.4,0);mesh(new T.TorusGeometry(.34,.018,6,40),edge,-.28,i*.09-.35,0).rotation.x=Math.PI/2;}
 const coin=mesh(new T.CylinderGeometry(.54,.54,.12,48),gold,.38,.05,.3);coin.rotation.x=.9;const ring=new T.Mesh(new T.TorusGeometry(.44,.025,8,48),gold);ring.rotation.x=Math.PI/2;ring.position.y=.07;coin.add(ring);
 }else {metal.dispose();edge.dispose();leather.dispose();gold.dispose();return null;}
 for(const m of [metal,edge,leather,gold])if(!g.children.some(c=>c.material===m))m.dispose();
 return g;
}
export function renderItem3D(name){
 if(cache.has(name))return cache.get(name);if(failed)return null;
 let g;
 try{g=build(name);if(!g)return null;if(!renderer)init();scene.add(g);
 const bounds=new T.Box3().setFromObject(g),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());g.position.sub(center);
 const extent=Math.max(size.x,size.y,size.z)*.68;camera.left=-extent;camera.right=extent;camera.top=extent;camera.bottom=-extent;camera.position.set(2.5,1.8,5);camera.lookAt(0,0,0);camera.updateProjectionMatrix();
 renderer.render(scene,camera);const url=renderer.domElement.toDataURL('image/png');cache.set(name,url);if(cache.size>180)cache.delete(cache.keys().next().value);return url;
 }catch(e){failed=true;return null;}finally{if(g){g.removeFromParent();const materials=new Set();g.traverse(o=>{if(o.isMesh){o.geometry.dispose();materials.add(o.material);}});materials.forEach(m=>m.dispose());}}
}
