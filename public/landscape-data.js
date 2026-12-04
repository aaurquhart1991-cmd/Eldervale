import {regions,regionalSites} from './world-data.js';

export const millpond = [
  [-22.8,17.1],[-19.5,16.15],[-14.2,16.7],[-8.6,16.1],[-3.4,16.55],[-1.2,18.1],
  [-1.7,21.3],[-3.1,23.1],[-7.8,23.8],[-13.6,23.25],[-19.2,23.9],[-22.5,22.55],
];

export const townRoads = [
  [[0,-37],[.4,-20],[0,-7],[-.3,5],[.5,13],[2.7,24],[2.2,33]],
  [[-29,-.4],[-20,.55],[-9,1.2],[0,.25],[10,-.3],[18,.65],[31,1.8]],
  [[0,8],[-4.5,9.2],[-12.8,13.1],[-22.9,14.9]],
  [[4,8.8],[8.8,9.8],[13.2,12.1],[17.2,15.8],[22.2,17.8],[28.4,23.2]],
];

const regionalTrails = regions.slice(1).map((region,i)=>{
  const distance=Math.hypot(region.x,region.z);
  const ux=region.x/distance, uz=region.z/distance;
  const bend=[65,-92,105,-105,115,-88][i];
  return {
    id:region.id,
    points:[
      [ux*18,uz*18],[ux*49-uz*6,uz*49+ux*6],
      [region.x*.24-uz*bend,region.z*.24+ux*bend],
      [region.x*.44-uz*bend*.72,region.z*.44+ux*bend*.72],
      [region.x*.63+uz*bend*.65,region.z*.63-ux*bend*.65],
      [region.x*.85+uz*bend*.38,region.z*.85-ux*bend*.38],
      [region.x,region.z],
    ],
  };
});

export const trails=[...regionalTrails,...regionalSites.map(site=>{const r=regions.find(r=>site.id.startsWith(r.id+'-'));return {id:site.id,points:[[r.x,r.z],[site.x,site.z]]};})];
export function distanceToTrail(x,z,points){
  let distance=Infinity;
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1];
    const [bx,bz]=points[i];
    const dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    distance=Math.min(distance,Math.hypot(x-ax-t*dx,z-az-t*dz));
  }
  return distance;
}

// Shared terrain colors let the atlas and the ground show the same broad woodland and heath.
export function terrainColor(x,z){
  const woodland=Math.sin(x*.0027+Math.cos(z*.0032))*.48+Math.cos(z*.0041-x*.0019)*.52;
  const heath=Math.sin(x*.005+z*.0036)*Math.cos(x*.003-z*.004)*.5;
  const fields=Math.max(0,1-Math.hypot(x,z)/310);
  const palette=[[105,109,66],[83,112,77],[105,116,112],[135,103,68],[115,77,59],[91,90,119],[106,103,135]];const nearest=regions.reduce((best,r,i)=>Math.hypot(x-r.x,z-r.z)<best.d?{i,d:Math.hypot(x-r.x,z-r.z)}:best,{i:0,d:Infinity});const tint=palette[nearest.i]??palette[0];const mix=Math.max(0,1-nearest.d/650)*.65;
  return [
    Math.round(tint[0]*mix+(1-mix)*(91+woodland*10+heath*19+fields*19)),
    Math.round(tint[1]*mix+(1-mix)*(100+woodland*11-heath*8+fields*9)),
    Math.round(tint[2]*mix+(1-mix)*(57+woodland*8-heath*3+fields*4)),
  ];
}
