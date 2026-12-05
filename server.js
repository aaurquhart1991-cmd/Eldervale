import {fishingRequirements,supplies,productionRecipes,crops,regionalDungeons} from './public/world-data.js';
import {ores,fishSpecies,bars,smithRecipes,skillTools} from './public/world-data.js';
import {prayerProtection,resourcePrices,exchangeTax} from './public/world-data.js';
import {prayers,tutorialLessons} from './public/world-data.js';
import {questPoints} from './public/town-data.js';
import {regionalSites} from './public/world-data.js';
import {classicSkillXP} from './public/world-data.js';
import {inventorySlots,inventoryFits,ammunition} from './public/world-data.js';
import {equipmentCombatStats} from './public/world-data.js';
import {warRewards,warTitle,championshipGear,dungeonGear,guildResearch,dungeonTiers,dungeonTitle} from './public/world-data.js';
import {siegeEquipment} from './public/siege-data.js';
import express from 'express';import {WebSocketServer} from 'ws';import {randomUUID,scryptSync,timingSafeEqual} from 'node:crypto';import fs from 'node:fs';import pg from 'pg';
import {raidMilestones, raidTitle, raidRewards, bossEncounters, bossLoot, capeMastery, armorTiers, blankRune, combatWeapons, equipment as gear, fishingMethods, isWilderness as wilderness, meleeRange, ports, regions, runeCost, runeEssence, runes, setPieces, skillLevel as level, spells, starterSpell, talismans, trees} from './public/world-data.js';
import {buildings, entranceOffset, interiorBounds, quests} from './public/town-data.js';
import {blocked, bound, clear, route} from './navigation.js';
import {TICK_MS,weaponTicks,rollHit} from './combat-engine.js';

const pool=process.env.DATABASE_URL?new pg.Pool({connectionString:process.env.DATABASE_URL}):null;

if(!pool)console.warn('DATABASE_URL not configured: local saves may be lost on ephemeral hosting.');
const app=express();app.use(express.static('public'));app.use('/three/addons',express.static('node_modules/three/examples/jsm'));
app.use('/three',express.static('node_modules/three/build'));let healthy=true;app.get('/healthz',(req,res)=>res.status(healthy?200:503).json({ok:healthy}));const server=app.listen(process.env.PORT||3000,'0.0.0.0');const wss=new WebSocketServer({server,maxPayload:8192});const players=new Map();let db={accounts:{},offers:[]};try{db=JSON.parse(fs.readFileSync('world.json'))}catch{};if(pool){await pool.query('CREATE TABLE IF NOT EXISTS game_world (id integer PRIMARY KEY, data jsonb NOT NULL)');const r=await pool.query('SELECT data FROM game_world WHERE id=1');if(r.rows.length)db=r.rows[0].data;}db.buyOrders??=[];db.priceHistory??=[];db.guilds??={};const guildKey=p=>p.name.toLowerCase();const guildOf=p=>Object.values(db.guilds).find(c=>Object.hasOwn(c.members,guildKey(p)));const strongholdSites=Array.from({length:12},(_,i)=>({id:i,x:Math.round(Math.cos(i*Math.PI/6)*95),z:Math.round(Math.sin(i*Math.PI/6)*95)}));
function strongholdIncome(c,now=Date.now()){if(!c.hold)return;const h=c.hold,periods=Math.min(24,Math.max(0,Math.floor((now-h.last)/3600000)));if(periods){h.stock=Math.min(24000,h.stock+periods*h.level*(c.research?.Logistics?125:100));h.last+=periods*3600000;h.resources??={Logs:0,Ore:0,Fish:0};for(const k of Object.keys(h.resources))h.resources[k]=Math.min(2400,h.resources[k]+periods*h.level*(5+(c.research?.Industry?2:0)+(h.production??0)*2));}}
db.sieges??=[];
const siegeFor=c=>db.sieges.find(w=>w.attacker===c.name||w.defender===c.name);
const seasonId=now=>new Date(now).toISOString().slice(0,7);
const division=points=>points>=1500?'Diamond':points>=750?'Gold':points>=300?'Silver':'Bronze';
db.warHistory??=[];db.seasonArchives??=[];db.seasonPairs??=[];db.seasonClock??=seasonId(Date.now());
function championshipRecord(p){return p.championship??={medals:0,title:'',awards:[]};}
function rolloverSeason(now){const current=seasonId(now),old=db.seasonClock;if(old>=current)return;
 const rows=Object.values(db.guilds).filter(c=>c.season?.id===old&&c.season.points>0).sort((a,b)=>b.season.points-a.season.points||b.season.wins-a.season.wins||a.name.localeCompare(b.name));
 const archive={season:old,rows:rows.map(c=>({name:c.name,points:c.season.points,wins:c.season.wins,losses:c.season.losses,division:division(c.season.points)}))};
 for(const [i,c] of rows.slice(0,3).entries()){if(c.season.wins<1)continue;const rank=i+1,medals=[8,5,3][i],title=['Season Champion','Season Runner-up','Season Finalist'][i];c.trophies??=[];if(!c.trophies.some(t=>t.season===old))c.trophies.push({season:old,rank,points:c.season.points});for(const name of Object.keys(c.season.participants??{})){if(!Object.hasOwn(c.members,name)||!Object.hasOwn(db.accounts,name))continue;const p=[...players.values()].find(q=>guildKey(q)===name)??db.accounts[name].data;const r=championshipRecord(p);if(r.awards.some(a=>a.season===old))continue;r.medals+=medals;r.awards.push({season:old,rank});if(!r.bestRank||rank<r.bestRank){r.bestRank=rank;r.title=title;}if(p.ws)save(p);}}
 db.seasonArchives.unshift(archive);db.seasonArchives=db.seasonArchives.slice(0,24);db.seasonClock=current;
}
function pairAllowed(a,b,now){return !db.seasonPairs.some(r=>r.until>now&&((r.a===a&&r.b===b)||(r.a===b&&r.b===a)));}

function finishSeasonWar(w,winner,now){
 rolloverSeason(now);const season=seasonId(now);
 for(const c of Object.values(db.guilds)){if(c.name!==w.attacker&&c.name!==w.defender)continue;if(c.season?.id!==season)c.season={id:season,points:0,wins:0,losses:0};const won=c.name===winner;c.season.points=Math.max(0,c.season.points+(won?(c.name===w.attacker?100:60):-20));c.season[won?'wins':'losses']++;c.season.participants??={};const contributions=c.name===w.attacker?w.contributions:w.repairs;for(const [name,n] of Object.entries(contributions??{}))if(n>=20&&Object.hasOwn(c.members,name))c.season.participants[name]=true;}
 db.warHistory.unshift({season,attacker:w.attacker,defender:w.defender,winner,ended:now,hp:w.hp,max:w.max,attack:Object.entries(w.contributions??{}).sort((a,b)=>b[1]-a[1]).slice(0,10),defense:Object.entries(w.repairs??{}).sort((a,b)=>b[1]-a[1]).slice(0,10)});db.warHistory=db.warHistory.slice(0,200);
}
function rewardDefenders(w){if(!Object.values(w.contributions??{}).some(n=>n>0))return;for(const [name,repair] of Object.entries(w.repairs??{})){if(repair<20||!Object.hasOwn(db.accounts,name))continue;const online=[...players.values()].find(q=>guildKey(q)===name),record=online??db.accounts[name].data;record.warRewards??={tokens:0,wins:0,damage:0};record.warRewards.tokens+=2+Math.min(8,Math.floor(repair/100));record.warRewards.defenses=(record.warRewards.defenses??0)+1;record.warRewards.repaired=(record.warRewards.repaired??0)+repair;if(online){save(online);state(online);}}}
function warBoard(p){const now=Date.now(),season=seasonId(now),date=new Date(now),c=guildOf(p);return {type:'warBoard',archives:db.seasonArchives,trophies:c?.trophies??[],season,ends:Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,1),rows:Object.values(db.guilds).map(c=>{const r=c.season?.id===season?c.season:{points:0,wins:0,losses:0};return {name:c.name,points:r.points,wins:r.wins,losses:r.losses,division:division(r.points)};}).sort((a,b)=>b.points-a.points||b.wins-a.wins||a.name.localeCompare(b.name)).slice(0,50),history:db.warHistory.filter(w=>!c||w.attacker===c.name||w.defender===c.name).slice(0,30),sites:strongholdSites.map(site=>({...site,owner:Object.values(db.guilds).find(c=>c.hold?.site===site.id)?.name??null}))};}
const battlefield={x:75,z:75,start:0,end:0,next:Date.now()+60000,scores:{},participants:{},last:0};
function tickBattlefield(now){const b=battlefield;if(!b.end&&now>=b.next){b.start=now;b.end=now+300000;b.scores={};b.participants={};b.last=now;broadcast({type:'chat',name:'Battlefield',text:'Guild capture event open at 75,75!'});}if(!b.end)return;if(now>=b.end){const ranked=Object.entries(b.scores).sort((a,b)=>b[1]-a[1]);const winner=ranked[0];if(ranked.length>=2&&winner&&winner[1]>=10&&winner[1]>(ranked[1]?.[1]??0)){const c=db.guilds[winner[0]];if(c){c.bank=Math.min(1e9,c.bank+2000);for(const [name,n] of Object.entries(b.participants)){if(n.guild!==winner[0]||n.seconds<10||!Object.hasOwn(c.members,name)||!Object.hasOwn(db.accounts,name))continue;const p=[...players.values()].find(q=>guildKey(q)===name)??db.accounts[name].data;p.warRewards??={tokens:0,wins:0,damage:0};p.warRewards.tokens+=3;if(p.ws){save(p);state(p);}}broadcast({type:'chat',name:'Battlefield',text:c.name+' captured the battlefield!'});}}b.end=0;b.next=now+900000;return;}if(now-b.last<1000)return;b.last=now;const groups=new Map();for(const p of players.values()){if(zone(p)!=='surface'||p.hp<=0||p.voyage||Math.hypot(p.x-b.x,p.z-b.z)>8)continue;const c=guildOf(p);if(!c)continue;const id=Object.keys(db.guilds).find(id=>db.guilds[id]===c);if(!groups.has(id))groups.set(id,[]);groups.get(id).push(p);}for(const id of groups.keys())b.scores[id]??=0;if(groups.size===1){const [id,ps]=groups.entries().next().value;b.scores[id]=(b.scores[id]??0)+1;for(const p of ps){const name=guildKey(p);if(b.participants[name]?.guild!==id)b.participants[name]={guild:id,seconds:0};b.participants[name].seconds++;}}}
function recurringView(p){const now=Date.now(),day=Math.floor(now/86400000),week=Math.floor((day+3)/7);p.recurring??={};for(const [key,id,goal] of [['daily',day,1],['weekly',week,5]]){if(p.recurring[key]?.id!==id)p.recurring[key]={id,progress:0,claimed:false,goal};}return p.recurring;}
function recurringWin(p){const r=recurringView(p);for(const key of ['daily','weekly'])r[key].progress=Math.min(r[key].goal,r[key].progress+1);}
const dungeonQueue=new Set(),dungeons=new Map();
function spawnDungeonEnemies(r){const count=r.stage===3?1:r.stage===2?3:2;r.enemies=Array.from({length:count},(_,i)=>({id:i,x:(i-(count-1)/2)*2,z:0,hp:Math.ceil(r.max/count),max:Math.ceil(r.max/count)}));r.health=r.max=r.enemies.reduce((n,e)=>n+e.hp,0);}

const dungeonZone=p=>zone(p).startsWith('dungeon:');
function dungeonFor(p){return dungeons.get(zone(p));}
function exitDungeon(p){p.zone='surface';p.x=p.z=p.tx=p.tz=0;p.path=[];p.target=null;}
function battlefieldPvP(a,b){return battlefield.end>Date.now()&&zone(a)==='surface'&&zone(b)==='surface'&&Math.hypot(a.x-75,a.z-75)<=8&&Math.hypot(b.x-75,b.z-75)<=8&&guildOf(a)&&guildOf(b)&&guildOf(a)!==guildOf(b)&&!(guildOf(a).allies??[]).includes(Object.keys(db.guilds).find(id=>db.guilds[id]===guildOf(b)));}
function tickDungeons(now){
 for(const id of dungeonQueue){const p=players.get(id);if(!p||zone(p)!=='surface'||p.voyage||p.hp<=0)dungeonQueue.delete(id);}
 for(const [tier,spec] of Object.entries(dungeonTiers)){const eligible=[...dungeonQueue].filter(id=>players.get(id)?.dungeonTier===tier&&!duelFor(players.get(id)));const ids=[];for(const id of eligible){if(ids.includes(id))continue;const r=partyOf(players.get(id)),group=r?.ids??[id];if(group.every(id=>eligible.includes(id))&&ids.length+group.length<=4)ids.push(...group);}if(ids.length<2||dungeons.size>=20)continue;const key='dungeon:'+randomUUID(),hp=Math.ceil(45*ids.length*spec.scale),r={ids,tier,stage:1,health:hp,max:hp,end:now+480000,next:now+6000,damage:{},started:now};spawnDungeonEnemies(r);dungeons.set(key,r);for(const id of ids){dungeonQueue.delete(id);const p=players.get(id);p.zone=key;p.x=p.tx=0;p.z=p.tz=3;p.path=[];p.target=null;state(p);}}
 for(const [key,r] of dungeons){const party=r.ids.map(id=>players.get(id)).filter(p=>p&&zone(p)===key),spec=dungeonTiers[r.tier];if(now<r.end&&party.length&&r.health<=0&&r.stage<3){r.stage++;r.health=r.max=Math.ceil((r.stage===3?140:70)*r.ids.length*spec.scale);spawnDungeonEnemies(r);r.warning=null;r.next=now+6000;for(const p of party){msg(p,'Dungeon stage '+r.stage+' begins!');state(p);}continue;}
 if(now>=r.end||r.health<=0||!party.length){for(const p of party){if(now<r.end&&r.health<=0&&r.stage===3&&(r.damage[p.id]??0)>=20){p.dungeonWins=(p.dungeonWins??0)+1;recurringWin(p);p.dungeonLog??={};p.dungeonBest??={};p.dungeonBest[r.tier]=Math.min(p.dungeonBest[r.tier]??Infinity,now-r.started);const item=Math.random()<spec.loot?dungeonGear[Math.floor(Math.random()*dungeonGear.length)]:null;if(item){if(!add(p,item))p.bank[item]=(p.bank[item]??0)+1;p.dungeonLog[item]=(p.dungeonLog[item]??0)+1;}p.bank.Coins=(p.bank.Coins??0)+spec.coins;const c=guildOf(p);if(c)c.dungeonQuest=(c.dungeonQuest??0)+1;msg(p,'Dungeon cleared! '+spec.coins+' coins banked.'+(item?' Found '+item:''));}exitDungeon(p);save(p);state(p);}dungeons.delete(key);continue;}
 if(r.warning&&now>=r.warning.at){for(const p of party){if(Math.hypot(p.x-r.warning.x,p.z-r.warning.z)>r.warning.radius)continue;p.hp-=Math.ceil(5*spec.scale);if(p.hp<=0){p.hp=20;exitDungeon(p);}state(p);}r.warning=null;}
 if(now>=(r.aiNext??0)){r.aiNext=now+500;for(const e of r.enemies){if(e.hp<=0)continue;const target=party.slice().sort((a,b)=>distance(a,e)-distance(b,e))[0];const dx=target.x-e.x,dz=target.z-e.z,len=Math.hypot(dx,dz);if(len>1.5){e.x+=dx/len*.18;e.z+=dz/len*.18;}}for(const p of party)send(p,{type:'dungeonEnemies',zone:key,health:r.health,max:r.max,enemies:r.enemies});}if(!r.warning&&now>=r.next){const target=party[Math.floor(Math.random()*party.length)];r.warning={x:target.x,z:target.z,radius:r.stage===3?3:2,at:now+2200};r.next=now+6500;broadcast({type:'bossWarning',zone:key,x:r.warning.x,z:r.warning.z,radius:r.warning.radius,duration:2200,color:0xe36a45});for(const p of party)msg(p,'Incoming strike — move out of the marked area!');}
 }
}
const towerTimers=new Map();function tickSieges(now){rolloverSeason(now);for(const w of db.sieges){if(now<w.start||now>=w.end||now<(towerTimers.get(w.site)??0))continue;const d=Object.values(db.guilds).find(c=>c.name===w.defender),a=Object.values(db.guilds).find(c=>c.name===w.attacker),tier=d?.hold?.defense??0;if(!tier||!a)continue;const site=strongholdSites[w.site];const target=[...players.values()].filter(p=>Object.hasOwn(a.members,guildKey(p))&&zone(p)==='surface'&&!p.voyage&&p.hp>0&&Math.hypot(p.x-site.x,p.z-site.z)<=8+tier*2).sort((p,q)=>Math.hypot(p.x-site.x,p.z-site.z)-Math.hypot(q.x-site.x,q.z-site.z))[0];if(!target)continue;towerTimers.set(w.site,now+4000);const damage=Math.min(target.hp,2+tier*2+(d.research?.Fortification?2:0));target.hp-=damage;broadcast({type:'towerShot',site:w.site,x:target.x,z:target.z});msg(target,'Enemy archer tower hits you for '+damage+'.');if(target.hp<=0){target.hp=20;target.zone='surface';target.x=target.z=target.tx=target.tz=0;target.target=null;target.path=[];}state(target);}for(const w of [...db.sieges])if(now>=w.end){const d=Object.values(db.guilds).find(c=>c.name===w.defender);if(d?.hold){d.hold.protectedUntil=now+3600000;d.defences=(d.defences??0)+1;}if(Object.values(w.contributions??{}).some(n=>n>0)){finishSeasonWar(w,w.defender,now);rewardDefenders(w);}db.sieges=db.sieges.filter(v=>v!==w);broadcast({type:'chat',name:'Guild war',text:w.defender+' defended its stronghold!'});}}
function guildView(p){const c=guildOf(p);if(c?.hold)strongholdIncome(c);return c?{name:c.name,role:c.members[guildKey(p)],members:c.members,xp:c.xp,level:1+Math.floor(Math.sqrt(c.xp/500)),bank:c.bank,mission:c.mission??0,hold:c.hold??null,war:siegeFor(c)??null,wins:c.wins??0,defences:c.defences??0,lastSiege:c.lastSiege??[],allies:(c.allies??[]).map(id=>db.guilds[id]?.name).filter(Boolean),allianceInvites:(c.allianceInvites??[]).map(id=>db.guilds[id]?.name).filter(Boolean),dungeonQuest:c.dungeonQuest??0,research:c.research??{},engines:c.engines??{}}:null;}const nodes=[];let nid=0;const node=(type,x,z,extra={})=>nodes.push({id:nid++,type,x,z,...extra});for(let i=0;i<24;i++)node('Woodcutting',-24+i%8*3,-12-Math.floor(i/8)*4);for(let i=0;i<12;i++)node('Mining',12+i%4*3,-12-Math.floor(i/4)*4);for(let i=0;i<8;i++)node('Fishing',-24+i*3,15);for(let i=0;i<12;i++)node('Combat',12+i%4*5,10+Math.floor(i/4)*5,{name:'Goblin',hp:18,max:18});for(let i=0;i<6;i++)node('Combat',42+i%3*5,-20+Math.floor(i/3)*6,{name:'Skeleton',hp:45,max:45});node('Combat',48,25,{name:'Crypt guardian',hp:160,max:160});node('Bank',-5,3);node('Shop',5,3);node('Market',0,8,{name:'Grand Exchange'});node('Quest',-8,8);node('Cooking',-12,5);node('Smithing',12,5);for(const [t,x,z] of [['Agility',-18,8],['Thieving',7,9],['Crafting',-9,12],['Herblore',-16,-9],['Farming',-18,-2],['Slayer',16,4]])node(t,x,z);node('Gate',28,28,{name:'Crypt entrance',destination:[48,32]});node('Gate',48,32,{name:'Crypt exit',destination:[28,28]});nodes.find(n=>n.name==='Crypt entrance').destination=[40,-12];nodes.find(n=>n.name==='Crypt entrance').zone='surface';nodes.find(n=>n.name==='Crypt exit').x=40;nodes.find(n=>n.name==='Crypt exit').z=-12;nodes.find(n=>n.name==='Crypt exit').zone='crypt';nodes.find(n=>n.name==='Crypt guardian').zone='crypt';nodes.find(n=>n.name==='Crypt guardian').x=48;nodes.find(n=>n.name==='Crypt guardian').z=-5;for(let i=0;i<6;i++)node('Combat',44+i%3*4,2+Math.floor(i/3)*5,{name:'Crypt skeleton',hp:45,max:45,zone:'crypt'});for(const [t,x,z] of [['Firemaking',-15,2],['Fletching',-12,10],['Runecrafting',20,-5],['Hunter',-20,-8],['Construction',18,3]])node(t,x,z);const zone=n=>n.zone||'surface';const same=(a,b)=>zone(a)===zone(b);nodes.find(n=>n.type==='Runecrafting').name='Runecrafting altar';
for(const tree of nodes.filter(n=>n.type==='Woodcutting'))Object.assign(tree,{species:'Common',name:'Common tree (Lv 1)'});
const groveOffsets = [[-12,8],[-16,15],[-8,18],[2,15],[10,13],[17,7],[-17,-6],[-9,-14],[6,-16],[14,-10]];
for(const region of regions){
  const {x,z,name,tree,foe,hp} = region;
  node('Waystone',x,z,{name:name+' waystone'});
  if(!tree)continue;
  node('Bank',x+3,z+4,{name:name+' bank'});
  for(const [dx,dz] of groveOffsets){
    node('Woodcutting',x+dx,z+dz,{species:tree,name:tree+' tree (Lv '+trees[tree].level+')'});
  }
  const reserve = tree==='Magic'?'Yew':tree==='Yew'?'Maple':tree==='Maple'?'Willow':tree==='Willow'?'Oak':'Common';
  for(let i=0;i<5;i++)node('Woodcutting',x-23+i*5,z-24,{species:reserve,name:reserve+' tree (Lv '+trees[reserve].level+')'});
  for(let i=0;i<4;i++)node('Combat',x+23+i*5,z+12+i*3,{name:foe,hp,max:hp});
}
for(const site of regionalSites){if(site.type==='Combat')continue;if(site.type==='Mining'||site.type==='Fishing'){for(let i=0;i<4;i++)node(site.type,site.x+(i%2)*3,site.z+Math.floor(i/2)*3,{name:site.type==='Mining'?Object.keys(ores)[Math.min(6,regions.findIndex(r=>site.id.startsWith(r.id+'-'))-1+i%2)]: 'Raw '+Object.keys(fishSpecies)[Math.min(7,regions.findIndex(r=>site.id.startsWith(r.id+'-'))-1+i%2)],ore:site.type==='Mining'?Object.keys(ores)[Math.min(6,regions.findIndex(r=>site.id.startsWith(r.id+'-'))-1+i%2)]:undefined,fish:site.type==='Fishing'?Object.keys(fishSpecies)[Math.min(7,regions.findIndex(r=>site.id.startsWith(r.id+'-'))-1+i%2)]:undefined});}else node(site.type,site.x,site.z,{name:site.name});}
for(const [i,ore] of ['Copper ore','Tin ore','Iron ore'].entries())node('Mining',16+i*3,-22,{name:ore,ore});for(const [i,fish] of ['Shrimp','Sardine','Herring','Trout'].entries())node('Fishing',-20+i*4,18,{name:'Raw '+fish,fish});
for(const [i,questId] of ['first-tools','camp-supper','oak-expedition'].entries())node('QuestGiver',-2+i*2,-1,{name:'Guide Elin — '+quests[questId].title,questId,zone:'provisions'});
for(const [type,x,z,extra] of [['Woodcutting',-3,-2,{species:'Common'}],['Mining',3,-2,{}],['Fishing',-3,2,{}],['Cooking',3,2,{}],['Citizen',0,-3,{name:'Island guide',dialogue:['Welcome! Open the Tutorial tab to see your lessons.','Choose a starter weapon, gather resources, cook food and practise combat.','Complete the lessons before leaving.']}],['Combat',0,2,{name:'Training rat',hp:5,max:5,home:[0,2]}]])node(type,x,z,{...extra,zone:'tutorial'});
for(const boss of bossEncounters){const r=regions.find(r=>r.id===boss.region);node('Combat',r.x+38,r.z-18,{name:boss.name,hp:boss.hp,max:boss.hp,boss});}
for(const [id,building] of Object.entries(buildings)){
  const doorZ=building.z+entranceOffset;
  node('Door',building.x,doorZ,{name:'Enter '+building.name,destination:[0,2.2],destinationZone:id});
  node('Door',0,3.65,{name:'Leave '+building.name,zone:id,destination:[building.x,doorZ+.35],destinationZone:'surface'});
  for(const {type,x,z,...fixture} of building.fixtures){
    node(type,x,z,{...fixture,zone:id});
  }
}
const hallZone=p=>zone(p).startsWith('guildhall:');const homeZone=p=>zone(p)==='home:'+guildKey(p);const roomOf=p=>zone(p).startsWith('cave:')?{name:'Regional catacombs'}:zone(p)==='tutorial'?{name:'Tutorial island'}:zone(p).startsWith('duel:')?{name:'Duel arena'}:homeZone(p)?{name:'Home'}:dungeonZone(p)?{name:'Dungeon'}:hallZone(p)?{name:'Guild hall'}:Object.hasOwn(buildings,zone(p))?buildings[zone(p)]:null;
function leaveHall(p){const c=guildOf(p),site=c?.hold?strongholdSites[c.hold.site]:{x:0,z:0};p.zone='surface';p.x=p.tx=site.x;p.z=p.tz=site.z+6;p.path=[];p.target=null;}
const clamp=(value,radius)=>Math.max(-radius,Math.min(radius,value));

const navigate=(p,x,z)=>{
  p.path=roomOf(p)?[[x,z]]:route(p.x,p.z,x,z);
  const next=p.path.shift();
  p.tx=next?.[0]??p.x;
  p.tz=next?.[1]??p.z;
};
for(const [x,z] of [[25,-13],[26,-17],[27,-21]])node('Essence',x,z,{name:'Rune essence vein'});
for(const d of regionalDungeons){node('Door',d.x,d.z+1.5,{name:'Enter '+d.name,destination:[0,2],destinationZone:d.id});node('Door',0,3,{name:'Exit '+d.name,zone:d.id,destination:[d.x,d.z+3],destinationZone:'surface'});for(let i=0;i<3;i++)node('Combat',-2+i*2,-2,{name:d.foe,hp:d.hp,max:d.hp,zone:d.id,regionalLoot:d.loot});node('Mining',2,1,{name:'Coal',ore:'Coal',zone:d.id});}for(const port of ports)node('Sailing',port.x,port.z,{name:port.name});

const send=(p,o)=>{if(p.ws.readyState===1){if(p.ws.bufferedAmount>1048576){p.ws.close(1013,'Slow connection');return;}p.ws.send(JSON.stringify(o));}};const broadcast=o=>{const payload=JSON.stringify(o);players.forEach(p=>{if(p.ws.readyState!==1)return;if(p.ws.bufferedAmount>1048576){p.ws.close(1013,'Slow connection');return;}p.ws.send(payload);});};const msg=(p,text)=>send(p,{type:'chat',name:'System',text});const add=(p,k,n=1)=>{const next={...p.inv,[k]:(p.inv[k]||0)+n};if(!inventoryFits(p.inv,next))return false;p.inv[k]=next[k];return true};const take=(p,k,n=1)=>{if((p.inv[k]||0)<n)return false;if(!(p.inv[k]-=n))delete p.inv[k];return true};const state=p=>send(p,{type:'self',id:p.id,inv:p.inv,bank:p.bank,xp:p.xp,hp:p.hp,fishingMethod:p.fishingMethod??'rod',quest:p.quest,bossLog:p.bossLog??{},home:p.home??null,enhancement:p.enhancement??{},enchantment:p.enchantment??{},recurring:recurringView(p),dungeonWins:p.dungeonWins??0,dungeonLog:p.dungeonLog??{},dungeonBest:p.dungeonBest??{},dungeon:dungeonFor(p)?{tier:dungeonFor(p).tier,stage:dungeonFor(p).stage,enemies:dungeonFor(p).enemies,health:dungeonFor(p).health,max:dungeonFor(p).max,end:dungeonFor(p).end}:null,dungeonQueued:dungeonQueue.has(p.id),championship:p.championship??{medals:0,title:'',awards:[]},warRewards:p.warRewards??{tokens:0,wins:0,damage:0},raid:p.raid??{tokens:0,wins:0,damage:0,claimed:{}},crop:p.crop??null,tutorial:p.tutorial??null,activePrayers:p.activePrayers??[],questPoints:questPoints(p.questLog),questLog:p.questLog??{},runePouch:p.runePouch??{},questClues:p.questClues??{},equip:p.equip,spell:p.spell??starterSpell,voyage:p.voyage?.port.name??null,style:p.style,clan:guildOf(p)?.name??'',guild:guildView(p),prayer:p.prayer,appearance:p.appearance,look:p.look,friends:p.friends||[],zone:zone(p),energy:p.energy??100,prayerPoints:p.prayerPoints??10,story:p.story||0,assignment:p.assignment||0,run:!!p.run});function animateSkill(player,skill,method){
  broadcast({type:'skillMotion',id:player.id,zone:zone(player),skill,method});
}

function xp(player,skill,amount,show=true){
  if(!Number.isFinite(amount)||amount<=0)return;player.xp[skill]=(player.xp[skill]||0)+Math.min(amount,10000);
  if(zone(player)==='tutorial'&&player.tutorial){const lesson=['Attack','Strength','Defence','Magic','Ranged'].includes(skill)?'Attack':skill;if(tutorialLessons.some(l=>l[0]===lesson)&&!player.tutorial.done.includes(lesson))player.tutorial.done.push(lesson);}if(show)animateSkill(player,skill,skill==='Fishing'?player.fishingMethod??'rod':undefined);
}const near=(p,t)=>nodes.some(n=>same(p,n)&&n.type===t&&Math.hypot(n.x-p.x,n.z-p.z)<3);const save=p=>{const {ws,id,target,tx,tz,next,last,path,trade,repath,rootUntil,slowUntil,controlUntil,voyage,followId,followNext,lastWhisper,pickupId,...data}=p;const d=duelFor(p);if(d){data.zone='surface';data.x=d.positions[p.id].x;data.z=d.positions[p.id].z;data.hp=d.hp[p.id];}db.accounts[p.name.toLowerCase()].data=data};let writing=false;const flush=async()=>{if(writing)return;writing=true;try{players.forEach(save);const data=JSON.stringify(db);if(pool)await pool.query('INSERT INTO game_world(id,data) VALUES(1,$1::jsonb) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data',[data]);else{fs.writeFileSync('world.tmp',data);fs.renameSync('world.tmp','world.json')}healthy=true}catch(e){healthy=false;console.error('Save failed',e.message)}finally{writing=false}};const hash=(s,salt)=>scryptSync(s,salt,32).toString('hex');const market=p=>send(p,{type:'market',buyOrders:db.buyOrders.map(o=>({...o,mine:o.owner===p.name})),history:db.priceHistory.slice(-100),offers:db.offers.map(({id,item,qty,price,owner})=>({id,item,qty,price,owner,mine:owner.toLowerCase()===p.name.toLowerCase()}))});
const distance = (player,target)=>Math.hypot(target.x-player.x,target.z-player.z);
const meleeStyles = ['Attack','Strength','Defence'];

function combatProfile(player){
  const weapon=player.equip.Weapon;
  const ranged=combatWeapons[weapon];
  if(ranged?.style==='Magic')return {...ranged,cooldown:TICK_MS*weaponTicks(gear[weapon]?.model,'Magic'),spell:spells[player.spell]??spells[starterSpell]};
  if(ranged)return {...ranged,cooldown:TICK_MS*weaponTicks(gear[weapon]?.model,ranged.style)};
  return {
    style:meleeStyles.includes(player.style)?player.style:'Attack',
    range:meleeRange,
    cooldown:TICK_MS*weaponTicks(gear[weapon]?.model,'Melee'),
  };
}

function attackBonus(player,profile){
  return (gear[player.equip.Weapon]?.bonus??0)+(player.enhancement?.[player.equip.Weapon]??0)+(player.enchantment?.[player.equip.Weapon]==='Flame'?2:0)+(profile.spell?.power??0)+
    Object.values(player.equip).reduce((sum,item)=>{
      const piece=gear[item];
      return sum+(piece?.category===profile.style?(piece.power??0):0);
    },0);
}

function pouchCapacity(p){return p.inv['Divine rune pouch']?4:p.inv['Rune pouch']?3:0;}
function pouchAvailable(p,rune){return pouchCapacity(p)?(p.runePouch?.[rune]??0):0;}
function payForCast(player,profile,pvp){
  if(profile.style==='Ranged'){const name=player.equip.Ammo;const ammo=ammunition[name];const kind=gear[player.equip.Weapon]?.model==='crossbow'?'bolts':'arrows';if(!ammo||ammo.kind!==kind||!player.inv[name]){msg(player,'Equip compatible '+kind+' and keep ammunition in your inventory.');return false;}profile.ammoStrength=ammo.strength;take(player,name);if(!player.inv[name])delete player.equip.Ammo;return true;}if(!profile.spell)return true;
  const spell=profile.spell;
  if(level(player.xp.Magic||0)<spell.level){
    msg(player,spell.name+' requires Magic level '+spell.level+'.');
    return false;
  }
  if(spell.pvp&&!pvp){
    msg(player,spell.name+' can only target a player in the wilderness.');
    return false;
  }
  const cost=runeCost(spell,player.equip.Weapon);
  if(cost.some(([rune,count])=>(player.inv[rune]??0)+pouchAvailable(player,rune)<count)){
    msg(player,'You do not have the runes to cast '+spell.name+'.');
    return false;
  }
  for(const [rune,count] of cost){const stored=Math.min(count,pouchAvailable(player,rune));if(stored){player.runePouch[rune]-=stored;if(!player.runePouch[rune])delete player.runePouch[rune];}if(count>stored)take(player,rune,count-stored);}
  return true;
}

function applyPvPSpell(caster,target,spell,damage){
  if(!spell?.effect)return;
  const now=Date.now();
  if(spell.effect==='leech'){
    const maxHp=19+level(caster.xp.Hitpoints||0);
    caster.hp=Math.min(maxHp,caster.hp+Math.min(5,damage));
    state(caster);
    return;
  }
  if(now<(target.controlUntil??0)||target.hp-damage<=0)return;
  target.controlUntil=now+7000;
  if(spell.effect==='root'){
    target.rootUntil=now+2800;
    target.path=[];
    target.tx=target.x;target.tz=target.z;
    msg(target,'Thorn Snare roots you briefly.');
  }else if(spell.effect==='slow'){
    target.slowUntil=now+4200;
    msg(target,'Fog Brand slows your movement.');
  }
}

function canReach(player,target,profile){
  return distance(player,target)<=profile.range&&clear([player.x,player.z],[target.x,target.z]);
}

function launchAttack(player,target,profile,impact){
  animateSkill(player,profile.style,gear[player.equip.Weapon]?.model);
  if(!profile.kind){impact();return}
  const originZone=zone(player);
  const duration=Math.max(220,Math.min(650,Math.round(distance(player,target)*52)));
  broadcast({type:'projectile',zone:originZone,kind:profile.kind,from:player.id,
    x:player.x,z:player.z,tx:target.x,tz:target.z,duration,color:profile.spell?.color});
  setTimeout(()=>{
    if(players.has(player.id)&&zone(player)===originZone&&same(player,target)&&target.hp>0&&!target.voyage)impact();
  },duration);
}

function classicDamage(p,target,profile,bonus){const ranged=profile.style==='Ranged',magic=profile.style==='Magic',model=gear[p.equip.Weapon]?.model;const type=magic?'magic':ranged?'ranged':model==='dagger'?'stab':model==='mace'?'crush':'slash';const stats=equipmentCombatStats(p.equip),def=equipmentCombatStats(target.equip);const prayerBoost=(q,k)=>Math.max(0,...(q.activePrayers??[]).map(n=>prayers[n]?.[k]??0));const attack=level(p.xp[magic?'Magic':ranged?'Ranged':'Attack']||0)+8+(p.style==='Attack'&&!ranged&&!magic?3:0);const strength=level(p.xp[ranged?'Ranged':'Strength']||0)+(p.style==='Strength'&&!ranged&&!magic?3:0);const defence=target.xp?level(target.xp.Defence||0):Math.max(1,Math.floor((target.max??10)/5));const upgrade=(p.enhancement?.[p.equip.Weapon]??0)+(p.enchantment?.[p.equip.Weapon]==='Flame'?2:0);return rollHit({attack:Math.floor(attack*(1+prayerBoost(p,magic?'magic':ranged?'ranged':'attack')))*Math.max(0,64+stats[type]+upgrade),defence:Math.floor((defence+8)*(1+prayerBoost(target,'defence')))*Math.max(0,64+def[type+'Def']),strength:Math.floor(strength*(1+prayerBoost(p,ranged?'ranged':'strength'))),bonus:(ranged?stats.rangedStrength+(profile.ammoStrength??0):stats.strength)+upgrade,cap:magic?Math.max(1,Math.floor((profile.spell?.power??2)*(1+stats.magicDamage/100))):undefined});}
function strikeMonster(p,n,style,bonus,profile){
  if(n.hp<=0||n.eventMob&&!worldEvent.active)return;
  const now=Date.now();
  const hit=Math.min(n.hp,classicDamage(p,n,profile,bonus));
  if(n.worldBoss)titanEvent.damage.set(p.id,(titanEvent.damage.get(p.id)??0)+hit);if(n.eventMob)worldEvent.contributors.set(p.id,(worldEvent.contributors.get(p.id)||0)+Math.min(hit,n.hp));
  n.hp-=hit;
  if(n.dummy){
    xp(p,style,Math.min(hit*2,15),false);
    if(n.hp<=0)n.respawn=now+1800;
    broadcast({type:'hit',zone:zone(p),id:n.id,from:p.id,style,damage:hit});
    state(p);
    return;
  }
  n.aggressor=p.id;
  n.aggroUntil=now+6000;
  broadcast({type:'hit',zone:zone(p),id:n.id,from:p.id,style,damage:hit});
  xp(p,style,hit*4,false);
  xp(p,'Hitpoints',hit*4/3,false);
  if(n.hp<=0){
    n.respawn=now+9000;
    if(Object.hasOwn(bossLoot,n.name)){p.bossLog??={};const record=p.bossLog[n.name]??={kills:0,drops:{}};record.kills++;const table=bossLoot[n.name];if(Math.random()<table.chance){const item=table.items[Math.floor(Math.random()*table.items.length)];if(!add(p,item)){p.bank??={};p.bank[item]=(p.bank[item]||0)+1;msg(p,'Rare loot sent to your bank.')}record.drops[item]=(record.drops[item]||0)+1;msg(p,'Legendary drop: '+item+'!')}}
    if(n.name==='Crypt skeleton'&&p.questClues?.['last-lantern']?.includes('journal'))recordClue(p,'last-lantern','guard');
    xp(p,'Slayer',n.max);if(!n.eventMob&&!n.worldBoss){const r=partyOf(p);for(const id of r?.ids??[]){const q=players.get(id);if(q&&q!==p&&same(p,q)&&distance(q,n)<8&&q.target===n){xp(q,'Slayer',Math.max(1,Math.floor(n.max/4)),false);state(q);}}}
    if(p.assignment>0&&!--p.assignment){
      xp(p,'Slayer',150);
      add(p,'Coins',75);
      msg(p,'Slayer assignment complete!');
    }
    if(n.name==='Crypt guardian'){
      if(p.story===2){p.story=3;msg(p,'Return to the Elder.')}
      add(p,'Bronze plate');
    }
    if(n.regionalLoot&&Math.random()<.35){if(!add(p,n.regionalLoot))p.bank[n.regionalLoot]=(p.bank[n.regionalLoot]||0)+1;}if(n.name==='Goblin'&&Math.random()<.25)add(p,'Guam seed');
    add(p,'Coins',n.max);
    add(p,'Bones');
    if(Math.random()<.28){
      const available=Object.keys(runes).filter(rune=>runes[rune].level<=Math.max(5,n.max/2));
      const rune=available[Math.floor(Math.random()*available.length)];
      if(add(p,rune,3))msg(p,'Found 3 × '+rune+'.');
    }
    const roll=Math.random();
    let cutoff=0;
    for(const tier of [...armorTiers].reverse()){
      if(tier.drop!==n.name)continue;
      cutoff+=tier.chance;
      if(roll>=cutoff)continue;
      const item=tier.name+' '+setPieces[Math.floor(Math.random()*setPieces.length)];
      if(!add(p,item))p.bank[item]=(p.bank[item]||0)+1;
      msg(p,'Rare find: '+item+'!');
      break;
    }
    msg(p,'Defeated '+n.name);
  }else if(distance(p,n)<=meleeRange){
    const defence=Object.values(p.equip).reduce((sum,item)=>
      sum+(gear[item]&&gear[item].slot!=='Weapon'?gear[item].bonus:0),0);
    const enraged=n.max>100&&n.hp<n.max/2?3:0;
    const damage=Math.floor(Math.max(1,Math.floor(n.max/20)+enraged-Math.floor(defence/3))*prayerProtection(p.activePrayers,n.attackStyle??'Melee'));
    p.hp-=damage;
    broadcast({type:'hit',zone:zone(p),id:p.id,from:n.id,damage,defeated:p.hp<=0});
    if(p.hp<=0){
      p.hp=20;p.zone=p.tutorial&&!p.tutorial.completed?'tutorial':'surface';p.x=p.z=p.tx=p.tz=0;
      p.target=null;p.path=[];
      msg(p,'You were defeated.');
    }
  }
  state(p);
}

function trainAt(player,station){
  const {skill,level:required,input,count,output,xp:experience}=station;
  if(level(player.xp[skill]||0)<required){
    msg(player,station.name+' requires '+skill+' level '+required+'.');
    player.target=null;
    return;
  }
  if((player.inv[input]??0)<count||
     (!player.inv[output]&&Object.keys(player.inv).length>=28&&player.inv[input]!==count)){
    msg(player,'Bring '+count+' × '+input+' and space for '+output+'.');
    player.target=null;
    return;
  }
  take(player,input,count);
  add(player,output);
  xp(player,skill,experience);
}

function recordClue(player,id,clue){
  if(player.questLog?.[id]!==1){
    if(clue==='journal')msg(player,'Speak to Archivist Rowan about the field journal.');
    return;
  }
  player.questClues??={};
  player.questClues[id]??=[];
  const clues=player.questClues[id];
  if(clues.includes(clue))return;
  clues.push(clue);
  msg(player,clue==='journal'
    ?'The journal names the skeleton patrol in the crypt.'
    :'You defeated a crypt patrol. Return to the Lantern Archive.');
}

function advanceQuest(player,id){
  const quest=quests[id];
  const log=player.questLog??={};
  if(log[id]===2){msg(player,quest.giver+': '+quest.ending);return}
  if(quest.previous&&log[quest.previous]!==2){
    msg(player,'Complete '+quests[quest.previous].title+' first.');
    return;
  }
  if(!log[id]){send(player,{type:'questOffer',id,title:quest.title,giver:quest.giver,intro:quest.intro,objective:quest.objective});return;}
  if(log[id]===-1){
    log[id]=1;
    msg(player,quest.giver+': '+quest.intro);
    msg(player,'Quest started: '+quest.title+'. '+quest.objective);
    send(player,{type:'panel',panel:'Quest'});
    return;
  }
  const items=Object.entries(quest.items??{});
  if(quest.skill&&level(player.xp[quest.skill]||0)<quest.level||
     items.some(([item,count])=>(player.inv[item]??0)<count)||
     quest.clues?.some(clue=>!player.questClues?.[id]?.includes(clue))){
    msg(player,quest.objective);
    return;
  }
  for(const [item,count] of items)take(player,item,count);
  if(!add(player,'Coins',quest.rewards.coins)){
    player.bank.Coins=(player.bank.Coins||0)+quest.rewards.coins;
    msg(player,'The coin reward was deposited in your bank.');
  }
  for(const [skill,amount] of Object.entries(quest.rewards.xp))xp(player,skill,amount,false);
  log[id]=2;
  save(player);
  send(player,{type:'questReward',id,title:quest.title,points:quest.points??1,totalPoints:questPoints(log),coins:quest.rewards.coins,xp:quest.rewards.xp});
  msg(player,quest.giver+': '+quest.ending);
  msg(player,'Quest complete: '+quest.title+'.');
  send(player,{type:'panel',panel:'Quest'});
}

function refineRunes(player,ingredient,product,qty,experience){
  if(!near(player,'Runecrafting'))return;
  if(!Number.isSafeInteger(qty)||qty<1||qty>1000||(player.inv[ingredient]??0)<qty){
    msg(player,'You need enough '+ingredient.toLowerCase()+' for that quantity.');
    return;
  }
  if(!player.inv[product]&&Object.keys(player.inv).length>=28&&player.inv[ingredient]!==qty){
    msg(player,'Make an inventory slot before using the altar.');
    return;
  }
  take(player,ingredient,qty);
  add(player,product,qty);
  xp(player,'Runecrafting',experience*qty);
  msg(player,'Created '+qty+' × '+product+'.');
}

const duelInvites=new Map(),duels=new Map();const duelFor=p=>duels.get(p.id);function endDuel(p,winner){const d=duelFor(p);if(!d)return;for(const id of d.ids){duels.delete(id);const q=players.get(id);if(q){q.hp=d.hp[id];q.zone='surface';q.x=q.tx=d.positions[id].x;q.z=q.tz=d.positions[id].z;q.rootUntil=q.slowUntil=0;q.target=null;q.path=[];q.tx=q.x;q.tz=q.z;msg(q,winner?'Duel winner: '+winner:'Duel ended.');state(q);}}}function duelAllowed(p,q){const d=duelFor(p);return !!d&&d===duelFor(q)&&d.end>Date.now()&&same(p,q)&&zone(p)===d.zone&&zone(q)===d.zone;}
const multiTrades=new Map(),parties=new Map(),partyInvites=new Map(),drops=new Map();
function tradeLines(raw){if(!Array.isArray(raw)||raw.length<1||raw.length>8)return null;const out=Object.create(null);for(const row of raw){if(!row||typeof row.item!=='string'||row.item.length>100||['__proto__','constructor','prototype'].includes(row.item)||!Number.isSafeInteger(row.qty)||row.qty<1||row.qty>1e9)return null;out[row.item]=(out[row.item]??0)+row.qty;if(out[row.item]>1e9)return null;}return out;}
function exchanged(inv,give,get){const result={...inv};for(const [k,n] of Object.entries(give)){if(!Object.hasOwn(result,k)||result[k]<n)return null;result[k]-=n;if(!result[k])delete result[k];}for(const [k,n] of Object.entries(get)){result[k]=(Object.hasOwn(result,k)?result[k]:0)+n;if(!Number.isSafeInteger(result[k])||result[k]>1e9)return null;}return inventoryFits(inv,result)?result:null;}
function partyOf(p){return [...parties.values()].find(r=>r.ids.includes(p.id));}
function partyUpdate(r){for(const id of r.ids){const p=players.get(id);if(p)send(p,{type:'partyView',leader:r.leader,members:r.ids.map(id=>({id,name:players.get(id)?.name??'Offline'}))});}}
function leaveParty(p){const r=partyOf(p);if(!r)return;r.ids=r.ids.filter(id=>id!==p.id);send(p,{type:'partyView',members:[]});if(!r.ids.length)parties.delete(r.leader);else{if(r.leader===p.id){parties.delete(r.leader);r.leader=r.ids[0];parties.set(r.leader,r);}partyUpdate(r);}}
function nearbyTrader(p,q){
  return q&&p!==q&&!p.voyage&&!q.voyage&&same(p,q)&&distance(p,q)<3;
}

function postTrade(p,m,item){
  const buyer=players.get(m.id);
  const price=m.price;
  const qty=m.qty??1;
  if(!nearbyTrader(p,buyer)||item==='Coins'||!Object.hasOwn(p.inv,item)||
     !Number.isSafeInteger(qty)||qty<1||qty>p.inv[item]||
     !Number.isSafeInteger(price)||price<1||price>100000){
    msg(p,'Could not send that offer. Check the item, price and distance.');
    return;
  }
  if(buyer.trade?.expires>Date.now()){
    msg(p,'That player is already reviewing a trade.');
    return;
  }
  const offer={id:randomUUID(),from:p.id,item,qty,price,expires:Date.now()+30000};
  buyer.trade=offer;
  send(buyer,{type:'trade',...offer,from:p.name});
  msg(p,'Trade offer sent to '+buyer.name+'.');
}

function settleTrade(buyer,id,accept){
  const offer=buyer.trade;
  if(!offer||offer.id!==id)return;
  buyer.trade=null;
  const seller=players.get(offer.from);
  if(!accept){if(seller)msg(seller,buyer.name+' declined the offer.');return}
  const {item,qty,price,expires}=offer;if(offer.want){const {want,wantQty}=offer;if(!nearbyTrader(buyer,seller)||expires<=Date.now()||!(seller.inv[item]>=qty)||!(buyer.inv[want]>=wantQty)||!(buyer.inv[item]||Object.keys(buyer.inv).length<28||buyer.inv[want]===wantQty)||!(seller.inv[want]||Object.keys(seller.inv).length<28||seller.inv[item]===qty)){msg(buyer,'Barter failed or expired.');if(seller)msg(seller,'Barter failed or expired.');return;}take(seller,item,qty);take(buyer,want,wantQty);add(buyer,item,qty);add(seller,want,wantQty);state(seller);save(seller);save(buyer);msg(seller,'Barter completed.');msg(buyer,'Barter completed.');return;}
  if(!nearbyTrader(buyer,seller)||expires<=Date.now()||
     !(seller.inv[item]>=qty)||!(buyer.inv.Coins>=price)||
     !(buyer.inv[item]||Object.keys(buyer.inv).length<28||buyer.inv.Coins===price)||
     !(seller.inv.Coins||Object.keys(seller.inv).length<28||seller.inv[item]===qty)){
    msg(buyer,'Trade expired or could not be completed.');
    if(seller)msg(seller,'Trade could not be completed.');
    return;
  }
  take(seller,item,qty);
  take(buyer,'Coins',price);
  add(buyer,item,qty);
  add(seller,'Coins',price);
  state(seller);
  msg(seller,buyer.name+' bought '+qty+' × '+item+' for '+price+' coins.');
  msg(buyer,'Bought '+qty+' × '+item+' from '+seller.name+' for '+price+' coins.');
}

wss.on('connection',ws=>{let p;ws.on('error',err=>console.warn('Socket error:',err.message));ws.on('message',raw=>{try{let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m!=='object')return;if(!p){if(m.type!=='join')return;
if(Date.now()-(ws.lastLogin||0)<1000){
  ws.send(JSON.stringify({type:'error',text:'Wait a moment and try again.'}));
  return;
}
ws.lastLogin=Date.now();let name=String(m.name||'').trim(),pass=String(m.password||'');if(!/^[a-zA-Z0-9_ ]{3,18}$/.test(name)||pass.length<8||pass.length>128){ws.send(JSON.stringify({type:'error',text:'Use a 3–18 character name and password of at least 8 characters.'}));return}let key=name.toLowerCase();if(['constructor','prototype','__proto__'].includes(key))return ws.close();let a=db.accounts[key];if(a&&!timingSafeEqual(Buffer.from(a.hash,'hex'),Buffer.from(hash(pass,a.salt),'hex'))){ws.send(JSON.stringify({type:'error',text:'Incorrect password'}));return}if([...players.values()].some(q=>q.name.toLowerCase()===key))return ws.close();const fresh=!a;if(!a){let salt=randomUUID();a=db.accounts[key]={salt,hash:hash(pass,salt),data:{}}}p={name,x:0,z:0,inv:{Coins:100,'Bronze sword':1,'Air rune':10,'Spark rune':10},bank:{},xp:{},hp:20,quest:0,equip:{},style:'Attack',clan:'',prayer:false,appearance:0,...a.data,id:randomUUID(),ws};if(fresh){p.zone='tutorial';p.tutorial={done:[],starter:false};p.inv.Bones=1;}p.tx=p.x;p.tz=p.z;players.set(p.id,p);send(p,{type:'welcome',id:p.id,nodes});state(p);return}if(Date.now()-(p.last||0)<60)return;p.last=Date.now();
if(p.voyage&&!['chat','leaderboard','friend','clan'].includes(m.type))return;
let k=String(m.item||'');if(['__proto__','constructor','prototype'].includes(k))return;if(duelFor(p)&&!['move','pvp','duelForfeit','chat','whisper','partyChat','guildChat','inspectPlayer'].includes(m.type)){msg(p,'Finish your duel first.');return;}switch(m.type){case 'guildChat':{const c=guildOf(p),text=String(m.text??'').trim().slice(0,160);if(c&&text&&Date.now()-(p.lastWhisper??0)>750){p.lastWhisper=Date.now();for(const q of players.values())if(guildOf(q)===c)send(q,{type:'chat',channel:'guild',name:'Guild • '+p.name,text});}break;}case 'duelInvite':{const q=players.get(m.id);if(!q||q===p||duelFor(p)||duelFor(q)||zone(p)!=='surface'||!same(p,q)||distance(p,q)>10||Math.hypot(p.x-22,p.z-22)>6||Math.hypot(q.x-22,q.z-22)>6){msg(p,'Both players must be in the duel ring at 22,22.');break;}duelInvites.set(q.id,{from:p.id,expires:Date.now()+30000});send(q,{type:'duelInvite',from:p.name});break;}case 'duelAccept':{const i=duelInvites.get(p.id);duelInvites.delete(p.id);const q=players.get(i?.from);if(!m.accept||!q||i.expires<Date.now()||duelFor(p)||duelFor(q)||zone(p)!=='surface'||!same(p,q)||Math.hypot(p.x-22,p.z-22)>6||Math.hypot(q.x-22,q.z-22)>6)break;const d={ids:[p.id,q.id],zone:'duel:'+randomUUID(),positions:{[p.id]:{x:p.x,z:p.z},[q.id]:{x:q.x,z:q.z}},hp:{[p.id]:p.hp,[q.id]:q.hp},end:Date.now()+120000};for(const a of [p,q]){duels.set(a.id,d);a.zone=d.zone;a.x=a===p?-2:2;a.z=0;dungeonQueue.delete(a.id);a.hp=19+level(a.xp.Hitpoints??0);a.target=null;a.path=[];a.followId=null;a.tx=a.x;a.tz=a.z;msg(a,'Duel started. Attack your opponent in the ring.');state(a);}break;}case 'duelForfeit':endDuel(p);break;case 'partyChat':{const r=partyOf(p),text=String(m.text??'').trim().slice(0,160);if(r&&text&&Date.now()-(p.lastWhisper??0)>750){p.lastWhisper=Date.now();for(const id of r.ids){const q=players.get(id);if(q)send(q,{type:'chat',channel:'party',name:'Party • '+p.name,text});}}break;}case 'partyDungeon':{const r=partyOf(p);if(!r||r.leader!==p.id||!Object.hasOwn(dungeonTiers,m.tier))break;const qs=r.ids.map(id=>players.get(id));if(qs.some(q=>!q||zone(q)!=='surface'||q.voyage||q.hp<=0||duelFor(q)))break;for(const q of qs){q.dungeonTier=m.tier;dungeonQueue.add(q.id);msg(q,'Party queued for '+m.tier+' dungeon.');}break;}case 'whisper':{const q=players.get(m.id),text=String(m.text??'').trim().slice(0,160);if(q&&q!==p&&text&&Date.now()-(p.lastWhisper??0)>750){p.lastWhisper=Date.now();send(q,{type:'chat',channel:'private',name:'Private from '+p.name,text});send(p,{type:'chat',channel:'private',name:'Private to '+q.name,text});}break;}case 'follow':{const q=players.get(m.id);if(q&&q!==p&&same(p,q)&&!q.voyage){p.followId=q.id;p.target=null;p.path=[];p.tx=p.x;p.tz=p.z;}break;}case 'stopFollow':p.followId=null;p.path=[];p.tx=p.x;p.tz=p.z;break;case 'inspectPlayer':{const q=players.get(m.id);if(q&&same(p,q)&&distance(p,q)<20)send(p,{type:'inspection',name:q.name,equip:q.equip,xp:q.xp,clan:guildOf(q)?.name??''});break;}case 'move':p.pickupId=null;p.followId=null;if(Number.isFinite(m.x)&&Number.isFinite(m.z)){const room=roomOf(p);
p.tx=room?clamp(m.x,interiorBounds.x):zone(p)==='crypt'?Math.max(38,Math.min(54,m.x)):bound(m.x);
p.tz=room?clamp(m.z,interiorBounds.z):zone(p)==='crypt'?Math.max(-14,Math.min(10,m.z)):bound(m.z);p.target=null;navigate(p,p.tx,p.tz)}break;case 'questAccept':{const q=typeof m.id==='string'&&Object.hasOwn(quests,m.id)?quests[m.id]:null;if(!q||p.questLog?.[m.id]||q.previous&&p.questLog?.[q.previous]!==2||!nodes.some(n=>n.type==='QuestGiver'&&n.questId===m.id&&same(p,n)&&Math.hypot(p.x-n.x,p.z-n.z)<3))break;(p.questLog??={})[m.id]=-1;advanceQuest(p,m.id);save(p);break;}case 'act':{p.pickupId=null;p.followId=null;let n=nodes.find(n=>n.id===m.id);if(n&&same(p,n)){p.target=n;
if(n.type==='Combat'){p.path=[];p.tx=p.x;p.tz=p.z;p.repath=0;}
else navigate(p,n.x,n.z)}break}case 'buySupply':{if(near(p,'Shop')&&Object.hasOwn(supplies,k)){const qty=['Fishing bait','Feather','Thread'].includes(k)?10:1;const next=exchanged(p.inv,{Coins:supplies[k]*qty},{[k]:qty});if(next)p.inv=next;}break;}case 'produce':{const r=Object.hasOwn(productionRecipes,k)?productionRecipes[k]:null;if(!r||!near(p,r[0])||Date.now()<(p.next||0)||level(p.xp[r[0]]||0)<r[1]||r[5]&&!p.inv[r[5]]){msg(p,'Check station, level and tools.');break;}const next=exchanged(p.inv,r[3],r[4]);if(next){p.inv=next;p.target=null;p.next=Date.now()+2400;xp(p,r[0],r[2]);}break;}case 'plant':{const c=Object.hasOwn(crops,k)?crops[k]:null;if(!c||!near(p,'Farming')||p.crop||level(p.xp.Farming||0)<c[0]||!take(p,k))break;p.crop={seed:k,ready:Date.now()+c[2]*1000};xp(p,'Farming',c[1]);break;}case 'harvest':{if(!near(p,'Farming')||!p.crop||Date.now()<p.crop.ready)break;const c=crops[p.crop.seed];if(c&&add(p,c[3],3)){delete p.crop;xp(p,'Farming',c[1]*2);}break;}case 'buyTool':{const t=Object.hasOwn(skillTools,k)?skillTools[k]:null;if(t&&near(p,'Shop')){const next=exchanged(p.inv,{Coins:t[2]},{[k]:1});if(next)p.inv=next;}break;}case 'processSkill':{const action=m.action;const recipe=action==='smelt'&&Object.hasOwn(bars,k)?bars[k]:action==='smith'&&Object.hasOwn(smithRecipes,k)?smithRecipes[k]:action==='cook'&&Object.hasOwn(fishSpecies,k)?fishSpecies[k]:null;if(!recipe||!near(p,action==='cook'?'Cooking':'Smithing')||Date.now()<(p.next||0))break;const skill=action==='cook'?'Cooking':'Smithing',required=action==='cook'?recipe[2]:recipe[0];if(level(p.xp[skill]||0)<required){msg(p,'Requires '+skill+' '+required);break;}if(action==='smith'&&!p.inv.Hammer){msg(p,'Bring a hammer.');break;}const give=action==='smelt'?recipe[2]:action==='smith'?{[recipe[2]]:recipe[1]}:{['Raw '+k]:1};const output=action==='cook'?'Cooked '+k:k;const next=exchanged(p.inv,give,{[output]:1});if(!next){msg(p,'Missing ingredients or inventory space.');break;}p.inv=next;p.target=null;p.next=Date.now()+2400;xp(p,skill,action==='cook'?recipe[3]:action==='smith'?recipe[1]*recipe[3]:recipe[1]);break;}case 'travel':{
  const destination=regions.find(region=>region.id===m.id);
  if(Date.now()<(p.rootUntil??0)){msg(p,'You cannot travel while rooted.');break}
  if(destination===regions.at(-1)&&p.questLog?.['oak-expedition']!==2){msg(p,'Complete Beyond the Cross to unlock this waystone.');break;}if(!destination||!near(p,'Waystone')){msg(p,'Use a waystone to travel.');break}
  p.x=p.tx=destination.x;p.z=p.tz=destination.z;
  p.path=[];p.target=null;
  msg(p,'Arrived at '+destination.name+'.');
  break;
}case 'chat':broadcast({type:'chat',channel:'public',name:p.name,text:String(m.text).slice(0,160)});break;case 'spell':{
  const spell=typeof m.id==='string'&&Object.hasOwn(spells,m.id)?spells[m.id]:null;
  if(!spell)break;
  if(level(p.xp.Magic||0)<spell.level){msg(p,spell.name+' requires Magic level '+spell.level+'.');break}
  p.spell=m.id;
  break;
}
case 'buyRunes':{
  if(!near(p,'Shop')||!Object.hasOwn(runes,k))break;
  if(!(p.inv[k]||Object.keys(p.inv).length<28||p.inv.Coins===runes[k].price)||!take(p,'Coins',runes[k].price)){
    msg(p,'You need enough coins and inventory space for these runes.');break;
  }
  add(p,k,10);
  break;
}
case 'buyTalisman':{
  if(!near(p,'Shop')||!Object.hasOwn(talismans,k))break;
  const {price}=talismans[k];
  if(!(p.inv[k]||Object.keys(p.inv).length<28||p.inv.Coins===price)||!take(p,'Coins',price)){
    msg(p,'You need enough coins and an inventory slot for the talisman.');break;
  }
  add(p,k);
  break;
}
case 'shapeRune':
  refineRunes(p,runeEssence,blankRune,m.qty??1,3);
  break;
case 'craftRune':{
  if(!near(p,'Runecrafting')||!Object.hasOwn(runes,k))break;
  const {level:required}=runes[k];
  const talisman=k.replace(' rune',' talisman');
  if(level(p.xp.Runecrafting||0)<required){msg(p,k+' requires Runecrafting level '+required+'.');break}
  if(!p.inv[talisman]){msg(p,'Bring a '+talisman+' to attune these blank runes.');break}
  refineRunes(p,blankRune,k,m.qty??1,12+required*2);
  break;
}
case 'fishingMethod':{
  if(typeof m.id!=='string'||!Object.hasOwn(fishingMethods,m.id))break;
  const method=fishingMethods[m.id];
  if(level(p.xp.Fishing||0)<method.level){msg(p,method.name+' requires Fishing level '+method.level+'.');break}
  p.fishingMethod=m.id;
  msg(p,'Fishing method: '+method.name+'.');
  break;
}
case 'sail':{
  const destination=ports.find(port=>port.id===m.id);
  const origin=zone(p)==='surface'&&ports.find(port=>distance(p,port)<3);
  if(!origin||!destination||origin===destination){msg(p,'Choose another destination while at a dock.');break}
  if(Date.now()<(p.rootUntil??0)){msg(p,'You cannot sail while rooted.');break}
  const required=Math.max(origin.level,destination.level);
  if(level(p.xp.Sailing||0)<required){msg(p,'This voyage requires Sailing level '+required+'.');break}
  p.target=null;p.path=[];p.tx=p.x;p.tz=p.z;
  p.voyage={port:destination,arrives:Date.now()+Math.max(origin.seconds,destination.seconds)*1000,
    xp:Math.max(origin.xp,destination.xp)};
  msg(p,'Departed for '+destination.name+'.');
  break;
}
case 'style':if(meleeStyles.includes(m.style))p.style=m.style;break;case 'appearance':{
 const limits={skin:6,hair:10,eyes:5,style:6,beard:3,body:2,outfit:10,trousers:10};
 if(m.look&&typeof m.look==='object'&&Object.entries(limits).every(([k,n])=>Number.isInteger(m.look[k])&&m.look[k]>=0&&m.look[k]<n)){p.look=Object.fromEntries(Object.keys(limits).map(k=>[k,m.look[k]]));p.appearance=p.look.outfit;save(p);state(p);}
 else if(!m.look){p.appearance=(p.appearance+1)%10;if(p.look)p.look.outfit=p.appearance;}
 break;}case 'run':p.run=!p.run;break;case 'tutorialStarter':{if(zone(p)!=='tutorial'||!p.tutorial||p.tutorial.starter||!['Bronze sword','Bronze dagger','Bronze mace'].includes(k)||!gear[k])break;const next=k==='Bronze sword'?{...p.inv}:exchanged(p.inv,p.inv['Bronze sword']?{'Bronze sword':1}:{},{[k]:1});if(next){p.inv=next;p.tutorial.starter=true;}break;}case 'tutorialFinish':{if(zone(p)==='tutorial'&&p.tutorial?.starter&&tutorialLessons.every(l=>p.tutorial.done.includes(l[0]))){p.zone='surface';p.x=p.z=p.tx=p.tz=0;p.path=[];p.target=null;p.tutorial.completed=true;save(p);}break;}case 'prayerRestore':{if(near(p,'Runecrafting'))p.prayerPoints=level(p.xp.Prayer||0);break;}case 'prayer':{const name=m.name??'Protect from Melee',q=Object.hasOwn(prayers,name)?prayers[name]:null;if(!q||level(p.xp.Prayer||0)<q.level||(p.prayerPoints??10)<=0)break;const active=p.activePrayers??=[];if(active.includes(name))p.activePrayers=active.filter(n=>n!==name);else{const categories=Object.keys(q).filter(k=>['attack','strength','defence','protect','ranged','magic'].includes(k));p.activePrayers=active.filter(n=>!categories.some(k=>Object.hasOwn(prayers[n]??{},k)));p.activePrayers.push(name);}p.prayer=p.activePrayers.includes('Protect from Melee');break;}case 'claimCape':{const cape=Object.hasOwn(gear,k)?gear[k]:null;if(!cape||cape.model!=='skillcape'||level(p.xp[cape.skill]||0)<99||(k==='Max cape'&&capeMastery(p.xp)!==24)){msg(p,'Mastery requirement not met.');break}if(p.inv[k]||p.bank[k]||p.equip.Cape===k){msg(p,'You already own this cape.');break}if(add(p,k))msg(p,'Mastery cape claimed: '+k);break;}case 'raidLeaderboard':{for(const online of players.values())save(online);send(p,{type:'raidLeaderboard',rows:Object.values(db.accounts).map(a=>({name:a.data.name||'Adventurer',wins:a.data.raid?.wins??0,damage:a.data.raid?.damage??0})).filter(r=>r.wins>0).sort((a,b)=>b.wins-a.wins||b.damage-a.damage).slice(0,20)});break;}case 'raidMilestone':{const milestone=raidMilestones.find(m=>m.title===k);if(!milestone||!p.raid||p.raid.wins<milestone.wins)break;p.raid.milestones??=[];if(p.raid.milestones.includes(k))break;if(!add(p,'Coins',milestone.coins)){p.bank??={};p.bank.Coins=(p.bank.Coins||0)+milestone.coins;}p.raid.milestones.push(k);save(p);broadcast({type:'chat',name:'Achievements',text:p.name+' earned '+k+'!'});break;}case 'championRedeem':{if(!near(p,'Market')||!Object.hasOwn(championshipGear,k))break;const r=championshipRecord(p),cost=championshipGear[k];if(r.medals<cost||!add(p,k))break;r.medals-=cost;save(p);msg(p,'Redeemed '+k+'.');break;}
case 'warRedeem':{if(!near(p,'Market')||!Object.hasOwn(warRewards,k))break;const cost=warRewards[k];if((p.warRewards?.tokens??0)<cost){msg(p,'Not enough war tokens.');break}if(!add(p,k)){msg(p,'Inventory full.');break}p.warRewards.tokens-=cost;save(p);msg(p,'Redeemed '+k+'.');break;}
case 'raidRedeem':{if(!near(p,'Market')||!Object.hasOwn(raidRewards,k))break;const cost=raidRewards[k];if((p.raid?.tokens??0)<cost){msg(p,'Not enough raid tokens.');break}if(!add(p,k)){msg(p,'Inventory full.');break}p.raid.tokens-=cost;p.raid.claimed??={};p.raid.claimed[k]=(p.raid.claimed[k]||0)+1;save(p);msg(p,'Redeemed '+k+'.');break;}case 'equip':if(Object.hasOwn(gear,k)&&p.inv[k]){
  const {slot,level:required}=gear[k];
  const skill=gear[k].skill??(slot==='Weapon'?'Attack':'Defence');
  if(k.startsWith('Dawnforged')&&p.questLog?.['oak-expedition']!==2){msg(p,'Complete Beyond the Cross first.');break;}if((k==='Max cape'&&capeMastery(p.xp)!==24)||level(p.xp[skill]||0)<required){msg(p,k+' requires '+skill+' level '+required+'.');break}
  if(slot==='Ammo'){p.equip.Ammo=k;break;}let old=p.equip[slot];take(p,k);if(old&&!add(p,old)){add(p,k);break}p.equip[slot]=k}break;case 'unequip':if(k==='Ammo'){delete p.equip.Ammo;break;}if(p.equip[k]&&add(p,p.equip[k]))delete p.equip[k];break;case 'eat':{
  const species=k.startsWith('Cooked ')?k.slice(7):'';const food=Object.hasOwn(fishSpecies,species)?k:k==='Smoked fish'?'Smoked fish':'Cooked fish';
  if(take(p,food)){
    p.hp=Math.min(19+level(p.xp.Hitpoints||0),p.hp+(fishSpecies[species]?.[4]??(food==='Smoked fish'?12:8)));
    animateSkill(p,'Hitpoints','recover');
  }
  break;
}case 'pouchAcquire':{if(!near(p,'Bank')||p.pouchOwned||p.inv['Rune pouch']||p.bank['Rune pouch']||questPoints(p.questLog)<1){msg(p,'Complete a quest and visit a bank to obtain your pouch.');break;}if(!add(p,'Rune pouch')){msg(p,'Inventory full.');break;}p.pouchOwned=true;save(p);break;}
case 'pouchUpgrade':{if(!near(p,'Bank')||!p.inv['Rune pouch']||p.inv['Divine rune pouch']||questPoints(p.questLog)<5||!take(p,'Coins',5000)){msg(p,'Bring your pouch and 5,000 coins to a bank with 5 quest points.');break;}take(p,'Rune pouch');add(p,'Divine rune pouch');save(p);break;}
case 'pouchTransfer':{const cap=pouchCapacity(p);if(!cap||!Object.hasOwn(runes,k)||!Number.isSafeInteger(m.qty)||m.qty<1||m.qty>16000)break;const pouch=p.runePouch??={};if(m.withdraw){if((pouch[k]??0)<m.qty||!add(p,k,m.qty)){msg(p,'Not enough stored runes or inventory space.');break;}pouch[k]-=m.qty;if(!pouch[k])delete pouch[k];}else{if((!pouch[k]&&Object.keys(pouch).length>=cap)||(pouch[k]??0)+m.qty>16000||!take(p,k,m.qty)){msg(p,'Pouch capacity or rune quantity exceeded.');break;}pouch[k]=(pouch[k]??0)+m.qty;}save(p);break;}
case 'bank':if(near(p,'Bank')){let from=m.withdraw?p.bank:p.inv,to=m.withdraw?p.inv:p.bank;if(Object.hasOwn(from,k)&&(to===p.bank||to[k]||Object.keys(to).length<28)){const amount=m.qty===undefined?from[k]:Math.min(from[k],Number.isSafeInteger(m.qty)&&m.qty>0?m.qty:0);if(amount>0&&(to===p.bank||inventoryFits(to,{...to,[k]:(to[k]||0)+amount}))){to[k]=(to[k]||0)+amount;from[k]-=amount;if(!from[k])delete from[k]}}}break;case 'sell':if(near(p,'Shop')&&['Ore','Fish','Cooked fish','Bones',...Object.values(trees).map(tree=>tree.item)].includes(k)&&p.inv[k]&&(p.inv.Coins||Object.keys(p.inv).length<28)){let n=p.inv[k];const next=exchanged(p.inv,{[k]:n},{Coins:n*(resourcePrices[k]??2)});if(next)p.inv=next}break;case 'buy':if(near(p,'Shop')&&Object.hasOwn(gear,k)&&gear[k].shopPrice ){const next=exchanged(p.inv,{Coins:gear[k].shopPrice},{[k]:1});if(next)p.inv=next;}break;case 'bury':if(take(p,'Bones')){xp(p,'Prayer',classicSkillXP.bones)}break;case 'friend':{let name=String(m.name||'').trim().toLowerCase();if(Object.hasOwn(db.accounts,name)&&name!==p.name.toLowerCase()){p.friends??=[];if(!p.friends.includes(name)&&p.friends.length<100)p.friends.push(name)}break}case 'multiOffer':{const q=players.get(m.id),give=tradeLines(m.give),get=tradeLines(m.get);if(!nearbyTrader(p,q)||!give||!get||!exchanged(p.inv,give,get)||!exchanged(q.inv,get,give)||[...multiTrades.values()].some(t=>[t.a,t.b].includes(p.id)||[t.a,t.b].includes(q.id))){msg(p,'Trade unavailable. Check quantities, space and distance.');break;}const t={id:randomUUID(),a:p.id,b:q.id,give,get,expires:Date.now()+60000,stage:1,confirmed:[]};multiTrades.set(t.id,t);send(q,{type:'multiReview',id:t.id,from:p.name,give,get,stage:1});msg(p,'Trade sent for review.');break;}
case 'multiConfirm':{const t=multiTrades.get(m.id);if(!t||![t.a,t.b].includes(p.id))break;const a=players.get(t.a),b=players.get(t.b);if(!m.accept||Date.now()>t.expires||!a||!b||!nearbyTrader(a,b)){multiTrades.delete(t.id);for(const q of [a,b])if(q)msg(q,'Trade cancelled.');break;}if(t.stage===1&&p.id===t.b){t.stage=2;for(const q of [a,b])send(q,{type:'multiReview',id:t.id,from:q===a?b.name:a.name,give:q===a?t.get:t.give,get:q===a?t.give:t.get,stage:2});break;}if(t.stage!==2)break;if(!t.confirmed.includes(p.id))t.confirmed.push(p.id);if(t.confirmed.length<2)break;multiTrades.delete(t.id);const ai=exchanged(a.inv,t.give,t.get),bi=exchanged(b.inv,t.get,t.give);if(!ai||!bi){msg(a,'Trade failed: inventory changed.');msg(b,'Trade failed: inventory changed.');break;}a.inv=ai;b.inv=bi;for(const [q,other,give,get] of [[a,b,t.give,t.get],[b,a,t.get,t.give]]){q.tradeHistory??=[];q.tradeHistory.unshift({at:Date.now(),with:other.name,give,get});q.tradeHistory=q.tradeHistory.slice(0,30);save(q);state(q);msg(q,'Trade completed.');}break;}
case 'tradeHistory':send(p,{type:'tradeHistory',rows:p.tradeHistory??[]});break;
case 'partyInvite':{const q=players.get(m.id),r=partyOf(p);if(!q||q===p||!same(p,q)||distance(p,q)>15||partyOf(q)||r&&(r.leader!==p.id||r.ids.length>=4))break;partyInvites.set(q.id,{from:p.id,expires:Date.now()+30000});send(q,{type:'partyInvite',from:p.name});break;}
case 'partyAccept':{const invite=partyInvites.get(p.id);partyInvites.delete(p.id);const q=players.get(invite?.from);if(!m.accept||!q||invite.expires<Date.now()||partyOf(p)||!same(p,q)||distance(p,q)>15)break;let r=partyOf(q);if(!r){r={leader:q.id,ids:[q.id]};parties.set(q.id,r);}if(r.leader!==q.id||r.ids.length>=4)break;r.ids.push(p.id);partyUpdate(r);break;}
case 'partyLeave':leaveParty(p);break;
case 'dropItem':{const qty=m.qty;if(!Object.hasOwn(p.inv,k)||!Number.isSafeInteger(qty)||qty<1||qty>p.inv[k]||drops.size>=300||p.voyage)break;if(!take(p,k,qty))break;const id=randomUUID();drops.set(id,{id,item:k,qty,x:p.x,z:p.z,zone:zone(p),owner:p.id,privateUntil:Date.now()+30000,expires:Date.now()+120000});break;}
case 'pickupDrop':{const d=drops.get(m.id);if(!d||d.zone!==zone(p)||d.expires<Date.now()||d.owner!==p.id&&d.privateUntil>Date.now())break;if(distance(p,d)>2.5){p.pickupId=d.id;p.followId=null;p.target=null;navigate(p,d.x,d.z);break;}if(add(p,d.item,d.qty)){drops.delete(d.id);animateSkill(p,'Pickup');}break;}
case 'barter':{const q=players.get(m.id),want=String(m.want??''),qty=m.qty,wantQty=m.wantQty;if(!nearbyTrader(p,q)||!Object.hasOwn(p.inv,k)||!Object.hasOwn(q.inv,want)||k===want||!Number.isSafeInteger(qty)||!Number.isSafeInteger(wantQty)||qty<1||wantQty<1||qty>p.inv[k]||wantQty>q.inv[want]||q.trade?.expires>Date.now()){msg(p,'Barter unavailable: check items and distance.');break;}const offer={id:randomUUID(),from:p.id,item:k,qty,want,wantQty,expires:Date.now()+30000};q.trade=offer;send(q,{type:'barterOffer',...offer,from:p.name});msg(p,'Barter offer sent.');break;}case 'trade':postTrade(p,m,k);break;
case 'acceptTrade':settleTrade(p,m.offerId,true);break;
case 'declineTrade':settleTrade(p,m.offerId,false);break;
case 'clan':{msg(p,'Use the guild management panel.');break;}
case 'guildCreate':{const name=String(m.name??'').trim();if(guildOf(p)||!/^[a-zA-Z0-9][a-zA-Z0-9 _-]{2,19}$/.test(name)||Object.values(db.guilds).some(c=>c.name.toLowerCase()===name.toLowerCase()))break;db.guilds[randomUUID()]={name,members:{[guildKey(p)]:'Leader'},invites:[],xp:0,bank:0,mission:0};p.clan=name;break;}
case 'guildInvite':{const c=guildOf(p),target=String(m.name??'').toLowerCase();if(!c||!['Leader','Officer'].includes(c.members[guildKey(p)])||!Object.hasOwn(db.accounts,target)||c.invites.length>=50||c.invites.includes(target))break;c.invites.push(target);const online=[...players.values()].find(q=>guildKey(q)===target);if(online)msg(online,'Guild invitation from '+c.name+'. Open Guilds to accept.');break;}
case 'guildJoin':{const c=Object.values(db.guilds).find(c=>c.name===m.name&&c.invites.includes(guildKey(p)));if(!c||guildOf(p)||Object.keys(c.members).length>=30)break;c.members[guildKey(p)]='Member';c.invites=c.invites.filter(n=>n!==guildKey(p));p.clan=c.name;break;}
case 'guildLeave':{const c=guildOf(p);if(!c)break;if(siegeFor(c)){msg(p,'Cannot leave during a siege.');break}if(c.members[guildKey(p)]==='Leader'){if(Object.keys(c.members).length>1){msg(p,'Transfer leadership first.');break}if(c.bank>0){msg(p,'Withdraw guild funds before disbanding.');break}delete db.guilds[Object.keys(db.guilds).find(id=>db.guilds[id]===c)];}else delete c.members[guildKey(p)];p.clan='';break;}
case 'guildRole':{const c=guildOf(p),target=String(m.name??'').toLowerCase();if(!c||c.members[guildKey(p)]!=='Leader'||target===guildKey(p)||!Object.hasOwn(c.members,target))break;if(m.role==='Leader'){c.members[guildKey(p)]='Officer';c.members[target]='Leader';}else if(['Officer','Member'].includes(m.role))c.members[target]=m.role;else if(m.role==='Remove'){delete c.members[target];const q=[...players.values()].find(q=>guildKey(q)===target);if(q){q.clan='';state(q);}}break;}
case 'guildBank':{const c=guildOf(p),qty=m.qty;if(!c||!near(p,'Bank')||!Number.isSafeInteger(qty)||qty<1||qty>1000000)break;if(m.withdraw){if(c.members[guildKey(p)]!=='Leader'||c.bank<qty||!add(p,'Coins',qty))break;c.bank-=qty;}else if(c.bank+qty<=1000000000&&take(p,'Coins',qty))c.bank+=qty;break;}
case 'siegeDeclare':{const c=guildOf(p),d=Object.values(db.guilds).find(q=>q.name===m.name),now=Date.now();if(!c?.hold||!d?.hold||c===d||c.members[guildKey(p)]!=='Leader'||siegeFor(c)||siegeFor(d)||c.bank<2000||(d.hold.protectedUntil??0)>now||(c.hold.protectedUntil??0)>now)break;if(!pairAllowed(c.name,d.name,now)){msg(p,'These guilds must wait 24 hours before another siege.');break;}db.seasonPairs=db.seasonPairs.filter(r=>r.until>now);db.seasonPairs.push({a:c.name,b:d.name,until:now+86400000});c.bank-=2000;db.sieges.push({attacker:c.name,defender:d.name,site:d.hold.site,hp:d.hold.level*600,max:d.hold.level*600,start:now+60000,end:now+660000});broadcast({type:'chat',name:'Guild war',text:c.name+' declared siege on '+d.name+'! Battle begins in one minute.'});break;}
case 'siegeCraft':{const c=guildOf(p),kind=m.kind;if(!c?.hold||!Object.hasOwn(siegeEquipment,kind)||!['Leader','Officer'].includes(c.members[guildKey(p)]))break;const spec=siegeEquipment[kind],site=strongholdSites[c.hold.site];if(zone(p)!=='surface'||Math.hypot(p.x-site.x,p.z-site.z)>8||c.hold.level<spec.level||c.bank<spec.cost)break;c.engines??={};if((c.engines[kind]??0)>=30)break;c.bank-=spec.cost;c.engines[kind]=(c.engines[kind]??0)+1;msg(p,'Crafted '+kind+' for the guild arsenal.');break;}
case 'siegeStrike':{const c=guildOf(p),w=c&&siegeFor(c),now=Date.now();if(!w||w.attacker!==c.name||now<w.start||now>=w.end||zone(p)!=='surface'||p.hp<=0||p.voyage||now<(p.siegeNext??0))break;const site=strongholdSites[w.site],kind=m.kind??'Strike';if(kind!=='Strike'&&!Object.hasOwn(siegeEquipment,kind))break;const spec=kind==='Strike'?null:siegeEquipment[kind];if(Math.hypot(p.x-site.x,p.z-site.z)>(spec?.range??6)){msg(p,'Move within attack range of the enemy castle.');break}if(spec){if(!(c.engines?.[kind]>0)){msg(p,'No '+kind+' remaining in the guild arsenal.');break}c.engines[kind]--;}p.siegeNext=now+(spec?.cooldown??2000);const damage=Math.min(w.hp,spec?.damage??(5+Math.min(25,Math.floor(level(p.xp.Attack??0)/4))));w.hp-=damage;w.contributions??={};const member=guildKey(p);w.contributions[member]=(w.contributions[member]??0)+damage;broadcast({type:'siegeImpact',site:w.site,x:p.x,z:p.z,damage,kind});if(w.hp===0){const d=Object.values(db.guilds).find(q=>q.name===w.defender);if(!d?.hold||!c.hold)break;const old=c.hold.site;c.hold.site=d.hold.site;d.hold.site=old;c.hold.protectedUntil=d.hold.protectedUntil=now+3600000;c.wins=(c.wins??0)+1;for(const [name,damage] of Object.entries(w.contributions??{})){if(damage<20||!Object.hasOwn(db.accounts,name))continue;const online=[...players.values()].find(q=>guildKey(q)===name),record=online??db.accounts[name].data;record.warRewards??={tokens:0,wins:0,damage:0};record.warRewards.tokens+=3+Math.min(12,Math.floor(damage/100));record.warRewards.wins++;record.warRewards.damage+=damage;if(online){save(online);state(online);}}c.lastSiege=Object.entries(w.contributions??{}).sort((a,b)=>b[1]-a[1]).slice(0,10);c.xp+=1000;c.bank=Math.min(1000000000,c.bank+3000);finishSeasonWar(w,c.name,now);broadcast({type:'prestigeVictory',x:site.x,z:site.z});db.sieges=db.sieges.filter(v=>v!==w);broadcast({type:'chat',name:'Guild war',text:c.name+' conquered '+d.name+' territory! Stronghold sites exchanged.'});}break;}
case 'siegeRepair':{const c=guildOf(p),w=c&&siegeFor(c),now=Date.now();if(!w||w.defender!==c.name||now<w.start||now>=w.end||zone(p)!=='surface'||p.hp<=0||p.voyage||now<(p.siegeNext??0)||c.bank<100||w.hp>=w.max)break;const site=strongholdSites[w.site];if(Math.hypot(p.x-site.x,p.z-site.z)>6)break;p.siegeNext=now+2000;c.bank-=100;const repaired=Math.min(20,w.max-w.hp);w.hp+=repaired;w.repairs??={};const member=guildKey(p);w.repairs[member]=(w.repairs[member]??0)+repaired;break;}
case 'holdClaim':{const c=guildOf(p),site=strongholdSites.find(v=>v.id===m.site);if(!c||c.members[guildKey(p)]!=='Leader'||c.hold||!site||c.bank<5000||Object.values(db.guilds).some(q=>q.hold?.site===site.id))break;c.bank-=5000;c.hold={site:site.id,level:1,stock:0,last:Date.now(),banner:0};break;}
case 'holdDefense':{const c=guildOf(p),h=c?.hold,tier=h?.defense??0;if(!h||siegeFor(c)||c.members[guildKey(p)]!=='Leader'||tier>=3||h.level<tier+2||c.bank<(tier+1)*3000)break;c.bank-=(tier+1)*3000;h.defense=tier+1;break;}
case 'holdUpgrade':{const c=guildOf(p),h=c?.hold;if(!h||siegeFor(c)||c.members[guildKey(p)]!=='Leader'||h.level>=5||c.bank<h.level*5000)break;strongholdIncome(c);c.bank-=h.level*5000;h.level++;break;}
case 'holdCollect':{const c=guildOf(p);if(!c?.hold||c.members[guildKey(p)]!=='Leader')break;strongholdIncome(c);const amount=Math.min(c.hold.stock,Math.max(0,1000000000-c.bank));c.bank+=amount;c.hold.stock-=amount;break;}
case 'hallEnter':{const c=guildOf(p);if(!c?.hold||zone(p)!=='surface'||p.voyage||p.hp<=0||siegeFor(c)||Date.now()<(p.rootUntil??0))break;const site=strongholdSites[c.hold.site];if(Math.hypot(p.x-site.x,p.z-site.z)>8){msg(p,'Approach your stronghold first.');break;}p.zone='guildhall:'+Object.keys(db.guilds).find(id=>db.guilds[id]===c);p.x=p.tx=0;p.z=p.tz=2;p.path=[];p.target=null;break;}
case 'hallExit':{if(!hallZone(p))break;leaveHall(p);break;}
case 'homeBuy':{if(p.home||!near(p,'Construction')||!take(p,'Coins',2000))break;p.home={level:1,theme:'oak',furniture:[]};xp(p,'Construction',100);break;}
case 'homeEnter':{if(!p.home||zone(p)!=='surface'||!near(p,'Construction')||p.hp<=0||p.voyage)break;p.zone='home:'+guildKey(p);p.x=p.tx=0;p.z=p.tz=3;p.path=[];p.target=null;break;}
case 'homeExit':if(homeZone(p)){p.zone='surface';p.x=p.tx=18;p.z=p.tz=3;p.path=[];p.target=null;}break;
case 'homeUpgrade':{if(!homeZone(p)||!p.home||p.home.level>=5||!take(p,'Coins',p.home.level*1500))break;p.home.level++;xp(p,'Construction',150*p.home.level);break;}
case 'homeTheme':if(homeZone(p)&&p.home&&['oak','stone','royal'].includes(m.theme))p.home.theme=m.theme;break;
case 'homeFurniture':{if(!homeZone(p)||!p.home||!['bench','chest','statue','crystal'].includes(m.kind)||!Number.isInteger(m.x)||!Number.isInteger(m.z)||Math.abs(m.x)>4||Math.abs(m.z)>4)break;const f=p.home.furniture,i=f.findIndex(v=>v.x===m.x&&v.z===m.z);if(i>=0){f.splice(i,1);break;}if(f.length>=p.home.level*4||m.kind==='crystal'&&(p.dungeonWins??0)<10||!take(p,'Coins',m.kind==='crystal'?1000:250))break;f.push({kind:m.kind,x:m.x,z:m.z});xp(p,'Construction',50);break;}
case 'enhance':{const item=p.equip.Weapon;if(!item||!Object.hasOwn(gear,item)||!near(p,'Smithing'))break;p.enhancement??={};const n=p.enhancement[item]??0;if(n>=5||!take(p,'Coins',(n+1)*1500))break;p.enhancement[item]=n+1;break;}
case 'enchant':{const item=p.equip.Weapon;if(!item||!Object.hasOwn(gear,item)||!near(p,'Runecrafting')||p.enchantment?.[item]||!take(p,'Coins',5000))break;p.enchantment??={};p.enchantment[item]='Flame';break;}
case 'recurringClaim':{const r=recurringView(p),key=m.period;if(!['daily','weekly'].includes(key)||r[key].claimed||r[key].progress<r[key].goal)break;p.recurring[key].claimed=true;p.bank.Coins=(p.bank.Coins??0)+(key==='daily'?500:3000);break;}
case 'dungeonQueue':{if(zone(p)==='surface'&&p.hp>0&&!p.voyage&&Object.hasOwn(dungeonTiers,m.tier)){p.dungeonTier=m.tier;dungeonQueue.add(p.id);}break;}
case 'dungeonRankings':{for(const q of players.values())save(q);send(p,{type:'dungeonRankings',rows:Object.values(db.accounts).map(a=>({name:a.data.name,wins:a.data.dungeonWins??0,best:a.data.dungeonBest??{}})).filter(a=>a.wins>0).sort((a,b)=>b.wins-a.wins).slice(0,30)});break;}
case 'dungeonCancel':for(const id of partyOf(p)?.ids??[p.id])dungeonQueue.delete(id);break;
case 'dungeonExit':if(dungeonZone(p))exitDungeon(p);break;
case 'dungeonAttack':{const r=dungeonFor(p),now=Date.now();if(!r||r.health<=0||now>=r.end||p.hp<=0||now<(p.next??0))break;const profile=combatProfile(p),enemy=r.enemies.find(e=>e.id===m.enemy&&e.hp>0);if(!enemy||Math.hypot(p.x-enemy.x,p.z-enemy.z)>Math.max(3,profile.range)||!payForCast(p,profile,false))break;p.next=now+Math.max(900,profile.cooldown??1200);const hit=Math.min(enemy.hp,Math.max(1,Math.floor(attackBonus(p,profile)/3)+3));enemy.hp-=hit;r.health-=hit;r.damage[p.id]=(r.damage[p.id]??0)+hit;animateSkill(p,profile.style,gear[p.equip.Weapon]?.model);break;}
case 'guildDiplomacy':{const c=guildOf(p),entry=Object.entries(db.guilds).find(([id,g])=>g.name===m.name);if(!c||!entry||entry[1]===c||c.members[guildKey(p)]!=='Leader')break;const [id,g]=entry,own=Object.keys(db.guilds).find(id=>db.guilds[id]===c);c.allies??=[];g.allies??=[];c.allianceInvites??=[];g.allianceInvites??=[];if(m.action==='invite'&&!g.allianceInvites.includes(own)&&g.allianceInvites.length<20)g.allianceInvites.push(own);if(m.action==='accept'&&c.allianceInvites.includes(id)&&c.allies.length<5&&g.allies.length<5&&!siegeFor(c)&&!siegeFor(g)){if(!c.allies.includes(id))c.allies.push(id);if(!g.allies.includes(own))g.allies.push(own);c.allianceInvites=c.allianceInvites.filter(v=>v!==id);}if(m.action==='remove'){c.allies=c.allies.filter(v=>v!==id);g.allies=g.allies.filter(v=>v!==own);}break;}
case 'guildDungeonQuest':{const c=guildOf(p);if(c&&c.members[guildKey(p)]==='Leader'&&(c.dungeonQuest??0)>=10){c.dungeonQuest-=10;c.bank=Math.min(1e9,c.bank+3000);c.xp+=500;}break;}
case 'guildResearch':{const c=guildOf(p),key=m.key;if(!c?.hold||c.members[guildKey(p)]!=='Leader'||!Object.hasOwn(guildResearch,key))break;const spec=guildResearch[key];c.research??={};if(c.research[key]||spec.requires&&!c.research[spec.requires]||c.bank<spec.cost)break;strongholdIncome(c);c.bank-=spec.cost;c.research[key]=true;break;}
case 'territoryUpgrade':{const c=guildOf(p);if(!c?.hold||c.members[guildKey(p)]!=='Leader'||!c.research?.Industry||siegeFor(c))break;const tier=c.hold.production??0;if(tier>=3||c.bank<(tier+1)*3000)break;strongholdIncome(c);c.bank-=(tier+1)*3000;c.hold.production=tier+1;break;}
case 'hallFurniture':{const c=guildOf(p);if(!c?.hold||c.members[guildKey(p)]!=='Leader'||!hallZone(p)||!['chest','statue','bench'].includes(m.kind)||!Number.isInteger(m.x)||!Number.isInteger(m.z)||Math.abs(m.x)>4||Math.abs(m.z)>4)break;const f=c.hold.furniture??=[];const i=f.findIndex(v=>v.x===m.x&&v.z===m.z);if(i>=0)f.splice(i,1);else if(f.length<12)f.push({kind:m.kind,x:m.x,z:m.z});break;}
case 'hallDecor':{const c=guildOf(p);if(!c?.hold||c.members[guildKey(p)]!=='Leader'||!['classic','royal','forest'].includes(m.theme))break;c.hold.theme=m.theme;break;}
case 'holdResources':{const c=guildOf(p);if(!c?.hold||c.members[guildKey(p)]!=='Leader')break;strongholdIncome(c);const site=strongholdSites[c.hold.site];if(zone(p)!=='surface'||Math.hypot(p.x-site.x,p.z-site.z)>8)break;for(const [k,n] of Object.entries(c.hold.resources??{})){if(n>0&&add(p,k,n))c.hold.resources[k]=0;}break;}
case 'holdSkin':{const c=guildOf(p);if(c?.hold&&c.members[guildKey(p)]==='Leader'&&['classic','royal','obsidian'].includes(m.skin)&&(m.skin==='classic'||c.trophies?.some(t=>t.rank<=(m.skin==='royal'?1:3))))c.hold.skin=m.skin;break;}

case 'holdBanner':{const c=guildOf(p);if(c?.hold&&c.members[guildKey(p)]==='Leader'&&Number.isInteger(m.color)&&m.color>=0&&m.color<4)c.hold.banner=m.color;break;}
case 'warBoard':send(p,warBoard(p));break;
case 'guildInfo':send(p,{type:'guildInfo',sites:strongholdSites.map(site=>({...site,owner:Object.values(db.guilds).find(c=>c.hold?.site===site.id)?.name??null})),invites:Object.values(db.guilds).filter(c=>c.invites.includes(guildKey(p))).map(c=>c.name),rows:Object.values(db.guilds).map(c=>({name:c.name,xp:c.xp,wins:c.wins??0,members:Object.keys(c.members).length})).sort((a,b)=>b.xp-a.xp).slice(0,20)});break;
case 'leaderboard':send(p,{type:'leaderboard',rows:Object.values(db.accounts).map(a=>({name:a.data.name||'New adventurer',xp:Object.values(a.data.xp||{}).reduce((a,b)=>a+b,0)})).sort((a,b)=>b.xp-a.xp).slice(0,20)});break;case 'market':
  if(near(p,'Market'))market(p);
  else msg(p,'Visit the Grand Exchange at Elder’s Cross to trade.');
  break;
case 'buyOrder':{if(!near(p,'Market')||k==='Coins'||!k||k.length>80||!Number.isSafeInteger(m.qty)||m.qty<1||m.qty>1000||!Number.isSafeInteger(m.price)||m.price<1||m.price>1000000||db.buyOrders.length>=1000||!take(p,'Coins',m.qty*m.price))break;db.buyOrders.push({id:randomUUID(),item:k,qty:m.qty,price:m.price,owner:p.name});market(p);break;}case 'cancelBuy':{if(!near(p,'Market'))break;const i=db.buyOrders.findIndex(o=>o.id===m.id&&o.owner===p.name);if(i<0)break;const [o]=db.buyOrders.splice(i,1);p.bank.Coins=(p.bank.Coins||0)+o.qty*o.price;market(p);break;}case 'fillBuy':{if(!near(p,'Market'))break;const o=db.buyOrders.find(o=>o.id===m.id),qty=m.qty;if(!o||o.owner===p.name||!Number.isSafeInteger(qty)||qty<1||qty>o.qty)break;const buyer=[...players.values()].find(q=>q.name===o.owner),account=db.accounts[o.owner.toLowerCase()];if(!account||!take(p,o.item,qty))break;const bank=buyer?buyer.bank:(account.data.bank??={});bank[o.item]=(bank[o.item]||0)+qty;const cost=qty*o.price;p.bank.Coins=(p.bank.Coins||0)+cost-exchangeTax(cost);o.qty-=qty;if(!o.qty)db.buyOrders=db.buyOrders.filter(x=>x!==o);db.priceHistory.push({item:o.item,price:o.price,qty,at:Date.now()});db.priceHistory=db.priceHistory.slice(-500);if(buyer)state(buyer);market(p);break;}case 'list':{
  if(!near(p,'Market'))break;
  const price=m.price, qty=m.qty??1;
  if(k==='Coins'||!Number.isSafeInteger(price)||price<1||price>1000000||
     !Number.isSafeInteger(qty)||qty<1||qty>1000||db.offers.length>=1000||!take(p,k,qty)){
    msg(p,'Could not list that quantity or price.');break;
  }
  db.offers.push({id:randomUUID(),item:k,qty,price,owner:p.name});
  market(p);
  msg(p,'Listing posted for '+qty+' × '+k+'.');
  break;
}
case 'cancelListing':{
  if(!near(p,'Market'))break;
  const index=db.offers.findIndex(o=>o.id===m.id&&o.owner.toLowerCase()===p.name.toLowerCase());
  if(index<0){market(p);break}
  const [offer]=db.offers.splice(index,1);
  if(!add(p,offer.item,offer.qty)){
    p.bank[offer.item]=(p.bank[offer.item]||0)+offer.qty;
    msg(p,'The items were returned to your bank.');
  }
  market(p);
  break;
}
case 'purchase':{
  if(!near(p,'Market'))break;
  const offer=db.offers.find(o=>o.id===m.id);
  if(!offer){market(p);break}
  const ownerKey=offer.owner.toLowerCase();
  const account=db.accounts[ownerKey];
  const qty=m.qty??offer.qty;
  if(ownerKey===p.name.toLowerCase()||!account||!Number.isSafeInteger(qty)||qty<1||qty>offer.qty)break;
  const cost=offer.price*qty;
  const next=exchanged(p.inv,{Coins:cost},{[offer.item]:qty});if(!next){
    msg(p,'You need sufficient coins and a free inventory slot.');break;
  }
  p.inv=next;
  const seller=[...players.values()].find(q=>q.name.toLowerCase()===ownerKey);
  const bank=seller?seller.bank:(account.data.bank??={});
  bank.Coins=(bank.Coins||0)+cost-exchangeTax(cost);
  db.priceHistory.push({item:offer.item,price:offer.price,qty,at:Date.now()});db.priceHistory=db.priceHistory.slice(-500);offer.qty-=qty;
  if(!offer.qty)db.offers=db.offers.filter(o=>o!==offer);
  if(seller){state(seller);msg(seller,'Grand Exchange sold '+qty+' × '+offer.item+'. Coins sent to your bank.');}
  market(p);
  break;
}
case 'pvp':{
  const opponent=players.get(m.id);
  const profile=combatProfile(p);
  if(!opponent||opponent.voyage||opponent===p||!same(p,opponent))break;
  if(!duelAllowed(p,opponent)&&!battlefieldPvP(p,opponent)&&(!wilderness(p)||!wilderness(opponent))){msg(p,'Both players must be in the wilderness.');break}
  if(!canReach(p,opponent,profile)){msg(p,'Target is out of range or out of sight.');break}
  if(Date.now()<(p.next||0))break;
  if(!payForCast(p,profile,true))break;
  p.next=Date.now()+(profile.cooldown??1200);
  const power=attackBonus(p,profile);
  launchAttack(p,opponent,profile,()=>{
    if(!players.has(opponent.id)||!same(p,opponent)||(!duelAllowed(p,opponent)&&(!battlefieldPvP(p,opponent)&&(!wilderness(p)||!wilderness(opponent)))))return;const duel=duelAllowed(p,opponent);
    const guard=Object.values(opponent.equip).reduce((sum,item)=>{
      const piece=gear[item];
      return sum+(piece&&piece.slot!=='Weapon'?piece.bonus:0);
    },0);
    const damage=Math.min(opponent.hp,Math.floor(classicDamage(p,opponent,profile,power)*prayerProtection(opponent.activePrayers,['Magic','Ranged'].includes(profile.style)?profile.style:'Melee',true)));
    if(damage>0)applyPvPSpell(p,opponent,profile.spell,damage);
    opponent.hp-=damage;
    broadcast({type:'hit',zone:zone(p),id:opponent.id,from:p.id,style:profile.style,damage,defeated:opponent.hp<=0});
    if(opponent.hp<=0&&duel){endDuel(p,p.name);return;}if(opponent.hp<=0){
      opponent.hp=20;opponent.zone='surface';
      opponent.x=opponent.z=opponent.tx=opponent.tz=0;
      opponent.target=null;opponent.path=[];opponent.rootUntil=opponent.slowUntil=0;
      msg(opponent,'Defeated in wilderness.');
    }
    state(opponent);
  });
  break;
}}
state(p)}catch(err){console.error('Action failed:',err.message);if(p)msg(p,'Action could not be completed.');}});ws.on('close',()=>{if(p){endDuel(p);duelInvites.delete(p.id);dungeonQueue.delete(p.id);leaveParty(p);partyInvites.delete(p.id);for(const [id,t] of multiTrades)if(t.a===p.id||t.b===p.id)multiTrades.delete(id);save(p);players.delete(p.id)}})});
node('Citizen',-3,6,{name:'Guard Aldric',route:[[-3,6],[-3,12]],dialogue:['Keep to the roads after dusk.','The northern gate is under watch.']});node('Citizen',-7,6,{name:'Innkeeper Elin',route:[[-7,6],[-7,9]],dialogue:['Welcome to Elder’s Cross.','The Kettle & Ash serves fresh fish.']});node('Shop',9,5,{name:'Traveling merchant Bram',route:[[9,5],[9,7]],greeting:'Bram: Supplies for your travels.'});
node('Combat',65,45,{name:'Obsidian Titan',hp:0,max:1800,worldBoss:true,respawn:Infinity,boss:{radius:4,damage:7,ability:'Titan quake'}});const titan=nodes.at(-1),titanEvent={next:Date.now()+180000,end:0,damage:new Map()};function tickTitan(now){if(!titanEvent.end&&now>=titanEvent.next){titan.hp=titan.max;titan.x=65;titan.z=45;titan.home=[65,45];titan.special=null;titan.specialNext=0;titanEvent.damage.clear();titanEvent.end=now+600000;broadcast({type:'chat',name:'World boss',text:'Obsidian Titan has appeared at 65,45!'});}if(!titanEvent.end||titan.hp>0&&now<titanEvent.end)return;if(titan.hp<=0){for(const [id,damage] of titanEvent.damage){const p=players.get(id);if(!p||damage<50)continue;p.bank.Coins=Math.min(1e9,(p.bank.Coins??0)+750);xp(p,'Slayer',300,false);recurringWin(p);state(p);save(p);}}titan.hp=0;titan.respawn=Infinity;titanEvent.end=0;titanEvent.next=now+1200000;}
const eventMobs=[];for(let i=0;i<5;i++){node('Combat',-12+i*3,-29,{name:i===4?'World raid champion':'Raid goblin',hp:0,max:i===4?95:35,eventMob:true,respawn:Infinity});eventMobs.push(nodes.at(-1));}
const raidSites=[{name:'Northern Gate',x:-12,z:-29},{name:'Eastern Outskirts',x:30,z:18},{name:'Southern Road',x:4,z:30}];
const worldEvent={active:false,next:Date.now()+120000,end:0,contributors:new Map(),wave:0,site:raidSites[0],serial:0};
function announceRaid(text){broadcast({type:'chat',name:'World event',text});}
function spawnRaidWave(now){worldEvent.serial++;worldEvent.end=now+180000;for(const [i,n] of eventMobs.entries()){n.x=worldEvent.site.x+i*2;n.z=worldEvent.site.z;n.home=[n.x,n.z];n.max=(i===4?(worldEvent.wave===3?450:95):35)*worldEvent.wave;n.hp=n.max;n.respawn=Infinity;n.aggressor=null;n.aggroUntil=0;n.attack=0;}announceRaid(worldEvent.site.name+' raid: wave '+worldEvent.wave+'/3.');}
function tickWorldEvent(now){if(!worldEvent.active&&now>=worldEvent.next){worldEvent.active=true;worldEvent.wave=1;worldEvent.site=raidSites[Math.floor(Math.random()*raidSites.length)];worldEvent.contributors.clear();spawnRaidWave(now);}if(!worldEvent.active)return;const cleared=eventMobs.every(n=>n.hp<=0);if(cleared&&worldEvent.wave<3){worldEvent.wave++;spawnRaidWave(now);return;}if(!cleared&&now<worldEvent.end)return;worldEvent.active=false;worldEvent.next=now+600000;for(const n of eventMobs){n.hp=0;n.respawn=Infinity;}if(cleared){const ranked=[...worldEvent.contributors].sort((a,b)=>b[1]-a[1]);for(const [rank,[id,damage]] of ranked.entries()){const p=players.get(id);if(!p||damage<10)continue;const coins=500+Math.min(500,damage)+(rank===0?150:0);if(!add(p,'Coins',coins)){p.bank??={};p.bank.Coins=(p.bank.Coins||0)+coins;}p.raid??={tokens:0,wins:0,damage:0,claimed:{}};const tokens=3+Math.min(5,Math.floor(damage/100))+(rank===0?2:0);p.raid.tokens+=tokens;p.raid.wins++;recurringWin(p);p.raid.damage+=damage;const guild=guildOf(p);if(guild){guild.xp+=100;guild.mission++;if(guild.mission>=10){guild.mission-=10;guild.xp+=500;guild.bank+=1000;broadcast({type:'chat',name:'Guilds',text:guild.name+' completed a cooperative raid mission!'});}}save(p);msg(p,'Earned '+tokens+' raid tokens.');xp(p,'Slayer',200);msg(p,'Raid reward: '+coins+' coins, 200 Slayer XP. Damage rank #'+(rank+1)+'.');state(p);}announceRaid(worldEvent.site.name+' defended!');}else announceRaid('Raid failed: time expired.');}
setInterval(()=>{let now=Date.now();for(const [id,i] of duelInvites)if(i.expires<now)duelInvites.delete(id);for(const [id,t] of multiTrades)if(t.expires<now)multiTrades.delete(id);for(const [id,d] of drops)if(d.expires<now)drops.delete(id);for(const [id,i] of partyInvites)if(i.expires<now)partyInvites.delete(id);tickWorldEvent(now);tickTitan(now);tickSieges(now);tickBattlefield(now);tickDungeons(now);for(const n of nodes.filter(n=>n.route)){const phase=(now/60000)%2,f=phase<1?phase:2-phase;const [a,b]=n.route;n.x=a[0]+(b[0]-a[0])*f;n.z=a[1]+(b[1]-a[1])*f;}for(let n of nodes)if(n.type==='Combat'){if(!n.eventMob&&!n.worldBoss&&n.hp<=0&&now>n.respawn){n.hp=n.max;n.special=null;n.specialNext=0;n.phaseAnnounced=false;}if(n.hp>0&&!n.dummy){n.home??=[n.x,n.z];const aggressor=now<n.aggroUntil?players.get(n.aggressor):null;
let q=aggressor&&!aggressor.voyage&&same(aggressor,n)&&Math.hypot(aggressor.x-n.home[0],aggressor.z-n.home[1])<16
  ?aggressor
  :[...players.values()].find(p=>!p.voyage&&same(p,n)&&distance(p,n)<5&&Math.hypot(p.x-n.home[0],p.z-n.home[1])<8);if(n.boss){if(n.special&&now>=n.special.at){const attack=n.special;n.special=null;for(const victim of players.values()){if(!same(victim,n)||victim.voyage||Math.hypot(victim.x-attack.x,victim.z-attack.z)>n.boss.radius)continue;victim.hp-=n.boss.damage;broadcast({type:'hit',zone:zone(n),id:victim.id,from:n.id,damage:n.boss.damage,defeated:victim.hp<=0});if(victim.hp<=0){victim.hp=20;victim.zone='surface';victim.x=victim.z=victim.tx=victim.tz=0;victim.target=null;victim.path=[];}state(victim);}}if(q&&n.hp<n.max/2&&!n.phaseAnnounced){n.phaseAnnounced=true;msg(q,n.name+' is enraged!');}if(q&&!n.special&&now>(n.specialNext||0)){n.special={x:q.x,z:q.z,at:now+2500};n.specialNext=now+(n.hp<n.max/2?6500:10000);for(const victim of players.values())if(same(victim,n)&&distance(victim,n)<20)msg(victim,n.boss.ability+' incoming! Move '+n.boss.radius+' tiles away from the targeted position!');broadcast({type:'bossWarning',zone:zone(n),x:q.x,z:q.z,radius:n.boss.radius,duration:2500,color:n.boss.color});broadcast({type:'projectile',zone:zone(n),kind:'magic',x:n.x,z:n.z,tx:q.x,tz:q.z,duration:2500,color:n.boss.color});}}let [x,z]=q?[q.x,q.z]:n.home;let d=Math.hypot(x-n.x,z-n.z);if(d>1.2&&!blocked(n.x+(x-n.x)/d*.08,n.z+(z-n.z)/d*.08)){n.x+=(x-n.x)/d*.08;n.z+=(z-n.z)/d*.08}if(q&&d<1.5&&q.target!==n&&now>(n.attack||0)){n.attack=now+1800;const damage=n.max>100?5:1;
q.hp-=damage;broadcast({type:'hit',zone:zone(q),id:q.id,from:n.id,damage,defeated:q.hp<=0});if(q.hp<=0){q.hp=20;q.zone='surface';q.x=q.z=q.tx=q.tz=0;q.path=[];q.target=null}state(q)}}}for(let p of players.values()){
  if(dungeonZone(p)&&!dungeonFor(p))exitDungeon(p);
  if(hallZone(p)&&(!guildOf(p)?.hold||db.guilds[zone(p).slice(10)]!==guildOf(p))){leaveHall(p);state(p);}
  if(p.voyage){
    if(now<p.voyage.arrives)continue;
    const {port,xp:experience}=p.voyage;
    p.voyage=null;
    p.x=p.tx=port.x;p.z=p.tz=port.z;
    xp(p,'Sailing',experience);
    state(p);
    msg(p,'Arrived at '+port.name+' and earned '+experience+' Sailing XP.');
    continue;
  }
  if(duelFor(p)){const d=duelFor(p),q=players.get(d.ids.find(id=>id!==p.id));if(!q||!duelAllowed(p,q))endDuel(p);}if(p.pickupId){const d=drops.get(p.pickupId);if(!d||d.zone!==zone(p)||d.expires<now||d.owner!==p.id&&d.privateUntil>now)p.pickupId=null;else if(distance(p,d)<=2.5){p.pickupId=null;p.path=[];p.tx=p.x;p.tz=p.z;if(add(p,d.item,d.qty)){drops.delete(d.id);animateSkill(p,'Pickup');state(p);}}}if(p.followId){const q=players.get(p.followId);if(!q||!same(p,q)||q.voyage){p.followId=null;p.path=[];p.tx=p.x;p.tz=p.z;}else if(distance(p,q)>2&&now>(p.followNext??0)){p.followNext=now+750;navigate(p,q.x,q.z);}else if(distance(p,q)<=2){p.path=[];p.tx=p.x;p.tz=p.z;}}p.energy=Math.max(0,Math.min(100,(p.energy??100)+(p.run&&Math.hypot(p.tx-p.x,p.tz-p.z)>.15?-.45:.12)));if(p.activePrayers?.length){p.prayerPoints=Math.max(0,(p.prayerPoints??10)-p.activePrayers.reduce((sum,n)=>sum+(prayers[n]?.drain??0),0)/240);if(!p.prayerPoints){p.activePrayers=[];p.prayer=false;}}if(Math.hypot(p.tx-p.x,p.tz-p.z)<.16&&p.path?.length){[p.tx,p.tz]=p.path.shift()}let dx=p.tx-p.x,dz=p.tz-p.z,d=Math.hypot(dx,dz);if(d>.15){const movement=p.run&&(p.energy??100)>0 ? .43 : .26;
let s=now<(p.rootUntil??0)?0:Math.min(d,movement*(now<(p.slowUntil??0) ? .48 : 1)),x=p.x+dx/d*s,z=p.z+dz/d*s;if(roomOf(p)||!blocked(x,z)){p.x=x;p.z=z}else if(!blocked(x,p.z))p.x=x;else if(!blocked(p.x,z))p.z=z;else{p.tx=p.x;p.tz=p.z;p.target=null}}let n=p.target;if(n?.route&&distance(p,n)>1.8&&now>(p.repath||0)){p.repath=now+1000;navigate(p,n.x,n.z);}if(n&&!same(p,n)){p.target=null;p.path=[];p.tx=p.x;p.tz=p.z;n=null;}if(n?.type==='Combat'){
  if(n.hp<=0){p.target=null;p.path=[];p.tx=p.x;p.tz=p.z;continue}
  const profile=combatProfile(p);
  if(n.dummy&&level(p.xp[profile.style]||0)>=10){
    p.target=null;p.path=[];p.tx=p.x;p.tz=p.z;
    msg(p,'Practice dummies train '+profile.style+' through level 9.');
    continue;
  }
  if(!canReach(p,n,profile)){
    if(now>(p.repath||0)){p.repath=now+500;navigate(p,n.x,n.z)}
    continue;
  }
  p.path=[];p.tx=p.x;p.tz=p.z;
  if(now>=(p.next||0)){
    if(!payForCast(p,profile,false)){p.target=null;continue}
    p.next=now+(profile.cooldown??1200);
    const bonus=attackBonus(p,profile);
    if(profile.spell)state(p);
    launchAttack(p,n,profile,()=>strikeMonster(p,n,profile.style,bonus,profile));
  }
  continue;
}if(n?.type==='Woodcutting'&&level(p.xp.Woodcutting||0)<trees[n.species].level){
  p.target=null;msg(p,n.name+' requires Woodcutting level '+trees[n.species].level+'.');continue;
}if(n?.depletedUntil>now){p.target=null;msg(p,'Resource depleted.');continue}if(!n||Math.hypot(n.x-p.x,n.z-p.z)>1.8||now<(p.next||0))continue;
p.next=now+1200;
p.path=[];p.tx=p.x;p.tz=p.z;
if(n.type==='Gate'||n.type==='Door'){if(now<(p.rootUntil??0)){p.target=null;continue}p.zone=n.destinationZone??(zone(n)==='crypt'?'surface':'crypt');[p.x,p.z]=n.destination;p.tx=p.x;p.tz=p.z;p.path=[];p.target=null;
if(n.type==='Door'){
  send(p,{type:'panel',panel:'Inventory'});
  msg(p,roomOf(p)?'Entered '+roomOf(p).name+'.':'Returned to Elder’s Cross.');
}
}else if(n.type==='Citizen'){send(p,{type:'citizenDialogue',name:n.name,lines:n.dialogue});p.target=null;}else if(n.type==='Training'){
  trainAt(p,n);
}else if(n.type==='QuestGiver'||n.type==='QuestSite'||n.type==='Lore'){
  if(n.type==='QuestGiver')advanceQuest(p,n.questId);
  else if(n.type==='QuestSite')recordClue(p,n.questId,n.clue);
  else msg(p,n.text);
  p.target=null;
}else if(['Firemaking','Fletching','Hunter','Construction'].includes(n.type)){const recipes={Firemaking:['Logs',null],Fletching:['Logs','Arrow shafts'],Construction:['Logs',null]};let r=recipes[n.type];if(r){if(!p.inv[r[0]]||(r[1]&&!p.inv[r[1]]&&Object.keys(p.inv).length>=28&&p.inv[r[0]]>1)){p.target=null;msg(p,'Requires '+r[0]+' and inventory space');continue}take(p,r[0]);if(r[1])add(p,r[1])}else if(!add(p,'Hide')){p.target=null;continue}xp(p,n.type,30)}else if(['Agility','Thieving','Crafting','Herblore','Farming','Slayer'].includes(n.type)){let recipes={Crafting:['Logs','Carved charm'],Herblore:['Herb','Tonic']};let r=recipes[n.type];if(r){if(!p.inv[r[0]]||(!p.inv[r[1]]&&Object.keys(p.inv).length>=28&&p.inv[r[0]]>1)){p.target=null;msg(p,'Requires '+r[0]);continue}take(p,r[0]);add(p,r[1])}else if(n.type==='Farming'||n.type==='Thieving'){
  if(!add(p,n.type==='Farming'?'Herb':'Coins',n.type==='Farming'?1:2)){p.target=null;continue}
}else if(n.type==='Slayer'){p.target=null;p.assignment=p.assignment||5;animateSkill(p,'Slayer');msg(p,'Slayer assignment: defeat '+p.assignment+' monsters.');continue}xp(p,n.type,20)}else if(['Bank','Shop','Market','Quest','Waystone','Runecrafting','Sailing'].includes(n.type)){send(p,{type:'panel',panel:n.type==='Waystone'?'Atlas':n.type});if(n.type==='Market')market(p);if(n.type==='Shop'&&n.greeting)msg(p,n.greeting);if(n.type==='Quest'){if(!p.story){p.story=1;msg(p,'Elder: Bring me 3 Bones from the goblins.')}else if(p.story===1&&p.inv.Bones>=3&&(p.inv.Coins||Object.keys(p.inv).length<28||p.inv.Bones===3)){take(p,'Bones',3);add(p,'Coins',100);p.story=2;msg(p,'Elder: Now defeat the Crypt guardian.')}else if(p.story===3&&(p.inv.Coins||Object.keys(p.inv).length<28)){add(p,'Coins',500);p.story=4;msg(p,'Elder: You saved Eldervale!')}}p.target=null}else if(n.type==='Cooking'){const next=exchanged(p.inv,{Fish:1},{'Cooked fish':1});if(next){p.inv=next;xp(p,'Cooking',classicSkillXP.shrimpCooking);p.next=now+2400;}else p.target=null}else if(n.type==='Smithing'){const next=exchanged(p.inv,{Ore:1},{'Bronze sword':1});if(next){p.inv=next;xp(p,'Smithing',classicSkillXP.bronzeSmithing);p.next=now+2400;}else p.target=null}else{const tree=n.type==='Woodcutting'?trees[n.species]:null;
const essence=n.type==='Essence';
const method=n.type==='Fishing'?fishingMethods[p.fishingMethod]??fishingMethods.rod:null;
const resource=n.ore?ores[n.ore]:n.fish?fishSpecies[n.fish]:null;if(resource&&level(p.xp[n.type]||0)<resource[0]){msg(p,'Requires '+n.type+' '+resource[0]);p.target=null;continue;}const requirement=n.fish?fishingRequirements[n.fish]:null;if(requirement&&(!p.inv[requirement[0]]||requirement[1]&&!p.inv[requirement[1]])){msg(p,'Bring '+requirement.filter((_,i)=>i<2).filter(Boolean).join(' and '));p.target=null;continue;}const tool=Object.entries(skillTools).filter(([name,t])=>p.inv[name]&&t[0]===n.type&&level(p.xp[n.type]||0)>=t[1]).sort((a,b)=>b[1][3]-a[1][3])[0];if(resource&&!tool){msg(p,'Bring a '+(n.ore?'pickaxe':'fishing tool')+'.');p.target=null;continue;}const item=n.ore??(n.fish?'Raw '+n.fish:null)??tree?.item??{Mining:'Ore',Fishing:'Fish',Essence:runeEssence}[n.type];
const quantity=resource?1:method?.quantity??(essence?4:1);const gathered=item?exchanged(p.inv,requirement?.[1]?{[requirement[1]]:1}:{},{[item]:quantity}):null;if(gathered){p.inv=gathered;
  p.next=now+Math.max(600,Math.ceil((method?.interval??(essence?2400:tree?2400:1800))/(tool?.[1][3]??1)/600)*600);n.uses=(n.uses||0)+1;if(n.uses>=3){n.uses=0;n.depletedUntil=now+12000;p.target=null}xp(p,essence?'Mining':n.type,essence?classicSkillXP.essence*4:(resource?.[1]??method?.xp??tree?.xp??classicSkillXP.copper));if(requirement)animateSkill(p,'Fishing',requirement[2]);if(n.type==='Woodcutting'&&p.quest<5){p.quest++;if(p.quest===5){add(p,'Coins',50);msg(p,'Quest complete!')}}}}state(p)}broadcast({type:'world',drops:[...drops.values()].map(({owner,privateUntil,...d})=>d),titan:{hp:titan.hp,max:titan.max,end:titanEvent.end,next:titanEvent.next},battlefield:{x:battlefield.x,z:battlefield.z,end:battlefield.end,next:battlefield.next,rows:Object.entries(battlefield.scores).map(([id,score])=>({name:db.guilds[id]?.name??'Disbanded',score})).sort((a,b)=>b.score-a.score).slice(0,10)},event:{active:worldEvent.active,site:worldEvent.site.name,wave:worldEvent.wave,leaders:[...worldEvent.contributors].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,damage])=>({name:players.get(id)?.name??'Offline',damage})),remaining:Math.max(0,Math.ceil(((worldEvent.active?worldEvent.end:worldEvent.next)-now)/1000)),alive:eventMobs.filter(n=>n.hp>0).length},sieges:db.sieges,strongholds:Object.values(db.guilds).filter(c=>c.hold).map(c=>({name:c.name,...strongholdSites[c.hold.site],level:c.hold.level,banner:c.hold.banner,skin:c.hold.skin??'classic',trophies:(c.trophies??[]).slice(-3).map(t=>t.rank),defense:c.hold.defense??0,protectedUntil:c.hold.protectedUntil??0})),players:[...players.values()].map(({id,name,x,z,target,equip,appearance,look,clan,zone,style,run,energy,prayerPoints,hp,xp,fishingMethod,voyage,raid,warRewards,championship,dungeonWins})=>({id,name,x,z,combatLevel:Math.floor((level(xp.Attack??0)+level(xp.Strength??0)+level(xp.Defence??0)+level(xp.Hitpoints??0))/4),title:championship?.title||dungeonTitle(dungeonWins??0)||warTitle(warRewards?.wins??0)||raidTitle(raid?.wins??0),fishingMethod:fishingMethod??'rod',sailing:!!voyage,action:target?.type,actionTarget:target?.id,equip,appearance,look,clan:guildOf({name})?.name??'',zone,style,run,energy,prayerPoints,hp,maxHp:19+level(xp.Hitpoints??0)})),citizens:nodes.filter(n=>n.route).map(({id,x,z})=>({id,x,z})),resources:nodes.filter(n=>['Woodcutting','Mining','Fishing','Essence'].includes(n.type)).map(n=>({id:n.id,available:!(n.depletedUntil>now)})),monsters:nodes.filter(n=>n.type==='Combat').map(({id,hp,max,x,z,zone})=>({id,hp,max,x,z,zone}))})},100);setInterval(flush,5000);process.on('SIGTERM',async()=>{while(writing)await new Promise(r=>setTimeout(r,50));await flush();if(pool)await pool.end();process.exit(0)});
