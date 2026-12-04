import {ports,regions,trees,worldRadius,regionalSites} from './world-data.js';
import {buildings} from './town-data.js';
import {millpond,terrainColor,townRoads,trails} from './landscape-data.js';

const landmarks=[
  {id:'exchange',name:'Grand Exchange',x:0,z:8,kind:'landmark',detail:'Player listings and trade at Elder’s Cross.'},
  {id:'altar',name:'Runecrafting altar',x:20,z:-5,kind:'landmark',detail:'Shape rune essence into blanks and attune them here.'},
  {id:'essence',name:'Essence quarry',x:26,z:-17,kind:'landmark',detail:'Mine rune essence in the eastern quarry.'},
  {id:'crypt',name:'Crypt entrance',x:28,z:28,kind:'landmark',detail:'Entrance to the crypt and its guardian.'},
  ...Object.entries(buildings).map(([id,building])=>({
    id:'building-'+id,name:building.name,x:building.x,z:building.z,kind:'landmark',detail:'Enter from the south side of the building.',
  })),
];
const places=[
  ...regions.map(region=>({...region,kind:'region',detail:region.tree
    ?region.tree+' trees from Woodcutting level '+trees[region.tree].level+' · '+region.foe
    :'Starting town · shops, training rooms, and Grand Exchange'})),
  ...ports.map(port=>({...port,kind:'port',detail:'Sailing dock · Level '+port.level})),
  ...landmarks,
  ...regionalSites.map(site=>({...site,kind:'training'})),
];
const byId=new Map(places.map(place=>[place.id,place]));
const span=worldRadius*2;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

function createTerrain(){
  const canvas=document.createElement('canvas');
  const size=360;
  canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  const image=ctx.createImageData(size,size);
  for(let y=0;y<size;y++){
    for(let x=0;x<size;x++){
      const [r,g,b]=terrainColor(x/size*span-worldRadius,y/size*span-worldRadius);
      const fleck=((x*31+y*47+x*y*7)%17)-8;
      const index=(y*size+x)*4;
      image.data[index]=r+26+fleck;
      image.data[index+1]=g+20+fleck;
      image.data[index+2]=b+13+fleck;
      image.data[index+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  ctx.strokeStyle='#263a2380';
  ctx.lineWidth=.65;
  for(let i=0;i<1550;i++){
    const x=(i*113.274)%size,z=(i*78.766)%size;
    const [r,g]=terrainColor(x/size*span-worldRadius,z/size*span-worldRadius);
    if(g-r<8||Math.hypot(x-size/2,z-size/2)<9)continue;
    ctx.beginPath();
    ctx.moveTo(x-1.3,z+.8);ctx.lineTo(x,z-1.5);ctx.lineTo(x+1.3,z+.8);ctx.stroke();
  }
  return canvas;
}

export function initWorldMap(onNavigate){
  const dialog=document.getElementById('worldMap');
  const canvas=document.getElementById('worldMapCanvas');
  const select=document.getElementById('mapDestination');
  const detail=document.getElementById('mapDetails');
  const ctx=canvas.getContext('2d');
  const terrain=createTerrain();let territories=[],territoryKey='';const territoryGroup=document.createElement('optgroup');territoryGroup.label='Guild territories';const navigate=document.createElement('button');navigate.type='button';navigate.textContent='Walk to stronghold';navigate.hidden=true;detail.insertAdjacentElement('afterend',navigate);navigate.onclick=()=>{if(selected?.kind==='territory'){onNavigate?.(selected);dialog.close();}};
  const pointers=new Map();
  let width=0,height=0,dpr=1,zoom=1,cx=0,cz=0,player,selected,dragDistance=0;
  const minScale=()=>Math.min(width,height)/span;
  const scale=()=>minScale()*zoom;
  const maxZoom=()=>Math.max(1,5/minScale());
  const toScreen=(x,z)=>[width/2+(x-cx)*scale(),height/2+(z-cz)*scale()];
  const toWorld=(x,y)=>[cx+(x-width/2)/scale(),cz+(y-height/2)/scale()];

  for(const [label,kind] of [['Regions','region'],['Sailing docks','port'],['Elder’s Cross landmarks','landmark'],['Regional training and services','training']]){
    const group=document.createElement('optgroup');
    group.label=label;
    for(const place of places.filter(p=>p.kind===kind))group.append(new Option(place.name,place.id));
    select.append(group);
  }

  select.append(territoryGroup);
  function constrain(){
    const xBound=Math.max(0,worldRadius-width/(2*scale()));
    const zBound=Math.max(0,worldRadius-height/(2*scale()));
    cx=clamp(cx,-xBound,xBound);
    cz=clamp(cz,-zBound,zBound);
  }

  function path(points){
    ctx.beginPath();
    points.forEach(([x,z],i)=>{
      const point=toScreen(x,z);
      if(i===0)ctx.moveTo(...point);
      else ctx.lineTo(...point);
    });
  }

  function visiblePlaces(){
    const local=scale()>.72;
    return [...places,...territories].filter(p=>p.kind==='territory'&&scale()>.18||p.kind==='region'||(p.kind==='port'&&zoom>=1.5)||((p.kind==='landmark'||p.kind==='training')&&local));
  }

  function draw(){
    if(!dialog.open||!width||!height)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#242820';
    ctx.fillRect(0,0,width,height);
    const [left,top]=toScreen(-worldRadius,-worldRadius);
    const size=span*scale();
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(terrain,left,top,size,size);
    ctx.strokeStyle='#c5af7850';
    ctx.lineWidth=1;
    ctx.strokeRect(left+.5,top+.5,size-1,size-1);
    ctx.lineJoin='round';
    ctx.lineCap='round';

    for(const trail of trails){
      path(trail.points);
      ctx.strokeStyle='#554b32';
      ctx.lineWidth=Math.max(2.1,5.3*scale());
      ctx.stroke();
      ctx.strokeStyle='#ccb686';
      ctx.lineWidth=Math.max(1.05,3.6*scale());
      ctx.stroke();
    }
    if(scale()>.45){
      for(const road of townRoads){
        path(road);
        ctx.strokeStyle='#b6a17e';
        ctx.lineWidth=3.3*scale();
        ctx.stroke();
      }
      path(millpond);
      ctx.closePath();
      ctx.fillStyle='#659398';
      ctx.fill();
      ctx.strokeStyle='#3a656b';
      ctx.lineWidth=1.25;
      ctx.stroke();
      for(const house of Object.values(buildings)){
        const [x,z]=toScreen(house.x-2,house.z-2);
        ctx.fillStyle='#835c46';
        ctx.fillRect(x,z,4*scale(),4*scale());
        ctx.strokeStyle='#4f3c2c';
        ctx.lineWidth=1;
        ctx.strokeRect(x,z,4*scale(),4*scale());
      }
    }

    const compact=width<475;
    for(const place of visiblePlaces()){
      const [x,y]=toScreen(place.x,place.z);
      if(x < -90||y < -20||x > width+90||y > height+20)continue;
      const active=selected?.id===place.id;
      const radius=place.kind==='region'?5:3.5;
      ctx.beginPath();
      if(place.kind==='territory'){ctx.rect(x-5,y-5,10,10);}else if(place.kind==='port')ctx.rect(x-radius,y-radius,radius*2,radius*2);
      else ctx.arc(x,y,active?radius+2:radius,0,Math.PI*2);
      ctx.fillStyle=place.kind==='territory'?(place.war?'#f36b45':place.protectedUntil>Date.now()?'#7dd7ff':(['#c44d50','#5889df','#62b476','#e0b75b'][place.banner]??'#e1bd72')):place.kind==='port'?'#86c6ca':active?'#fff0b8':'#e1bd72';
      ctx.fill();
      ctx.strokeStyle='#2e2c22';
      ctx.lineWidth=2;
      ctx.stroke();
      if(place.kind==='region'||active||scale()>2.3){
        ctx.font=`${active?'bold ':''}${compact?11:13}px Georgia, serif`;
        ctx.textAlign='center';
        ctx.lineWidth=3.4;
        ctx.strokeText(place.name,x,y-10);
        ctx.fillStyle='#fff1cb';
        ctx.fillText(place.name,x,y-10);
      }
    }

    if(player){
      const [x,y]=toScreen(player.x,player.z);
      ctx.beginPath();
      ctx.moveTo(x,y-7);ctx.lineTo(x-5,y+4);ctx.lineTo(x+5,y+4);ctx.closePath();
      ctx.fillStyle='#f0f7e6';ctx.fill();
      ctx.strokeStyle='#244345';ctx.lineWidth=1.5;ctx.stroke();
    }
  }

  function resize(){
    const bounds=canvas.getBoundingClientRect();
    width=bounds.width;height=bounds.height;
    if(!width||!height)return;
    dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    zoom=clamp(zoom,1,maxZoom());
    constrain();draw();
  }
  new ResizeObserver(resize).observe(canvas);

  function zoomAt(factor,x=width/2,y=height/2){
    const [wx,wz]=toWorld(x,y);
    zoom=clamp(zoom*factor,1,maxZoom());
    const [afterX,afterZ]=toWorld(x,y);
    cx+=wx-afterX;cz+=wz-afterZ;
    constrain();draw();
  }

  function overview(){
    zoom=1;cx=0;cz=0;draw();
  }

  function choose(place,focus){
    selected=place;
    select.value=place.id;
    detail.textContent=place.name+' · '+place.detail;navigate.hidden=place.kind!=='territory';
    if(focus){
      cx=place.x;cz=place.z;
      zoom=clamp((['landmark','territory'].includes(place.kind)?3:.56)/minScale(),1,maxZoom());
      constrain();
    }
    draw();
  }

  function position(event){
    const bounds=canvas.getBoundingClientRect();
    return [event.clientX-bounds.left,event.clientY-bounds.top];
  }

  canvas.onpointerdown=event=>{
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    if(!pointers.size)dragDistance=0;
    pointers.set(event.pointerId,position(event));
    if(pointers.size>1)dragDistance=10;
  };

  canvas.onpointermove=event=>{
    const before=pointers.get(event.pointerId);
    if(!before)return;
    const after=position(event);
    const other=[...pointers.entries()].find(([id])=>id!==event.pointerId)?.[1];
    pointers.set(event.pointerId,after);
    const dx=after[0]-before[0],dy=after[1]-before[1];
    dragDistance+=Math.hypot(dx,dy);
    if(other){
      const oldDistance=Math.hypot(before[0]-other[0],before[1]-other[1]);
      const nextDistance=Math.hypot(after[0]-other[0],after[1]-other[1]);
      if(oldDistance>0&&nextDistance>0)zoomAt(nextDistance/oldDistance,(after[0]+other[0])/2,(after[1]+other[1])/2);
    }
    cx-=dx/scale()*(other ? .5 : 1);
    cz-=dy/scale()*(other ? .5 : 1);
    constrain();draw();
  };

  canvas.onpointerup=event=>{
    if(!pointers.delete(event.pointerId)||dragDistance>6)return;
    const [x,y]=position(event);
    let match,nearest=19;
    for(const place of visiblePlaces()){
      const [px,py]=toScreen(place.x,place.z);
      const distance=Math.hypot(x-px,y-py);
      if(distance<nearest){nearest=distance;match=place;}
    }
    if(match)choose(match,false);
  };
  canvas.onpointercancel=event=>pointers.delete(event.pointerId);
  canvas.onwheel=event=>{event.preventDefault();zoomAt(event.deltaY<0?1.25:.8,...position(event));};
  canvas.onkeydown=event=>{
    const steps={ArrowLeft:[-45,0],ArrowRight:[45,0],ArrowUp:[0,-45],ArrowDown:[0,45]};
    if(steps[event.key]){
      cx+=steps[event.key][0]/scale();cz+=steps[event.key][1]/scale();
      constrain();draw();
    }else if(event.key==='+'||event.key==='=')zoomAt(1.6);
    else if(event.key==='-')zoomAt(1/1.6);
    else if(event.key==='Home')overview();
    else return;
    event.preventDefault();
  };

  document.getElementById('mapIn').onclick=()=>zoomAt(1.6);
  document.getElementById('mapOut').onclick=()=>zoomAt(1/1.6);
  document.getElementById('mapOverview').onclick=overview;
  document.getElementById('mapLocate').onclick=()=>{
    if(!player)return;
    cx=player.x;cz=player.z;
    zoom=clamp(2.6/minScale(),1,maxZoom());
    constrain();draw();
  };
  document.getElementById('mapClose').onclick=()=>dialog.close();
  select.onchange=()=>{const place=byId.get(select.value);if(place)choose(place,true);};
  dialog.addEventListener('close',()=>pointers.clear());

  return {
    open(){
      if(dialog.open)return;
      dialog.showModal();
      resize();
      if(!selected)choose(places[0],false);
      canvas.focus();
    },
    updateTerritories(rows,wars){
      const key=JSON.stringify([rows,wars.map(w=>[w.site,w.hp,w.max,w.start,w.end]),Math.floor(Date.now()/1000)]);
      if(key===territoryKey)return;territoryKey=key;
      const previous=selected?.id;
      territories=rows.map(h=>{const war=wars.find(w=>w.site===h.id);const seconds=Math.max(0,Math.ceil(((h.protectedUntil??0)-Date.now())/1000));return {...h,id:'hold-'+h.id,kind:'territory',war,detail:'Castle level '+h.level+' · Defense '+(h.defense??0)+' · '+(war?'Siege '+war.hp+'/'+war.max+' HP · '+Math.max(0,Math.ceil((war.end-Date.now())/1000))+'s':seconds?'Protected '+seconds+'s':'Unprotected')+' · '+h.x+', '+h.z};});
      const ids=territories.map(p=>p.id+'|'+p.name).join(';');
      if(territoryGroup.dataset.ids!==ids){for(const k of byId.keys())if(String(k).startsWith('hold-'))byId.delete(k);territoryGroup.replaceChildren(...territories.map(p=>new Option(p.name,p.id)));territoryGroup.dataset.ids=ids;}
      for(const p of territories)byId.set(p.id,p);
      if(previous?.startsWith('hold-')){const next=byId.get(previous);if(next)choose(next,false);else choose(places[0],false);}else draw();
    },
    update(position,zone){
      if(!position)return;
      const point=Object.hasOwn(buildings,zone)?buildings[zone]:zone==='crypt'?byId.get('crypt'):position;
      if(player?.x===point.x&&player?.z===point.z)return;
      player={x:point.x,z:point.z};
      draw();
    },
  };
}
