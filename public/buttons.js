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
