import {ores,fishSpecies,bars,skillTools} from './world-data.js';
import {renderItem3D} from './item-render.js';
import {equipment} from './world-data.js';

const ink='#3b3025';
const icons={
 gloves:c=>`<path d="M8 28 5 17 3 12 6 10 10 15 9 5 12 4 15 13 15 3 18 3 20 13 22 6 25 7 24 17 28 13 30 16 24 27Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M8 22h17M12 17l9 2" stroke="#e4cba1" fill="none"/>`,
 boots:c=>`<path d="M8 3h13l-1 15 9 5v5H5l-2-5 5-7Z" fill="${c}" stroke="${ink}" stroke-width="2"/><path d="M8 7h13M8 12h12M5 24h24" stroke="#d9bd8c" fill="none"/>`,
 ring:c=>`<ellipse cx="16" cy="19" rx="10" ry="11" fill="none" stroke="#30251b" stroke-width="6"/><ellipse cx="16" cy="19" rx="10" ry="11" fill="none" stroke="${c}" stroke-width="4"/><path d="m10 6 6-4 6 4-2 7h-8Z" fill="${c}" stroke="#e8d8a2" stroke-width="1.2"/>`,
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
const slots={Weapon:'sword',Head:'helm',Body:'robe',Legs:'legs',Offhand:'shield',Hands:'gloves',Feet:'boots',Ring:'ring'};


// Each SVG has unique paint IDs so inventory and bank copies never cross-reference.
let serial=0;
function renderArt(icon,color){
 const id='itempaint'+(++serial), metal='url(#'+id+'m)', wood='url(#'+id+'w)', gold='url(#'+id+'g)', stone='url(#'+id+'s)';
 const defs=`<defs>
 <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f5f4e8"/><stop offset=".22" stop-color="${color}"/><stop offset=".49" stop-color="#343a40"/><stop offset=".54" stop-color="#e1e4df"/><stop offset=".76" stop-color="${color}"/><stop offset="1" stop-color="#252321"/></linearGradient>
 <linearGradient id="${id}w" x2=".3" y2="1"><stop stop-color="#d0a26a"/><stop offset=".35" stop-color="${color}"/><stop offset="1" stop-color="#39251a"/></linearGradient>
 <linearGradient id="${id}g" x2=".8" y2="1"><stop stop-color="#fff2a4"/><stop offset=".32" stop-color="#e3b44b"/><stop offset=".65" stop-color="#97601c"/><stop offset=".85" stop-color="#edc86c"/><stop offset="1" stop-color="#70400d"/></linearGradient>
 <radialGradient id="${id}s" cx=".32" cy=".22" r=".85"><stop stop-color="#d4d9cf"/><stop offset=".38" stop-color="${color}"/><stop offset="1" stop-color="#292d2c"/></radialGradient>
 <filter id="${id}d" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx=".6" dy="1.3" stdDeviation=".85" flood-color="#000" flood-opacity=".7"/></filter>
 </defs>`;
 let art;
 if(icon==='sword')art=`<path d="M9 21 23 4 29 2 27 9 13 24Z" fill="${metal}" stroke="#26282a" stroke-width=".6"/><path d="M11 22 26 5 24 10 13 23Z" fill="#e4e4d9" opacity=".7"/><path d="M13 19 24 7" stroke="#34383b" stroke-width=".55"/><path d="M5 18 15 26 13 28 3 20Z" fill="${gold}" stroke="#4d3217" stroke-width=".6"/><path d="M8 23 4 28 6 30 11 25Z" fill="${wood}" stroke="#38291f"/><path d="m6 25 3 2m-4 0 2 2" stroke="#bba17a" stroke-width=".6"/><circle cx="4.8" cy="29" r="1.6" fill="${gold}"/>`;
 else if(icon==='coins')art=`<g stroke="#65400f" stroke-width=".55"><ellipse cx="11" cy="24" rx="9" ry="4" fill="${gold}"/><ellipse cx="11" cy="22" rx="9" ry="4" fill="${gold}"/><ellipse cx="11" cy="20" rx="9" ry="4" fill="${gold}"/><ellipse cx="21" cy="17" rx="9" ry="8" fill="#87551b"/><ellipse cx="20" cy="15" rx="9" ry="8" fill="${gold}"/><ellipse cx="20" cy="15" rx="7.1" ry="6.2" fill="none" stroke="#fff0a0"/><ellipse cx="20" cy="15" rx="6.2" ry="5.3" fill="none"/><path d="m17 18 1-5 2 2 3-3 1 6Z" fill="#a36d23" stroke="#f4d47d"/></g>`;
 else if(icon==='logs')art=`<path d="M3 19 22 5Q29 5 30 13L10 28Z" fill="${wood}" stroke="#38261b" stroke-width=".8"/><g fill="none" stroke-linecap="round"><path d="m7 18 17-11m-13 14 16-11m-13 13 13-10m-9 2 5-4" stroke="#39271b" stroke-width="1"/><path d="m8 19 15-10m-10 13 13-10" stroke="#d4a36a" stroke-width=".65"/></g><ellipse cx="7" cy="23" rx="5.5" ry="5.2" fill="#c59a61" stroke="#4c3220"/><ellipse cx="7" cy="23" rx="4" ry="3.8" fill="none" stroke="#8e6037" stroke-width=".6"/><ellipse cx="7" cy="23" rx="2.4" ry="2.2" fill="none" stroke="#9b7044" stroke-width=".6"/><path d="m7 23 4 3" stroke="#654329" stroke-width=".5"/>`;
 else if(icon==='runestone')art=`<path d="m9 3 15 3 6 12-7 12-15-4L2 13Z" fill="${stone}" stroke="#252725" stroke-width=".7"/><path d="m9 3 15 3-2 3-12-3-5 8-3-1Z" fill="#d4d7c7" opacity=".55"/><path d="m30 18-7 12-15-4 2-3 12 3 5-9Z" fill="#252927" opacity=".6"/><path d="m11 8 10 5-9 4 8 5-8 3" stroke="#252a29" stroke-width="2.2" fill="none"/><path d="m11 7.6 10 5-9 4 8 5-8 3" stroke="#f3e9b7" stroke-width="1.15" fill="none"/><path d="m7 12 2-3m14 10 2-2m-17 3 2 2" stroke="#e1dfcf" opacity=".45" stroke-width=".45"/>`;
 else art=icons[icon](['ore','bones','herb','fish','runestone'].includes(icon)?stone:['robe','legs','bow'].includes(icon)?wood:metal).replace(/stroke-width="2"/g,'stroke-width=".8"').replace(/stroke-width="3"/g,'stroke-width="1.8"');
 return '<svg viewBox="0 0 32 32" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+defs+'<g filter="url(#'+id+'d)">'+art+'</g></svg>';
}

const spriteAtlas={"Leather gloves":[7676,0,0,29,28,218,250],"Leather boots":[7675,0,0,27,29,234,262],"Copper ring":[7674,0,29,28,30,148,167],"Iron signet":[7674,29,0,31,29,148,167],"Mithril ward ring":[7674,60,0,29,29,148,167],"Rune champion ring":[7674,89,0,29,29,148,167],"Crypt guardian ring":[7674,118,0,30,29,148,167],"Tonic":[7685,56,0,22,30,147,176],"Wooden shield":[7678,0,178,28,30,282,309]};

const atlasSizes={"7672":[140,162],"7673":[107,125],"7674":[148,167],"7675":[234,262],"7676":[218,250],"7677":[269,286],"7678":[282,309],"7679":[302,340],"7680":[659,679],"7681":[368,410],"7682":[130,168],"7683":[272,320],"7684":[331,360],"7685":[147,176],"7687":[300,349]};
const crop=(sheet,x,y,w,h)=>[sheet,x,y,w,h,...atlasSizes[sheet]];
const tiers=['Bronze','Iron','Steel','Mithril','Adamant','Rune','Dragon'];
const tierIndex=name=>tiers.findIndex(t=>name.includes(t+' '));
const weaponRows={sword:[7680,0,63,21,31],dagger:[7680,0,32,21,31],scimitar:[7680,330,183,30,29],axe:[7680,80,125,27,29],mace:[7680,100,154,23,29],greatsword:[7680,0,63,21,31]};
function equipmentSprite(name){
 const e=equipment[name];if(!e)return null;
 const i=tierIndex(name),j=Math.max(0,i);
 if(e.slot==='Weapon'){
  if(e.model==='bow')return crop(7680,0,270,31,29);
  if(e.model==='crossbow')return crop(7680,0,450,29,29);
  if(e.model==='staff'||e.model==='wand')return crop(7680,154,270,25,29);
  const type=name.split(' ').at(-1),r=weaponRows[type];if(r&&i>=0){const [sheet,x,y,w,h]=r;return crop(sheet,x+Math.min(j,5)*w,y,w,h);}
 }
 if(e.slot==='Head'&&i>=0)return crop(7684,229+Math.min(j,4)*19,32,19,29);
 if(e.slot==='Body'&&i>=0)return crop(7679,0+Math.min(j,5)*29,88,29,25);
 if(e.slot==='Legs'&&i>=0)return crop(7677,24+Math.min(j,5)*18,0,18,32);
 if(e.slot==='Offhand'&&i>=0)return crop(7678,Math.min(j,3)*28,92,28,29);
 if(e.slot==='Hands'&&i>=0)return crop(7676,Math.min(j,6)*30,86,30,26);
 if(e.slot==='Feet'&&i>=0)return crop(7675,Math.min(j,6)*29,139,29,26);
 if(e.slot==='Cape'){const k=Object.keys(equipment).filter(n=>equipment[n].slot==='Cape').indexOf(name);return crop(7683,22*(Math.max(0,k)%8),32+31*(Math.floor(Math.max(0,k)/8)%3),22,31);}
 if(e.slot==='Neck')return crop(7682,0,60,18,29);
 if(e.slot==='Ammo')return crop(7681,Math.min(j,5)*29,name.endsWith('bolts')?31:0,29,31);
 return null;
}
const supplySprites={'Attack potion':[7685,0,30,21,30],'Strength potion':[7685,21,60,21,30],Antipoison:[7685,0,60,21,30],'Vial of water':[7685,63,0,21,30],Hammer:[7680,0,330,27,29],Knife:[7680,0,630,27,29],Harpoon:[7680,0,0,35,32],'Arrow shafts':[7681,0,310,29,31],'Headless arrows':[7681,29,0,29,31]};
function supplySprite(name){if(Object.hasOwn(supplySprites,name))return crop(...supplySprites[name]);const i=Math.max(0,tierIndex(name));if(name.endsWith('pickaxe'))return crop(7680,87+Math.min(i,5)*29,213,29,29);if(name.endsWith('hatchet'))return crop(7680,80+Math.min(i,5)*27,125,27,29);return null;}
const spellCrops={'wind-dart':[0,0,13,20],'tide-lance':[0,59,16,16],'stone-shard':[32,0,13,20],'ember-javelin':[33,59,17,17],'thunder-fork':[16,0,15,20],'thorn-snare':[0,59,16,16],'fog-brand':[17,59,16,16],'frost-comet':[84,59,18,17],'heart-echo':[0,93,18,15],sunfall:[50,59,17,17],'night-prism':[84,76,18,17]};
const prayerCrops={'Thick Skin':[0,32,29,28],'Burst of Strength':[29,32,29,28],'Clarity of Thought':[58,32,24,26],'Rock Skin':[0,89,28,23],'Superhuman Strength':[28,89,29,23],'Improved Reflexes':[57,89,28,23],'Steel Skin':[0,112,28,26],'Ultimate Strength':[28,112,28,26],'Incredible Reflexes':[56,112,28,26],'Protect from Magic':[84,89,29,23],'Protect from Missiles':[114,89,24,21],'Protect from Melee':[84,112,28,26],'Sharp Eye':[0,60,28,29],'Mystic Will':[28,60,28,29],'Hawk Eye':[56,60,28,29],'Mystic Lore':[84,60,28,29],'Eagle Eye':[112,60,28,29],'Mystic Might':[108,138,30,14],Chivalry:[26,140,24,18],Piety:[50,140,28,22],Rigour:[78,140,29,22],Augury:[108,138,30,14]};
const loadedAtlases=new Map(), spriteCache=new Map();
if(typeof Image!=='undefined')for(const sheet of Object.keys(atlasSizes).map(Number)){
 const image=new Image();image.onload=()=>{try{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);loadedAtlases.set(sheet,{canvas:c,ctx});document.dispatchEvent(new Event('eldervale-atlas-ready'));}catch{}};image.src='/'+sheet+'.png';
}
function atlasMarkup(sprite){
 if(!sprite)return '';const [sheet,x,y,w,h]=sprite,source=loadedAtlases.get(sheet);if(!source)return '';
 const key=sprite.slice(0,5).join(':');if(spriteCache.has(key))return spriteCache.get(key);
 if(x<0||y<0||w<=0||h<=0||x+w>source.canvas.width||y+h>source.canvas.height)return '';
 const data=source.ctx.getImageData(x,y,w,h),p=data.data;
 // Find connected opaque components; reject crops with substantial edge clipping.
 const seen=new Uint8Array(w*h),parts=[];
 for(let i=0;i<w*h;i++){if(seen[i]||p[i*4+3]<32)continue;const q=[i];seen[i]=1;let minX=w,minY=h,maxX=0,maxY=0,edge=0;
 for(let j=0;j<q.length;j++){const k=q[j],xx=k%w,yy=Math.floor(k/w);minX=Math.min(minX,xx);maxX=Math.max(maxX,xx);minY=Math.min(minY,yy);maxY=Math.max(maxY,yy);if(xx===0||yy===0||xx===w-1||yy===h-1)edge++;
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const nx=xx+dx,ny=yy+dy,n=ny*w+nx;if(nx>=0&&ny>=0&&nx<w&&ny<h&&!seen[n]&&p[n*4+3]>=32){seen[n]=1;q.push(n);}}}
 parts.push({q,minX,minY,maxX,maxY,edge});}
 parts.sort((a,b)=>b.q.length-a.q.length);const main=parts[0];if(!main||main.q.length<5||main.edge>Math.max(3,main.q.length*.18)||parts[1]?.q.length>main.q.length*.45){spriteCache.set(key,'');return '';}
 const c=document.createElement('canvas');c.width=main.maxX-main.minX+1;c.height=main.maxY-main.minY+1;const ctx=c.getContext('2d'),out=ctx.createImageData(c.width,c.height);
 for(const k of main.q){const n=((Math.floor(k/w)-main.minY)*c.width+k%w-main.minX)*4;out.data.set(p.subarray(k*4,k*4+4),n);}ctx.putImageData(out,0,0);
 const html='<img alt="" draggable="false" style="width:100%;height:100%;object-fit:contain;image-rendering:pixelated" src="'+c.toDataURL()+'">';spriteCache.set(key,html);return html;
}
export function abilityArt(kind,name){const table=kind==='spell'?spellCrops:prayerCrops;const r=Object.hasOwn(table,name)?table[name]:null;const sheet=kind==='spell'?7673:7672;return (r&&atlasMarkup(crop(sheet,...r)))||renderArt(kind==='spell'?'runestone':'talisman',kind==='spell'?'#91b8e4':'#e0c37d');}
const retroCoins='<svg viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true"><path d="M2 11h2V9h8v2h2v6H2z" fill="#98600e"/><path d="M2 11h12v2H2zm0 3h12v1H2z" fill="#e3a91e"/><path d="M8 4h8v2h2v7h-2v2H8v-2H6V6h2z" fill="#9c6910"/><path d="M8 5h8v2h1v4h-2v2H8v-2H7V7h1z" fill="#f4ca35"/><path d="M9 7h5v1H9zm0 3h5v1H9z" fill="#ffe778"/></svg>';
export function itemArt(name){
 if(name==='Coins')return retroCoins;
 const sprite=Object.hasOwn(spriteAtlas,name)?spriteAtlas[name]:(equipmentSprite(name)||supplySprite(name));
 const atlas=atlasMarkup(sprite);if(atlas)return atlas;
 if(name==='Rune pouch'||name==='Divine rune pouch')return '<svg viewBox="0 0 32 32"><path d="M10 4h12l-3 7q12 9 8 16-11 6-22 0-4-7 8-16Z" fill="'+(name.startsWith('Divine')?'#7956a3':'#86613b')+'" stroke="#30251b" stroke-width="2"/><path d="M10 10h12M12 13l-4 9M20 13l4 9" stroke="#e5bf78" fill="none"/><path d="m16 15 4 5-4 5-4-5Z" fill="#f1d38c"/></svg>';
  if(Object.hasOwn(ores,name))return renderArt('ore','#'+ores[name][2].toString(16).padStart(6,'0'));if(Object.hasOwn(bars,name)){const c=({Bronze:'#b47745',Iron:'#888b90',Steel:'#c3c9cf',Mithril:'#657fbb',Adamant:'#688b62',Rune:'#52a2aa'})[name.split(' ')[0]];return '<svg viewBox="0 0 32 32"><path d="M3 19L10 9H27L30 19L23 25H4Z" fill="'+c+'" stroke="#443b32" stroke-width="2"/><path d="M3 19H30M10 9L4 19" stroke="#e0d8c6"/></svg>';}if(/^(Raw|Cooked) /.test(name)&&Object.hasOwn(fishSpecies,name.split(' ').slice(1).join(' ')))return renderArt('fish',name.startsWith('Raw')?'#739eae':'#c28a55');if(Object.hasOwn(skillTools,name))return renderArt(name.includes('hatchet')?'axe':name.includes('pickaxe')||name==='Hammer'?'mace':'staff','#a5a9a8');const render=['Hands','Feet','Ring'].includes(equipment[name]?.slot)?null:renderItem3D(name);if(render)return '<img alt="" draggable="false" style="width:100%;height:100%;object-fit:contain" src="'+render+'">';
  if(equipment[name]?.model==='skillcape'){const color='#'+equipment[name].color.toString(16).padStart(6,'0');return '<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path d="M12 4H28L34 35Q20 40 6 35Z" fill="'+color+'" stroke="#b79a54" stroke-width="2"/><path d="M20 13L23 20L29 22L23 24L20 31L17 24L11 22L17 20Z" fill="#eee0b7"/></svg>';}

  const data=equipment[name];
  let icon='ore',color='#78917a';
  if(data){
    if(data.slot==='Ammo')return '<svg viewBox="0 0 32 32"><path d="M5 27L25 7M11 29L29 11" stroke="#c3aa76" stroke-width="2"/><path d="M19 7L28 3L25 13M23 11L31 7L28 17" fill="#aab7be" stroke="#40362a"/></svg>';
    if(data.slot==='Neck')return renderArt('talisman','#c4a15b');
    icon=models[data.model]??slots[data.slot]??'ore';
    color=Number.isInteger(data.color)?'#'+data.color.toString(16).padStart(6,'0'):'#b3a484';
  }else if(name==='Coins')icon='coins';
  else if(name==='Bones')icon='bones';
  else if(name==='Herb') {icon='herb';color='#769855';}
  else if(/potion|Antipoison|Vial of water/i.test(name)){icon='vial';color=name==='Strength potion'?'#bf7050':name==='Antipoison'?'#68a66e':'#87b5cc';}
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

  return renderArt(icon,color);
}
