const $=s=>document.querySelector(s);
const icons={
 train:'<rect x="4" y="3" width="16" height="15" rx="4"/><path d="M4 11h16M12 4v7M8 18l-3 3m11-3 3 3M8 15h.1M16 15h.1"/>',
 down:'<path d="m6 9 6 6 6-6"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4 2.5Q12 12 12 13.5M12 17h.01"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5"/>',
 full:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
 expand:'<path d="M3 10V3h7m11 11v7h-7M4 4l6 6m4 4 6 6"/>',
 reset:'<path d="M4 10a8.3 8.3 0 1 1 1.1 7M4 4v6h6"/>',target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
 mouse:'<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12M3 6h.5M3 12h.5M3 18h.5"/>',
 play:'<path fill="currentColor" d="M6 4v16l14-8z"/>',pause:'<path stroke-width="5" d="M7 5v14m10-14v14"/>',x:'<path d="M6 6l12 12M18 6 6 18"/>'
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const codes=s=>s.codes.map(c=>'<span class="code" style="background:'+codeColor(c)+';color:'+(c.startsWith('CC')?'#171919':'white')+'">'+c+'</span>').join('');
const sign=c=>'Exit <b>'+c+'</b>',badge=c=>'<span class="exit">'+sign(c)+'</span>';
let modal=$('#modal'),section=$('section'),sound=true,awake=false,audio,toastTimer,dirty=true,hires=true,stepsTaken=0,stickX=0,stickZ=0,drag=null,steer=null,keys={},paused=false,wasPaid=true;
function toast(s){
 $('#toast').textContent=s;$('#toast').style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').style.opacity=0,1950)
}
window.toast=toast;window.soundEnabled=()=>sound&&awake;
function beep(hz,d=.13,gain=.06,delay=0){
 if(!sound||!audio)return;
 const osc=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+delay;
 osc.frequency.value=hz;osc.connect(v);v.connect(audio.destination);v.gain.setValueAtTime(gain,t);v.gain.exponentialRampToValueAtTime(.0001,t+d);
 osc.start(t);osc.stop(t+d)
}
// Sound is on from the start, but browsers block it until the first click, tap or key.
const gestures=['pointerdown','pointerup','click','keydown'];
function wake(){
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
 audio||=new A();window.voice?.unlock();
 audio.resume().then(()=>{
  if(awake)return;
  awake=true;gestures.forEach(e=>removeEventListener(e,wake,true));
  window.voice?.reset();window.voice?.cue($('#guide').textContent)
 }).catch(()=>{})
}
gestures.forEach(e=>addEventListener(e,wake,true));
function setSound(on){
 if(on&&!audio)return toast('Audio unavailable');
 audio?.resume();sound=on;$('#sound').innerHTML=icon(on?'sound':'mute');$('#sound').title=on?'Turn sound off':'Turn sound on';$('#sound').setAttribute('aria-label',$('#sound').title);
 toast(on?'Sound on':'Sound off');
 if(on){window.voice?.unlock();window.voice?.reset();window.voice?.cue($('#guide').textContent)}else window.voice?.stop()
}
$('#sound').onclick=()=>{setSound(!sound);beep(620);beep(925,.13,.06,.11)};
if(!document.fullscreenEnabled)$('#fullscreen').style.display='none';
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Fullscreen unavailable')}};
function drawMap(canvas){
 if(station.ext)return station.ext.map(canvas);
 if(china())return chinaMap(canvas);
 let g=canvas.getContext('2d'),large=canvas.id==='large';g.save();g.scale(canvas.width/450,canvas.height/450);
 const X=x=>225+15*x,Z=z=>385-14*z;
 rect(g,'#e2e8ef',0,0,450,450);rect(g,'#bac8d5',36,25,378,403);rect(g,'#f8fafc',42,31,366,391);
 for(let s of solids){rect(g,'#bdcad7',X(s[0]),Z(s[3]),(s[2]-s[0])*15,(s[3]-s[1])*14)}
 for(let x=-5.425;x<5.6;x+=1.55)rect(g,'#7c90a5',X(x)-4,Z(8)-17,8,34);
 if(large){label(g,'Fare gates',224,Z(5.1),16,'#596d82');label(g,station.name+'  ·  Practice map',225,405,16,'#57677b')}
 g.lineJoin='round';g.lineCap='round';g.beginPath();route.forEach(([x,z])=>g.lineTo(X(x),Z(z)));g.strokeStyle='#4482ff';g.lineWidth=large?6:11;g.stroke();
 for(let [c,[x,z]] of Object.entries(exitPos)){
 let active=c===dest[1],a=X(x),b=Z(z),r=active?26:20;
 g.fillStyle=active?'#ffd225':'#334559';g.beginPath();g.roundRect(a-r,b-r,r*2,r*2,9);g.fill();
 label(g,c,a,b+2,active?36:28,active?'#121820':'white')
 }
 g.translate(X(cam.x),Z(cam.z));g.rotate(cam.a);dot(g,'#266fff30',0,0,37);
 g.beginPath();g.moveTo(0,-26);g.lineTo(17,16);g.lineTo(0,9);g.lineTo(-17,16);g.closePath();g.strokeStyle='white';g.lineWidth=10;g.stroke();g.fillStyle='#145df5';g.fill();g.restore()
}
function action(){
 $('#play').innerHTML=needsRestart()?icon('reset')+'Restart walk':arrived?icon('reset')+'Walk again':walk?icon('pause')+'Pause':icon('play')+(paused?'Resume':'Auto-walk');
 $('#skip').hidden=arrived||!station.ext
}
function pause(){
 if(walk){walk=false;paused=true;action();dirty=true}
}
function openBox(title,html){
 pause();keys={};stickX=stickZ=0;$('#heading').textContent=title;section.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0;$('#close').focus({preventScroll:true});
}
$('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
function norm(s){return s.toLowerCase().replace(/[’' .&-]/g,'')}
const directory=()=>window.finder.stations(),choose=s=>window.finder.search(s);
$('#station').onclick=directory;$('#choose').onclick=()=>choose(station);
// The arrival buttons are shared by every interchange that has a 3D walk.
function setLines(lines,current){
 ['#ne4','#dt19','#line3'].forEach((id,i)=>{
  let el=$(id);el.hidden=!lines[i];if(!lines[i])return;
  let [code,name,color]=lines[i];
  el.innerHTML='<b>'+code+'</b>'+name;el.style.setProperty('--line',color);el.style.setProperty('--on',code.startsWith('CC')?'#171919':'#fff');
  el.setAttribute('aria-label',name+' Line '+code);el.setAttribute('aria-pressed',String(code===current));
  el.onclick=()=>station.ext?station.ext.line(code):selectLine(code)
 })
}
$('#platform').onclick=()=>station.ext?station.ext.chooseTrain():platformOptions();
$('#map').onclick=()=>{
 if(station.ext)return station.ext.overview();
 if(china())return cnOverview();
 openBox('Practice map','<canvas id="large" width="810" height="810"></canvas><p class="small">The blue marker shows your position in the simulation. The yellow square is your exit. This layout is illustrative.</p>'+Object.keys(station.exits).map(c=>'<button class="opt" data-e="'+c+'">'+station.exits[c]+badge(c)+'</button>').join(''));
 drawMap($('#large'));section.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{modal.close();start(station,station.places.find(p=>p[1]===b.dataset.e))})
};
function sources(){
 return '<p class="small">Exit references for '+station.name+'<br><a href="https://www.lta.gov.sg/map/mrt/'+station.lta+'.html" target="_blank" rel="noopener">LTA exit directory</a> · <a href="'+station.info+'" target="_blank" rel="noopener">Land Transport Guru</a>'+(station.source?' · <a href="'+station.source+'" target="_blank" rel="noopener">'+station.ref+'</a> · <a href="'+station.link+'" target="_blank" rel="noopener">Gardens by the Bay</a>':'')+'</p>'
}
function help(){
 if(station.ext)return station.ext.help();
 openBox('How to use Exit Lah!', '<p>Choose the line you arrived on at Chinatown. For Downtown Line trains, you can also choose your platform using the previous stop. Your line stays selected when you change destination. Tap the destination name to find an exit. Tap <b>Steps</b> for directions you can read in the station.</p><p>In the simulation, use <b>Auto-walk</b> or move with the joystick, WASD or arrow keys. Drag the view to look around. The crosshair faces the selected path. Tap the map to explore exits. Auto-walk also reads the directions aloud. Tap the speaker to turn sound on or off.</p><p><b>Practice only</b></p><p>Chinatown’s B1 halls are generated from a schematic based on published diagrams and photos. The E–G passage shows how the exits connect. Its shape and length are illustrative. Distances, turns, signs and fixtures are approximate. The map does not track you. Check actual station signs and staff notices for changes.</p><p>'+station.note+'</p>'+(china()?cnReferences():'')+sources())
}
$('#help').onclick=help;$('#note').onclick=help;
function steps(done=false){
 if(station.ext)return station.ext.steps(done);
 if(china())return cnDetails(done);
 let c=dest[1],which=station===stations[2]?('AG'.includes(c)?(c==='A'?'North East Line':'Downtown Line'):''):'';
 openBox(done?'You reached Exit '+c:'Directions from '+station.name,'<div class="row">'+badge(c)+' <strong>'+dest[0]+'</strong></div>'+
 (done?'<p>You finished the practice walk.</p><p>'+dest[2]+'</p>':'<ol><li>From the platform, follow the signs for Exit '+c+' towards the '+(which?which+' ':'')+'concourse.</li><li>Tap out at the fare gates for Exit '+c+'. Look for <b>'+station.exits[c]+'</b>.</li><li>'+dest[2]+'</li></ol>')+
 '<button class="primary" id="next">'+(done?'Choose another destination':paused?'Resume walk':'Start auto-walk')+'</button>'+
 '<p class="small">'+station.note+'</p><p class="small">Use station signs on site. The practice layout is simplified and has no live tracking.</p>'+sources());
 $('#next').onclick=()=>{if(done)choose(station);else{modal.close();$('#play').click()}}
}
$('#steps').onclick=()=>steps(arrived);
function start(s,p,base=null){
 let rebuild=s!==station||!faces.length;
 station=s;dest=p;walk=paused=arrived=false;wasPaid=true;keys={};stepsTaken=0;
 Object.assign(cam,{x:0,y:1.56,z:0,a:0,p:0});
 $('#arrival').hidden=!china()&&!s.ext;$('#symbol').hidden=!china();
 $('#note').textContent=s.ext?s.ext.note:china()?'B1 practice · Schematic layout':'Practice mode · Illustrative layout';
 if(s.ext)s.ext.start(base);
 else if(china()){
  originHall=base||originHall;
  updateArrival();
  cnSetup(startingHall(p[1]));
 }
 else if(rebuild){build();prepareNav()}else entrySigns()
 if(!china()&&!s.ext)plan();$('#stname').textContent=s.name;$('#codes').innerHTML=codes(s);
 $('#place').textContent=p[0];$('#sign').innerHTML=sign(s.ext?s.ext.exit():p[1]);action();dirty=true;window.voice?.reset();refresh()
}
$('#reset').onclick=()=>{start(station,dest,originHall);toast('Back at the start')};
$('#center').onclick=()=>{if(arrived)return steps(true);if(needsRestart())return $('#reset').click();plan();cam.a=bearing();cam.p=0;dirty=true};
$('#play').onclick=()=>{window.voice?.unlock();if(arrived||needsRestart())start(station,dest,originHall);if(walk){pause();return}plan();
 // Starting a walk turns sound on. Resuming one keeps whatever was chosen.
 if(!sound&&!paused)setSound(true);
 walk=true;paused=false;action();beep(480)};
// Jump to where the next direction starts, and say it now instead of after the current one.
$('#skip').onclick=()=>{window.voice?.stop();station.ext.next();refresh();dirty=true};
function refresh(){
 if(station.ext)return station.ext.refresh();
 if(china())return cnRefresh();
 let d=distance([cam.x,cam.z],exitPos[dest[1]]),paid=cam.z<9.2;
 if(!paid&&wasPaid){beep(980);beep(1320,.12,.04,.1)}wasPaid=paid;
 if(d<1.7&&!arrived){
  arrived=true;walk=paused=false;action();beep(630);beep(795,.2,.06,.12);beep(945,.25,.06,.24);steps(true)
 }
 let msg=arrived?'You reached Exit '+dest[1]+'.':paid?'Follow the blue path through the fare gates.':d<5?'Continue to Exit '+dest[1]+' for '+station.exits[dest[1]]+'.':'Follow the signs for Exit '+dest[1]+' beyond the gates.';
 if($('#guide').textContent!==msg)$('#guide').textContent=msg;window.voice?.cue(msg)
 $('#progress').style.width=(arrived?100:clamp(100-100*d/distance([0,0],exitPos[dest[1]]),2,99))+'%';
 drawMap($('#mini'))
}
const pan=e=>({x:e.clientX,y:e.clientY,id:e.pointerId});
view.onpointerdown=e=>{if(arrived)return;pause();view.setPointerCapture(e.pointerId);drag=pan(e)};
view.onpointermove=e=>{if(drag?.id===e.pointerId){cam.a-=(e.clientX-drag.x)*3/view.clientWidth;cam.p=clamp(cam.p+(e.clientY-drag.y)/view.clientHeight,-.42,.42);drag=pan(e);dirty=true}};
view.onlostpointercapture=()=>drag=null;
const stick=$('#stick');
stick.onpointerdown=e=>{if(arrived)return;pause();stick.setPointerCapture(e.pointerId);steer=e.pointerId;stick.onpointermove(e)};
stick.onpointermove=e=>{
 if(steer!==e.pointerId)return;let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,k=Math.max(1,hyp(x,y)/31);
 stickX=x/k/31;stickZ=-y/k/31;stick.firstElementChild.style.transform='translate('+x/k+'px,'+y/k+'px)'
};
stick.onlostpointercapture=()=>{steer=null;stickX=stickZ=0;stick.firstElementChild.style.transform=''};
window.onkeydown=e=>{
 if(modal.open||e.ctrlKey||e.metaKey||e.altKey||arrived)return;
 let k=e.key.toLowerCase();if(['w','s','a','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();pause();keys[k]=1}
};
window.onkeyup=e=>delete keys[e.key.toLowerCase()];
window.onblur=()=>{keys={};stickX=stickZ=0;pause()};
window.onresize=()=>dirty=true;
new ResizeObserver(()=>{document.documentElement.style.setProperty('--panel',innerHeight-$('main').getBoundingClientRect().top+'px')}).observe($('main'));
let last=0,active=false;
function tick(now){
 let dt=Math.min(.08,(now-last)/1000);last=now;
 let moved=0;
 if(!modal.open&&!arrived){
 if(walk){moved=autoStep(dt);dirty=true}
 else{
 let y=stickZ+(keys.w||keys.arrowup||0)-(keys.s||keys.arrowdown||0),x=stickX+(keys.d||0)-(keys.a||0);
 let turn=(keys.arrowright||0)-(keys.arrowleft||0);
 if(turn){cam.a+=turn*dt*2.35;dirty=true}
 if(x||y){
 let v=dt*3/Math.max(1,hyp(x,y)),X=cam.x+(x*cos(cam.a)+y*sin(cam.a))*v,Z=cam.z+(y*cos(cam.a)-x*sin(cam.a))*v;
 if(allowed(X,cam.z)){moved+=Math.abs(X-cam.x);cam.x=X}
 if(allowed(cam.x,Z)){moved+=Math.abs(Z-cam.z);cam.z=Z}
 plan();dirty=true
 }
 }}
 let moving=walk||!!moved||!!drag||keys.arrowright||keys.arrowleft;
 if(window.view3d&&!modal.open&&!document.hidden)dirty=true;
 if(dirty||active&&!moving){
 stepsTaken+=moved;cam.y=1.56+(moved?.022*sin(stepsTaken*7):0);
 refresh();render(!!moving);dirty=false;active=moving
 }
 requestAnimationFrame(tick)
}
function boot(){start(station,dest);render(false);dirty=false;$('#loading').remove();requestAnimationFrame(tick)}
