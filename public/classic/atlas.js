// Plan and cross-section views use the same geometry as the walking surface.
function chinaMap(canvas){
 const big=canvas.width>500,g=canvas.getContext('2d'),blue='#0964e5',ink='#122b40',
   muted='#526a7f',target=dest[1],link=inPassage(),going=homeLine(target),onLink=going!==hall||link;
 g.save();g.scale(canvas.width/450,canvas.height/450);
 rect(g,'#e6edf4',0,0,450,450);
 g.lineCap='round';g.lineJoin='round';
 function pill(x,y,w,h,fill,r=7){
  g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,r);g.fillStyle=fill;g.fill()
 }
 function stroke(col,w){g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function pointer(x,y,s,angle){
  g.save();g.translate(x,y);g.rotate(angle);
  dot(g,'#fff',0,0,s*1.18);dot(g,blue,0,0,s);
  shape(g,'white',0,-s*.75,s*.58,s*.51,0,s*.29,-s*.58,s*.51);
  g.restore()
 }
 function drawHall(id,y,k,ky){
  let h=stationPlan[id],b=shiftRect(id,h.bounds),ne=id==='NE4';
  let X=x=>225+(x-(b[0]+b[2])/2)*k,Y=z=>y-(z-(b[3]+b[1])/2)*ky;
  let room=(r,col,off=0)=>rect(g,col,X(r[0]),Y(r[3])+off,(r[2]-r[0])*k+.55,(r[3]-r[1])*ky+.55);
  let rooms=h.rooms.map(r=>shiftRect(id,r));
  for(let r of rooms)room(r,'#acbfce',big?5:9);
  for(let r of rooms)room(r,'#fff');
  room(shiftRect(id,h.paid),ne?'#efdef5':'#d5e7ff');
  for(let r of fixtureBoxes){
   if(!inBox((r[0]+r[2])/2,(r[1]+r[3])/2,b))continue;
   room(r,'#7e95a6',2);room(r,'#b3c6d3',-1)
  }
  for(let [_,x,z,a,n] of h.gates){
   let [u,v]=toWorld(id,x,z);
   for(let i=-n/2;i<=n/2;i++){
    pill(X(u+cos(a)*1.32*i),Y(v-sin(a)*1.32*i),a?12:4,a?4:12,ink,2)
   }
  }
  if(big){
   let [u,v]=toWorld(id,ne?-11:25,3.55);
   label(g,'Ticket office',X(u),Y(v)-1,11,ink,'center',69);
  }
  // Clip the route as the two plan panels have independent origins.
  g.save();g.beginPath();for(let r of rooms)g.rect(X(r[0]),Y(r[3]),(r[2]-r[0])*k+1,(r[3]-r[1])*ky+1);
  g.clip();g.beginPath();
  for(let [x,z] of route)g.lineTo(X(x),Y(z));
  stroke('#fff',big?10:20);stroke(blue,big?5:12);g.restore();
  for(let c of Object.keys(h.portals)){
   let [u,v]=exitPos[c],x=X(u),z=Y(v),s=big?29:56;
   pill(x,z,s+4,s+4,'white',big?10:15);pill(x,z,s,s,c===target?'#ffce19':ink,big?8:13);
   label(g,c,x,z+1,s*.71,c===target?ink:'white')
  }
  if(!link&&hall===id)pointer(X(cam.x),Y(cam.z),big?11:23,cam.a);
 }
 function title(id,y){
  let color=stationInk[id];
  if(big){
   pill(45,y,60,25,color,12);label(g,id,45,y+1,15);
   label(g,titleLine(id),86,y+1,17,ink,'left');
   if(!link&&id===hall)label(g,'You are here',430,y+1,14,blue,'right')
  }else{
   pill(78,44,128,61,color,28);label(g,id,78,46,39);
   label(g,'Exit '+target,427,47,40,ink,'right')
  }
 }
 if(big){
  title('NE4',23);drawHall('NE4',145,7.12,5.58);
  title('DT19',337);drawHall('DT19',397,7.12,6.6)
 }else if(!link){
  title(hall,44);drawHall(hall,218,6.76,east()?6.65:13);
  label(g,onLink?'E–G link':'B1',24,396,37,onLink?blue:muted,'left')
 }else{
  label(g,'Exit '+target,225,83,54,ink);label(g,'To '+going,225,364,42,blue)
 }
 if(big||link){
  let y=big?290:233,s=big?15:32;
  label(g,'E–G public link',225,y-s*1.28,s,muted);
  g.beginPath();g.moveTo(88,y);g.lineTo(362,y);g.setLineDash([6,6]);stroke(onLink?blue:'#8da2b6',big?4:8);g.setLineDash([]);
  for(let [x,key] of [[52,'NE4'],[398,'DT19']])label(g,key,x,y+1,s,stationInk[key],'center',big?60:90);
  if(link)pointer(111+228*(cam.x-linkBox[0])/(linkBox[2]-linkBox[0]),y,big?12:25,cam.a)
 }
 g.restore()
}
