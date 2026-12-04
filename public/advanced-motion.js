const clamp=(x)=>Math.max(0,Math.min(1,x));
export function startAttack(a,kind,now){a.actionMotion={kind,start:now};}
export function locomotion(a,p,moving,t){
 const running=moving&&p.run&&p.energy>0,rate=running?.017:.010,amp=running?.82:.52;
 for(let i=0;i<2;i++){const phase=t*rate+i*Math.PI;const leg=a.legs[i],arm=a.arms[i];leg.rotation.x+=( (moving?Math.sin(phase)*amp:0)-leg.rotation.x)*.24;arm.rotation.x+=((moving?-Math.sin(phase)*amp*.8:Math.sin(t*.002+i)*.035)-arm.rotation.x)*.24;}
 a.g.position.y=moving?Math.abs(Math.sin(t*rate))*(running?.075:.035):Math.sin(t*.002)*.012;
 a.g.rotation.x=running?.09:0;
}
export function combatMotion(a,p,moving,t){
 const action=a.actionMotion;
 if(action){const f=clamp((t-action.start)/650);if(f>=1)a.actionMotion=null;else{
 const wind=Math.sin(f*Math.PI),swing=Math.sin(f*Math.PI*2),r=a.arms[1],l=a.arms[0];
 switch(action.kind){
 case 'axe':r.rotation.x=-.35-1.9*wind;r.rotation.z=.5*swing;break;
 case 'mace':r.rotation.x=-.4-2.2*wind;r.rotation.y=.25*swing;break;
 case 'greatsword':r.rotation.x=-.5-1.5*wind;l.rotation.x=r.rotation.x;l.rotation.z=-.35;r.rotation.z=.35;break;
 case 'Magic':r.rotation.x=-.5-1.2*wind;l.rotation.x=-.6-.8*wind;l.rotation.z=-.35*wind;break;
 case 'Ranged':r.rotation.x=-1.15;l.rotation.x=-1.25;l.rotation.y=.4*wind;break;
 case 'unarmed':r.rotation.x=-1.7*wind;l.rotation.x=-.5;break;
 }
 }}
 if(t<(a.recoilUntil||0)){const f=clamp((a.recoilUntil-t)/300);a.g.rotation.x=-.17*f;if(a.shield.visible){a.arms[0].rotation.x=-.95*f;a.arms[0].rotation.z=-.18*f;}}
 if(t<(a.defeatUntil||0)){const f=clamp((a.defeatUntil-t)/650);a.g.rotation.z=1.25*Math.sin(f*Math.PI); }else a.g.rotation.z=0;
}
