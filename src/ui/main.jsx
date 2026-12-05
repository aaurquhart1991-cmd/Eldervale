import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import './theme.css';
const themes=['classic','modern','parchment'];
function ThemePicker(){const [theme,setTheme]=useState(()=>{try{const t=localStorage.getItem('eldervale-theme');return themes.includes(t)?t:'classic'}catch{return 'classic'}});React.useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('eldervale-theme',theme)}catch{}},[theme]);return <label className="rsui:flex rsui:items-center rsui:gap-2 rsui:text-sm">Interface theme <select aria-label="Interface theme" value={theme} onChange={e=>setTheme(e.target.value)} className="rsui:border-2 rsui:border-black rsui:bg-[#3e3529] rsui:text-white rsui:p-1">{themes.map(t=><option key={t} value={t}>{t[0].toUpperCase()+t.slice(1)}</option>)}</select></label>}
const mount=document.getElementById('react-interface');if(mount)createRoot(mount).render(<ThemePicker/>);
