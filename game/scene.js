// DECKLINE v5 pastel + thick outline — real Three.js scene under the WHISTLESTRIP-grammar 2D overlay.
(function(){
const F=new URLSearchParams(location.search).get('f')||'1';
const canvas=document.getElementById('gl');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setSize(1280,800);renderer.setPixelRatio(1);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
const scene=new THREE.Scene();
const night=(F==='2');
scene.background=new THREE.Color(night?0x1f2c44:0xdfe8d2);
scene.fog=new THREE.Fog(night?0x1f2c44:0xe6e4c4,60,190);
const camera=new THREE.PerspectiveCamera(46,1280/800,0.1,400);
scene.add(new THREE.HemisphereLight(night?0xbcd1c7:0xfbf0d2,night?0x33473c:0xa9b46a,night?0.85:1.2));
const sun=new THREE.DirectionalLight(night?0xbfd4ff:0xfff2d0,night?0.9:1.6);
sun.position.set(-30,42,25);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-55;sun.shadow.camera.right=55;
sun.shadow.camera.top=55;sun.shadow.camera.bottom=-55;scene.add(sun);
let seed=13;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
const M=(c,r=0.9)=>new THREE.MeshStandardMaterial({color:c,roughness:r,flatShading:true});
function box(w,h,d,c,x=0,y=0,z=0,ry=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M(c));m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;return m}
function cyl(rt,rb,h,c,x=0,y=0,z=0,seg=14){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),M(c));m.position.set(x,y,z);m.castShadow=true;return m}
function sph(r,c,x=0,y=0,z=0,sx=1,sy=1,sz=1){const m=new THREE.Mesh(new THREE.SphereGeometry(r,18,14),M(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=true;return m}
function cone(r,h,c,x=0,y=0,z=0,seg=10){const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg),M(c));m.position.set(x,y,z);m.castShadow=true;return m}
function textTex(draw,w=512,h=256){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// ---- ground: faceted meadow with field patches + hills ----
const gGeo=new THREE.PlaneGeometry(340,300,72,56);
{const p=gGeo.attributes.position;const cols=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);
  const d=Math.hypot(x,y+20);
  let z=Math.max(0,(d-55))*0.10+Math.sin(x*0.05)*Math.cos(y*0.045)*1.6;
  if(Math.abs(x-6)<9&&y<40)z*=0.08; // track corridor flat
  p.setZ(i,z);
  const patch=Math.sin(x*0.11+2)*Math.cos(y*0.09)>0.25;
  const c=new THREE.Color(night?(patch?0x46684f:0x527a58):(patch?0x90b64e:0xbbbd74));
  cols.push(c.r,c.g,c.b);}
 gGeo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));gGeo.computeVertexNormals();}
const ground=new THREE.Mesh(gGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true}));
ground.rotation.x=-Math.PI/2;ground.position.set(0,0,-40);ground.receiveShadow=true;scene.add(ground);
// distant hills
[[-85,-120,55,20],[40,-135,75,26],[110,-105,50,17],[-30,-150,90,30]].forEach(h=>{
 const m=cone(h[2],h[3],night?0x33473c:0xa9c46a,h[0],h[3]/2-2,h[1],7);m.receiveShadow=true;scene.add(m);});

// ---- track curving away to the right ----
const trackPts=[];for(let i=0;i<=40;i++){const t=i/40;trackPts.push(new THREE.Vector3(2+Math.pow(t,1.7)*46,0,26-t*150));}
const curve=new THREE.CatmullRomCurve3(trackPts);
{const bed=new THREE.Mesh(new THREE.TubeGeometry(curve,60,2.6,6),M(0x8a8474));
 bed.scale.y=0.16;bed.position.y=0.18;bed.receiveShadow=true;scene.add(bed);
 for(let i=0;i<70;i++){const t=i/70,p=curve.getPoint(t),tan=curve.getTangent(t);
  const s=box(4.6,0.22,1.1,0x8a6a4a,p.x,0.42,p.z,Math.atan2(tan.x,tan.z));scene.add(s);}
 [-1.35,1.35].forEach(off=>{const pts=trackPts.map(p=>new THREE.Vector3(p.x+off,0.62,p.z));
  const rail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),60,0.13,6),
   new THREE.MeshStandardMaterial({color:0xe6e2d2,roughness:0.35,metalness:0.7}));
  scene.add(rail);});}

// ---- trees (instanced pines), houses, fences, flowers ----
{const N=380;
 const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16,0.26,1.6,6),M(0x8a6a4a),N);
 const pine=new THREE.InstancedMesh(new THREE.ConeGeometry(1.55,4.8,8),new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),N);
 const pine2=new THREE.InstancedMesh(new THREE.ConeGeometry(1.05,3.3,8),new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),N);
 const blob=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.7,0),new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),N);
 const poplar=new THREE.InstancedMesh(new THREE.ConeGeometry(0.85,6.4,7),new THREE.MeshStandardMaterial({roughness:.95,flatShading:true}),N);
 const d=new THREE.Object3D();const col=new THREE.Color();
 const greens=night?[0x46684f,0x527a58,0x648c60,0x5d8759]:[0x5d8759,0x6f9a68,0x7fae72,0x90b64e,0xa9c46a,0x6a9a7d];
 let placed=0,guard=0;const deckPt=curve.getPoint(0.30);
 const counts={pine:0,blob:0,poplar:0};
 while(placed<N&&guard++<6000){const x=-95+rnd()*200,z=34-rnd()*175;
  const tp=curve.getPoint(Math.min(1,Math.max(0,(26-z)/150)));
  if(Math.abs(x-tp.x)<8)continue; if(z>2&&x>-26&&x<20)continue;
  if(F==='4'&&Math.hypot(x-deckPt.x,z-deckPt.z)<19)continue; // keep grade scene clear
  const sc=0.7+rnd()*1.35,y=Math.max(0,(Math.hypot(x,z+20)-55))*0.10;
  const kind=rnd();const c=greens[Math.floor(rnd()*greens.length)];
  d.rotation.set(0,rnd()*6,0);
  d.position.set(x,y+0.8*sc,z);d.scale.set(sc,sc*(0.9+rnd()*0.5),sc);d.updateMatrix();trunk.setMatrixAt(placed,d.matrix);
  if(kind<0.52){const i=counts.pine++;
   d.position.y=y+3.2*sc;d.scale.set(sc*(0.85+rnd()*0.4),sc,d.scale.z);d.updateMatrix();pine.setMatrixAt(i,d.matrix);pine.setColorAt(i,col.setHex(c));
   d.position.y=y+4.9*sc;d.updateMatrix();pine2.setMatrixAt(i,d.matrix);pine2.setColorAt(i,col.setHex(c).offsetHSL(0,0,0.05));
  }else if(kind<0.82){const i=counts.blob++;
   d.position.y=y+3.4*sc;d.scale.set(sc*(0.9+rnd()*0.6),sc*(0.85+rnd()*0.5),sc*(0.9+rnd()*0.6));d.updateMatrix();blob.setMatrixAt(i,d.matrix);blob.setColorAt(i,col.setHex(c));
  }else{const i=counts.poplar++;
   d.position.y=y+4.4*sc;d.scale.set(sc,sc*(0.9+rnd()*0.6),sc);d.updateMatrix();poplar.setMatrixAt(i,d.matrix);poplar.setColorAt(i,col.setHex(c).offsetHSL(0.02,0,0.03));}
  placed++;}
 trunk.count=placed;pine.count=pine2.count=counts.pine;blob.count=counts.blob;poplar.count=counts.poplar;
 [trunk,pine,pine2,blob,poplar].forEach(m=>{m.castShadow=true;scene.add(m);});}
function house(x,z,s,ry){const g=new THREE.Group();
 g.add(box(4.4,3,3.6,0xfbf0d2,0,1.5,0));
 const roof=cone(3.6,2.1,0xc46a5a,0,4.05,0,4);roof.rotation.y=Math.PI/4;roof.scale.z=0.82;g.add(roof);
 g.add(box(0.9,1.7,0.15,0x96684a,0.7,0.85,1.85));g.add(box(0.85,0.85,0.12,0xbcd1c7,-1.2,1.9,1.85));
 g.add(box(0.85,0.85,0.12,0xf5e3ae,1.5,1.9,1.85));
 g.position.set(x,0,z);g.scale.setScalar(s);g.rotation.y=ry;scene.add(g);}
house(-13,-34,1.15,0.25);house(30,-58,1.3,-0.4);house(-38,-70,1.5,0.5);house(58,-34,1.1,-0.7);house(-58,-28,1.2,0.9);
{ // white fences both sides of track
 const post=new THREE.InstancedMesh(new THREE.BoxGeometry(0.22,1.5,0.22),M(0xffffff),90);
 const d=new THREE.Object3D();let n=0;
 for(let i=0;i<45;i++){const t=0.03+i/45*0.75,p=curve.getPoint(t);
  [-6.5,6.5].forEach(off=>{d.position.set(p.x+off,0.75,p.z);d.rotation.set(0,0,0);d.scale.setScalar(1);
   d.updateMatrix();post.setMatrixAt(n++,d.matrix);});}
 post.count=n;scene.add(post);
 const fc=[0xe07a63,0xeaa15c,0xb49ac9,0xffffff,0xf2dd8e];
 const fl=new THREE.InstancedMesh(new THREE.SphereGeometry(0.17,7,6),new THREE.MeshStandardMaterial({roughness:0.8}),700);
 const col=new THREE.Color();
 for(let i=0;i<700;i++){const x=-70+rnd()*150,z=30-rnd()*140;
  d.position.set(x,0.32,z);d.scale.setScalar(0.7+rnd());d.rotation.set(0,0,0);d.updateMatrix();
  fl.setMatrixAt(i,d.matrix);fl.setColorAt(i,col.setHex(fc[i%5]));}
 scene.add(fl);}

// ---- train with numbered deck cars ----
const train=new THREE.Group();scene.add(train);
function deckTexture(n){return textTex((g,w,h)=>{g.fillStyle='#e8d9b0';g.fillRect(0,0,w,h);
 for(let i=0;i<8;i++){g.fillStyle=i%2?'rgba(160,120,60,.16)':'rgba(255,250,230,.20)';g.fillRect(0,i*h/8,w,h/8);
  g.strokeStyle='rgba(90,60,25,.55)';g.lineWidth=3;g.beginPath();g.moveTo(0,i*h/8);g.lineTo(w,i*h/8);g.stroke();}
 for(let i=0;i<260;i++){g.fillStyle=`rgba(90,60,25,${0.05+Math.random()*0.13})`;
  g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*22,2);}
 g.fillStyle='#5a4632';[[26,26],[w-26,26],[26,h-52],[w-26,h-52],[26,h/2],[w-26,h/2]].forEach(q=>{g.beginPath();g.arc(q[0],q[1],9,0,7);g.fill();});
 g.strokeStyle='#12263f';g.lineWidth=14;g.strokeRect(7,7,w-14,h-14);
 g.fillStyle='#d63a2f';g.beginPath();g.ellipse(w/2,h/2,105,86,0,0,7);g.fill();g.stroke();
 g.fillStyle='#fff';g.font='900 128px "Noto Sans",sans-serif';g.textAlign='center';g.fillText(n,w/2,h/2+46);
 for(let i=0;i<10;i++){g.fillStyle=i%2?'#d63a2f':'#fff';g.fillRect(i*w/10,h-34,w/10,34);}},384,384);}
function deckCar(n){const g=new THREE.Group();
 g.add(box(5.4,1.5,9.5,0xa87652,0,1.65,0));
 const top=new THREE.Mesh(new THREE.BoxGeometry(5.7,0.35,9.8),
  [M(0xe6d3a4),M(0xe6d3a4),new THREE.MeshStandardMaterial({map:deckTexture(n),roughness:0.85}),M(0xa8895e),M(0xe6d3a4),M(0xe6d3a4)]);
 top.position.y=2.58;top.castShadow=top.receiveShadow=true;g.add(top);
 [[-2,-3.4],[2,-3.4],[-2,3.4],[2,3.4]].forEach(p=>{const w=cyl(0.72,0.72,0.4,0x222222,p[0],0.72,p[1],16);
  w.rotation.z=Math.PI/2;g.add(w);});
 return g;}
const deckCars=[];
for(let i=0;i<4;i++){const t=0.30+i*0.072,p=curve.getPoint(t),tan=curve.getTangent(t);
 const car=deckCar(String(i+1));car.position.set(p.x,0.35,p.z);
 car.rotation.y=Math.atan2(tan.x,tan.z);train.add(car);deckCars.push(car);}
// loco + wagons ahead
{const t=0.30+4*0.072+0.02,p=curve.getPoint(t),tan=curve.getTangent(t);
 const loco=new THREE.Group();
 const boiler=cyl(1.25,1.25,6.4,0x44474f,0,2.5,0,18);boiler.rotation.x=Math.PI/2;loco.add(boiler);
 loco.add(box(3.4,3.4,2.6,0xa85a4e,0,2.9,-4.2));loco.add(box(3.8,0.4,3.2,0x333333,0,4.8,-4.2));
 loco.add(cyl(0.42,0.6,1.7,0x222222,0,4.4,2.4,12));
 loco.add(box(3.6,1.1,8.6,0x5a5e66,0,1.15,-0.6));
 [[-1.7,2.6],[1.7,2.6],[-1.7,-3.4],[1.7,-3.4]].forEach(q=>{const w=cyl(0.95,0.95,0.4,0x1c1c1c,q[0],0.95,q[1],18);
  w.rotation.z=Math.PI/2;loco.add(w);});
 loco.scale.setScalar(1.5);loco.position.set(p.x,0.35,p.z);loco.rotation.y=Math.atan2(tan.x,tan.z)+Math.PI;train.add(loco);
 // smoke puffs
 for(let i=0;i<9;i++){const s=sph(1.6+i*0.55,0xffffff,p.x+2+i*3.0,9.6+i*0.95,p.z-4-i*3.6,1.6,0.62,1);
  s.material=new THREE.MeshBasicMaterial({color:0xfffaf0,transparent:true,opacity:0.92-i*0.07});
  s.castShadow=false;scene.add(s);}
 for(let i=0;i<3;i++){const tt=t+0.075+i*0.07,pp=curve.getPoint(Math.min(tt,0.99)),tn=curve.getTangent(Math.min(tt,0.99));
  const wag=new THREE.Group();wag.add(box(4.6,2.7,8,0xb0825a,0,2.3,0));wag.add(box(4.9,0.5,8.3,0x8a6544,0,3.85,0));
  wag.position.set(pp.x,0.35,pp.z);wag.rotation.y=Math.atan2(tn.x,tn.z);train.add(wag);}}

// ---- green guide arc over deck ----
{const arcPts=[];const c0=deckCars[0].position;
 for(let i=0;i<=40;i++){const a=Math.PI*(i/40);
  arcPts.push(new THREE.Vector3(c0.x+Math.cos(a)*8.6,2.9+Math.sin(a)*10.5,c0.z+2));}
 const arc=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts),48,0.065,7),
  new THREE.MeshBasicMaterial({color:0x4fe3a5}));
 scene.add(arc);
 for(let i=0;i<=14;i++){const a=Math.PI*(i/14);
  const dot=sph(0.16,0xdff2dc,c0.x+Math.cos(a)*8.6,2.9+Math.sin(a)*10.5,c0.z+2);
  dot.material=new THREE.MeshBasicMaterial({color:night?0xbff5d2:0x7fe8b0});scene.add(dot);}}

// ---- Wren, deck crew with flags ----
function person(scale=1){const g=new THREE.Group();
 const legL=cyl(0.17,0.2,1.15,0x33405e,-0.3,0.58,0,8);legL.rotation.z=0.16;g.add(legL);
 const legR=cyl(0.17,0.2,1.15,0x33405e,0.3,0.58,0,8);legR.rotation.z=-0.16;g.add(legR);
 g.add(box(0.95,1.15,0.55,0xeaa15c,0,1.68,0));
 const armL=cyl(0.14,0.15,1.25,0xf2c49b,-0.85,2.35,0,8);armL.rotation.z=0.85;g.add(armL);
 const armR=cyl(0.14,0.15,1.25,0xf2c49b,0.85,2.35,0,8);armR.rotation.z=-0.85;g.add(armR);
 const flag=(x,c)=>{const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(-1.15,0.42);s.lineTo(0,0.9);s.closePath();
  const f=new THREE.Mesh(new THREE.ShapeGeometry(s),new THREE.MeshStandardMaterial({color:c,side:THREE.DoubleSide,roughness:0.8}));
  f.position.set(x,2.75,0);if(x>0)f.scale.x=-1;g.add(f);};
 flag(-1.35,0xcf5f4f);flag(1.35,0xf2dd8e);
 g.add(box(0.98,0.34,0.58,0x33405e,0,1.28,0)); // belt
 g.add(box(0.2,1.15,0.58,0xf2dd8e,0,1.68,0)); // hi-vis stripe
 g.add(sph(0.54,0xf6cf9f,0,2.88,0));
 g.add(sph(0.13,0xffffff,-0.19,2.94,0.47));g.add(sph(0.13,0xffffff,0.19,2.94,0.47));
 g.add(sph(0.065,0x2b3348,-0.19,2.94,0.58));g.add(sph(0.065,0x2b3348,0.19,2.94,0.58));
 g.add(sph(0.09,0xeda87e,0,2.8,0.54)); // nose
 g.add(sph(0.11,0xf2b498,-0.34,2.72,0.42,1,0.7,0.5));g.add(sph(0.11,0xf2b498,0.34,2.72,0.42,1,0.7,0.5)); // cheeks
 const smile=new THREE.Mesh(new THREE.TorusGeometry(0.16,0.035,8,16,Math.PI),M(0xa85a4e));
 smile.position.set(0,2.68,0.5);smile.rotation.z=Math.PI;g.add(smile);
 const cap=sph(0.57,0x33405e,0,3.14,-0.05,1,0.55,1);g.add(cap);
 g.add(box(0.85,0.09,0.42,0x33405e,0,3.06,0.55)); // cap brim
 g.add(sph(0.3,0x7d5a44,-0.5,2.78,-0.08,0.55,1.15,0.8));g.add(sph(0.3,0x7d5a44,0.5,2.78,-0.08,0.55,1.15,0.8)); // hair
 g.scale.setScalar(scale);return g;}
const wren=person(1.05);
wren.position.copy(deckCars[0].position).add(new THREE.Vector3(-0.6,2.78,1.6));
wren.rotation.y=0.5;scene.add(wren);

// ---- biplane K-14 ----
function wingTexture(){return textTex((g,w,h)=>{g.fillStyle='#f7e8c3';g.fillRect(0,0,w,h);
 g.fillStyle='#f28c28';g.fillRect(0,0,86,h);g.fillRect(w-86,0,86,h);
 g.strokeStyle='#12263f';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);
 g.fillStyle='#12263f';g.font='900 118px "Noto Sans",sans-serif';g.textAlign='center';g.textBaseline='middle';
 g.fillText('K-14',w/2+150,h/2+4);},1024,220);}
function wing(len,chord){const tex=wingTexture();tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(-1,-1);
 const geo=new THREE.BoxGeometry(len,0.16,chord,10,1,1);
 {const pp=geo.attributes.position;
  for(let i=0;i<pp.count;i++){const vx=pp.getX(i),k=Math.abs(vx)/(len/2);
   pp.setZ(i,pp.getZ(i)*(1-0.42*k*k));pp.setY(i,pp.getY(i)*(1-0.35*k));}
  geo.computeVertexNormals();}
 const m=new THREE.Mesh(geo,
  [M(0xeaa15c),M(0xeaa15c),new THREE.MeshStandardMaterial({map:tex,roughness:0.8}),
   M(0xe8d9b0),M(0xf3e3ba),M(0xf3e3ba)]);
 m.castShadow=true;return m;}
function biplane(){const g=new THREE.Group();
 const fus=cyl(0.62,1.02,8.6,0x3f8f88,0,0,0,16);fus.rotation.x=Math.PI/2;fus.scale.x=0.92;g.add(fus);
 const nose=sph(1.02,0x3d4a6b,0,0,4.35,0.92,1,0.75);g.add(nose);
 const prop=new THREE.Group();prop.position.set(0,0,5.25);
 const blade=box(0.34,4.6,0.12,0x8a6a4a);blade.rotation.z=0.5;prop.add(blade);
 const blur=new THREE.Mesh(new THREE.CircleGeometry(2.35,28),
  new THREE.MeshBasicMaterial({color:0x333333,transparent:true,opacity:0.16,side:THREE.DoubleSide}));
 prop.add(blur);prop.add(sph(0.34,0xcf5f4f,0,0,0.15));g.add(prop);g.userData.prop=prop;
 const upper=wing(13.5,2.5);upper.position.set(0,2.15,1.15);g.add(upper);
 const lower=wing(12.2,2.3);lower.position.set(0,-0.75,1.05);g.add(lower);
 [[-4.6,1.9],[-1.8,1.9],[1.8,1.9],[4.6,1.9],[-4.6,0.3],[4.6,0.3]].forEach(p=>{
  const s=cyl(0.09,0.09,2.95,0x8a6a4a,p[0],0.7,p[1],7);s.rotation.x=p[1]>1?0.12:-0.35;g.add(s);});
 // cockpit + pilot with scarf
 g.add(sph(0.78,0x7d5a44,0,0.72,-0.7,1,0.62,1.5));
 const torso=cyl(0.42,0.55,0.95,0x96684a,0,1.12,-0.85,12);g.add(torso); // leather jacket
 const armP1=cyl(0.13,0.14,1.15,0x96684a,-0.62,1.05,-0.35,8);armP1.rotation.set(0.9,0,0.5);g.add(armP1);
 const armP2=cyl(0.13,0.14,1.15,0x96684a,0.62,1.05,-0.35,8);armP2.rotation.set(0.9,0,-0.5);g.add(armP2);
 g.add(sph(0.56,0xf6cf9f,0,1.78,-0.85)); // head, raised clear of cockpit
 const cap=sph(0.59,0x96684a,0,1.96,-0.9,1,0.62,1);g.add(cap);
 g.add(box(0.16,0.5,0.5,0x96684a,-0.56,1.72,-0.85));g.add(box(0.16,0.5,0.5,0x96684a,0.56,1.72,-0.85)); // ear flaps
 // goggles pushed up on forehead: strap + two glass rings
 const strap=new THREE.Mesh(new THREE.TorusGeometry(0.57,0.07,8,24),M(0x6b4a34));
 strap.position.set(0,1.94,-0.85);strap.rotation.x=Math.PI/2-0.25;g.add(strap);
 [-0.22,0.22].forEach(gx=>{const ring=new THREE.Mesh(new THREE.TorusGeometry(0.17,0.05,8,20),M(0xcbb26a));
  ring.position.set(gx,2.02,-0.36);g.add(ring);
  const glass=cyl(0.15,0.15,0.04,0xbcd1c7,gx,2.02,-0.36,16);glass.rotation.x=Math.PI/2;g.add(glass);});
 g.add(sph(0.12,0xffffff,-0.2,1.8,-0.34));g.add(sph(0.12,0xffffff,0.2,1.8,-0.34));
 g.add(sph(0.06,0x2b3348,-0.2,1.8,-0.24));g.add(sph(0.06,0x2b3348,0.2,1.8,-0.24));
 g.add(sph(0.09,0xeda87e,0,1.68,-0.3)); // nose
 const pSmile=new THREE.Mesh(new THREE.TorusGeometry(0.15,0.032,8,16,Math.PI),M(0xa85a4e));
 pSmile.position.set(0,1.56,-0.34);pSmile.rotation.z=Math.PI;g.add(pSmile);
 // scarf: neck wrap + two flowing tails
 const wrap=new THREE.Mesh(new THREE.TorusGeometry(0.4,0.16,10,20),M(0xe07a63));
 wrap.position.set(0,1.42,-0.85);wrap.rotation.x=Math.PI/2;g.add(wrap);
 const scarf=box(0.5,0.13,2.5,0xe07a63,0.3,1.34,-2.3);scarf.rotation.set(0.16,0.14,0.1);g.add(scarf);
 const scarf2=box(0.42,0.11,1.7,0xcf5f4f,-0.28,1.22,-2.0);scarf2.rotation.set(0.3,-0.2,-0.14);g.add(scarf2);
 // tail
 const fin=box(0.16,2.1,1.9,0xeaa15c,0,0.95,-4.15);fin.rotation.x=-0.25;g.add(fin);
 const stab=wing(4.6,1.5);stab.position.set(0,0.28,-4.35);g.add(stab);
 // landing gear
 [[-1.25],[1.25]].forEach(p=>{const leg=cyl(0.11,0.11,1.9,0x12263f,p[0]*0.72,-1.55,1.5,7);
   leg.rotation.z=p[0]>0?-0.5:0.5;g.add(leg);
  const wheel=cyl(0.72,0.72,0.42,0x222222,p[0],-2.42,1.55,18);wheel.rotation.z=Math.PI/2;g.add(wheel);
  const hub=cyl(0.3,0.3,0.46,0xe6e2d2,p[0],-2.42,1.55,12);hub.rotation.z=Math.PI/2;g.add(hub);});
 const hook=cyl(0.07,0.07,2.4,0x333333,0,-1.9,-0.6,7);hook.rotation.x=0.5;g.add(hook);
 const sideTex=textTex((gg,w,h)=>{gg.clearRect(0,0,w,h);gg.fillStyle='#ffffff';
  gg.font='900 92px "Noto Sans",sans-serif';gg.textAlign='center';gg.textBaseline='middle';
  gg.fillText('K-14',w/2,h/2);},512,140);
 [-1,1].forEach(sd=>{const plate=new THREE.Mesh(new THREE.PlaneGeometry(2.6,0.72),
   new THREE.MeshBasicMaterial({map:sideTex,transparent:true}));
  plate.position.set(sd*0.94,0.12,-2.5);plate.rotation.y=sd*Math.PI/2;g.add(plate);});
 return g;}
const plane=biplane();scene.add(plane);
function addOutlines(group,scale=1.045){const mat=new THREE.MeshBasicMaterial({color:0x222e46,side:THREE.BackSide});
 const meshes=[];group.traverse(o=>{if(o.isMesh&&!o.material.transparent)meshes.push(o);});
 meshes.forEach(m=>{const o=new THREE.Mesh(m.geometry,mat);o.scale.setScalar(scale);o.castShadow=false;m.add(o);});}
addOutlines(plane,1.05);addOutlines(train,1.035);addOutlines(wren,1.06);

if(night){ // stars + moon
 const starGeo=new THREE.BufferGeometry();const sp=[];
 for(let i=0;i<700;i++)sp.push(-160+rnd()*320,45+rnd()*80,-60-rnd()*160);
 starGeo.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
 scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xffffff,size:0.55})));
 const moon=sph(4.2,0xf3e3ba,58,52,-130);moon.material=new THREE.MeshBasicMaterial({color:0xf3e3ba});scene.add(moon);
 // deck lamps
 deckCars.forEach(car=>{const l=new THREE.PointLight(0xf5e3ae,55,26,1.8);
  l.position.copy(car.position).add(new THREE.Vector3(0,5.5,0));scene.add(l);});
}

let t0=performance.now();
function place(){
 if(F==='1'){ // cover: plane big foreground-left, deck centre, train curving away
  plane.position.set(-5.2,7.4,11);plane.scale.setScalar(0.92);plane.rotation.set(0.03,2.55,0.10);
  wren.visible=true;
  camera.position.set(-1.5,13.5,34);camera.lookAt(5.5,3.2,-16);
 }else if(F==='2'){ // cockpit: deck ahead lit, nose low centre (dashboard is 2D)
  plane.visible=false; // cockpit POV: nose is the 2D dashboard ellipse, wings out of frame
  wren.scale.setScalar(1.3);wren.rotation.y=0.12; // face the camera
  camera.position.set(0.6,9.0,11);camera.lookAt(6.8,2.0,-24);
 }else if(F==='4'){ // grade scene window: plane on deck, Wren big right
  plane.position.copy(deckCars[0].position).add(new THREE.Vector3(-0.5,5.35,0.5));plane.scale.setScalar(0.85);
  plane.rotation.set(0,deckCars[0].rotation.y+Math.PI-0.85,0);
  wren.position.copy(deckCars[0].position).add(new THREE.Vector3(7.4,2.78,5.6));
  wren.scale.setScalar(1.2);wren.rotation.y=-0.55;
  const dc=deckCars[0].position;
  camera.position.set(dc.x-17,dc.y+6.5,dc.z+19);camera.lookAt(dc.x+1.5,dc.y+3.0,dc.z);
 }else{ // board: 3D hidden behind full 2D board
  plane.position.set(-6.5,7.6,13);plane.rotation.set(0.03,2.62,0.10);
  camera.position.set(-1.5,13.5,34);camera.lookAt(5.5,3.2,-16);
 }
}
place();
function animate(now){requestAnimationFrame(animate);
 const t=(now-t0)/1000;
 if(plane.userData.prop)plane.userData.prop.rotation.z=t*28;
 if(F==='1')plane.position.y=7.4+Math.sin(t*1.6)*0.22;
 renderer.render(scene,camera);}
requestAnimationFrame(animate);
window.__threeReady=true;
})();
