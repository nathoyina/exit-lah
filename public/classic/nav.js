// Connect unobstructed corners once per station. Re-route from any walkable position.
let corners=[],links=[],publicLinks=[];
const distance=(a,b)=>hyp(a[0]-b[0],a[1]-b[1]);
function visible(a,b){
 const dx=b[0]-a[0]||1e-10,dz=b[1]-a[1]||1e-10;
 for(let s of solids){
 let x=(s[0]-a[0])/dx,X=(s[2]-a[0])/dx,z=(s[1]-a[1])/dz,Z=(s[3]-a[1])/dz;
 if(Math.max(0,Math.min(x,X),Math.min(z,Z))<Math.min(1,Math.max(x,X),Math.max(z,Z)))return false
 }return true
}
function prepareNav(){
 corners=[];
 for(let s of solids)for(let x of [s[0]-.06,s[2]+.06])for(let z of [s[1]-.06,s[3]+.06])if(allowed(x,z))corners.push([x,z]);
 links=corners.map(a=>corners.map(b=>visible(a,b)?distance(a,b):Infinity));
}
function path(a,b,publicOnly=false){
 const clear=publicOnly?(u,v)=>visible(u,v)&&outsideGates(u,v):visible;
 const edges=publicOnly?publicLinks:links;
 if(clear(a,b))return [a,b];
 let ds=corners.map(c=>clear(a,c)?distance(a,c):Infinity),prev=corners.map(()=>-1),seen=new Set(),best=Infinity,last=-1;
 while(true){
  let id=-1,val=best;
  for(let i=0;i<ds.length;i++)if(ds[i]<val&&!seen.has(i)){val=ds[i];id=i}
  if(id<0)break;seen.add(id);
  let next=val+distance(corners[id],b);
  if(next<best&&clear(corners[id],b)){last=id;best=next}
  for(let j=0;j<ds.length;j++)if(val+edges[id][j]<ds[j]){ds[j]=val+edges[id][j];prev[j]=id}
 }
 if(last===-1)return [a];
 let res=[b];while(last>=0){res.unshift(corners[last]);last=prev[last]}res.unshift(a);return res
}
function plan(){
 if(station.ext)return station.ext.plan();
 if(china())return cnPlan();
 let pos=[cam.x,cam.z],goal=exitPos[dest[1]],pts=[pos];
 if(cam.z<6.55)pts.push([0,6.6]);
 if(cam.z<9.45&&Math.abs(cam.x)<5.9)pts.push([clamp(Math.round(pts.at(-1)[0]/1.55),-3,3)*1.55,9.5]);
 if(cam.z<11&&Math.abs(goal[0])>1)pts.push([0,11]);
 if(cam.z<15&&Math.abs(goal[0])>1)pts.push([Math.sign(goal[0])*7.65,15.7]);
 pts.push(goal);
 route=[pos];for(let p of pts.slice(1)){
 if(distance(route.at(-1),p)<.03)continue;
 let section=path(route.at(-1),p);if(section.length>1)route.push(...section.slice(1))
 }
 // Keep the starting strip continuous through the gates.
 for(let i=route.length-2;i>=1;i--)if(distance(route[i-1],route[i+1])>distance(route[i-1],route[i])+distance(route[i],route[i+1])-.00001)route.splice(i,1);
}
function bearing(){
 if(station.ext)return station.ext.bearing();
 let t=route[1]||exitPos[currentExit()];
 return Math.atan2(t[0]-cam.x,t[1]-cam.z)
}
function autoStep(dt){
 if(station.ext)return station.ext.step(dt);
 let delta=bearing()-cam.a;
 delta=Math.atan2(sin(delta),cos(delta));
 cam.a+=clamp(delta,-dt*3.6,dt*3.6);cam.p*=Math.max(0,1-dt*7);
 if(Math.abs(delta)>.33||route.length<2)return 0;
 let [x,z]=route[1],d=hyp(x-cam.x,z-cam.z),len=Math.min(dt*2.55,d);
 if(d>0){cam.x+=(x-cam.x)*len/d;cam.z+=(z-cam.z)*len/d}
 if(d<=len)route.shift();
 route[0]=[cam.x,cam.z];return len
}
