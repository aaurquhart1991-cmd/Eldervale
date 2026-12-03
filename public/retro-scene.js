import * as T from 'three';
import {terrainColor} from './landscape-data.js';

export function pixelTexture(width,height,paint){
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  paint(canvas.getContext('2d'));
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;
  texture.magFilter=T.NearestFilter;
  texture.minFilter=T.NearestMipmapLinearFilter;
  return texture;
}

export function groundMaterial(radius){
  const grain=pixelTexture(64,64,ctx=>{
    ctx.fillStyle='#e7e2ca';ctx.fillRect(0,0,64,64);
    for(let i=0;i<1050;i++){
      const tone=172+(i*47)%71;
      ctx.fillStyle=`rgb(${tone} ${tone-3} ${tone-13})`;
      ctx.fillRect((i*37+i*i)%64,(i*29+(i>>2)*13)%64,i%9===0?3:1,i%8===0?2:1);
    }
  });
  grain.repeat.set(radius/2,radius/2);
  return new T.MeshStandardMaterial({map:grain,color:0xffffff,roughness:.96,vertexColors:true});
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
  return pixelTexture(96,72,ctx=>{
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
  return pixelTexture(48,48,ctx=>{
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
  const map=pixelTexture(64,32,ctx=>{
    ctx.fillStyle='#b19b71';ctx.fillRect(0,0,64,32);
    for(let i=0;i<350;i++){
      ctx.fillStyle=['#a48b61','#c0a77b','#97805b'][i%3];
      ctx.fillRect((i*37+i*i)%64,(i*21+(i>>1))%32,1+(i%4),1);
    }
  });
  return new T.MeshStandardMaterial({map,roughness:1,side:T.DoubleSide});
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
