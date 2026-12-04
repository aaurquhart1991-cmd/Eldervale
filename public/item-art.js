import {equipment} from './world-data.js';

const ink='#3b3025';
const icons={
  shield:c=>`<path d="M5 5h22v9c0 8-6 12-11 15C11 26 5 22 5 14Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M16 8v16M9 14h14" stroke="#e3c38b" stroke-width="2"/>`,
  helm:c=>`<path d="M5 26V13l5-7h12l5 7v13l-6 1v-8H11v8Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M8 13h16M14 19h4" stroke="#d6c9a9"/>`,
  robe:c=>`<path d="M10 5l6 3 6-3 6 7-4 6-3-2 3 12H8l3-12-3 2-4-6Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M13 9l3 4 3-4M12 19h8" stroke="#dbc183" fill="none"/>`,
  legs:c=>`<path d="M7 6h18l2 21h-8l-3-13-3 13H5Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M8 10h16" stroke="#e2c28d"/>`,
  sword:c=>`<path d="M8 22L24 5l4-1-1 5-16 16Z" fill="${c}" stroke="${ink}"/><path d="M6 19l8 8M5 29l5-6" stroke="#c19b5f" stroke-width="3"/>`,
  axe:c=>`<path d="M6 27l15-19" stroke="#a07756" stroke-width="4"/><path d="M16 7l7-4 6 8-5 7-4-7Z" fill="${c}" stroke="${ink}" stroke-width="2"/>`,
  mace:c=>`<path d="M6 27l15-16" stroke="#a07756" stroke-width="4"/><path d="M14 8l7-5 7 3 1 7-5 6-7-3Z" fill="${c}" stroke="${ink}" stroke-width="2"/>`,
  bow:c=>`<path d="M5 5q23 1 22 23" fill="none" stroke="${ink}" stroke-width="6"/><path d="M5 5q23 1 22 23" fill="none" stroke="${c}" stroke-width="4"/><path d="M5 5l22 23" stroke="#e2cfa0"/>`,
  staff:c=>`<path d="M6 28L22 8" stroke="#866a49" stroke-width="4"/><path d="M23 3l6 5-6 6-6-6Z" fill="${c}" stroke="${ink}" stroke-width="2"/>`,
  vial:c=>`<path d="M12 7v7L6 24q-1 4 3 5h14q4-1 3-5l-6-10V7Z" fill="#82938c" stroke="${ink}" stroke-width="2"/><path d="M10 21h12l3 4q0 2-3 2H10q-3 0-3-2Z" fill="${c}"/><path d="M11 3h10v6H11Z" fill="#b69a6c" stroke="${ink}"/><path d="M13 13l-3 7" stroke="#eee5c4a0"/>`,
  runestone:c=>`<path d="M10 4l14 3 4 12-7 9-14-4L4 13Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M11 8l9 5-8 3 8 5-8 3" fill="none" stroke="#ede1ac" stroke-width="2"/>`,
  talisman:c=>`<path d="M10 7q6-9 12 0M8 9h16l5 8-13 12L3 17Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M16 11l5 6-5 6-5-6Z" fill="#edd5a1"/>`,
  logs:c=>`<path d="M4 18L24 6l5 8-19 13Z" fill="${c}" stroke="${ink}" stroke-width="2"/><ellipse cx="7" cy="23" rx="5" ry="4" fill="#bd9e65" stroke="${ink}"/><path d="M12 18l13-8" stroke="#d4ae76"/>`,
  fish:c=>`<path d="M6 15L2 7l10 5Q23 5 30 15Q23 25 12 20L2 25Z" fill="${c}" stroke="${ink}" stroke-width="2"/><circle cx="24" cy="14" r="2" fill="${ink}"/>`,
  ore:c=>`<path d="M3 21l5-12 12-5 9 10-3 12-15 3Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M8 9l8 11 13-6M16 20l-5 9" fill="none" stroke="#d7dbc8"/>`,
  herb:c=>`<path d="M6 26Q11 7 29 7q-2 16-20 19Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M4 29L21 13" stroke="#ded58f" stroke-width="2"/>`,
  bones:()=>`<path d="M7 4q5-1 5 4l12 11q5-1 6 4t-4 5q-4 2-6-4L8 13Q2 13 2 8q0-4 5-4Z" fill="#ded7b4" stroke="${ink}" stroke-width="2"/>`,
  coins:()=>`<ellipse cx="11" cy="22" rx="8" ry="5" fill="#bc823c" stroke="${ink}"/><ellipse cx="20" cy="15" rx="10" ry="8" fill="#e4b769" stroke="${ink}"/><ellipse cx="20" cy="15" rx="6" ry="4" fill="none" stroke="#a37237"/>`,
};
const runeColors={
  Air:'#a5bfbe', Water:'#6a94bc', Earth:'#918363', Fire:'#b87b58',
  Spark:'#bd9d66', Surge:'#8da07b', Veil:'#a081a1', Astral:'#8c8abd', Blank:'#a0a293',
};
const models={axe:'axe',mace:'mace',crossbow:'bow',bow:'bow',staff:'staff',wand:'staff'};
const slots={Weapon:'sword',Head:'helm',Body:'robe',Legs:'legs',Offhand:'shield'};

export function itemArt(name){
  if(equipment[name]?.model==='skillcape'){const color='#'+equipment[name].color.toString(16).padStart(6,'0');return '<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M12 4H28L34 35Q20 40 6 35Z" fill="'+color+'" stroke="#b79a54" stroke-width="2"/><path d="M20 13L23 20L29 22L23 24L20 31L17 24L11 22L17 20Z" fill="#eee0b7"/></svg>';}

  const data=equipment[name];
  let icon='ore',color='#78917a';
  if(data){
    icon=models[data.model]??slots[data.slot]??'ore';
    color=Number.isInteger(data.color)?'#'+data.color.toString(16).padStart(6,'0'):'#b3a484';
  }else if(name==='Coins')icon='coins';
  else if(name==='Bones')icon='bones';
  else if(name==='Herb') {icon='herb';color='#769855';}
  else if(name.includes('tonic')||name==='Tonic') {icon='vial';color=name==='Tonic'?'#8b68a2':'#8faf57';}
  else if(name.endsWith(' talisman')) {icon='talisman';color=runeColors[name.split(' ')[0]]??'#ba9c68';}
  else if(name.endsWith(' rune')) {icon='runestone';color=runeColors[name.split(' ')[0]]??'#8facad';}
  else if(name.endsWith('logs')||name==='Logs') {
    icon='logs';
    color=({Oak:'#9e7450',Willow:'#9b9872',Maple:'#af734d',Yew:'#746745',Magic:'#72939a'})[name.split(' ')[0]]??'#9d754f';
  }else if(name==='Fish'||name.endsWith(' fish')) {
    icon='fish';color=name==='Fish'?'#7caaba':name==='Smoked fish'?'#986f4c':'#caa473';
  }else if(name==='Rune essence')color='#9dded9';
  else if(name==='Hide') {icon='robe';color='#98734f';}

  return '<svg viewBox="0 0 32 32" aria-hidden="true">'+icons[icon](color)+'</svg>';
}
