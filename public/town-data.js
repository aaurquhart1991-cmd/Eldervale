export const buildings = {
  provisions:{
    name:'Wren & Wick Provisions', x:5, z:-5, color:0x666f62,
    fixtures:[
      {type:'Shop',name:'Mira Wren, shopkeeper',x:-1.7,z:-2.15,greeting:'Mira: Take a look at the shelves. I also stock runes and talismans.'},
      {type:'QuestGiver',name:'Nell Wick',x:2.3,z:-2.0,questId:'market-lantern'},
    ],
  },
  forge:{
    name:'Cinderbeam Forge', x:10, z:-5, color:0x77554a,
    fixtures:[
      {type:'Training',name:'Bronze anvil',x:-2.6,z:-1.9,skill:'Smithing',level:1,input:'Ore',count:1,output:'Bronze sword',xp:40},
      {type:'Training',name:'Iron anvil',x:0,z:-2.2,skill:'Smithing',level:15,input:'Ore',count:2,output:'Iron sword',xp:90},
      {type:'Training',name:'Steel anvil',x:2.6,z:-1.9,skill:'Smithing',level:30,input:'Ore',count:3,output:'Steel sword',xp:145},
    ],
  },
  kitchen:{
    name:'The Kettle & Ash', x:-5, z:-5, color:0x8e6f50,
    fixtures:[
      {type:'Training',name:'Kitchen range',x:-2.5,z:-2,skill:'Cooking',level:1,input:'Fish',count:1,output:'Cooked fish',xp:35},
      {type:'Training',name:'Alder smokehouse',x:2.5,z:-2,skill:'Cooking',level:20,input:'Fish',count:1,output:'Smoked fish',xp:75},
      {type:'QuestGiver',name:'Cook Rowan',x:0,z:-2.4,questId:'smoke-and-salt'},
    ],
  },
  guild:{
    name:'Copperhand Workshop', x:16, z:-5, color:0x7c7060,
    fixtures:[
      {type:'Training',name:'Charm bench',x:-2.7,z:-1.9,skill:'Crafting',level:1,input:'Logs',count:1,output:'Carved charm',xp:20},
      {type:'Training',name:'Oak repair bench',x:0,z:-2.2,skill:'Construction',level:15,input:'Oak logs',count:2,output:'Oak brace',xp:100},
      {type:'Training',name:'Fletcher’s bench',x:2.7,z:-1.9,skill:'Fletching',level:1,input:'Logs',count:1,output:'Arrow shafts',xp:30},
      {type:'QuestGiver',name:'Steward Hett',x:0,z:.2,questId:'bridge-of-oak'},
    ],
  },
  hall:{
    name:'The Lantern Archive', x:-10, z:-5, color:0x626579,
    fixtures:[
      {type:'Lore',name:'Town charter',x:-2.6,z:-2.0,text:'The first settlers lit a lantern here for travellers crossing the marsh after dark.'},
      {type:'QuestSite',name:'Weathered field journal',x:0,z:-2.7,questId:'last-lantern',clue:'journal'},
      {type:'QuestGiver',name:'Archivist Rowan',x:2.6,z:-1.9,questId:'last-lantern'},
    ],
  },
  barracks:{
    name:'Gatewatch Drill Hall', x:24, z:-5, color:0x726961,
    fixtures:[
      {type:'Combat',name:'Practice dummy',x:0,z:-2.35,hp:30,max:30,dummy:true},
      {type:'Lore',name:'Gatewatch training board',x:-3.0,z:-2.1,
        text:'Practice weapons here through level 9. For experience past level 9, fight out in the world.'},
    ],
  },
  apothecary:{
    name:'Willowglass Apothecary', x:-16, z:-5, color:0x607a6f,
    fixtures:[
      {type:'Training',name:'Herbalist’s table',x:-2.6,z:-1.9,skill:'Herblore',level:1,input:'Herb',count:1,output:'Tonic',xp:20},
      {type:'Training',name:'Brightleaf mortar',x:2.6,z:-1.9,skill:'Herblore',level:15,input:'Herb',count:2,output:'Brightleaf tonic',xp:70},
      {type:'QuestGiver',name:'Healer Iona',x:0,z:-2.4,questId:'green-remedy'},
    ],
  },
};

export const quests = {
  'market-lantern':{
    title:'A Lantern for the Market', giver:'Nell Wick', room:'provisions',
    intro:'The market paths go dark after dusk. Help me make a painted lantern frame.',
    objective:'Bring Nell 3 Logs and a Carved charm.',
    items:{Logs:3,'Carved charm':1}, rewards:{coins:125,xp:{Crafting:120}},
    ending:'The lantern is ready. The exchange will have a light to follow tonight.',
  },
  'smoke-and-salt':{
    title:'Smoke and Salt', giver:'Cook Rowan', room:'kitchen',
    intro:'The afternoon ferry needs a meal that travels well.',
    objective:'Cook 4 fish and bring them to Cook Rowan.',
    items:{'Cooked fish':4}, rewards:{coins:155,xp:{Cooking:160}},
    ending:'That will keep the ferry crew fed. You are welcome at the range anytime.',
  },
  'green-remedy':{
    title:'A Green Remedy', giver:'Healer Iona', room:'apothecary',
    intro:'The quarry crew have been working through a cough. I need a fresh tonic batch.',
    objective:'Bring Iona 3 Tonics. Make them at the herbalist’s table using Herbs.',
    items:{Tonic:3}, rewards:{coins:160,xp:{Herblore:150}},
    ending:'I will send these to the quarry at once. Thank you for the fresh batch.',
  },
  'bridge-of-oak':{
    title:'A Bridge of Oak', giver:'Steward Hett', room:'guild', previous:'market-lantern',
    intro:'The lantern brought travellers back. Now the footbridge has to bear their wagons.',
    objective:'Reach Construction 15 and bring Hett 2 Oak braces from the workshop.',
    skill:'Construction',level:15,items:{'Oak brace':2},rewards:{coins:310,xp:{Construction:380}},
    ending:'These braces will carry the wagons through the thaw.',
  },
  'last-lantern':{
    title:'Where the Last Lantern Burned', giver:'Archivist Rowan', room:'hall', previous:'market-lantern',
    intro:'A wayfinder left a field journal in this archive. Its last entry mentions the crypt.',
    objective:'Read the field journal, then defeat a Crypt skeleton and return to the archive.',
    clues:['journal','guard'], rewards:{coins:340,xp:{Defence:220,Slayer:180}},
    ending:'The last entry finally has an ending. I will put your account beside it.',
  },
};

export const interiorBounds={x:5.4,z:4.1};
export const entranceOffset=2.55;

Object.assign(quests,{'first-tools':{title:'Tools of the Trade',giver:'Guide Elin',room:'provisions',intro:'Gather supplies before leaving town.',objective:'Bring 2 Logs and 2 Ore.',items:{Logs:2,Ore:2},rewards:{coins:75,xp:{Mining:50,Woodcutting:50}},ending:'You are ready to explore.'},'camp-supper':{title:'A Traveller’s Supper',giver:'Guide Elin',room:'provisions',previous:'first-tools',intro:'Prepare food for the road.',objective:'Bring 2 Cooked fish.',items:{'Cooked fish':2},rewards:{coins:100,xp:{Cooking:75}},ending:'Keep food handy.'},'oak-expedition':{title:'Beyond the Cross',giver:'Guide Elin',room:'provisions',previous:'camp-supper',intro:'Explore Oakwatch.',objective:'Reach Woodcutting 15 and bring 3 Oak logs.',skill:'Woodcutting',level:15,items:{'Oak logs':3},rewards:{coins:250,xp:{Woodcutting:250}},ending:'You are an explorer.',points:2}});export const questPoints=log=>Object.entries(quests).reduce((sum,[id,q])=>sum+(log?.[id]===2?(q.points??1):0),0);
