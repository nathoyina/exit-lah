// Chinatown B1 walking schematic. Each room is [left, bottom, right, top] in
// local diagram units. Arrangement follows SBS Transit's Find Your Way plates
// 45–46, checked against the operator's NE4 B1 leasing plan. The diagrams do
// not specify scale, passage alignment or dimensions. There is no GPS transform.
const WN=-Math.PI/2,EN=Math.PI/2,SN=Math.PI;
const stationPlan={
 NE4:{
  offset:[0,0],bounds:[-23,-16,32,20],paid:[-7,-4,7,4],
  rooms:[[-23,-4,20,8],[-23,-5,-15,-4],[7,-5,20,-4],[-21,-16,-15,-5],[-9,8,-3,20],[12,8,32,12],[26,12,32,20],[13,-16,19,-5]],
  portals:{A:[-18,-15.8,SN,5.85],C:[-6,19.85,0,5.85],D:[29,19.85,0,5.85],E:[16,-15.8,SN,5.85]},
  gates:[['west',-7,-2,WN,3,'A'],['east',7,-2,EN,3,'DE'],['north',0,4,0,5,'C']],
  pillars:[[-13,3.35],[12.4,2],[-15,7.26],[16.9,6.4]],
  counters:[[-3.55,-4.79,SN,'Passenger Service'],[-20.6,3.6,WN,'Ticket Office']],
  lifts:[[-8.56,12,WN,'Street']],
  bays:[[-7,1.55,6.5,3.1],[7,1.55,6.5,3.1]],
  rails:[[-5.32,4,3.62,.13],[5.32,4,3.62,.13],[-7,3.53,.12,.9],[7,3.53,.12,.9]],
  markers:[[-11,-3.1,WN,'A'],[-5.9,6.12,0,'C'],[12.4,5.4,0,'D'],[11,-3.1,EN,'E']],
  people:[[-11.6,-.51,1],[-16.4,-6,2],[-6.9,13,0],[-18,4,3],[14,3.4,6],[18,-3,4],[7.6,6.2,3],[26,9,7],[1.5,1.55,6]],
  // A junction is reusable in both directions. Paid areas have no shortcuts
  // through a second set of fare gates.
  points:{ne:[0,-2],pagoda:[-18,-2],park:[0,6],bag:[-6,6],publicWest:[-18,6],
    phone:[14.8,-2],elbow:[14.8,6],junction:[14.8,10],centre:[29,10],
    basket:[16,-2],eastPublic:[16,6],bridgeW:[16,-9.4]},
  edges:['ne west pagoda A','ne north park bag C','ne east phone basket bridgeW E','phone elbow junction centre D',
    'pagoda publicWest bag park elbow eastPublic basket']
 },
 DT19:{
  offset:[64,-6.7],bounds:[-22,-6,31,6],paid:[-11,-6,11,6],
  rooms:[[-22,-6,12,6],[12,-6,31,0],[23,0,31,6]],
  portals:{G:[-17.9,5.8,0,5.6],F:[30.8,-3,EN,5.9]},
  gates:[['mall',-11,2,WN,3,'G'],['market',11,-3,EN,3,'F']],
  pillars:[[-6,-1.35],[6,3.9],[-14,-3]],
  counters:[[13.4,.43,0,'Passenger Service'],[25,3.8,0,'Ticket Office']],
  lifts:[[29.8,3,EN,'Street'],[3,5.64,0,'Platform']],
  bays:[[-2.9,4.27,6.4,2.8],[2.5,-4.6,6.3,2.6],[-8,-4.6,4.5,2.6]],
  rails:[[-11,-3,.13,6],[-11,5,.13,2],[11,-5.5,.12,1],[11,2.5,.12,7]],
  markers:[[-14,3.12,WN,'G'],[14.8,-4.06,EN,'F']],
  people:[[-7,3.04,7],[2,2.86,3],[8,-4.68,1],[16,-1.85,5],[23.4,-4.5,0],[-19.7,-.9,6]],
  points:{dt:[0,0],dtC:[0,2.1],dtD:[0,-2.2],mallIn:[-7,2],fork:[-17.9,2],
    bridgeE:[-17.9,-2.7],marketIn:[7,-3],approach:[-3,0]},
  edges:['dt mallIn mall fork G','dtC mallIn','dtD approach mallIn','dt marketIn market F','dtC marketIn','dtD marketIn','fork bridgeE']
 }
};
const linkBox=[19,-11.6,42,-7.2];
const hallCodes=Object.keys(stationPlan);
const toWorld=(id,x,z)=>[x+stationPlan[id].offset[0],z+stationPlan[id].offset[1]];
const shiftRect=(id,r)=>[...toWorld(id,r[0],r[1]),...toWorld(id,r[2],r[3])];
const inBox=(x,z,r)=>x>=r[0]&&z>=r[1]&&x<=r[2]&&z<=r[3];
const areas=hallCodes.flatMap(id=>stationPlan[id].rooms.map(r=>shiftRect(id,r))).concat([linkBox]);
const paidZones=hallCodes.map(id=>shiftRect(id,stationPlan[id].paid));
const isPaid=p=>paidZones.some(b=>inBox(...p,b));
const inPassage=()=>inBox(cam.x,cam.z,linkBox);
const onPlan=(x,z)=>areas.some(a=>inBox(x,z,a));
let boundaryWalls=[],fixtureBoxes=[],waypoints,walkingEdges,firstHall;
function compileFootprint(){
 // Subdivide at every change of outline; merge runs of empty space for the
 // collision mesh. Only edges separating inside from outside become walls.
 const cuts=i=>[...new Set(areas.flatMap(r=>[r[i],r[i+2]]))].sort((a,b)=>a-b);
 let xs=cuts(0),zs=cuts(1),edges=[];
 chinaBounds=[xs[0],zs[0],xs.at(-1),zs.at(-1)];
 for(let k=0;k<zs.length-1;k++){
  let z=zs[k],Z=zs[k+1],mid=(z+Z)/2,blank=null;
  for(let i=0;i<xs.length-1;i++){
   let x=xs[i],X=xs[i+1],u=(x+X)/2;
   if(!onPlan(u,mid)){blank??=x;continue}
   if(blank!=null){solids.push([blank-.22,z-.22,x+.22,Z+.22]);blank=null}
   if(!onPlan(u,Z+.01))edges.push([0,Z,x,X]);
   if(!onPlan(u,z-.01))edges.push([1,z,x,X]);
   if(!onPlan(x-.01,mid))edges.push([2,x,z,Z]);
   if(!onPlan(X+.01,mid))edges.push([3,X,z,Z]);
  }
  if(blank!=null)solids.push([blank-.22,z-.22,xs.at(-1)+.22,Z+.22])
 }
 edges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
 boundaryWalls=[];
 for(let e of edges){
  let last=boundaryWalls.at(-1);
  if(last&&last[0]===e[0]&&last[1]===e[1]&&last[3]===e[2])last[3]=e[3];else boundaryWalls.push(e)
 }
}
const outsideGates=(a,b)=>!paidZones.some(r=>crossesInterior(a,b,r));
function compileWalks(){
 publicLinks=links.map((row,i)=>row.map((d,j)=>d<Infinity&&outsideGates(corners[i],corners[j])?d:Infinity));
 waypoints={...exitPos};walkingEdges={};
 let chains=['bridgeW bridgeE'];
 for(let id of hallCodes){
  let h=stationPlan[id];
  for(let [key,pt] of Object.entries(h.points))waypoints[key]=toWorld(id,...pt);
  for(let [key,x,z] of h.gates)waypoints[key]=toWorld(id,x,z);
  chains.push(...h.edges)
 }
 for(let key in waypoints)walkingEdges[key]=[];
 for(let chain of chains){
  let names=chain.split(' ');
  for(let j=1;j<names.length;j++){
   let a=names[j-1],b=names[j],pts=path(waypoints[a],waypoints[b]);
   if(pts.length<2)throw Error('Unreachable junction '+b);
   let len=pathLength(pts);
   walkingEdges[a].push({end:b,len,pts});
   walkingEdges[b].push({end:a,len,pts:pts.slice().reverse()});
  }
 }
}
function shortestWalk(start,goal){
 const cost={[start]:0},found={[start]:[waypoints[start]]},open=new Set([start]);
 while(open.size){
  let node=[...open].reduce((a,b)=>cost[a]<cost[b]?a:b);
  if(node===goal)return found[node];
  open.delete(node);
  for(let {end,len,pts} of walkingEdges[node]){
   // Public-origin walks must not cross back into paid space.
   if(!isPaid(waypoints[node])&&isPaid(waypoints[end]))continue;
   if(cost[node]+len>=(cost[end]??Infinity))continue;
   cost[end]=cost[node]+len;found[end]=found[node].concat(pts.slice(1));open.add(end)
  }
 }
 return []
}
function planFromPosition(){
 let here=[cam.x,cam.z],best=Infinity,chosen;
 if(!isPaid(here))return path(here,exitPos[dest[1]],true);
 // Stay on this side of the gates when joining the nearest walking aisle.
 for(let [name,p] of Object.entries(waypoints)){
  if(!isPaid(p)||(p[0]<31)!==(cam.x<31))continue;
  let d=distance(p,here);
  if(d>=best||!visible(here,p))continue;
  best=d;chosen=name
 }
 if(!chosen){
  // A pillar or end of a gate bank can hide all the named junctions.
  const root=cam.x<31?'ne':'dt',join=path(here,waypoints[root]);
  const walk=shortestWalk(root,dest[1]);
  if(!walk.length||join.length<2||!join.every(isPaid))return [here];
  return join.concat(walk.slice(1))
 }
 let walk=shortestWalk(chosen,dest[1]);
 // Remove unnecessary reversals while preserving the designated gate.
 let i=0;
 for(let j=1;j<walk.length;j++){
  if(!visible(here,walk[j]))break;
  if(!isPaid(walk[j]))break;
  i=j
 }
 return [here,...walk.slice(i)].filter((p,i,a)=>!i||distance(a[i-1],p)>.01)
}
function crossesInterior(a,b,r){
 let enter=0,leave=1;
 for(let i=0;i<2;i++){
  let d=b[i]-a[i]||1e-9,s=(r[i]-a[i])/d,t=(r[i+2]-a[i])/d;
  enter=Math.max(enter,Math.min(s,t));leave=Math.min(leave,Math.max(s,t))
 }
 return enter<leave
}
