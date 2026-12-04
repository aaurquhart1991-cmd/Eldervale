export const TICK_MS=600;
export function weaponTicks(model,style){if(style==='Magic')return 5;if(model==='crossbow')return 5;if(model==='bow')return 4;if(model==='greatsword')return 6;if(model==='axe'||model==='mace')return 5;return 4;}
export function accuracy(attack,defence){attack=Math.max(0,attack);defence=Math.max(0,defence);return attack>defence?1-(defence+2)/(2*(attack+1)):attack/(2*(defence+1));}
export function maxHit(strength,bonus){return Math.max(0,Math.floor(.5+(strength+8)*(Math.max(0,bonus)+64)/640));}
export function rollHit({attack,defence,strength,bonus,cap,random=Math.random}){return random()<accuracy(attack,defence)?Math.floor(random()*((cap??maxHit(strength,bonus))+1)):0;}
