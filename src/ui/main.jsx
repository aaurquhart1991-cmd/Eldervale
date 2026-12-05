import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import './theme.css';
import {Orb} from '@/components/ui/orb';
import {XpDrop} from '@/components/ui/xp-drop';
import {Button} from '@/components/ui/button';
import {ChatboxTabs,ChatboxTab} from '@/components/ui/chatbox';

const themes=['classic','modern','parchment'];
function ThemePicker(){const [theme,setTheme]=useState(()=>{try{const t=localStorage.getItem('eldervale-theme');return themes.includes(t)?t:'classic'}catch{return 'classic'}});React.useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('eldervale-theme',theme)}catch{}},[theme]);return <label className="flex items-center gap-2 text-sm">Interface theme <select aria-label="Interface theme" value={theme} onChange={e=>setTheme(e.target.value)} className="border-2 border-black bg-[#3e3529] text-white p-1">{themes.map(t=><option key={t} value={t}>{t[0].toUpperCase()+t.slice(1)}</option>)}</select></label>}
const mount=document.getElementById('react-interface');if(mount)createRoot(mount).render(<ThemePicker/>);

function LiveOrbs(){const [v,setV]=useState({hp:20,maxHp:20,prayer:10,maxPrayer:10,energy:100});React.useEffect(()=>{const fn=e=>setV(e.detail);window.addEventListener('eldervale:vitals',fn);return()=>window.removeEventListener('eldervale:vitals',fn)},[]);return <div className="flex flex-wrap gap-1"><Orb type="hitpoints" value={v.hp} max={v.maxHp} icon="♥"/><Orb type="prayer" value={v.prayer} max={v.maxPrayer} icon="✦"/><Orb type="run" value={v.energy} max={100} icon="⚡"/></div>}
function LiveXp(){const [drops,setDrops]=useState([]);React.useEffect(()=>{let timer;const fn=e=>{setDrops(e.detail);clearTimeout(timer);timer=setTimeout(()=>setDrops([]),1800)};window.addEventListener('eldervale:xp',fn);return()=>{clearTimeout(timer);window.removeEventListener('eldervale:xp',fn)}},[]);return drops.map((d,i)=><XpDrop key={d.key+':'+i} amount={d.amount} icon={d.name}/>)}
function LiveChatTabs(){const [active,setActive]=useState('all');const channels=['all','game','public','private','guild','party','trade'];return <ChatboxTabs>{channels.map(c=><ChatboxTab key={c} active={active===c} onClick={()=>{const target=document.querySelector('#chatChannels [data-channel="'+c+'"]');if(target){target.click();setActive(c)}}}>{c[0].toUpperCase()+c.slice(1)}</ChatboxTab>)}</ChatboxTabs>}
for(const [id,Component,legacy] of [['react-orbs',LiveOrbs,'orbs'],['react-xp',LiveXp,'xpDrop'],['react-chat-tabs',LiveChatTabs,'chatChannels']]){const el=document.getElementById(id);if(el){createRoot(el).render(<Component/>);document.getElementById(legacy)?.classList.add('react-replaced')}}

import {renderToStaticMarkup} from 'react-dom/server';
import {InventorySlot} from '@/components/ui/inventory';
import {Chatbox,ChatboxMessages} from '@/components/ui/chatbox';
function element(component){const template=document.createElement('template');template.innerHTML=renderToStaticMarkup(component);return template.content.firstElementChild;}
window.EldervaleReactUI=Object.freeze({
 inventorySlot({selected,quantity,label}){return element(<InventorySlot selected={selected} quantity={quantity} aria-label={label} aria-pressed={selected} className="slot"/>)},
 button(label){return element(<Button type="button" variant="classic" size="sm">{label}</Button>)},
 decorate(){const chat=document.getElementById('chat'),log=document.getElementById('log');if(chat)chat.classList.add(...element(<Chatbox/>).classList);if(log)log.classList.add(...element(<ChatboxMessages/>).classList);}
});
window.EldervaleReactUI.decorate();
