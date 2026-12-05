import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({plugins:[react(),tailwindcss()],publicDir:false,build:{outDir:'public/ui-build',emptyOutDir:true,lib:{entry:'src/ui/main.jsx',formats:['es'],fileName:()=> 'interface.js',cssFileName:'interface'}}});
