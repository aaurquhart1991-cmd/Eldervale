// Selected original Blender Euler curves, rounded to five decimal places.
// Approximate retarget to the existing rigid shoulder groups; source frame rate assumed 24 fps.
const clips=[
{R:[[[2,-.7854],[4,-.26428],[10,.11428],[16,-.60177],[26,-.7854]],[[2,0],[4,-.22897],[10,-.39531],[16,.65727],[26,0]],[[2,0],[4,-.40958],[10,-.70712],[16,.84127],[26,0]]],L:[[[2,-.7854],[10,-.7099],[16,-.76802],[26,-.7854]],[[2,0],[10,-.10113],[16,.1843],[26,0]],[[2,0],[10,-.12908],[16,.18752],[26,0]]]},
{R:[[[2,-.7854],[4,-.73028],[10,-.4595],[16,.68321],[26,-.7854]],[[2,0],[4,-.17864],[10,-.30841],[16,.32042],[26,0]],[[2,0],[4,.80879],[10,1.39633],[16,.2351],[26,0]]],L:[[[2,-.7854],[10,-.77759],[16,-.78079],[26,-.7854]],[[2,0],[10,.12435],[16,-.09569],[26,0]],[[2,0],[10,.12533],[16,-.09614],[26,0]]]}
];
const idle={R:[[[2,-.7854],[32,-.7854]],[[2,0],[32,0]],[[2,0],[32,0]]],L:[[[2,-.7854],[32,-.7854]],[[2,0],[32,0]],[[2,0],[32,0]]]};
function sample(keys,f){for(let i=1;i<keys.length;i++){const [b,y]=keys[i],[a,x]=keys[i-1];if(f<=b){const t=Math.max(0,Math.min(1,(f-a)/(b-a)));return x+(y-x)*t*t*(3-2*t);}}return keys.at(-1)[1];}
export function startSword(actor,now){actor.swordAttack={start:now,clip:actor.nextSword||0};actor.nextSword=1-(actor.nextSword||0);}
export function applySword(actor,now,moving,armed){
 const attack=actor.swordAttack,elapsed=attack?now-attack.start:Infinity;
 if(elapsed>=1000)actor.swordAttack=null;
 const active=armed&&!moving&&!actor.skillMotion&&!actor.g.userData.hd;
 const clip=active?(elapsed<1000?clips[attack.clip]:idle):null;
 const frame=elapsed<1000?2+elapsed*.024:2+(now%1250)*.024;
 for(const [i,side] of [[0,'L'],[1,'R']]){
 const arm=actor.arms[i];arm.rotation.y=0;arm.rotation.z=0;
 if(clip){const v=clip[side].map(k=>sample(k,frame));arm.rotation.x=v[0];arm.rotation.y=v[2];arm.rotation.z=v[1];}
 }
}
