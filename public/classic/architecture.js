// Material library and construction rules for the Chinatown plan.
const stationInk={NE4:'#722578',DT19:'#004798'};
function renderMaterials(){
 cp.brush=paint(384,384,(g,w,h)=>{
  rect(g,grad(g,0,0,0,h,'#d2dae0','#84929b','#b1c0c6','#88969d','#5c666d'),0,0,w,h);
  for(let i=0;i<h;i++)rect(g,rnd()<.5?'#e2e7ed1a':'#2f48581f',0,i,w,1);
  for(let x=0;x<w;x+=92)rect(g,'#27344866',x,0,1,h)
 });
 cp.window=paint(768,384,(g,w,h)=>{
  rect(g,grad(g,0,0,0,h,'#102333','#224255','#37697a','#5c8691'),0,0,w,h);
  for(let i=0;i<4;i++){
   rect(g,'#142631ba',30+i*189,190,120,97);
   rect(g,'#6e8a98',36+i*189,196,108,79);
   rect(g,'#e8ebdf',40+i*189,200,98,10);
   rect(g,'#193a47',83+i*189,286,15,31);
   rect(g,'#102937',0,316,768,35)
  }
  for(let i=0;i<6;i++){
   let x=i*157;shape(g,'#e4fffe16',x,0,x+83,0,x-100,h,x-180,h);
   shape(g,'#ffffff55',x,39,x+52,39,x+71,64,x+10,64)
  }
 });
 cp.glass=paint(1024,256,(g,w,h)=>{
  rect(g,grad(g,0,0,0,h,'#597780','#afc7cd','#dae7e8','#748790','#465867'),0,0,w,h);
  for(let x=0;x<w;x+=128){shape(g,'#fff9e539',x,0,x+46,0,x-58,h,x-94,h);rect(g,'#f2fdff90',x,0,3,h)}
  for(let x=0;x<w;x+=22)dot(g,'#ffffffb0',x,84,5)
 });
 cp.go=paint(200,384,(g,w,h)=>{
  rect(g,grad(g,0,0,0,h,'#143038','#0b181a','#142931'),0,0,w,h);
  rect(g,'#02f78c',0,0,w,21);rect(g,'#65ffae',7,5,w-14,5);
  halo(g,100,160,100,100,'#00f9866b');
  shape(g,'#50ff99',38,152,100,86,162,152,146,171,112,138,112,218,88,218,88,138,54,171);
  label(g,'EXIT',100,310,45,'#8affe6')
 });
 cp.top=paint(256,384,g=>{
  rect(g,'#1b252d',0,0,256,384);rect(g,'#009977',15,12,226,85);
  label(g,'Tap card',128,55,39);
  dot(g,'#1093b2',128,232,96);dot(g,'#122538',128,232,88);
  g.lineWidth=8;g.strokeStyle='#6bffde';g.lineCap='round';
  for(let i=0;i<4;i++){g.beginPath();g.arc(87,232,20+16*i,-.7,.7);g.stroke()}
 });
 cp.way=paint(512,256,g=>{
  rect(g,'#192e3a',0,0,512,256);label(g,'EXIT',256,101,88,'#ffda18');label(g,'Way out',256,193,40)
 });
 cp.skyline=paint(1536,512,(g,w,h)=>{
  rect(g,grad(g,0,0,w,h,'#47132c','#a42c49','#cf3d38','#391231'),0,0,w,h);
  for(let i=0;i<11;i++){
   let x=i*154,y=230+rnd()*100;
   rect(g,'#fde7ae30',x,y,146,260);shape(g,'#ffdc9e6b',x-5,y,x+74,y-45,x+152,y);
   for(let j=0;j<3;j++){rect(g,'#430a3099',x+12+j*46,y+23,32,59);rect(g,'#ffa34077',x+12+j*46,y+28,32,6)}
  }
  for(let j=0;j<7;j++){
   let x=40+224*j;let y=65+74*sin(pi*j/6);
   rect(g,'#f7cb77',x,0,3,y);dot(g,'#f7b349',x,y,35);dot(g,'#ca2125',x,y,31);rect(g,'#ebb04b',x-2,y+30,5,21)
  }
  label(g,'Chinatown',755,258,145,'#fffbef');label(g,'P A G O D A   S T R E E T',755,380,43,'#ffe4b3')
 });
 cp.pattern=paint(768,384,(g,w,h)=>{
  rect(g,grad(g,0,0,w,h,'#013062','#165ca0','#0692a2'),0,0,w,h);
  for(let i=0;i<3;i++){
   g.beginPath();g.moveTo(0,55+90*i);g.quadraticCurveTo(384,150+90*i,768,35+90*i);g.strokeStyle='#ffffffab';g.lineWidth=3;g.stroke();
   for(let j=0;j<10;j++){
    let x=48+j*73,y=55+i*90+40*sin(j*.34)-j*1.6;
    shape(g,['#e29c43','#feefb1','#ef554b','#107271'][j%4],x,y,x+37,y+3,x+44,y+61,x-3,y+57)
   }
  }
 });
 cp.light=paint(256,64,(g,w,h)=>{
  rect(g,grad(g,0,0,0,h,'#c1bebb','#fffde1','#ffffff','#fffef8','#c2c0b6'),0,0,w,h);
  for(let i=0;i<256;i+=16)rect(g,'#bfc6c637',i,0,1,64)
 });
}
function wallSurface(x1,z1,x2,z2){
 const len=hyp(x2-x1,z2-z1),nx=(z2-z1)/len,nz=-(x2-x1)/len;
 function band(d,y,Y,material,repeat=1){
  wall(x1+nx*d,z1+nz*d,x2+nx*d,z2+nz*d,y,Y,material,repeat)
 }
 band(0,0,4.2,cp.wall,Math.max(1,Math.round(len/4)));
 band(.012,0,.39,cp.brush,len/2);band(.022,0,.09,'#2e3540');
 band(.02,3.83,4.2,'#313941');band(.03,3.81,3.85,'#f9e5bd');
 band(.017,3.59,3.69,(x1+x2)/2>31?stationInk.DT19:stationInk.NE4);
 band(.024,.43,.48,'#bcc6ca');
}
function shell(){
 for(let [side,n,l,r] of boundaryWalls){
  if(side===0)wallSurface(l,n,r,n);
  if(side===1)wallSurface(r,n,l,n);
  if(side===2)wallSurface(n,l,n,r);
  if(side===3)wallSurface(n,r,n,l)
 }
 const [l,b,r,t]=chinaBounds;
 flat(l,b,r,t,4.2,cp.grid,(r-l)/2.4,(t-b)/2.4);
 for(let j=l+1.35;j<r;j+=3.6)for(let i=b+1.4;i<t;i+=3){
  if(!onPlan(j,i))continue;
  flat(j-1.28,i-.24,j+1.28,i+.24,4.18,'#121b24');
  flat(j-1.21,i-.174,j+1.21,i+.174,4.155,cp.light);
  flat(j-1.2,i-.018,j+1.2,i+.018,4.148,'#e0dcca')
 }
}
function terrazzo(){
 const [l,b,r,t]=chinaBounds,F=32;
 return paint((r-l)*F,(t-b)*F,(g,w,h)=>{
  const tile=document.createElement('canvas');tile.width=tile.height=256;
  const u=tile.getContext('2d');rect(u,'#c5b9a6',0,0,256,256);
  for(let j=0;j<23000;j++)rect(u,j%2?'#4d47402b':'#fff9ee60',rnd()*256,rnd()*256,rnd()*1.5+.4,rnd()*1.5+.4);
  rect(g,g.createPattern(tile,'repeat'),0,0,w,h);
  g.save();g.translate(-l*F,t*F);g.scale(F,-F);
  for(let x=l;x<r;x+=1.2)rect(g,'#75685978',x,b,.025,t-b);
  for(let z=b;z<t;z+=1.2)rect(g,'#75685978',l,z,r-l,.025);
  for(let x=l+1.35;x<r;x+=3.6)for(let z=b+1.4;z<t;z+=3){
   if(!onPlan(x,z))continue;
   halo(g,x,z,2.8,2.3,'#fffcdf7f');halo(g,x,z,1.55,.41,'#fffcebcb')
  }
  for(let [k,n,a,c] of boundaryWalls){
   let dr=k===0||k===3?-1:1;
   let shade=k<2?grad(g,0,n,0,n+dr*1.45,'#13213581','#51423924','#33333300'):grad(g,n,0,n+dr*1.45,0,'#13213581','#51423924','#33333300');
   if(k<2)rect(g,shade,a,n,c-a,dr*1.45);else rect(g,shade,n,a,dr*1.45,c-a)
  }
  for(let [x,z,X,Z] of fixtureBoxes){
   let cx=(x+X)/2,cz=(z+Z)/2,rx=(X-x)/2,rz=(Z-z)/2;
   halo(g,cx,cz,rx+1.4,rz+1.4,'#101827bb');
   halo(g,cx,cz,rx+.35,rz+.35,'#101827d9');
  }
  for(let [x,z] of props)halo(g,x,z,.72,.51,'#141e32b8');
  for(let id of hallCodes)for(let [,a,c,rot,n] of stationPlan[id].gates){
   let [x,z]=toWorld(id,a,c);
   for(let i=0;i<=n;i++){
    let m=(i-n/2)*1.32;
    halo(g,x+cos(rot)*m-sin(rot)*1.37,z-sin(rot)*m-cos(rot)*1.37,.39,.39,'#42ffaf91')
   }
  }
  for(let [x,z] of Object.values(exitPos))halo(g,x,z,5.6,5,'#fff4c9dc');
  g.restore()
 })
}
function fareMachine(x){
 box(x,.01,8,.31,.11,1.85,'#172132');
 box(x,.12,8,.36,.79,1.92,art.silver,cp.brush);
 box(x,.905,8,.37,.08,1.94,'#162533','#182636','#344856');
 box(x,.984,8,.35,.055,1.94,'#d9e5e8','#9aabb6',cp.brush);
 for(let s of [-1,1]){
  box(x,1.04,8+s*.626,.30,.084,.52,'#253040','#212c36',cp.top);
  box(x,.30,8+s*.963,.29,.58,.045,cp.go,'#293437','#b6b6b6');
  box(x,.915,8+s*.62,.382,.037,.64,'#36f8ad')
 }
 box(x,.36,8,.397,.47,.15,'#29333b','#121629');
 for(let z of [7.31,7.68,8.32,8.69])box(x,.68,z,.368,.046,.08,'#26353d')
 obstacle(x,8,.37,1.97)
}
function cnPillar(x,z){
 box(x,0,z,1.27,4.2,1.27,cp.wall,cp.wall);
 box(x,0,z,1.31,.26,1.31,cp.brush);
 box(x,3.93,z,1.36,.25,1.36,'#5e6168');
 for(let angle of [0,WN,EN,SN])component(x,z,angle,()=>{
  wall(-.649,-.65,.649,-.65,1.49,1.89,cp.location);
  wall(-.649,-.651,.649,-.651,1.445,1.478,'#f9b433')
 });
 obstacle(x,z,1.31,1.31)
}
function routeBoard(x,z,a,c,name,arrow='↑',w=4.55){
 board(x,z,a,direction(c,name||station.exits[c],arrow),w,2.38)
}
function paintHall(id){
 const h=stationPlan[id],angle=stationInk[id];
 hall=id;
 cp.location=paint(840,210,(g,w,height)=>{
  rect(g,angle,0,0,w,height);label(g,id,132,110,96);label(g,'Chinatown',558,110,115,'white','center',520)
 });
 for(let [k,x,z,a,n] of h.gates)gateRow(x,z,a,n);
 for(let p of h.rails)rail(...p);
 for(let p of h.bays)platformBay(...p);
 for(let p of h.pillars)cnPillar(...p);
 for(let p of h.counters)office(...p);
 for(let p of h.lifts)liftDoor(...p);
 for(let p of h.markers)sticker(...p);
 for(let [c,p] of Object.entries(h.portals))portal(c,...p);
 for(let [x,z,k] of h.people)props.push([...toWorld(id,x,z),k]);
 if(id==='NE4'){
  wall(-22.93,-4.5,-22.93,1.9,.57,3.51,cp.skyline);
  wall(19.92,3.65,19.92,-.25,.78,3.24,cp.location);
  routeBoard(-18,-5.7,SN,'A','Pagoda Street','↑',5.1);
  routeBoard(-6,8,0,'C','People’s Park Complex','↑',4.45);
  routeBoard(14.65,7.8,0,'D','People’s Park Centre','↗');
  routeBoard(16,-5.25,SN,'E','Chinatown Point');
  board(19,-9.4,EN,panel('Downtown Line   •   Exit G',stationInk.DT19),3.91);
  // Side wall cladding on the concourse and on the Pagoda Street approach.
  wall(-20.92,-15,-20.92,-6.1,.72,3.42,cp.skyline);
 }else{
  board(-21.74,-2.7,WN,panel('North East Line   •   A C D E',stationInk.NE4),3.93);
  wall(22.5,-.09,15.9,-.09,.7,3.52,cp.pattern);
  wall(-19,5.93,-11.4,5.93,.6,3.55,cp.pattern);
  wall(-9.1,5.93,2.3,5.93,.84,3.21,cp.pattern);
  for(let [x,z,a,c] of [[-3,4.37,0,'C'],[2.8,-4.4,SN,'D']])board(x,z,a,panel('Platform '+c+'   •   DT19',angle),4.52)
 }
}
function buildChina(){
 faces=[];solids=[];exitPos={};props=[];seed=708;cp={};
 let saved=hall;
 initArt();tileArt();renderMaterials();
 compileFootprint();shell();let before=solids.length;
 for(let id of hallCodes){
  let [dx,dz]=stationPlan[id].offset;
  component(dx,dz,0,()=>paintHall(id))
 }
 hall=saved;
 fixtureBoxes=solids.slice(before);
 // A compressed connector joins two separate diagrams. No surveyed bearings.
 for(let j=0;j<5;j++){
  let x=21.3+j*4.48;
  wall(x-1.91,-7.28,x+1.91,-7.28,.98,2.86,j%2?cp.pattern:cp.skyline);
  wall(x+1.91,-11.53,x-1.91,-11.53,.98,2.86,j%2?cp.skyline:cp.pattern);
 }
 board(30.5,-9.4,EN,panel('DT19   •   Chinatown Point',stationInk.DT19),3.98);
 board(30.25,-9.4,WN,panel('NE4   •   North East Line',stationInk.NE4),3.98);
 cp.floor=terrazzo();
 flat(...chinaBounds,0,cp.floor);
 entryIndex=faces.length;
}
