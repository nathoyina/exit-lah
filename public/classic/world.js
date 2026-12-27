function floorTexture(){
 return paint(1536,2048,(g,w,h)=>{
 rect(g,'#dbd9d2',0,0,w,h);
 for(let i=0;i<w;i+=64)for(let j=0;j<h;j+=64){
 rect(g,'rgba(53,67,89,'+rnd()*.09+')',i,j,64,64);
 rect(g,'#827c7660',i,j,1.3,64);rect(g,'#827c7660',i,j,64,1.3);
 rect(g,'#ffffffad',i+1,j+1,1,64);
 }
 for(let i=0;i<130000;i++)rect(g,rnd()>.5?'#393b4011':'#ffffff55',rnd()*w,rnd()*h,1.5,1.5);
 g.save();g.translate(768,1792);g.scale(64,-64);
 for(let x of [-11,-8,-5,-2,2,5,8,11]){
 halo(g,x,10,1.25,23,'#fffefaab');
 for(let z=-4;z<27;z+=4)halo(g,x,z,.44,2.4,'#ffffffe0')
 }
 for(let x of [-9,9]){
 rect(g,'#66676590',x-1,-4,2,32);
 for(let z=-4;z<28;z+=.1){for(let i=-1;i<=1;i++)rect(g,'#f9c447',x+i*.09,z,.065,.086)}
 }
 for(let z of [4.9,13,21])for(let x of [-4.65,4.65]){
 halo(g,x,z-1,1.15,3.4,'#42628980');halo(g,x,z,2.2,1.6,'#343137a0')
 }
 for(let x=-5.425;x<5.6;x+=1.55){halo(g,x,7.6,.65,2.75,'#354564aa');halo(g,x,8,.7,1.45,'#2b3744c0');halo(g,x,6.6,.23,.65,'#41e5b6ab')}
 for(let [x,z] of props)halo(g,x,z,.69,.4,'#2e3137a0');
 for(let x of [-8,8])halo(g,x,8,4,2.6,'#273555aa');
 halo(g,0,25,7.5,9,'#fffcd7c9');g.restore()
 })
}
function column(x,z){
 let r=.62;
 box(x,0,z,1.32,.22,1.32,'#56606b','#414652','#848a96');
 box(x,.22,z,r*2,4.56,r*2,art.tiles,art.tiles);
 box(x,1.54,z,1.26,.43,1.26,art.name,station.color);
 box(x,1.51,z,1.26,.034,1.26,'#febc2a');
 box(x,4.43,z,1.46,.27,1.46,'#dee2dd','#888e96');obstacle(x,z,1.32,1.32)
}
function gate(x){
 box(x,0,8,.34,.15,1.92,'#293544','#414851');
 box(x,.15,8,.34,.72,1.92,art.silver,'#8998a6','#dbe3e8');
 box(x,.87,8,.36,.1,1.96,'#253342','#344054','#637482');
 box(x,.97,8,.32,.03,1.9,'#96aacc','#bac2c6','#d8e1e6');
 box(x,1,7.29,.30,.06,.4,'#1c2d3f','#3a4752',art.reader);
 wall(x-.14,7.03,x+.14,7.03,.44,.84,art.go);
 box(x,.78,8.55,.38,.035,.18,'#33e98a');
 obstacle(x,8,.36,1.96)
}
function planter(x,z,w=1.95){
 box(x,0,z,w,.12,.64,'#57616e');
 box(x,.12,z,w,.43,.72,'#b18968','#805941','#614936');
 for(let y=.19;y<.55;y+=.1)box(x,y,z,w+.01,.012,.73,'#573e38');
 for(let j=-1;j<=1;j++){let X=x+j*w*.3;wall(X-.58,z-.1,X+.58,z-.1,.55,1.44,art.plant);wall(X,z-.55,X,z+.55,.55,1.45,art.plant)}
 obstacle(x,z,w,.8)
}
function kiosk(x){
 box(x,0,8.2,4.7,2.95,3.2,'#707982','#545f69');
 box(x,0,8.12,4.64,1.04,3.22,'#bec7cb','#8d999f');
 box(x,1.04,8.1,4.7,1.35,3.23,'#4e8290','#34566e');
 for(let i=-2;i<=2;i++)box(x+i*1.08,1.04,6.46,.06,1.38,.1,'#a8b8c2');
 box(x,2.36,8.1,4.9,.62,3.5,paint(960,128,(g,w,h)=>{rect(g,'#103353',0,0,w,h);label(g,'ⓘ   Passenger Service',480,68,76)}),'#22303d');
 box(x,1,6.4,4.65,.08,.4,'#4d505e','#76787c','#e7eef0');
 obstacle(x,8.2,4.9,3.7)
}
function escalators(x){
 let a=x-1.95;
 for(let j=0;j<26;j++){
  let z=6.6+j*.29,y=j*.158;
  box(x,0,z,3.92,y+.145,.29,'#34434b','#889199','#9eaaaa');
  box(x,y+.143,z-.115,3.93,.008,.045,'#ffcd32');
 }
 for(let X of [a,x,x+1.95]){
  for(let dx of [-.075,.075])poly([[X+dx,1,6.38],[X+dx,5.12,13.97],[X+dx,0,13.97],[X+dx,0,6.38]],'#97b6c0');
  poly([[X-.09,1,6.38],[X+.09,1,6.38],[X+.09,5.12,13.97],[X-.09,5.12,13.97]],'#232b33');
  box(X,0,6.37,.19,1,.12,art.silver,'#46535b','#253138')
 }
 obstacle(x,9.95,4.15,7.5)
}
function hang(x,z,w,h,y,m){
 for(let X of [x-w*.41,x+w*.41])box(X,y+h,z,.055,4.8-y-h,.055,'#525660','#44454a');
 box(x,y,z,w,h,.16,m,'#26303a','#343b41','#242a36')
}
function build(){
 faces=[];solids=[];seed=150;exitPos={};initArt();
 props=[[-2.95,5.05,0],[3.3,5.7,1],[-1.38,11,3],[2.5,14.5,2],[-5.3,16,5],[7.2,3.8,4],[1.8,21,6],[-7.5,19,7],[-6.75,5.45,3],[5.75,10.7,5],[8.4,18,7],[-2.3,22.6,1]];
 flat(-12,-4,12,28,0,floorTexture());
 flat(-12,-4,12,28,4.8,art.ceiling,8,8);
 for(let x of [-11,-8,-5,-2,2,5,8,11]){
  box(x,4.71,12,.27,.09,32,'#373945','#5e6165');
  for(let z=-2;z<28;z+=4)flat(x-.096,z-1.81,x+.096,z+1.81,4.70,'#fffef1')
 }
 for(let x=-11.5;x<=11.5;x+=1)for(let z of [2,10,18,24])flat(x-.065,z-.065,x+.065,z+.065,4.694,'#ffffff');
 for(let x of [-12,12]){
  wall(x,-4,x,28,0,4.8,art.tiles,10);
  wall(x*.998,x>0?6:-3,x*.998,x>0?-3:6,1,3.98,art.poster);
  for(let z of [4.9,13,21])column(x>0?4.65:-4.65,z);
 }
 wall(12,-4,-12,-4,0,4.8,art.tiles,8);
 wall(5,-3.96,-5,-3.96,.6,4,art.poster);
 wall(-12,26,12,26,0,4.8,art.land,2);
 for(let x=-12;x<=12;x+=2)box(x,0,25.73,.09,4.8,.12,'#656965');
 box(0,3.65,25.75,24,.095,.16,'#676e75');
 for(let x=-5.425;x<5.6;x+=1.55)gate(x);
 kiosk(-8.05);escalators(8.02);
 for(let x of [-1,1]){
  planter(x*6.99,2.4,2.85);planter(x*4.7,19.6);planter(x*10,12.7);
  box(x*11.25,0,8,1.52,1.11,.12,art.silver);obstacle(x*11.25,8,1.6,.15)
 }
 let main=station.centre,other=Object.keys(station.exits).filter(k=>k!==main);
 let coords=[[ -7.85,24],[7.85,24],[11.38,16],[-11.38,16],[-11.38,21.8],[11.38,21.8]];
 exitPos[main]=[0,24];
 other.forEach((key,i)=>{exitPos[key]=coords[i]});
 for(let [key,[x,z]] of Object.entries(exitPos)){
  let s=direction(key,station.exits[key]);
  if(Math.abs(x)<11){
   hang(x,24.74,5.95,.89,2.48,s);
   for(let a of [-3.08,3.08]){box(x+a,0,25,.25,4.8,.6,'#d6d6cf','#8b8e90');planter(x+a,24.2,1.55)}
  }else{
   let a=Math.sign(x);
   wall(a*11.94,z-2.4,a*11.94,z+2.4,0,3.5,art.land);
   wall(a*11.83,z+2.4*a,a*11.83,z-2.4*a,2.6,3.38,s);
  }
 }
 
 for(let i=2;i<other.length;i++){
 let key=other[i],sg=Math.sign(exitPos[key][0]);
 hang(sg*7.35,i<4?14.6:20,4.6,.7,2.5,direction(key,station.exits[key],sg>0?'→':'←'))
 }
 entryIndex=faces.length;entrySigns()
}
let entryIndex=0;
function entrySigns(){
 if(entryIndex)faces.length=entryIndex;
 let target=dest[1],remaining=Object.keys(exitPos).filter(c=>c!==target);
 hang(0,6.92,5.28,.78,2.64,direction(target,station.exits[target]));
 for(let i=0;i<2;i++){
  let key=remaining.find(c=>Math.sign(exitPos[c][0])===(i?1:-1))||remaining[0];
  hang((i?1:-1)*3.62,9.8,4.03,.6,2.22,direction(key,station.exits[key],i?'↗':'↖'))
 }
}
function dynamicScene(){
 for(let [x,z,i] of props){
  let r=hyp(cam.x-x,cam.z-z);if(r<.68)continue;
  let size=1.61+(i%3)*.07,dx=cos(cam.a)*size*.224,dz=-sin(cam.a)*size*.224;
  wall(x-dx,z-dz,x+dx,z+dz,0,size,people[i])
 }
 if(arrived)return;
 for(let i=1;i<route.length;i++){
 let [x,z]=route[i-1],[X,Z]=route[i],r=hyp(X-x,Z-z);if(r<.01)continue;
 let u=.39*(Z-z)/r,v=-.39*(X-x)/r;
 poly([[X-u,.012,Z-v],[X+u,.012,Z+v],[x+u,.012,z+v],[x-u,.012,z-v]],art.road,1,r/1.38)
 }
}
