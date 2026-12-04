import * as T from 'three';
import {terrainColor} from './landscape-data.js';

export function pixelTexture(width,height,paint){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  paint(canvas.getContext('2d'));
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.LinearFilter;
  texture.minFilter=T.LinearMipmapLinearFilter;
  texture.anisotropy=4;
  return texture;
}

export function groundMaterial(radius){
  const grain=pixelTexture(512,512,ctx=>{
    let seed=1729;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    ctx.fillStyle='#c4c7ad';ctx.fillRect(0,0,512,512);
    for(let i=0;i<8500;i++){const x=rand()*512,y=rand()*512,r=2+rand()*12;ctx.fillStyle=['#a1a58b55','#e4e5c555','#777e6655'][i%3];ctx.beginPath();ctx.ellipse(x,y,r,r*.6,rand()*6.28,0,6.29);ctx.fill();}
    for(let i=0;i<19000;i++){const x=rand()*512,y=rand()*512;ctx.strokeStyle=['#858f68','#b2bd94','#d5d9b3','#9da77e'][i%4];ctx.lineWidth=.6+rand()*1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+rand()*4-2,y-3,x+rand()*8-4,y-2-rand()*7);ctx.stroke();}
  });
  grain.repeat.set(radius/3,radius/3);
 const relief=pixelTexture(256,256,ctx=>{ctx.fillStyle='#808080';ctx.fillRect(0,0,256,256);let seed=891;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;for(let i=0;i<9000;i++){const v=80+Math.floor(rand()*100);ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.fillRect(rand()*256,rand()*256,1+rand()*3,1+rand()*2);}});relief.colorSpace=T.NoColorSpace;relief.repeat.copy(grain.repeat);
  return new T.MeshStandardMaterial({map:grain,bumpMap:relief,bumpScale:.055,color:0xffffff,roughness:.96,vertexColors:true});
}

export function groundGeometry(radius){
  const geometry=new T.PlaneGeometry(radius*2,radius*2,160,160);
  const positions=geometry.getAttribute('position');
  const colors=new Float32Array(positions.count*3);
  const color=new T.Color();
  for(let i=0;i<positions.count;i++){
    const [r,g,b]=terrainColor(positions.getX(i),-positions.getY(i));
    color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  return geometry;
}

export function masonryTexture(){
  return pixelTexture(384,288,ctx=>{ctx.scale(4,4);
    ctx.fillStyle='#535049';ctx.fillRect(0,0,96,72);
    const colors=['#9b978a','#a9a497','#8b897d','#b1ac9c','#959186'];
    for(let row=0;row<6;row++){
      for(let col=-1;col<5;col++){
        const x=col*24+(row%2)*12,y=row*12;
        const color=(row*7+col+10)%colors.length;
        ctx.fillStyle=colors[color];ctx.fillRect(x+1,y+1,22,10);
        ctx.fillStyle='#d7d1b743';ctx.fillRect(x+2,y+1,19,1);
        ctx.fillStyle='#504b4355';ctx.fillRect(x+1,y+10,21,1);
        for(let j=0;j<13;j++)ctx.fillRect(x+1+(j*7)%22,y+2+(j*3)%8,1,1);
      }
    }
  });
}

export function plasterTexture(){
  return pixelTexture(64,64,ctx=>{
    ctx.fillStyle='#e7d8ad';ctx.fillRect(0,0,64,64);
    for(let i=0;i<320;i++){
      ctx.fillStyle=i%3===0?'#c0aa8170':'#f3e7c46c';
      ctx.fillRect((i*37+i*i)%64,(i*23+(i>>2))%64,2+(i%3),1+(i%2));
    }
  });
}

export function shingleTexture(){
  return pixelTexture(192,192,ctx=>{ctx.scale(4,4);
    ctx.fillStyle='#483931';ctx.fillRect(0,0,48,48);
    for(let y=0;y<6;y++)for(let x=-1;x<4;x++){
      const dx=x*16+y%2*8, dy=y*8;
      ctx.fillStyle=['#a28d73','#816f60','#9a8371'][(x+y+4)%3];
      ctx.fillRect(dx+1,dy+1,15,6);
      ctx.fillStyle='#c5b89b55';ctx.fillRect(dx+2,dy+1,13,1);
    }
  });
}

export function trailMaterial(){
  const map=pixelTexture(256,256,ctx=>{
    let seed=71;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    ctx.fillStyle='#a18b65';ctx.fillRect(0,0,256,256);
    for(let i=0;i<5000;i++){ctx.fillStyle=['#76644b55','#d3bb8d66','#b19a7355'][i%3];ctx.beginPath();ctx.ellipse(rand()*256,rand()*256,1+rand()*5,1+rand()*2,rand()*6.28,0,6.29);ctx.fill();}
    for(let i=0;i<180;i++){const x=rand()*256,y=rand()*256;ctx.fillStyle='#786b55';ctx.beginPath();ctx.ellipse(x,y,2+rand()*3,1.5,rand()*6.28,0,6.29);ctx.fill();ctx.fillStyle='#d4c5a2';ctx.fillRect(x-1,y-1,2,1);}
  });
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.045,roughness:1,side:T.DoubleSide});
}

export function ribbon(points,width,height,material){
  const vertices=[],uvs=[],indices=[];
  let length=0;
  for(const [i,[x,z]] of points.entries()){
    const before=points[Math.max(0,i-1)],after=points[Math.min(i+1,points.length-1)];
    const dx=after[0]-before[0],dz=after[1]-before[1];
    const scale=(width*.5+Math.sin(i*2.6)*width*.12)/Math.hypot(dx,dz);
    if(i)length+=Math.hypot(x-before[0],z-before[1]);
    vertices.push(x-dz*scale,height,z+dx*scale,x+dz*scale,height,z-dx*scale);
    uvs.push(0,length/5,1,length/5);
    if(i){const n=i*2;indices.push(n-2,n,n-1,n,n+1,n-1);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const road=new T.Mesh(geometry,material);
  road.receiveShadow=true;
  return road;
}

export function barkTexture(){return pixelTexture(256,256,ctx=>{ctx.fillStyle='#a69a85';ctx.fillRect(0,0,256,256);for(let i=0;i<150;i++){const x=(i*73)%256;ctx.strokeStyle=i%3===0?'#51483b':'#c5b7a0';ctx.lineWidth=1+i%4;ctx.beginPath();ctx.moveTo(x,0);for(let y=0;y<=256;y+=16)ctx.lineTo(x+Math.sin(y*.04+i)*3,y);ctx.stroke();}});}
