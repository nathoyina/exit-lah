// Same quads, materials, orientation and field of view as the software renderer.
// Keep the station mesh resident. Only people and route geometry change per frame.
let gpuDraw, gpuUnavailable=false;
function drawAccelerated(count){
 if(gpuUnavailable||typeof WebGL2RenderingContext==='undefined')return false;
 try{
  if(!gpuDraw)gpuDraw=makeRenderer();
  gpuDraw(count);return true
 }catch(e){
  console.warn('Using software 3D',e);gpuUnavailable=true;gpuDraw=null;return false
 }
}
function makeRenderer(){
 const surface=document.createElement('canvas');
 const gl=surface.getContext('webgl2',{alpha:false,antialias:true});
 if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<4096)throw Error('WebGL unavailable');
 const program=gl.createProgram();
 function attach(type,source){
  const shader=gl.createShader(type);
  gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 xyz;
 layout(location=1) in vec2 uv;
 layout(location=2) in vec3 color;
 uniform vec3 eye,projection;
 uniform vec2 heading;
 out vec2 texCoord;
 out vec3 tint;
 out float fogDepth;
 void main(){
  vec3 v=xyz-eye;
  float depth=dot(v.xz,heading);
  float side=dot(v.xz,vec2(heading.y,-heading.x));
  gl_Position=vec4(side*projection.x,v.y*projection.y+projection.z*depth,
                   1.00075*depth-.120045,depth);
  texCoord=uv;tint=color;fogDepth=depth;
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform sampler2D surface;
 in vec2 texCoord;
 in vec3 tint;
 in float fogDepth;
 out vec4 fragment;
 void main(){
  vec4 sampleColor=texture(surface,texCoord);
  if(sampleColor.a<0.5) discard;
  vec3 rgb=sampleColor.rgb*tint;
  fragment=vec4(mix(rgb,vec3(.83,.87,.90),.19*smoothstep(9.,52.,fogDepth)),1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 gl.clearColor(.85,.94,1,1);
 const loc=name=>gl.getUniformLocation(program,name);
 const eye=loc('eye'),heading=loc('heading'),projection=loc('projection');
 const cache=new Map(),solid=gl.createBuffer(),motion=gl.createBuffer();
 let lastFace,groups;
 function texture(m){
  if(cache.has(m))return cache.get(m);
  let t=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,t);
  let {w,h,d}=m?m[0]:{w:1,h:1,d:new Uint32Array([0xffffffff])};
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.buffer,d.byteOffset,d.byteLength));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  cache.set(m,t);return t
 }
 function batch(start,end,buffer,usage){
  let buckets=new Map(),list=[];
  for(let i=start;i<end;i++){
   let face=faces[i],key=typeof face.m==='number'?null:face.m;
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push(face)
  }
  let data=new Float32Array((end-start)*48),cursor=0;
  for(let [mat,items] of buckets){
   list.push([texture(mat),cursor/8,items.length*6]);
   for(let {m,p,rep,rows} of items){
    let color=mat?0xffffff:m;
    for(let i of [0,1,2,0,2,3]){
     for(let v of p[i])data[cursor++]=v;
     data[cursor++]=i===1||i===2?rep:0;data[cursor++]=i>1?rows:0;
     for(let shift of [0,8,16])data[cursor++]=((color>>>shift)&255)/255
    }
   }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,usage);
  return list
 }
 function draw(buffer,batches){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(let [index,size,offset] of [[0,3,0],[1,2,12],[2,3,20]]){
   gl.enableVertexAttribArray(index);
   gl.vertexAttribPointer(index,size,gl.FLOAT,false,32,offset)
  }
  for(let [t,start,count] of batches){
   gl.bindTexture(gl.TEXTURE_2D,t);gl.drawArrays(gl.TRIANGLES,start,count)
  }
 }
 return function(count){
  if(gl.isContextLost())throw Error('Context lost');
  if(surface.width!==W||surface.height!==H){
   surface.width=W;surface.height=H;gl.viewport(0,0,W,H)
  }
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3f(eye,cam.x,cam.y,cam.z);gl.uniform2f(heading,sn,cs);
  gl.uniform3f(projection,2*f/W,2*f/H,1-2*cy/H);
  const changed=lastFace!==faces[count-1];
  if(changed){
   const keep=new Set(faces.map(o=>o.m));keep.add(null);
   for(let [k,t] of cache)if(!keep.has(k)){gl.deleteTexture(t);cache.delete(k)}
   groups=batch(0,count,solid,gl.STATIC_DRAW);lastFace=faces[count-1]
  }
  draw(solid,groups);draw(motion,batch(count,faces.length,motion,gl.STREAM_DRAW));
  if(changed&&gl.getError()!==gl.NO_ERROR)throw Error('Mesh upload failed');
  screen2.drawImage(surface,0,0)
 }
}
