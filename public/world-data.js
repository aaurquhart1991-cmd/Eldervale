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
  Oak:{level:15, item:'Oak logs', xp:37.5, height:4.3, bark:0x70513a, leaves:[0x405e31,0x54783a,0x74833c]},
  Willow:{level:30, item:'Willow logs', xp:67.5, height:4.5, bark:0x776852, leaves:[0x527343,0x72994c,0x8aa45a]},
  Maple:{level:45, item:'Maple logs', xp:100, height:4.6, bark:0x754a37, leaves:[0x975132,0xbd703c,0xcd9a4c]},
  Yew:{level:60, item:'Yew logs', xp:175, height:5.4, bark:0x5b4b3c, leaves:[0x284d42,0x365f48,0x4b7251]},
  Magic:{level:75, item:'Magic logs', xp:250, height:5.9, bark:0x565169, leaves:[0x375d69,0x478b9c,0x76c1b4]},
};

export const armorTiers = [
  {name:'Bronze', level:1, bonus:2, price:30, color:0x9e6849, weapon:3, weaponPrice:25},
  {name:'Iron', level:1, bonus:4, price:100, color:0x768085, weapon:6, weaponPrice:100},
  {name:'Steel', level:5, bonus:5, price:225, color:0xb1bec9, weapon:10, weaponPrice:250},
  {name:'Mithril', level:20, bonus:6, price:400, color:0x658ac1, weapon:14, weaponPrice:600},
  {name:'Adamant', level:30, bonus:9, price:800, color:0x6e956b, weapon:20, weaponPrice:1200},
  {name:'Rune', level:40, bonus:12, price:1200, color:0x53a5ae, weapon:26, weaponPrice:1800},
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
for(const tier of armorTiers){for(const [piece,slot] of [['gauntlets','Hands'],['boots','Feet']])equipment[tier.name+' '+piece]={slot,level:tier.level,bonus:Math.max(1,Math.floor(tier.bonus/3)),shopPrice:tier.price?Math.ceil(tier.price*.65):null,color:tier.color};}
for(const [name,slot,model] of [['Spellweaver hood','Head','hood'],['Spellweaver robe','Body','robe'],['Spellweaver leggings','Legs','skirt'],['Spellweaver gloves','Hands','cloth'],['Spellweaver boots','Feet','cloth']])equipment[name]={slot,model,skill:'Magic',level:30,bonus:2,shopPrice:450,color:0x8b75bd};
export const meleeRange = 1.8;
export const combatWeapons = {};

function addWeapon(name, {bonus,level,shopPrice,color,model,style,range,element}){
  equipment[name]={slot:'Weapon',bonus,level,shopPrice,color,model,
    skill:style??'Attack',category:style??'Melee'};
  if(style)combatWeapons[name]={style,range,element,kind:style==='Magic'?'magic':'arrow'};
}

for(const tier of armorTiers.filter(t=>t.price)){
  const weapons=[
    ['dagger','dagger',.75,.55],
    ['scimitar','sword',1.1,1.15],
    ['axe','axe',1.15,1.4],
    ['mace','mace',1.05,1.2],
    ['greatsword','greatsword',1.32,2],
  ];
  for(const [piece,model,power,price] of weapons){
    addWeapon(tier.name+' '+piece,{bonus:Math.max(1,Math.round(tier.weapon*power)),
      level:tier.level,shopPrice:Math.round(tier.weaponPrice*price),color:tier.color,model});
  }
}

for(const [index,name] of ['Shortbow','Ash longbow','Willow bow','Maple warbow','Yew recurve','Starwood bow','Iron crossbow','Runebound crossbow'].entries()){
  const bowLevels=[1,10,20,30,45,60,25,65];
  const bowPrices=[40,160,360,760,1500,3000,900,4200];
  addWeapon(name,{bonus:[3,6,9,13,19,27,12,31][index],level:bowLevels[index],
    shopPrice:bowPrices[index],color:[0xa47748,0xae9f80,0x7d9060,0xac7845,0x5f7444,0x9b75b6,0x979b9a,0x5c99a4][index],
    model:index>=6?'crossbow':'bow',style:'Ranged',range:[9,11,10,11,12,13,10,12][index]});
}

for(const [name,level,price,bonus,color,element] of [
  ['Oak staff',1,50,2,0x98704d,null],['Air staff',1,145,2,0xaac9d9,'Air rune'],
  ['Water staff',8,175,3,0x66a0c7,'Water rune'],['Earth staff',15,230,3,0x7b9961,'Earth rune'],
  ['Fire staff',20,320,4,0xc56b49,'Fire rune'],['Wisp wand',26,570,5,0x71c1b9,null],
  ['Stormglass staff',38,950,7,0x80a5df,'Air rune'],['Briarwood staff',44,1300,8,0x729b62,'Earth rune'],
  ['Frostvein staff',50,1850,10,0x81cad8,'Water rune'],['Emberheart staff',58,2400,12,0xce765b,'Fire rune'],
  ['Astral scepter',68,3650,15,0xb08dd7,null],['Nightglass wand',78,5350,18,0x9687ce,null],
]){
  addWeapon(name,{bonus,level,shopPrice:price,color,model:name.includes('wand')?'wand':'staff',
    style:'Magic',range:name.includes('wand')?9:11,element});
}

addWeapon('Infernal staff',{bonus:17,level:75,shopPrice:6200,color:0xd85a30,model:'staff',style:'Magic',range:11,element:'Fire rune'});
addWeapon('Dragon scimitar',{bonus:35,level:60,shopPrice:8500,color:0xb24841,model:'sword'});
addWeapon('Armadyl godsword',{bonus:48,level:75,shopPrice:22000,color:0xd8d4bb,model:'greatsword'});
equipment['Rune kiteshield']={...equipment['Rune shield'],shopPrice:2400};
equipment['Rune square shield']={...equipment['Rune shield'],shopPrice:2100};
addWeapon('Dragon spear',{bonus:34,level:60,shopPrice:7800,color:0xb24841,model:'spear'});
const combatArmorSlots=['Head','Body','Legs','Offhand'];
function addCombatArmor(style,sets){
  const magic=style==='Magic';
  const pieces=magic?['hood','robe','skirt','focus']:['coif','vest','leggings','buckler'];
  for(const [tier,level,price,color] of sets){
    for(const [i,piece] of pieces.entries()){
      equipment[tier+' '+piece]={slot:combatArmorSlots[i],level,shopPrice:price*[1,2,1.5,1.25][i],
        color,bonus:Math.max(1,Math.floor(level/(magic?14:10)))+(i===1?1:0),
        power:Math.floor(level/24)+(i===1?1:0),skill:style,category:style,
        model:magic?['hood','robe','skirt','focus'][i]:['coif','leather','leggings','buckler'][i]};
    }
  }
}

addCombatArmor('Ranged',[
  ['Trailhide',1,40,0x87704e],['Reedstalker',12,120,0x7e9360],['Duskhide',26,260,0x6e697a],
  ['Wyvernscale',42,560,0x5f8c7d],['Dunewing',55,960,0xaf8b55],['Frosttalon',66,1560,0x83a5b4],
  ['Nightquill',78,2440,0x666785],
]);
addCombatArmor('Magic',[
  ['Apprentice',1,40,0x737db1],['Mistweaver',10,100,0x82a7bd],['Briar sage',22,220,0x82935d],
  ['Ember scholar',34,400,0xa55e53],['Tidecaller',46,720,0x599aab],
  ['Astral keeper',60,1320,0x967ab8],['Void cantor',74,2280,0x604c80],
]);

export const runes = {
  'Air rune':{level:1,price:10},
  'Spark rune':{level:1,price:20},
  'Water rune':{level:5,price:20},
  'Earth rune':{level:12,price:25},
  'Fire rune':{level:18,price:30},
  'Surge rune':{level:28,price:55},
  'Veil rune':{level:38,price:75},
  'Astral rune':{level:55,price:95},
};

export const starterSpell = 'wind-dart';
export const spells = {
  'wind-dart':{name:'Wind Dart',level:1,power:3,color:0xb1e6e8,cost:{'Air rune':1,'Spark rune':1}},
  'tide-lance':{name:'Tide Lance',level:8,power:5,color:0x71bcf5,cost:{'Water rune':2,'Spark rune':1}},
  'stone-shard':{name:'Stone Shard',level:16,power:8,color:0xd1ab6e,cost:{'Earth rune':2,'Spark rune':1}},
  'ember-javelin':{name:'Ember Javelin',level:24,power:11,color:0xffa457,cost:{'Fire rune':2,'Spark rune':2}},
  'thunder-fork':{name:'Thunder Fork',level:36,power:15,color:0xe7d889,cost:{'Air rune':3,'Surge rune':1}},
  'thorn-snare':{name:'Thorn Snare',level:40,power:4,color:0x97d079,cost:{'Earth rune':2,'Veil rune':1},pvp:true,effect:'root'},
  'fog-brand':{name:'Fog Brand',level:48,power:8,color:0x89c4d2,cost:{'Water rune':3,'Veil rune':1},pvp:true,effect:'slow'},
  'frost-comet':{name:'Frost Comet',level:53,power:20,color:0x90e2f8,cost:{'Water rune':3,'Surge rune':2}},
  'heart-echo':{name:'Heart Echo',level:62,power:12,color:0xe390bc,cost:{'Astral rune':1,'Veil rune':2},pvp:true,effect:'leech'},
  'sunfall':{name:'Sunfall',level:72,power:29,color:0xffc37b,cost:{'Fire rune':4,'Surge rune':2,'Astral rune':1}},
  'night-prism':{name:'Night Prism',level:82,power:35,color:0xd8a1fa,cost:{'Astral rune':2,'Air rune':4,'Surge rune':2}},
};

export function runeCost(spell,weapon){
  const covered=combatWeapons[weapon]?.element;
  return Object.entries(spell.cost).filter(([rune])=>rune!==covered);
}

export const runeEssence = 'Rune essence';
export const blankRune = 'Blank rune';
export const talismans = Object.fromEntries(Object.entries(runes).map(([rune,{level}])=>[
  rune.replace(' rune',' talisman'), {rune, price:15+level*4},
]));

export const ports = [
  {id:'elders-landing',name:'Elder’s Landing',x:2,z:27,level:1,seconds:8,xp:90},
  {id:'willowmere-quay',name:'Willowmere Quay',x:-912,z:856,level:1,seconds:10,xp:100},
  {id:'cinder-anchorage',name:'Cinder Anchorage',x:-548,z:1584,level:6,seconds:16,xp:220},
  {id:'starfall-pier',name:'Starfall Pier',x:1364,z:1156,level:15,seconds:22,xp:420},
];

export function skillLevel(experience){
  let points=0;
  for(let level=1;level<99;level++){
    points+=Math.floor(level+300*2**(level/7));
    if(experience<Math.floor(points/4))return level;
  }
  return 99;
}

export function isWilderness(position){
  return !!position&&(position.zone??'surface')==='surface'&&
    position.x>35&&position.x<60&&Math.abs(position.z)<34;
}

export const fishingMethods = {
  rod:{name:'Rod fishing',level:1,quantity:1,xp:10,interval:2400,description:'Float a baited line and reel in one fish.'},
  net:{name:'Net fishing',level:1,quantity:1,xp:10,interval:3000,description:'Cast a wide net and haul in two fish.'},
  spear:{name:'Spearfishing',level:35,quantity:1,xp:50,interval:3000,description:'Thrust a fishing spear into the shallows.'},
};

export const capeSkills=["Attack","Strength","Defence","Ranged","Magic","Prayer","Woodcutting","Mining","Fishing","Cooking","Smithing","Hitpoints","Agility","Thieving","Crafting","Herblore","Farming","Slayer","Firemaking","Fletching","Runecrafting","Hunter","Construction","Sailing"];
export const capeMastery=xp=>capeSkills.filter(s=>skillLevel(xp?.[s]??0)===99).length;
for(const [i,skill] of capeSkills.entries())equipment[skill+' cape']={slot:'Cape',skill,level:99,bonus:0,color:[9120041,1471572,6651844,5795884,3491488,14735807,7231796,4475728,7446464,6567808,5594208,14736852,2439816,5649230,9730125,2322489,3234617,2697002,13072418,1659995,14801349,5327421,10325360,4751005][i],model:'skillcape'};
equipment['Max cape']={slot:'Cape',skill:'Attack',level:99,bonus:0,color:0x742c37,model:'skillcape'};

// Cosmetic variants retain base combat statistics and requirements.
for(const [name,data] of Object.entries(equipment)){if(!/^Rune (helm|plate|greaves|shield|sword)$/.test(name))continue;for(const [prefix,color] of [['Gilded',0xd4af37],['Silverbound',0xc2cbd1],['Emberbound',0x9d4433]]){const variant=prefix+' '+name;equipment[variant]={...data,color,shopPrice:data.shopPrice?data.shopPrice*5:null};if(combatWeapons[name])combatWeapons[variant]={...combatWeapons[name]};}}

export const bossLoot={'Crypt guardian':{chance:0.01,items:['Cryptforged Rune helm','Cryptforged Rune plate','Cryptforged Rune greaves','Cryptforged Rune shield','Cryptforged Rune sword']}};
for(const name of bossLoot['Crypt guardian'].items){const base=equipment[name.replace('Cryptforged ','')];if(base)equipment[name]={...base,color:0x8159a6,shopPrice:null,rarity:'Legendary'};}

export const bossEncounters=[{name:'Ashen colossus',region:'cinderwatch',hp:360,ability:'Flame eruption',radius:4,damage:18,color:0xff783b,prefix:'Ashbound',base:'Dragon',chance:.015},{name:'Astral revenant',region:'starfall',hp:520,ability:'Astral collapse',radius:6,damage:24,color:0x83baff,prefix:'Astralbound',base:'Starwoven',chance:.01}];
for(const boss of bossEncounters){const items=setPieces.map(piece=>boss.prefix+' '+boss.base+' '+piece);bossLoot[boss.name]={chance:boss.chance,items};for(let i=0;i<items.length;i++)equipment[items[i]]={...equipment[boss.base+' '+setPieces[i]],color:boss.color,shopPrice:null,rarity:'Legendary'};}

export const raidRewards=Object.fromEntries(setPieces.map((piece,i)=>['Dawnguard Rune '+piece,[20,35,25,25,40][i]]));
for(const name of Object.keys(raidRewards)){equipment[name]={...equipment[name.replace('Dawnguard ','')],color:0xd6a84f,shopPrice:null,rarity:'Legendary'};}

export const raidMilestones=[{wins:1,title:'Raid Survivor',coins:100},{wins:10,title:'Gate Defender',coins:1000},{wins:50,title:'Dawnguard Champion',coins:5000}];
export function raidTitle(wins){return [...raidMilestones].reverse().find(m=>wins>=m.wins)?.title??'';}

export const warRewards=Object.fromEntries(setPieces.map((piece,i)=>['Warforged Rune '+piece,[25,45,35,30,50][i]]));
for(const name of Object.keys(warRewards))equipment[name]={...equipment[name.replace('Warforged ','')],color:0x9e343b,shopPrice:null,rarity:'Legendary'};
export function warTitle(wins){return wins>=25?'Siege Sovereign':wins>=10?'Castlebreaker':wins>=1?'War Veteran':'';}

export const championshipGear=Object.fromEntries(setPieces.map((piece,i)=>['Champion Rune '+piece,[2,4,3,3,4][i]]));
for(const name of Object.keys(championshipGear))equipment[name]={...equipment[name.replace('Champion ','')],color:0xe6c45b,shopPrice:null,rarity:'Legendary'};

export const dungeonGear=['Depthforged Rune helm','Depthforged Rune plate','Depthforged Rune sword'];for(const name of dungeonGear)equipment[name]={...equipment[name.replace('Depthforged ','')],color:0x398b83,shopPrice:null,rarity:'Legendary'};
export const guildResearch={Industry:{cost:4000,requires:null},Logistics:{cost:6000,requires:'Industry'},Fortification:{cost:8000,requires:'Logistics'}};

export const dungeonTiers={Normal:{scale:1,loot:.12,coins:500},Heroic:{scale:1.5,loot:.20,coins:1000},Legendary:{scale:2,loot:.30,coins:2000}};
export const dungeonTitle=w=>w>=50?'Depth Sovereign':w>=10?'Depth Champion':w>=1?'Depth Explorer':'';

for(const piece of ['greaves','shield']){const name='Depthforged Rune '+piece;equipment[name]={...equipment['Rune '+piece],color:0x398b83,shopPrice:null,rarity:'Legendary'};dungeonGear.push(name);}

export function itemCombatStats(name){
 const d=equipment[name];const zero={stab:0,slash:0,crush:0,magic:0,ranged:0,stabDef:0,slashDef:0,crushDef:0,magicDef:0,rangedDef:0,strength:0,rangedStrength:0,magicDamage:0};if(!d)return zero;
 if(d.accessoryStats)return {...zero,...d.accessoryStats};
 const b=d.bonus??0,model=d.model??'sword',style=d.category??d.skill;const sc=name?.endsWith(' scimitar')?scimitarStats[name.split(' ')[0]]:null;if(sc)return {...zero,stab:sc[0],slash:sc[1],crush:sc[2],strength:sc[3]};
 const scale=metalArmorScale[name?.split(' ')[0]],piece=armorSlotStats[d.slot];if(scale&&piece)return {...zero,stabDef:Math.round(piece[0]*scale),slashDef:Math.round(piece[1]*scale),crushDef:Math.round(piece[2]*scale),rangedDef:Math.round(piece[3]*scale),magicDef:-Math.ceil(piece[0]/3),magic:-Math.ceil(piece[0]/2),ranged:-Math.ceil(piece[0]/3)};if(d.slot==='Ammo')return zero;
 if(d.slot==='Weapon'){if(style==='Magic')return {...zero,magic:b*2,magicDamage:0};if(style==='Ranged')return {...zero,ranged:b*2,rangedStrength:b};return {...zero,stab:Math.round(b*(model==='dagger'?2:1)),slash:Math.round(b*(model==='sword'||model==='greatsword'||model==='axe'?2:0.6)),crush:Math.round(b*(model==='mace'?2:0.4)),strength:Math.round(b*1.7)};}
 if(style==='Magic')return {...zero,magic:b,magicDef:b*2,stabDef:b,slashDef:b,crushDef:b};
 if(style==='Ranged')return {...zero,ranged:b,rangedDef:b*2,magicDef:b,stabDef:b,slashDef:b,crushDef:b};
 return {...zero,stabDef:b*2,slashDef:b*2,crushDef:Math.round(b*1.5),rangedDef:b*2,magicDef:-Math.floor(b/2),magic:-Math.floor(b/2),ranged:-Math.floor(b/3)};
}
export function equipmentCombatStats(equip){const total=itemCombatStats(null);for(const name of Object.values(equip??{})){const stats=itemCombatStats(name);for(const k of Object.keys(total))total[k]+=stats[k];}return total;}

export function stackableItem(name){return ['Fishing bait','Feather','Thread','Headless arrows'].includes(name)||name.endsWith(' seed')||name==='Coins'||Object.hasOwn(runes,name)||/ (?:arrows|bolts)$/.test(name)||name==='Arrow shafts';}
export function inventorySlots(inv){return Object.entries(inv??{}).reduce((sum,[name,qty])=>sum+(qty>0?(stackableItem(name)?1:qty):0),0);}
export function inventoryFits(before,after){return inventorySlots(after)<=Math.max(28,inventorySlots(before));}
export const ammunition={};
for(const [i,tier] of ['Bronze','Iron','Steel','Mithril','Adamant','Rune'].entries())for(const kind of ['arrows','bolts']){const name=tier+' '+kind;ammunition[name]={kind,strength:[7,10,16,22,31,49][i],price:i+1};equipment[name]={slot:'Ammo',skill:'Ranged',level:1,bonus:0,shopPrice:i+1,color:0xa99a75};}

export const classicSkillXP=Object.freeze({bones:4.5,copper:17.5,essence:5,shrimpCooking:30,bronzeSmithing:12.5});

export const regionalSites=regions.slice(1).flatMap((r,i)=>[{id:r.id+'-mine',name:r.name+' quarry',x:r.x-36,z:r.z+8,type:'Mining',detail:'Mining training area'},{id:r.id+'-fish',name:r.name+' fishing camp',x:r.x+8,z:r.z+36,type:'Fishing',detail:'Fishing training area'},{id:r.id+'-market',name:r.name+' trading post',x:r.x+9,z:r.z-8,type:'Shop',detail:'Regional supplies and equipment'},{id:r.id+'-forge',name:r.name+' forge',x:r.x-9,z:r.z-8,type:'Smithing',detail:'Smithing station'},{id:r.id+'-cook',name:r.name+' campfire',x:r.x+13,z:r.z+8,type:'Cooking',detail:'Cooking station'},{id:r.id+'-combat',name:r.name+' training grounds',x:r.x+30,z:r.z+16,type:'Combat',detail:r.foe+' training area'}]);

export const prayers={ 'Thick Skin':{level:1,defence:.05,drain:1},'Burst of Strength':{level:4,strength:.05,drain:1},'Clarity of Thought':{level:7,attack:.05,drain:1},'Rock Skin':{level:10,defence:.10,drain:2},'Superhuman Strength':{level:13,strength:.10,drain:2},'Improved Reflexes':{level:16,attack:.10,drain:2},'Steel Skin':{level:28,defence:.15,drain:4},'Ultimate Strength':{level:31,strength:.15,drain:4},'Incredible Reflexes':{level:34,attack:.15,drain:4},'Protect from Magic':{level:37,protect:'Magic',drain:4},'Protect from Missiles':{level:40,protect:'Ranged',drain:4},'Protect from Melee':{level:43,protect:'Melee',drain:4}};export const tutorialLessons=[['Woodcutting','Chop a tree'],['Mining','Mine ore'],['Fishing','Catch a fish'],['Cooking','Cook a fish'],['Attack','Hit a training enemy'],['Prayer','Bury bones']];
const scimitarStats={Bronze:[5,7,-2,6],Iron:[7,10,-2,9],Steel:[10,15,-2,14],Mithril:[14,21,-2,20],Adamant:[20,29,-2,28],Rune:[7,45,-2,44],Dragon:[8,67,-2,66]};

Object.assign(prayers,{'Sharp Eye':{level:8,ranged:.05,drain:1},'Mystic Will':{level:9,magic:.05,drain:1},'Hawk Eye':{level:26,ranged:.10,drain:2},'Mystic Lore':{level:27,magic:.10,drain:2},'Eagle Eye':{level:44,ranged:.15,drain:4},'Mystic Might':{level:45,magic:.15,drain:4},'Chivalry':{level:60,attack:.15,strength:.18,defence:.20,drain:6},'Piety':{level:70,attack:.20,strength:.23,defence:.25,drain:8},'Rigour':{level:74,ranged:.23,defence:.25,drain:8},'Augury':{level:77,magic:.25,defence:.25,drain:8}});
export const prayerProtection=(active,style,pvp=false)=>active?.some(n=>prayers[n]?.protect===style)?(pvp?.6:0):1;
export const resourcePrices={Logs:2,'Oak logs':4,'Willow logs':6,'Maple logs':9,'Yew logs':14,'Magic logs':22,Ore:3,Fish:3,'Cooked fish':5,Bones:2};
export const exchangeTax=cost=>Math.min(5000000,Math.floor(cost*.01));
const metalArmorScale={Bronze:1,Iron:1.5,Steel:2.2,Mithril:3.2,Adamant:4.4,Rune:5.8,Dragon:7.4};const armorSlotStats={Head:[5,6,4,5],Body:[15,17,12,15],Legs:[9,11,8,10],Offhand:[8,9,7,9],Hands:[2,2,2,2],Feet:[2,3,3,2]};

export const ores={'Copper ore':[1,17.5,0xb8754d],'Tin ore':[1,17.5,0xb6b9b8],'Iron ore':[15,35,0x80665b],Coal:[30,50,0x34343a],'Mithril ore':[55,80,0x6376b0],'Adamantite ore':[70,95,0x658b65],'Runite ore':[85,125,0x4f9fa9]};
export const fishSpecies={Shrimp:[1,10,1,30,3],Sardine:[5,20,1,40,4],Herring:[10,30,5,50,5],Trout:[20,50,15,70,7],Salmon:[30,70,25,90,9],Lobster:[40,90,40,120,12],Swordfish:[50,100,45,140,14],Shark:[76,110,80,210,20]};
export const bars={'Bronze bar':[1,6.2,{'Copper ore':1,'Tin ore':1}],'Iron bar':[15,12.5,{'Iron ore':1}],'Steel bar':[30,17.5,{'Iron ore':1,Coal:2}],'Mithril bar':[50,30,{'Mithril ore':1,Coal:4}],'Adamant bar':[70,37.5,{'Adamantite ore':1,Coal:6}],'Rune bar':[85,50,{'Runite ore':1,Coal:8}]};
export const smithRecipes=Object.fromEntries(Object.entries(bars).flatMap(([bar,[lv,xp]],i)=>['sword','helm','plate','greaves','shield'].map((piece,j)=>[bar.replace(' bar','')+' '+piece,[Math.min(99,lv+[4,3,18,16,8][j]),[1,2,5,3,2][j],bar,[12.5,25,37.5,50,62.5,75][i]]])).filter(([name])=>equipment[name]));
export const skillTools={'Bronze pickaxe':['Mining',1,25,1],'Iron pickaxe':['Mining',1,75,1.1],'Steel pickaxe':['Mining',6,200,1.2],'Mithril pickaxe':['Mining',21,500,1.4],'Adamant pickaxe':['Mining',31,1000,1.6],'Rune pickaxe':['Mining',41,2000,1.8],'Bronze hatchet':['Woodcutting',1,25,1],'Steel hatchet':['Woodcutting',6,200,1.2],'Rune hatchet':['Woodcutting',41,2000,1.8],'Fishing net':['Fishing',1,25,1],'Fishing rod':['Fishing',5,50,1.1],'Lobster pot':['Fishing',40,150,1.2],Harpoon:['Fishing',35,150,1.2],Hammer:['Smithing',1,20,1]};

export const fishingRequirements={Shrimp:['Fishing net',null,'net'],Sardine:['Fishing rod','Fishing bait','rod'],Herring:['Fishing rod','Fishing bait','rod'],Trout:['Fly fishing rod','Feather','rod'],Salmon:['Fly fishing rod','Feather','rod'],Lobster:['Lobster pot',null,'pot'],Swordfish:['Harpoon',null,'spear'],Shark:['Harpoon',null,'spear']};skillTools['Fly fishing rod']=['Fishing',20,100,1.2];export const supplies={'Fishing bait':2,Feather:2,'Guam seed':5,'Marrentill seed':12,'Tarromin seed':25,'Vial of water':4,'Eye of newt':6,'Tinderbox':10,Knife:10,Needle:10,Thread:2};
export const productionRecipes={...Object.fromEntries(Object.values(trees).map((t,i)=>['Burn '+t.item,['Firemaking',[1,15,30,45,60,75][i],[40,60,90,135,202.5,303.8][i],{[t.item]:1},{},'Tinderbox']])), 'Arrow shafts':['Fletching',1,5,{Logs:1},{'Arrow shafts':15},'Knife'],'Headless arrows':['Fletching',1,15,{'Arrow shafts':15,Feather:15},{'Headless arrows':15},null],'Bronze arrows':['Fletching',1,19.5,{'Headless arrows':15,'Bronze bar':1},{'Bronze arrows':15},null],'Leather gloves':['Crafting',1,13.8,{Hide:1,Thread:1},{'Leather gloves':1},'Needle'],'Carved charm':['Crafting',5,20,{Logs:1},{'Carved charm':1},'Knife'],'Attack potion':['Herblore',3,25,{'Guam leaf':1,'Vial of water':1,'Eye of newt':1},{'Attack potion':1},null],'Antipoison':['Herblore',5,37.5,{'Marrentill leaf':1,'Vial of water':1},{Antipoison:1},null],'Strength potion':['Herblore',12,50,{'Tarromin leaf':1,'Vial of water':1},{'Strength potion':1},null]};export const crops={'Guam seed':[9,20,60,'Guam leaf'],'Marrentill seed':[14,30,120,'Marrentill leaf'],'Tarromin seed':[19,40,180,'Tarromin leaf']};export const regionalDungeons=regions.slice(1).map((r,i)=>({id:'cave:'+r.id,name:r.name+' catacombs',x:r.x,z:r.z-24,foe:['Cave rat','Bone sentinel','Cave spider','Hollow knight','Crystal fiend','Ash drake'][i],hp:20+i*22,loot:['Guam seed','Marrentill seed','Tarromin seed','Mithril ore','Adamantite ore','Runite ore'][i]}));

/* Accessory progression: existing Hands/Feet keys remain save-compatible. */
Object.assign(equipment,{
 'Leather gloves':{slot:'Hands',level:1,bonus:1,shopPrice:18,color:0x96704a},
 'Leather boots':{slot:'Feet',level:1,bonus:1,shopPrice:22,color:0x795438},
 'Sapphire necklace':{slot:'Neck',level:15,bonus:2,shopPrice:300,color:0x447cc9,accessoryStats:{magic:3,magicDef:3}},
 'Copper ring':{slot:'Ring',level:1,bonus:1,shopPrice:45,color:0xb77945,accessoryStats:{stabDef:2,slashDef:2,crushDef:2}},
 'Iron signet':{slot:'Ring',level:10,bonus:2,shopPrice:150,color:0x9da4aa,accessoryStats:{stab:2,slash:2,crush:2,strength:2}},
 'Mithril ward ring':{slot:'Ring',level:30,bonus:4,shopPrice:650,color:0x688bc8,rarity:'Rare',accessoryStats:{stabDef:6,slashDef:6,crushDef:6,rangedDef:6,magicDef:3}},
 'Rune champion ring':{slot:'Ring',level:40,bonus:6,shopPrice:2200,color:0x54a5ae,rarity:'Rare',accessoryStats:{stab:4,slash:4,crush:4,strength:5}},
 'Crypt guardian ring':{slot:'Ring',level:50,bonus:8,shopPrice:null,color:0x9569c8,rarity:'Legendary',accessoryStats:{stab:6,slash:6,crush:6,strength:7,magic:4,ranged:4}}
});
bossLoot['Crypt guardian'].items.push('Crypt guardian ring');
for(const [bar,[lv,xp]] of Object.entries(bars)){for(const [piece,amount] of [['gauntlets',1],['boots',2]]){const name=bar.replace(' bar','')+' '+piece;if(equipment[name])smithRecipes[name]=[Math.min(99,lv+5),amount,bar,xp*2];}}
Object.assign(productionRecipes,{
 'Leather boots':['Crafting',7,16.2,{Hide:1,Thread:1},{'Leather boots':1},'Needle'],
 'Copper ring':['Crafting',5,20,{'Bronze bar':1},{'Copper ring':1},null],
 'Iron signet':['Crafting',15,35,{'Iron bar':1},{'Iron signet':1},null],
 'Mithril ward ring':['Crafting',40,65,{'Mithril bar':1},{'Mithril ward ring':1},null],
 'Rune champion ring':['Crafting',70,100,{'Rune bar':1},{'Rune champion ring':1},null]
});
