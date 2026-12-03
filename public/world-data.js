export const worldRadius = 2048;

const regionCenters = [
  {id:'elders-cross', name:'Elder’s Cross', x:0, z:10, color:0x70864e},
  {id:'oakwatch', name:'Oakwatch', x:-188, z:-132, color:0x667d48, tree:'Oak', foe:'Grove bandit', hp:34},
  {id:'willowmere', name:'Willowmere', x:-230, z:212, color:0x597e5e, tree:'Willow', foe:'Mire sentinel', hp:56},
  {id:'mapleridge', name:'Amber Ridge', x:98, z:-315, color:0x7f784b, tree:'Maple', foe:'Ridge marauder', hp:78},
  {id:'yewhollow', name:'Yew Hollow', x:266, z:-118, color:0x507456, tree:'Yew', foe:'Hollow warden', hp:108},
  {id:'starfall', name:'Starfall Reach', x:339, z:287, color:0x5b716e, tree:'Magic', foe:'Starfall keeper', hp:155},
  {id:'cinderwatch', name:'Cinderwatch', x:-139, z:394, color:0x846c4f, tree:'Yew', foe:'Cinder drake', hp:130},
];

export const regions = regionCenters.map((region,index)=>index===0?region:{
  ...region, x:region.x*4, z:region.z*4,
});

export const trees = {
  Common:{level:1, item:'Logs', xp:25, height:3.2, bark:0x70533a, leaves:[0x436c38,0x688940,0x82984b]},
  Oak:{level:15, item:'Oak logs', xp:38, height:4.3, bark:0x70513a, leaves:[0x405e31,0x54783a,0x74833c]},
  Willow:{level:30, item:'Willow logs', xp:68, height:4.5, bark:0x776852, leaves:[0x527343,0x72994c,0x8aa45a]},
  Maple:{level:45, item:'Maple logs', xp:100, height:4.6, bark:0x754a37, leaves:[0x975132,0xbd703c,0xcd9a4c]},
  Yew:{level:60, item:'Yew logs', xp:175, height:5.4, bark:0x5b4b3c, leaves:[0x284d42,0x365f48,0x4b7251]},
  Magic:{level:75, item:'Magic logs', xp:250, height:5.9, bark:0x565169, leaves:[0x375d69,0x478b9c,0x76c1b4]},
};

export const armorTiers = [
  {name:'Bronze', level:1, bonus:2, price:30, color:0x9e6849, weapon:3, weaponPrice:25},
  {name:'Iron', level:10, bonus:4, price:100, color:0x768085, weapon:6, weaponPrice:100},
  {name:'Steel', level:20, bonus:5, price:225, color:0xb1bec9, weapon:10, weaponPrice:250},
  {name:'Mithril', level:30, bonus:6, price:400, color:0x658ac1, weapon:14, weaponPrice:600},
  {name:'Adamant', level:40, bonus:9, price:800, color:0x6e956b, weapon:20, weaponPrice:1200},
  {name:'Rune', level:50, bonus:12, price:1200, color:0x53a5ae, weapon:26, weaponPrice:1800},
  {name:'Dragon', level:60, bonus:15, color:0xb24841, weapon:32, drop:'Cinder drake', chance:.06},
  {name:'Dawnforged', level:70, bonus:18, color:0xd8ae58, weapon:37, drop:'Cinder drake', chance:.005},
  {name:'Hollowglass', level:75, bonus:20, color:0x8fa7df, weapon:40, drop:'Hollow warden', chance:.005},
  {name:'Starwoven', level:80, bonus:22, color:0xa479ce, weapon:44, drop:'Starfall keeper', chance:.005},
];

export const setPieces = ['helm','plate','greaves','shield','sword'];
const slots = ['Head','Body','Legs','Offhand','Weapon'];

export const equipment = Object.fromEntries(armorTiers.flatMap(tier => setPieces.map((piece,index)=>{
  const shopPrice = tier.price ? [tier.price, tier.price*2+5, tier.price+15, tier.price+10,tier.weaponPrice][index] : null;
  return [tier.name+' '+piece,{
    slot:slots[index],
    bonus:[tier.bonus,tier.bonus+2,Math.max(1,tier.bonus-1),tier.bonus+1,tier.weapon][index],
    shopPrice, level:tier.level, color:tier.color,
  }];
})));
equipment.Shortbow = {slot:'Weapon',bonus:3,shopPrice:40,level:1};
equipment['Oak staff'] = {slot:'Weapon',bonus:4,shopPrice:50,level:1};

export const meleeRange = 1.8;
export const combatWeapons = {
  Shortbow:{style:'Ranged', range:9, kind:'arrow'},
  'Oak staff':{style:'Magic', range:11, kind:'magic'},
};
