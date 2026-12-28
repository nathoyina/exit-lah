let seed=123;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function rect(g,c,...args){g.fillStyle=c;g.fillRect(...args)}
function label(g,t,x,y,size,c='#fff',align='center',max=2000,weight=700){
 g.font=weight+' '+size+'px Arial, "Liberation Sans", sans-serif';g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(t,x,y,max)
}
function grad(g,x,y,X,Y,...cs){let a=g.createLinearGradient(x,y,X,Y);cs.forEach((c,i)=>a.addColorStop(i/(cs.length-1),c));return a}
function shape(g,c,...p){g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fillStyle=c;g.fill()}
function dot(g,c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*pi);g.fill()}
function halo(g,x,y,w,h,c){g.save();g.translate(x,y);g.scale(w,h);let a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,c);a.addColorStop(1,'transparent');rect(g,a,-1,-1,2,2);g.restore()}
function direction(letter,name,arr='↑'){
 return paint(1536,224,(g,w,h)=>{
 rect(g,'#121a22',0,0,w,h);rect(g,'#283038',0,0,w,5);
 const yellow='#ffcf17';g.save();g.translate(98,112);g.rotate(({'↑':0,'↗':.25,'↖':-.25,'→':.5,'←':-.5}[arr])*pi);shape(g,yellow,-12,67,12,67,12,-18,44,14,61,-3,0,-66,-61,-3,-44,14,-12,-18);g.restore();label(g,'Exit',315,117,118,yellow);
 rect(g,yellow,465,30,166,164);label(g,letter,548,121,145,'#13191e');
 rect(g,'#7a8184',685,32,3,160);
 label(g,name,735,118,82,'#ffffff','left',757);
 })
}
function landscape(wide=false){
 return paint(1536,768,(g,w,h)=>{
 rect(g,grad(g,0,0,0,h,'#52b9ed','#c3edff','#fffcdb','#7abc69'),0,0,w,h);
 halo(g,1110,255,400,300,'#fffce8');
 for(let j=0;j<25;j++){
  let x=rnd()*w,y=rnd()*240;
  for(let i=0;i<10;i++)dot(g,'#ffffff38',x+rnd()*140,y+rnd()*24,rnd()*45)
 }
 for(let j=0;j<48;j++){
  let x=rnd()*w,y=340+rnd()*180;
  rect(g,rnd()>.5?'#8abccf':'#a8d6dc',x,y,35+rnd()*80,360);
  for(let i=0;i<13;i++)rect(g,'#ffffff55',x,y+i*13,35,4)
 }
 for(let j=0;j<170;j++)dot(g,['#428e74','#70af6b','#a0d36c'][j%3],rnd()*w,585+rnd()*120,30+rnd()*90);
 if(station===stations[0]){
 for(let [x,y,s] of [[310,265,.84],[1204,282,.86],[820,163,1.26]]){
  g.save();g.translate(x,y);g.scale(s,s);
  shape(g,'#604375',-56,465,-17,178,-175,0,175,0,17,178,56,465);
  for(let j=-9;j<=9;j++){
   g.strokeStyle=j%2?'#e795ad':'#bf6092';g.lineWidth=6;g.beginPath();g.moveTo(j*6,445);g.bezierCurveTo(-j*3,190,j*1,100,j*22,0);g.stroke()
  }
  for(let j=0;j<80;j++)dot(g,['#55803c','#9abd43','#32845b','#bbda60'][j%4],rnd()*412-206,rnd()*30,10+rnd()*20);
  for(let j=0;j<110;j++)dot(g,['#155752','#4b9045','#8ba83d'][j%3],rnd()*64-32,210+rnd()*247,4+rnd()*17);
  g.restore();
 }
 }else{
 for(let i=0;i<7;i++){
 let x=i*230,y=320+rnd()*80;
 rect(g,['#f9af63','#fea18a','#6ab8b8','#fbe7ac'][i%4],x,y,229,300);
 shape(g,'#c84936',x-6,y,x+114,y-80,x+238,y);
 for(let j=0;j<3;j++) {rect(g,'#fff5da',x+j*70+14,y+20,58,110);rect(g,'#14526b',x+j*70+19,y+25,48,100)}
 }}
 for(let j=0;j<280;j++)dot(g,['#275e57','#479448','#87bf4a','#c5dc4c'][j%4],rnd()*w,710+rnd()*130,25+rnd()*85);
 if(!wide){rect(g,'#05335440',0,0,w,h);label(g,station.name,65,165,155,'white','left',1320);label(g,'S I N G A P O R E',70,295,50,'white','left')}
 })
}
function person(shirt,pants,hair,skin,bag,front){
 return paint(256,576,(g,w,h)=>{
 let shade='#14234144';
 for(let i of [-1,1]){
 g.save();g.translate(128,0);g.scale(i,1);
 rect(g,'#263042',15,530,54,33);rect(g,'#fafafa',13,555,61,10);
 shape(g,pants,0,276,66,275,53,535,16,535,5,381);
 shape(g,shade,0,280,23,380,24,535,12,535,4,392);
 shape(g,skin,60,175,92,179,96,294,77,336,66,318,72,274);
 g.restore()
 }
 rect(g,skin,103,83,48,60);dot(g,hair,126,62,55);dot(g,skin,126,71,47);
 shape(g,hair,72,66,80,29,102,9,160,13,179,38,179,77,163,48,124,38,88,59,85,82);
 if(!front){dot(g,hair,126,62,52);rect(g,hair,86,54,80,48)}else{dot(g,'#34272c',108,72,4);dot(g,'#34272c',143,72,4)}
 shape(g,shirt,99,121,152,121,210,144,227,216,191,226,191,299,61,299,61,226,27,216,43,144);
 shape(g,shade,45,145,62,181,82,267,191,290,191,304,59,304,58,216,27,216);
 if(bag){
 rect(g,'#293240',80,131,14,110);rect(g,'#293240',160,131,14,110);
 if(!front){g.fillStyle='#243143';g.beginPath();g.roundRect(71,145,111,130,24);g.fill();rect(g,'#3d4958',76,206,101,55);rect(g,'#d88e41',114,175,24,20)}
 }
 })
}
function initArt(){
 art.land=landscape(true);art.poster=landscape(false);
 art.silver=paint(256,256,(g,w,h)=>rect(g,grad(g,0,0,w,0,'#627182','#a8b4bd','#f4f6fa','#c8d0d6','#9aa7b3','#627080'),0,0,w,h));
 art.ceiling=paint(512,512,(g,w,h)=>{
 rect(g,'#443f3d',0,0,w,h);
 for(let i=0;i<16;i++){
 let x=i*32;rect(g,grad(g,x,0,x+26,0,'#9f7958','#d2a679','#dcb58e','#be9268'),x,0,26,512);
 rect(g,'#ffefca55',x,0,2,512);
 for(let j=0;j<20;j++)rect(g,'#512b1217',x+rnd()*26,512*rnd(),rnd()*2,120)
 }
 rect(g,'#443731',0,0,512,3)
 });
 art.tiles=paint(512,512,(g,w,h)=>{
 rect(g,grad(g,0,0,0,h,'#91958f','#eeeae1','#fcf8ef','#aaaeb0'),0,0,w,h);
 for(let i=0;i<6;i++)rect(g,'#878789',0,i*85,512,1.5);rect(g,'#898b8e',0,0,2,512);rect(g,'#57595e',0,489,512,23);
 });
 art.name=paint(800,260,(g,w,h)=>{
 rect(g,station.color,0,0,w,h);label(g,station.name,400,161,119,'#ffffff','center',710);
 let n=station.codes.length,cw=n>2?148:165,gap=n>2?14:15,x0=(w-n*cw-(n-1)*gap)/2;
 station.codes.forEach((c,i)=>{let x=x0+i*(cw+gap);rect(g,codeColor(c),x,20,cw,69);label(g,c,x+cw/2,58,n>2?48:54,c.startsWith("CC")?'#16191a':'#fff')})
 });
 art.reader=paint(160,160,(g,w,h)=>{
 rect(g,'#142134',0,0,w,h);dot(g,'#44ddbc',80,80,66);dot(g,'#177597',80,80,60);rect(g,'#f7ffff',40,51,82,55);rect(g,'#1181a1',40,60,83,10)
 });
 art.go=paint(128,180,(g,w,h)=>{rect(g,'#16262d',0,0,w,h);dot(g,'#007762',64,90,53);label(g,'↑',64,85,100,'#43ffb1')});
 art.plant=paint(512,512,(g,w,h)=>{
 for(let j=0;j<75;j++){
 let x=rnd()*490+10,y=55+rnd()*375;
 let c=['#185e48','#438e4d','#6bb84a','#0c533b','#83b745'][j%5];
 shape(g,c,220+rnd()*80,512,x+(256-x)*.16-30,y+100,x,y,x+(256-x)*.16+24,y+95)
 }
 });
 art.road=paint(256,384,(g,w,h)=>{
 rect(g,'#cdefff',0,0,w,h);rect(g,grad(g,0,0,w,0,'#478aff','#1263fa','#1263fa','#478aff'),6,0,244,h);
 shape(g,'#ffffff',42,205,128,122,214,205,214,265,128,188,42,265)
 });
 art.shadow=paint(128,128,g=>{dot(g,'#898c90',64,64,62)});
 people=['#ef9841','#52a4cd','#e96656','#fff4df','#344c87','#80ae90','#eee9dd','#cd6a92'].map((s,i)=>person(s,i%2?'#344255':'#455675',i%3?'#2b2330':'#593d33',i%3?'#efb68e':'#c9835f',i%3!==1,i%2));
}
function codeColor(c){return {CC:'#ffb720',DT:'#0052bf',NE:'#8b339f',EW:'#038153',NS:'#d42e12',TE:'#9d5b25'}[c.slice(0,2)]}
