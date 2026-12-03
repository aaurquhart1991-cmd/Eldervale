import {buildings} from './public/town-data.js';
import {worldRadius} from './public/world-data.js';

const obstacles = [
  ...Object.values(buildings).map(({x,z})=>[x-2.2,z-2.2,x+2.2,z+2.2]),
  [-23,16,-1,24],
];

export function blocked(x,z){
  return obstacles.some(([left,top,right,bottom])=>x>left&&x<right&&z>top&&z<bottom);
}

export function clear([x,z],[tx,tz]){
  return obstacles.every(([left,top,right,bottom])=>{
    const dx=tx-x, dz=tz-z;
    if(Math.max(x,tx)<=left||Math.min(x,tx)>=right||Math.max(z,tz)<=top||Math.min(z,tz)>=bottom)return true;
    const xTimes=dx?[(left-x)/dx,(right-x)/dx]:[-Infinity,Infinity];
    const zTimes=dz?[(top-z)/dz,(bottom-z)/dz]:[-Infinity,Infinity];
    return Math.max(0,Math.min(...xTimes),Math.min(...zTimes))>=Math.min(1,Math.max(...xTimes),Math.max(...zTimes));
  });
}

const corners = obstacles.flatMap(([left,top,right,bottom])=>[
  [left-.25,top-.25],[left-.25,bottom+.25],[right+.25,top-.25],[right+.25,bottom+.25],
]);
const distance = ([x,z],[tx,tz])=>Math.hypot(tx-x,tz-z);

export function route(x,z,tx,tz){
  const start=[x,z];
  let end=[tx,tz];
  if(blocked(...end)){
    const [left,top,right,bottom]=obstacles.find(([l,t,r,b])=>tx>l&&tx<r&&tz>t&&tz<b);
    end=[[left-.25,tz],[right+.25,tz],[tx,top-.25],[tx,bottom+.25]]
      .sort((a,b)=>distance(a,[tx,tz])-distance(b,[tx,tz]))[0];
  }
  if(clear(start,end))return [end];

  const points=[start,end,...corners];
  const costs=points.map(()=>Infinity);
  const previous=points.map(()=>-1);
  const pending=new Set(points.keys());
  costs[0]=0;
  while(pending.size){
    const current=[...pending].reduce((a,b)=>costs[a]<=costs[b]?a:b);
    if(!Number.isFinite(costs[current]))return [];
    if(current===1)break;
    pending.delete(current);
    for(const next of pending){
      const candidate=costs[current]+distance(points[current],points[next]);
      if(candidate<costs[next]&&clear(points[current],points[next])){
        costs[next]=candidate;
        previous[next]=current;
      }
    }
  }
  const path=[];
  for(let i=1;i>0;i=previous[i])path.unshift(points[i]);
  return path;
}

export function bound(value){
  return Math.max(-worldRadius,Math.min(worldRadius,value));
}
