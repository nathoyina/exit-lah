// Schematic B1 halls derived from SBS Transit's Find Your Way diagrams, pp. 45–46.
// Axes follow the printed plans, not compass directions. Units are illustrative.
// The mapped walk in src/chinatown has replaced this schematic. Its emblems are still used.
const china=()=>station===stations[2]&&!station.ext;
const guidePDF='https://cdn.dementia.org.sg/uploads/2026/11/DSG-Find-Your-Way-Documentation-Nov-2026.pdf';
const symbols={
 A:['red lantern','#d93036'],C:['blue shopping bag','#0372c7'],D:['green rotary phone','#288245'],
 E:['bamboo basket','#b86016'],G:['bamboo basket','#b86016'],F:['yellow tiffin carrier','#e8b600']
};
const titleLine=l=>l==='NE4'?'North East Line':'Downtown Line';
const homeLine=c=>'ACDE'.includes(c)?'NE4':'DT19';
let originHall='NE4',hall='NE4',leg='A',second=false,chinaBounds,cp={};
const east=()=>hall==='NE4',currentExit=()=>china()?leg:dest[1];
function emblem(g,c,x,y,r){
 const t=symbols[c][1],black='#352733';
 g.save();g.translate(x,y);g.scale(r/100,r/100);
 dot(g,t,0,0,100);dot(g,'#fffef8',0,0,91);
 g.lineCap='round';g.lineWidth=6;
 function line(color,...a){g.strokeStyle=color;g.beginPath();for(let i=0;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.stroke()}
 function pill(x,y,w,h,r,k){g.fillStyle=k;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 if(c==='A'){
  pill(-22,-61,44,108,6,'#ad2823');pill(-63,-51,126,88,42,'#e53227');
  for(let i of [-1,1]){g.lineWidth=3;for(let j of [15,40]){g.strokeStyle='#ffbb4a';g.beginPath();g.moveTo(i*8,-50);g.bezierCurveTo(i*j*1.5,-34,i*j*1.5,24,i*8,36);g.stroke()}}
  pill(-23,36,46,7,2,'#ffc149');pill(-23,-56,46,7,2,'#ffbe41');pill(-6,43,12,25,3,'#cf251d')
 }else if(c==='C'){
  line('#154a7f',-28,-20,-22,-52,-10,-64,10,-64,22,-52,28,-20);
  pill(-55,-31,110,89,9,'#228bce');g.lineWidth=4;
  for(let j=-40;j<=40;j+=20)line('#96d3f8',j,-30,j,56);
  for(let j=-23;j<=53;j+=17)line('#92dafa',-53,j,53,j)
 }else if(c==='D'){
  shape(g,t,-55,47,-37,-22,37,-22,55,47);pill(-59,-48,118,20,10,t);
  for(let i of [-1,1])pill(49*i-15,-44,30,32,10,t);
  dot(g,'#f5f3ce',0,12,29);dot(g,t,0,12,13);for(let i=0;i<9;i++)dot(g,'#325a3d',sin(i*.7)*21,12+cos(i*.7)*21,4)
 }else{
  line(black,-50,32,-50,-41,-35,-57,35,-57,50,-41,50,32);
  pill(-46,-25,92,86,17,c==='F'?'#ffd61c':'#d99536');
  if(c==='F'){for(let i of [1,30])line('#907235',-45,i,45,i);pill(-25,-66,50,14,6,'#aa6e3c')}
  else{pill(-48,-16,96,13,6,'#982e11');g.lineWidth=3;for(let i=6;i<53;i+=10)line('#ac6e31',-40,i,40,i)}
 }
 g.restore()
}
function cueArt(c){
 return paint(384,384,g=>emblem(g,c,192,192,190))
}
function tileArt(){
 cp.grid=paint(384,384,g=>{
  rect(g,'#8a8e8d',0,0,384,384);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   rect(g,grad(g,0,j*96,0,j*96+93,'#20232a','#353944','#4a4d50'),i*96,j*96,93,93);
   rect(g,'#686969',i*96,j*96,5,93)
  }
 });
 cp.wall=paint(640,512,g=>{
  rect(g,grad(g,0,0,0,512,'#96948c','#fffcf4',east()?'#dddcd6':'#ded09d','#b1a899'),0,0,640,512);
  for(let i=0;i<512;i+=110)rect(g,'#777267',0,i,640,2);
  for(let i=0;i<640;i+=160)rect(g,'#8c867e',i,0,2,512);
  rect(g,'#56565a',0,453,640,59);rect(g,'#212630',0,497,640,15)
 });
 cp.badges={};for(let c of Object.keys(symbols))cp.badges[c]=cueArt(c);
 cp.location=paint(960,220,(g,w,h)=>{
  rect(g,east()?'#782989':'#154b9a',0,0,w,h);label(g,hall,132,117,96);label(g,'Chinatown',595,117,120,'white','center',642)
 });
}
function panel(str,color='#163447'){
 return paint(1024,180,(g,w,h)=>{rect(g,color,0,0,w,h);label(g,str,512,94,92,'white','center',945)})
}
// Rotate standard station components to align with each concourse.
function component(x,z,angle,fn,offZ=0){
 let i=faces.length,j=solids.length,co=Math.round(cos(angle)),si=Math.round(sin(angle));
 fn();
 let sub=(a,b)=>[x+co*a+si*(b-offZ),z-si*a+co*(b-offZ)];
 for(;i<faces.length;i++)for(let p of faces[i].p)[p[0],p[2]]=sub(p[0],p[2]);
 for(;j<solids.length;j++){
  let [a,b,c,d]=solids[j],[l,m]=sub(a,b),[n,o]=sub(c,d);
  solids[j]=[Math.min(l,n),Math.min(m,o),Math.max(l,n),Math.max(m,o)]
 }
}
function gateRow(x,z,a,n=3){
 component(x,z,a,()=>{for(let j=0;j<=n;j++)fareMachine((j-n/2)*1.32)},8)
}
function board(x,z,a,t,w=4.9,y=2.38){
 component(x,z,a,()=>hang(0,0,w,w*.15,y,t))
}
function office(x,z,a,name){
 component(x,z,a,()=>{
 box(0,0,0,4,1,1.65,'#adb4ba','#7c8191');
 box(0,1,0,4,1.26,1.65,cp.window,cp.window);
 for(let i=-1.85;i<2;i+=.94)box(i,1,-.86,.05,1.3,.05,'#e3e5e4');
 box(0,1,-.9,4,.07,.36,'#646c76');
 box(0,2.26,0,4.25,.68,1.87,panel(name),'#203442');
 obstacle(0,0,4.25,2)
 })
}
function rail(x,z,w,d){
 box(x,.08,z,w,1,d,cp.glass,cp.glass);box(x,1.08,z,w+.03,.08,d+.03,'#364651','#415566',art.silver);obstacle(x,z,w,d)
}
function platformBay(x,z,w,d){
 box(x,0,z,w,.1,d,'#31333c','#384149','#586166');
 for(let s of [-1,1]){
 box(x,.08,z+s*d/2,w,.95,.1,cp.glass,cp.glass);
 box(x,1.03,z+s*d/2,w,.09,.17,'#242c38','#181e26','#31363b')
 }
 for(let i=-w/2+.15;i<w/2;i+=.27)flat(x+i,z-d*.46,x+i+.06,z+d*.46,.108,'#adb3b7');
 obstacle(x,z,w,d)
}
function liftDoor(x,z,a,label){
 component(x,z,a,()=>{
 box(0,0,0,2.4,2.9,.56,'#546272');
 for(let i of [-1,1])box(i*.464,0,-.3,.91,2.25,.08,art.silver);
 box(0,2.34,-.3,2,.43,.1,panel('Lift   •   '+label));
 obstacle(0,0,2.4,.7)
 })
}
function portal(c,x,z,a,w=5){
 component(x,z,a,()=>{
 wall(-w/2,0,w/2,0,0,3.85,c==='G'?cp.wall:art.land);
 for(let i of [-1,1]){box(i*(w*.5-.43),0,-.14,.95,3.76,.37,cp.wall);
 wall(i*(w*.5-.43)-.42,-.345,i*(w*.5-.43)+.42,-.345,1.15,1.99,cp.badges[c])}
 hang(0,-.24,w,.76,2.37,direction(c,station.exits[c]));
 if(c!=='G'){
 for(let i=0;i<7;i++){box(0,0,-1.46+i*.216,w-1.92,.115*(i+1),.219,'#6e6b68','#706556','#e7d6b7')}
 }
 });
 exitPos[c]=toWorld(hall,x-1.65*sin(a),z-1.65*cos(a))
}
function sticker(x,z,a,c){
 component(x,z,a,()=>{
 let t=paint(256,512,g=>{
  let col=symbols[c][1];
  shape(g,col,128,0,254,147,206,147,206,409,50,409,50,147,2,147);
  label(g,'EXIT',128,165,39,c==='F'?'#101010':'white');label(g,c,128,244,117,c==='F'?'#101010':'white');
  emblem(g,c,128,397,111)
 });
 flat(-.59,-1.37,.59,1.37,.006,t)
 })
}
const cnSteps={
 A:'Look for the red lantern and Pagoda Street near the ticket office end of the hall.',
 C:'Follow the blue shopping bag towards People’s Park Complex. A lift serves the street.',
 D:'Follow the green rotary phone into the passage for People’s Park Centre.',
 E:'Use the orange floor marking with the bamboo basket. Follow E for street access to Chinatown Point.',
 F:'Follow the yellow tiffin carrier past Passenger Service towards Hong Lim Complex. A lift serves the street.',
 G:'Use the bamboo basket signs for the Chinatown Point basement link.'
};
// Keep the user's train separate from the current leg of the simulated walk.
let dtPlatform='';
try{
 const saved=JSON.parse(sessionStorage.getItem('cn-arrival')||'{}');
 if(['NE4','DT19'].includes(saved.line))originHall=saved.line;
 if(['C','D'].includes(saved.platform))dtPlatform=saved.platform;
}catch{}
function startingHall(c){
 if(originHall==='NE4'&&'FH'.includes(c))return 'DT19';
 if(originHall==='DT19'&&dtPlatform==='D'&&homeLine(c)==='NE4')return 'NE4';
 return originHall
}
function lineSummary(){
 return titleLine(originHall)+(originHall==='DT19'&&dtPlatform?' · Platform '+dtPlatform:'')+' · '+originHall
}
function updateArrival(){
 setLines([['NE4','North East','#80319e'],['DT19','Downtown','#084fc5']],originHall);
 $('#platform').hidden=originHall!=='DT19';
 $('#platformLabel').textContent=dtPlatform?'Platform '+dtPlatform:'Choose platform';
 try{sessionStorage.setItem('cn-arrival',JSON.stringify({line:originHall,platform:dtPlatform}))}catch{}
}
function selectLine(l,platform=dtPlatform){
 if(modal.open)modal.close();
 if(l===originHall&&dtPlatform===platform)return;
 dtPlatform=platform;
 start(station,dest,l);
}
function platformOptions(){
 openBox('Which train did you take?',
 '<p>Choose the previous stop on your Downtown Line train.</p>'+
 [['C','From Fort Canning','Platform C · Towards Bukit Panjang'],['D','From Telok Ayer','Platform D · Towards Sungei Bedok'],['','Unsure / already at B1','Use the Downtown Line concourse']].map(([key,name,hint])=>
 '<button data-track="'+key+'" class="opt '+(key===dtPlatform?'selected':'')+'"><span>'+name+'<small>'+hint+'</small></span>'+(key===dtPlatform?'Selected':'')+'</button>').join('')+
 '<p class="small">Platform D has a direct paid link to the North East Line concourse. From Platform C this guide uses the Downtown Line concourse and the public G–E link for North East Line exits.</p>'+sources());
 section.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>selectLine('DT19',b.dataset.track))
}
function arrivalIntro(c){
 if(originHall==='NE4'&&startingHall(c)==='DT19')
  return 'From the North East Line, follow the Downtown Line transfer signs inside the paid area. Follow signs for Exit '+c+' towards the Downtown Line concourse.';
 if(originHall==='DT19'&&startingHall(c)==='NE4')
  return 'From Platform D, take the direct paid link to the North East Line concourse. Stay inside the gates until you see signs for Exit '+c+'.';
 if(originHall==='NE4')return 'From Platform A or B, go up to the North East Line concourse at B1.';
 return (dtPlatform?'From Platform '+dtPlatform:'From your Downtown Line platform')+', follow exit signs up to the Downtown Line concourse at B1.'
}
let cnTexture={},cnLegStart=0;
const pathLength=p=>p.slice(1).reduce((s,a,i)=>s+distance(p[i],a),0);
function cnSetup(l){
 firstHall=hall=l;second=false;
 if(!faces.cn){
  buildChina();prepareNav();compileWalks();faces.cn=true;cnTexture={}
 }
 faces.length=entryIndex;
 let c=dest[1];leg=homeLine(c)===l?c:(l==='NE4'?'E':'G');
 let root=east()?'ne':'dt'+(originHall==='NE4'?'':dtPlatform);
 route=shortestWalk(root,c);
 let a=route[0],b=route[1];
 Object.assign(cam,{x:a[0],z:a[1],y:1.56,a:Math.atan2(b[0]-a[0],b[1]-a[1]),p:0});
 wasPaid=true;
 for(let id of hallCodes){
  let h=stationPlan[id];
  for(let [key,x,z,a,n,codes] of h.gates){
   let letter=codes.includes(c)?c:codes.at(-1);
   let towardLink=id==='DT19'&&key==='mall'&&l==='DT19'&&homeLine(c)!==l;
   let desc=towardLink?'Link to NE4':station.exits[letter];
   routeBoard(...toWorld(id,x,z),a,letter,desc,key==='north'?'↖':'↑',n===3?3.87:4.52);
  }
 }
 guideMaterial(leg);
 cnLegStart=pathLength(route)
}
function guideMaterial(c){
 leg=c;
 let badgeCanvas=$('#symbol'),g=badgeCanvas.getContext('2d');
 g.clearRect(0,0,120,120);emblem(g,leg,60,60,58);
 badgeCanvas.setAttribute('aria-label',symbols[leg][0]);
 if(!cnTexture[leg])cnTexture[leg]=paint(256,384,(g,w,h)=>{
  rect(g,'#ffffff',0,0,w,h);rect(g,symbols[leg][1],7,0,w-14,h);
  shape(g,leg==='F'?'#342c24':'#ffffff',42,205,128,122,214,205,214,265,128,188,42,265)
 });
 art.road=cnTexture[leg]
}
function needsRestart(){
 return china()&&!arrived&&route.length<2&&distance([cam.x,cam.z],exitPos[dest[1]])>=1.05
}
function cnPlan(){
 let here=[cam.x,cam.z];
 // Keep the exact remainder when resuming Auto-walk.
 if(route.length>1&&distance(here,route[0])<.001)return;
 route=planFromPosition();action()
}
function cnRefresh(){
 const c=dest[1],pos=[cam.x,cam.z],remain=pathLength(route),paid=isPaid(pos),link=inPassage();
 hall=cam.x<30.5?'NE4':'DT19';second=firstHall!==hall;
 let atTarget=homeLine(c)===hall;
 let marker=link?(homeLine(c)==='DT19'?'G':'E'):atTarget?c:(east()?'E':'G');
 if(leg!==marker)guideMaterial(marker);
 if(wasPaid&&!paid){beep(970);beep(1310,.11,.04,.1)}wasPaid=paid;
 if(!arrived&&distance(pos,exitPos[c])<1.05){
  arrived=true;walk=paused=false;action();beep(670);beep(895,.18,.06,.12);steps(true)
 }
 let progress=clamp(1-remain/cnLegStart,0,1);
 let msg=paid?'Look for the '+symbols[c][0]+' on the floor signs.':cnSteps[c];
 if(!atTarget)msg=(paid?'Tap out towards '+leg+'. ':'')+'Take the public link to '+(east()?'G':'E')+' for Exit '+c+'.';
 if(second&&atTarget)msg='Now at '+hall+'. Stay outside the gates and follow '+c+' signs.';
 if(link)msg='E–G link to '+homeLine(c)+'. This passage is a schematic preview.';
 if(paid&&!second&&startingHall(c)!==originHall)
  msg=originHall==='NE4'?'Transfer to the Downtown Line first. Practice starts at DT19.':'Take the paid link from Platform D. Practice starts at NE4.';
 if(needsRestart()){progress=0;msg='No mapped route from here. Restart the walk or ask station staff for help.'}
 if(arrived)msg='You reached the Exit '+c+' marker.';
 if($('#guide').textContent!==msg)$('#guide').textContent=msg;window.voice?.cue(msg)
 $('#progress').style.width=(arrived?100:progress*100)+'%';
 drawMap($('#mini'))
}
function cnReferences(){
 return '<p class="small"><b>Compare with station references</b><br><a target="_blank" rel="noopener" href="'+guidePDF+'#page=45">SBS Transit plans and photos, pp. 45–48</a><br><a target="_blank" rel="noopener" href="https://sbstransit.com.sg/findyourway">Find Your Way symbols</a> · <a target="_blank" rel="noopener" href="https://www.sbstransit.com.sg/service/traininformation?station=cnt&trainline=dtl">Station facilities</a></p>'
}
function cnStart(){
 openBox('Which line did you arrive on?', ['NE4','DT19'].map(l=>'<button class="opt '+(l===originHall?'selected':'')+'" data-line="'+l+'"><span>'+titleLine(l)+'<small>'+(l===originHall?'Selected arrival':'Switch line')+'</small></span><span class="codes">'+codes({codes:[l]})+'</span></button>').join('')+
 '<p class="small">You can change your arrival line above the destination. The 3D walk starts on the first mapped concourse.</p>'+cnReferences());
 section.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>selectLine(b.dataset.line))
}
function cnH(){
 openBox('Chinatown · Exit H','<div class="row">'+badge('H')+'<b>ICON Link @ Club Street</b></div><p class="arrivalInfo">Arriving on the '+lineSummary()+'</p><p>'+arrivalIntro('H')+' Follow signs for Exit H and ICON Link to the underground shops at Mercure ICON.</p><p><b>Directions only.</b> The published concourse diagrams omit H. Its exact junction and path still need on-site verification.</p><p><a target="_blank" rel="noopener" href="https://www.mercure-icon-singapore-city-centre.com/iconlink_clubstreet/">ICON Link information</a> · <a target="_blank" rel="noopener" href="'+stations[2].info+'">Exit directory</a></p><button id="next" class="primary">Browse Chinatown exits</button>');
 $('#next').onclick=()=>choose(stations[2])
}
function cnDetails(done){
 const c=dest[1],base=startingHall(c),cross=base!==homeLine(c);
 let instructions=arrivalIntro(c);
 let bridge=originHall==='NE4'?'Follow the bamboo basket towards E and tap out. Take the public link towards the Downtown Line and look for G.':'Follow the bamboo basket towards G and tap out. Follow signs for the North East Line public concourse near E.';
 openBox(done?'Exit '+c+' reached':'Chinatown · Exit '+c,
 '<div class="row">'+badge(c)+'<strong>'+dest[0]+'</strong></div>'+
 (done?'<p>'+dest[2]+'</p>':'<div class="arrivalInfo">Arriving on the '+lineSummary()+'<br>Practice starts at '+base+' · B1</div><ol><li>'+instructions+'</li>'+(cross?'<li>'+bridge+' Stay outside the gates.</li>':'<li>Follow signs for Exit '+c+' and tap out at the indicated gates.</li>')+'<li>'+cnSteps[c]+'</li><li>'+dest[2]+'</li></ol>')+
 '<button id="next" class="primary">'+(done?'Find another exit':needsRestart()?'Restart walk':paused?'Resume walk':'Start auto-walk')+'</button>'+
 '<p class="small">The walk covers the B1 concourse to the exit marker. The E–G passage is illustrative. The walk skips the platform approach, paid transfer passages and final ascent. Follow current station signs on site.</p>'+cnReferences()+sources());
 $('#next').onclick=()=>{if(done)choose(station);else{modal.close();$('#play').click()}}
}
function cnOverview(){
 openBox('Chinatown · B1','<canvas id="large" width="810" height="810"></canvas><p class="small">Blue marks your route. Yellow marks your exit. The link is compressed. Tap an exit below to change destination.</p><button class="primary" id="switch">Change arrival line</button>'+
 Object.keys(station.exits).map(c=>'<button class="opt" data-e="'+c+'"><span>'+station.exits[c]+'<small>'+homeLine(c)+' · '+(c==='H'?'Written directions only':symbols[c][0])+'</small></span>'+badge(c)+'</button>').join('')+cnReferences());
 drawMap($('#large'));$('#switch').onclick=cnStart;
 section.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>pick(station,station.places.find(p=>p[1]===b.dataset.e)))
}
function pick(s,p){
 if(s===stations[2]&&!s.ext&&p[1]==='H')return cnH();
 modal.close();start(s,p)
}
