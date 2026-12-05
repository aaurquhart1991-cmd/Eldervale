// Native buttons retain keyboard, form and existing event behavior.
(function(){
 'use strict';
 function styleButton(button,{variant='primary',size='medium',fullWidth=false,disabled,onClick}={}){
  if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected a button');
  if(!['primary','secondary','danger'].includes(variant)||!['small','medium','large'].includes(size))throw new RangeError('Invalid button style');
  button.classList.add('ev-button');
  Object.assign(button.dataset,{variant,size,fullWidth:String(fullWidth)});
  if(disabled!==undefined)button.disabled=Boolean(disabled);
  if(typeof onClick==='function')button.addEventListener('click',onClick);
  return button;
 }
 function createButton({label='',variant='primary',size='medium',fullWidth=false,disabled=false,onClick}={}){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  return styleButton(button,{variant,size,fullWidth,disabled,onClick});
 }
 window.EldervaleButton=Object.freeze({create:createButton,style:styleButton});
 const styles={
  play:['primary','large'],gateBack:['secondary','large'],tradeAccept:['primary','medium'],
  tradeDecline:['danger','medium'],tradeSellerCancel:['secondary','medium'],
  mapClose:['secondary','medium'],mapLocate:['primary','medium'],mapOverview:['secondary','medium'],
  mapOut:['secondary','small'],mapIn:['secondary','small'],interact:['primary','medium'],
  targetTrade:['secondary','medium'],cancel:['secondary','medium']
 };
 for(const [id,[variant,size]] of Object.entries(styles)){
  const button=document.getElementById(id);if(button)styleButton(button,{variant,size});
 }
 document.querySelectorAll('#gateChoices button').forEach(button=>styleButton(button,{variant:button.dataset.gate==='new'?'primary':'secondary',size:'large'}));
 document.querySelectorAll('#cam button').forEach(button=>styleButton(button,{variant:'secondary',size:'small'}));
 document.querySelectorAll('button[type="submit"]').forEach(button=>{if(!button.classList.contains('ev-button'))styleButton(button);});
})();

/* Native equivalent of Icon(name="close"); original vector artwork. */
(function(){
 'use strict';
 const ns='http://www.w3.org/2000/svg';
 function create(name){
  const paths={close:'M3 1 L8 6 L13 1 L15 3 L10 8 L15 13 L13 15 L8 10 L3 15 L1 13 L6 8 L1 3 Z',up:'M2 11 L8 4 L14 11 Z',down:'M2 5 L8 12 L14 5 Z',left:'M11 2 L4 8 L11 14 Z',right:'M5 2 L12 8 L5 14 Z'};if(!Object.hasOwn(paths,name))throw new RangeError('Unknown icon: '+name);
  const svg=document.createElementNS(ns,'svg');
  for(const [k,v] of Object.entries({viewBox:'0 0 16 16',width:'16',height:'16','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);
  const path=document.createElementNS(ns,'path');
  path.setAttribute('d',paths[name]);
  path.setAttribute('fill','currentColor');
  svg.append(path);return svg;
 }
 function apply(button,name='close',label){
  if(!(button instanceof HTMLButtonElement))throw new TypeError('Expected a button');
  if(button.querySelector('[data-ev-icon="'+name+'"]'))return button;
  button.setAttribute('aria-label',label||button.getAttribute('aria-label')||button.textContent.trim()||(name==='close'?'Close':'Scroll '+name));
  const svg=create(name);svg.setAttribute('data-ev-icon',name);button.replaceChildren(svg);return button;
 }
 window.EldervaleIcon=Object.freeze({create,apply});
 const close=document.getElementById('mapClose');if(close)apply(close,'close','Close world map');
 function scrollControls(target){
  if(!(target instanceof HTMLElement)||target.dataset.scrollControls)return;
  target.dataset.scrollControls='true';
  const controls=document.createElement('div');controls.className='ev-scroll-controls';
  for(const [name,delta] of [['up',-1],['down',1]]){
   const button=document.createElement('button');button.type='button';apply(button,name,'Scroll '+name+' '+(target.getAttribute('aria-label')||target.id||'content'));
   button.addEventListener('click',()=>target.scrollBy({top:delta*48,behavior:'auto'}));controls.append(button);
  }
  target.after(controls);
 }
 window.EldervaleIconScroll=Object.freeze({attach:scrollControls});
 const log=document.getElementById('log');if(log)scrollControls(log);
})();
