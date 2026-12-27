// Textured, depth-buffered software renderer. Works even when WebGL is disabled.
const view=document.querySelector('#scene'), screen2=view.getContext('2d',{alpha:false});
const pi=Math.PI, sin=Math.sin,cos=Math.cos,hyp=Math.hypot,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let cam={x:0,y:1.56,z:0,a:0,p:0}, faces=[], solids=[], W,H,f,cy,cs,sn,depth,frame,buf;
function paint(w,h,fn,mip=true){
 let cv=document.createElement('canvas');cv.width=w;cv.height=h;
 let g=cv.getContext('2d',{willReadFrequently:true});fn(g,w,h);
 const levels=[];
 while(true){
  levels.push({w,h,d:new Uint32Array(g.getImageData(0,0,w,h).data.buffer)});
  if(!mip||w<16||h<16)break;
  let alt=document.createElement('canvas');alt.width=w=w>>1;alt.height=h=h>>1;
  g=alt.getContext('2d',{willReadFrequently:true});g.drawImage(cv,0,0,w,h);cv=alt;
 }
 return levels;
}
function poly(p,m,rep=1,rows=1){
 if(typeof m==='string')m=0xff000000|parseInt(m.slice(5,7)+m.slice(3,5)+m.slice(1,3),16);
 faces.push({p,m,rep,rows});
}
function wall(x,z,X,Z,y,Y,m,u=1,v=1){poly([[x,Y,z],[X,Y,Z],[X,y,Z],[x,y,z]],m,u,v)}
function flat(x,z,X,Z,y,m,u=1,v=1){poly([[x,y,Z],[X,y,Z],[X,y,z],[x,y,z]],m,u,v)}
function box(x,y,z,w,h,d,front,side=front,top=side,back=front){
 let l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
 wall(l,a,r,a,y,y+h,front);wall(r,b,l,b,y,y+h,back);wall(l,b,l,a,y,y+h,side);wall(r,a,r,b,y,y+h,side);
 flat(l,a,r,b,y+h,top);if(y>0)flat(l,a,r,b,y,side)
}
function obstacle(x,z,w,d){solids.push([x-w/2-.22,z-d/2-.22,x+w/2+.22,z+d/2+.22])}
function allowed(x,z){if(station.ext)return station.ext.allowed(x,z);return (china()?x>chinaBounds[0]+.25&&z>chinaBounds[1]+.25&&x<chinaBounds[2]-.25&&z<chinaBounds[3]-.25:x>-11.65&&x<11.65&&z>-3.55&&z<24.7)&&!solids.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3])}
function tri(a,b,c,m){
 if(a[1]>b[1]){let q=a;a=b;b=q}if(b[1]>c[1]){let q=c;c=b;b=q}if(a[1]>b[1]){let q=a;a=b;b=q}
 let ya=Math.max(0,Math.ceil(a[1])),yc=Math.min(H,Math.ceil(c[1]));if(ya>=yc)return;
 let bax=b[0]-a[0],bay=b[1]-a[1],cax=c[0]-a[0],cay=c[1]-a[1],det=bax*cay-cax*bay;
 if(Math.abs(det)<.02)return;
 let dx=((b[2]-a[2])*cay-(c[2]-a[2])*bay)/det,dy=((c[2]-a[2])*bax-(b[2]-a[2])*cax)/det;
 let ux=((b[3]-a[3])*cay-(c[3]-a[3])*bay)/det,uy=((c[3]-a[3])*bax-(b[3]-a[3])*cax)/det;
 let vx=((b[4]-a[4])*cay-(c[4]-a[4])*bay)/det,vy=((c[4]-a[4])*bax-(b[4]-a[4])*cax)/det;
 let tex=typeof m!=='number',col=tex?0:m|0;
 let sl=cax/cay,s1=bax/bay,s2=(c[0]-b[0])/(c[1]-b[1]);
 for(let y=ya;y<yc;y++){
  let l=a[0]+sl*(y-a[1]),r=y<b[1]?a[0]+s1*(y-a[1]):b[0]+s2*(y-b[1]);
  let x0=Math.max(0,Math.ceil(Math.min(l,r))),x1=Math.min(W,Math.ceil(Math.max(l,r)));
  if(x0>=x1)continue;
  let i=y*W+x0,end=y*W+x1,t=x0-a[0],e=y-a[1],q=a[2]+dx*t+dy*e;
  if(!tex){for(;i<end;i++,q+=dx)if(q>depth[i]){buf[i]=col;depth[i]=q} continue}
  let u=a[3]+ux*t+uy*e,v=a[4]+vx*t+vy*e;
  let mid=(end-i)*.5,k=1/(q+mid*dx),du=(u+mid*ux)*k,dv=(v+mid*vx)*k;
  let fac=Math.max((Math.abs(ux-du*dx)+Math.abs(uy-du*dy)*.32)*m[0].w,(Math.abs(vx-dv*dx)+Math.abs(vy-dv*dy)*.32)*m[0].h)*k;
  let lvl=0;while(fac>2.1&&lvl<m.length-1){fac*=.5;lvl++}
  let {w,h,d}=m[lvl];
  for(;i<end;i++,q+=dx,u+=ux,v+=vx){
   if(q<=depth[i])continue;
   let inv=1/q,tx=u*inv,ty=v*inv,p=d[((tx-Math.floor(tx))*w|0)+((ty-Math.floor(ty))*h|0)*w];
   if(p>>>31){buf[i]=p;depth[i]=q}
  }
 }
}
function drawFace({p,m,rep,rows}){
 let vs=[],prev,inside=0;
 for(let j=0;j<4;j++){
  let point=p[j],x=point[0]-cam.x,z=point[2]-cam.z,d=x*sn+z*cs;
  vs.push([x*cs-z*sn,cam.y-point[1],d,(j===1||j===2)?rep:0,j>1?rows:0]);if(d>=.06)inside++;
 }
 if(!inside)return;
 if(inside<4){
  let out=[];prev=vs[3];
  for(let pt of vs){
   if((pt[2]>=.06)!==(prev[2]>=.06)){let s=(.06-prev[2])/(pt[2]-prev[2]);out.push(prev.map((n,j)=>n+(pt[j]-n)*s))}
   if(pt[2]>=.06)out.push(pt);prev=pt;
  }vs=out;
 }
 let test=15;
 for(let v of vs){
  let q=1/v[2];v[0]=W*.5+v[0]*f*q;v[1]=cy+v[1]*f*q;v[2]=q;v[3]*=q;v[4]*=q;
  test&=(v[0]<0?1:v[0]>=W?2:0)|(v[1]<0?4:v[1]>=H?8:0);
 }
 if(test)return;
 for(let j=2;j<vs.length;j++)tri(vs[0],vs[j-1],vs[j],m);
}
function render(moving){
 if(window.view3d)return window.view3d();
 if(station.ext){W=H=0;return station.ext.flat(view,screen2)}
 let w=view.clientWidth,h=view.clientHeight,scale=Math.min(moving?1:Math.max(1.2,devicePixelRatio),Math.sqrt((moving?480000:2440000)/(w*h)));
 let width=Math.round(w*scale),height=Math.round(h*scale);
 if(width!==W||height!==H){view.width=W=width;view.height=H=height;frame=screen2.createImageData(W,H);buf=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H)}
 f=Math.min(W*.96,Math.max(W*.61,H*.91));cy=H*((W/H<.87?.385:.495)+cam.p);sn=sin(cam.a);cs=cos(cam.a);
 let len=faces.length;dynamicScene();
 if(china()&&drawAccelerated(len)){faces.length=len;return}
 depth.fill(0);buf.fill(0xffffefda);
 for(let face of faces)drawFace(face);
 faces.length=len;
 screen2.putImageData(frame,0,0);
}
