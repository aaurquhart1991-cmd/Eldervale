import * as T from 'three';
export function createAtmosphere(scene,sun,ambient){
 const count=900,positions=new Float32Array(count*6),seeds=new Float32Array(count*3);
 let seed=731;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<seeds.length;i++)seeds[i]=rand();
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
 const material=new T.LineBasicMaterial({color:0xb7d1e3,transparent:true,opacity:.36,depthWrite:false});
 const rain=new T.LineSegments(geometry,material);rain.frustumCulled=false;rain.visible=false;scene.add(rain);
 const mistGeo=new T.BufferGeometry(),mistPos=new Float32Array(120*3);mistGeo.setAttribute('position',new T.BufferAttribute(mistPos,3).setUsage(T.DynamicDrawUsage));const mist=new T.Points(mistGeo,new T.PointsMaterial({color:0xd4dfce,size:.12,transparent:true,opacity:.32,depthWrite:false}));mist.frustumCulled=false;mist.visible=false;scene.add(mist);
 const day=new T.Color(0x969c7d),night=new T.Color(0x202c46),storm=new T.Color(0x697987),warm=new T.Color(0xffe9ca),cool=new T.Color(0x9bb7ff),sky=new T.Color();
 let last=-Infinity,weather='Clear';
 return function update(t,pos,zone,quality){
 const now=Date.now(),phase=(now%1200000)/1200000,light=Math.max(0,Math.sin(phase*Math.PI*2)),outside=!zone||zone==='surface';
 const slot=Math.floor(now/180000)%7;weather=slot===2?'Rain':slot===5?'Thunderstorm':slot===6?'Fog':'Clear';
 const wet=weather==='Rain'||weather==='Thunderstorm',flash=weather==='Thunderstorm'&&now%17000<100;
 if(t-last>120||flash){last=t;sky.copy(night).lerp(day,.18+light*.82);if(outside&&weather!=='Clear')sky.lerp(storm,.55);if(!outside)sky.setHex(0x34313a);
 scene.background.copy(sky);scene.fog.color.copy(sky);scene.fog.near=outside?(weather==='Fog'?12:wet?30:44):44;scene.fog.far=outside?(weather==='Fog'?42:wet?76:106):106;
 sun.intensity=outside?(.22+light*1.46)*(wet?.62:1)+(flash?2:0):.9;sun.color.copy(cool).lerp(warm,outside?light:.8);ambient.intensity=outside?.65+light*.97:1.35;}
 rain.visible=outside&&wet&&quality!=='Low';if(rain.visible){const n=quality==='Medium'?300:quality==='Ultra'?900:600;geometry.setDrawRange(0,n*2);for(let i=0;i<n;i++){const x=pos.x+(seeds[i*3]-.5)*34,z=pos.z+(seeds[i*3+1]-.5)*34,y=((seeds[i*3+2]*18-t*.012)%18+18)%18,j=i*6;positions[j]=x;positions[j+1]=y;positions[j+2]=z;positions[j+3]=x+.16;positions[j+4]=y+.65;positions[j+5]=z+.07;}geometry.attributes.position.needsUpdate=true;}
 mist.visible=outside&&quality!=='Low'&&(weather==='Fog'||weather==='Clear');if(mist.visible){for(let i=0;i<120;i++){mistPos[i*3]=pos.x+((seeds[i*3]*32+t*.0007)%32)-16;mistPos[i*3+1]=.25+seeds[i*3+1]*2;mistPos[i*3+2]=pos.z+(seeds[i*3+2]-.5)*32;}mistGeo.attributes.position.needsUpdate=true;mist.material.opacity=weather==='Fog'?.38:.12;}
 return {weather:outside?weather:'Indoors',phase};
 };
}
