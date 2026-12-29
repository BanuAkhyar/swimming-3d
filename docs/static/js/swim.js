import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const visual = document.querySelector('.visual[data-stroke]');
const host = visual.querySelector('.scene-host');
const message = visual.querySelector('.scene-message');
const stroke = visual.dataset.stroke;
const preview = visual.dataset.preview === 'true';
const lessons = JSON.parse(document.querySelector('#lesson-data')?.textContent || '{}');

try { start(); } catch (error) {
  console.error(error);
  message.textContent = 'Model 3D tidak dapat dimuat. Pastikan WebGL tersedia dan Three.js sudah terpasang.';
}

function start() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, .05, 100);
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  host.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .075;
  controls.enablePan = false;
  controls.minDistance = 1.35;
  controls.maxDistance = 14;
  controls.maxPolarAngle = Math.PI * .96;
  const home = new THREE.Vector3(1.8, 3.0, 7.8);
  const center = new THREE.Vector3(0, 0, 0);
  camera.position.copy(home);
  controls.target.copy(center);
  controls.update();

  scene.add(new THREE.HemisphereLight(0xc9faff,0x316578,2.4));
  const key = new THREE.DirectionalLight(0xfff4df,3.1);
  key.position.set(1,6,7);scene.add(key);
  const rim = new THREE.DirectionalLight(0x67eaff,2.4);
  rim.position.set(-4,0,-5);scene.add(rim);

  const root = new THREE.Group();
  scene.add(root);
  const human = new THREE.Group();
  root.add(human);
  human.rotation.z = -Math.PI/2;
  root.rotation.x = stroke==='punggung' ? -1.0 : .18;

  const mat = (color,roughness=.64,metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
  const skin = mat(0xd59b76);
  const suit = mat(0x075577,.48);
  const accent = mat(0x19bfb9,.48);
  const cap = mat(0xf2c15e,.43);
  const lens = mat(0x123b59,.2,.25);
  const dark = mat(0x0a344b);
  const pickables = [];
  const groups = {};
  function mesh(parent, geometry, material, x,y,z, part) {
    const object = new THREE.Mesh(geometry, material.clone());
    object.position.set(x,y,z);
    parent.add(object);
    if(part) {
      object.userData.part = part;
      pickables.push(object);
      (groups[part] ||= []).push(object);
    }
    return object;
  }
  function ell(parent, x,y,z, sx,sy,sz, material, part) {
    const m = mesh(parent,new THREE.SphereGeometry(1,30,22),material,x,y,z,part);
    m.scale.set(sx,sy,sz);return m;
  }
  function joint(parent,x,y,z) {
    const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;
  }

  // Stylized swimmer: separate articulated joints for shoulders, elbows, hips and knees.
  ell(human,0,.39,0,.42,.64,.245,suit,'body');
  ell(human,0,-.15,0,.32,.46,.215,suit,'body');
  ell(human,0,-.51,0,.37,.25,.235,suit,'body');
  ell(human,0,.19,.225,.285,.045,.017,accent,'body');
  ell(human,0,.97,0,.14,.19,.14,skin,'head');
  ell(human,0,1.24,0,.255,.32,.245,skin,'head');
  ell(human,0,1.34,-.015,.268,.26,.25,cap,'head');
  ell(human,0,1.20,.227,.062,.052,.06,skin,'head');
  for(const side of [-1,1]) {
    ell(human,side*.246,1.23,0,.045,.083,.052,skin,'head');
    ell(human,side*.105,1.29,.226,.104,.066,.055,dark,'head');
    ell(human,side*.105,1.29,.269,.084,.048,.025,lens,'head');
  }
  ell(human,0,1.29,.243,.055,.02,.025,dark,'head');
  ell(human,0,1.155,.219,.065,.011,.013,dark,'head');

  const arms=[], legs=[];
  for(const side of [-1,1]) {
    const shoulder=joint(human,side*.40,.72,0);
    ell(shoulder,0,0,0,.15,.17,.15,suit,'arms');
    ell(shoulder,0,-.30,0,.13,.35,.135,skin,'arms');
    const elbow=joint(shoulder,0,-.58,0);
    ell(elbow,0,0,0,.102,.105,.105,skin,'arms');
    ell(elbow,0,-.25,0,.103,.29,.103,skin,'arms');
    const hand=ell(elbow,0,-.58,0,.105,.17,.052,skin,'arms');
    hand.rotation.z=side*.07;
    arms.push({side,shoulder,elbow});

    const hip=joint(human,side*.19,-.58,0);
    ell(hip,0,-.13,0,.175,.27,.175,suit,'legs');
    ell(hip,0,-.42,0,.145,.46,.145,skin,'legs');
    const knee=joint(hip,0,-.78,0);
    ell(knee,0,0,0,.116,.125,.115,skin,'legs');
    ell(knee,0,-.35,0,.12,.38,.105,skin,'legs');
    const foot=ell(knee,0,-.77,.056,.097,.205,.081,skin,'legs');
    foot.rotation.x=-.25;
    legs.push({side,hip,knee});
  }

  // Subtle pool lane lines with no opaque water obscuring the body.
  const grid = new THREE.GridHelper(15,20,0x228ca2,0x367b8a);
  grid.material.transparent=true;grid.material.opacity=.13;
  grid.position.y=-1.85;scene.add(grid);
  for(let i=0;i<5;i++){
    const points=[new THREE.Vector3(-8,-1.82,-3+i*1.5),new THREE.Vector3(8,-1.82,-3+i*1.5)];
    const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:0x56d2d0,transparent:true,opacity:.12}));
    scene.add(line);
  }

  let time=.45, playing=preview, selected=null, transition=null;
  const playButton=visual.querySelector('[data-action="play"]');
  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  const box=new THREE.Box3();
  const partCenter=new THREE.Vector3();
  function pose(t){
    const w=t*2;
    for(const {side,shoulder,elbow} of arms){
      const phase=w+(side===1?Math.PI:0);
      shoulder.rotation.set(0,0,side*.15);
      elbow.rotation.set(0,0,0);
      if(stroke==='dada'){
        const q=(Math.sin(w)+1)/2;
        shoulder.rotation.z=side*(Math.PI*.86 + q*.85);
        shoulder.rotation.x=-.12;
        elbow.rotation.z=-side*(.2+q*.7);
      }else if(stroke==='kupu-kupu'){
        shoulder.rotation.x=w;
        shoulder.rotation.z=side*(.42+.21*Math.sin(w));
        elbow.rotation.x=-.3-.53*Math.max(0,Math.cos(w));
      }else{
        shoulder.rotation.x=stroke==='punggung' ? -phase : phase;
        shoulder.rotation.z=side*.14;
        elbow.rotation.x=-.28-.55*Math.max(0,Math.cos(phase));
      }
    }
    for(const {side,hip,knee} of legs){
      const phase=w*1.65+(side===1?Math.PI:0);
      hip.rotation.set(0,0,0);knee.rotation.set(0,0,0);
      if(stroke==='dada'){
        const q=(Math.sin(w-.65)+1)/2;
        hip.rotation.z=side*.46*q;
        hip.rotation.x=-.43*q;
        knee.rotation.x=.92*q;
        knee.rotation.z=side*.19*q;
      }else if(stroke==='kupu-kupu'){
        hip.rotation.x=.23*Math.sin(w*1.8);
        knee.rotation.x=.1+.4*Math.max(0,Math.sin(w*1.8-.6));
      }else{
        hip.rotation.x=.21*Math.sin(phase);
        knee.rotation.x=.11+.29*Math.max(0,Math.sin(phase-.8));
      }
    }
    root.rotation.x=(stroke==='punggung'?-1.0:.18)+(stroke==='bebas'||stroke==='punggung'? .16*Math.sin(w):0);
    human.position.y=stroke==='kupu-kupu'?.045*Math.sin(w):0;
  }
  pose(time);
  scene.updateMatrixWorld(true);

  function setPlaying(value){
    playing=value;
    if(playButton) playButton.textContent=playing?'❚❚ Jeda animasi':'▶ Putar animasi';
  }
  function highlight(part){
    for(const m of pickables){
      m.material.emissive.setHex(m.userData.part===part?0x0c807e:0x000000);
      m.material.emissiveIntensity=m.userData.part===part?.9:0;
    }
    document.querySelectorAll('[data-part]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.part===part)));
  }
  function goTo(target,position){
    transition={start:performance.now(),oldTarget:controls.target.clone(),oldPosition:camera.position.clone(),target:target.clone(),position:position.clone()};
  }
  function focus(part, hit=null){
    if(!groups[part]||preview)return;
    setPlaying(false);
    selected=part;
    highlight(part);
    scene.updateMatrixWorld(true);
    box.makeEmpty();
    for(const m of groups[part]) box.expandByObject(m);
    box.getCenter(partCenter);
    if(hit) partCenter.lerp(hit,.55);
    const direction=camera.position.clone().sub(controls.target).normalize();
    const dist=part==='head'?1.75:part==='body'?2.6:3.1;
    goTo(partCenter,partCenter.clone().addScaledVector(direction,dist));
    const data=lessons[part];
    if(data){
      document.getElementById('part-label').textContent='TEKNIK '+part.toUpperCase().replace('HEAD','KEPALA').replace('ARMS','LENGAN').replace('BODY','BADAN').replace('LEGS','KAKI');
      document.getElementById('part-title').textContent=data[0];
      document.getElementById('part-text').textContent=data[1];
    }
  }
  function reset(){
    selected=null;highlight(null);goTo(center,home);
    if(!preview){
      document.getElementById('part-label').textContent='INTERAKSI MODEL';
      document.getElementById('part-title').textContent='Amati pergerakan tubuh';
      document.getElementById('part-text').textContent='Klik bagian tubuh langsung pada model atau gunakan tombol di atas. Kamera akan mendekat dan panduan teknik akan muncul di sini.';
    }
  }
  function zoom(factor){
    transition=null;
    const offset=camera.position.clone().sub(controls.target);
    const d=THREE.MathUtils.clamp(offset.length()*factor,controls.minDistance,controls.maxDistance);
    camera.position.copy(controls.target).add(offset.normalize().multiplyScalar(d));
    controls.update();
  }
  document.querySelectorAll('[data-part]').forEach(b=>b.addEventListener('click',()=>focus(b.dataset.part)));
  visual.querySelector('[data-action="play"]')?.addEventListener('click',()=>{
    if(!playing && selected) reset();
    setPlaying(!playing);
  });
  visual.querySelector('[data-action="reset"]')?.addEventListener('click',reset);
  visual.querySelector('[data-action="zoom-in"]')?.addEventListener('click',()=>zoom(.8));
  visual.querySelector('[data-action="zoom-out"]')?.addEventListener('click',()=>zoom(1.25));
  controls.addEventListener('start',()=>{transition=null;});

  let down=null;
  renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,id:e.pointerId};});
  renderer.domElement.addEventListener('pointercancel',()=>{down=null;});
  renderer.domElement.addEventListener('pointerup',e=>{
    if(preview||!down||down.id!==e.pointerId)return;
    const moved=Math.hypot(e.clientX-down.x,e.clientY-down.y)>7;down=null;
    if(moved)return;
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
    raycaster.setFromCamera(pointer,camera);
    const hit=raycaster.intersectObjects(pickables,false)[0];
    if(hit)focus(hit.object.userData.part,hit.point);
  });
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    camera.aspect=w/h;
    camera.fov=camera.aspect<1?53:42;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }
  new ResizeObserver(resize).observe(host);resize();
  message.hidden=true;
  let last=performance.now();
  function render(now){
    requestAnimationFrame(render);
    const dt=Math.min((now-last)/1000,.05);last=now;
    if(playing){time+=dt;pose(time);}
    if(transition){
      const fraction=Math.min((now-transition.start)/450,1);
      const smooth=fraction*fraction*(3-2*fraction);
      camera.position.lerpVectors(transition.oldPosition,transition.position,smooth);
      controls.target.lerpVectors(transition.oldTarget,transition.target,smooth);
      if(fraction===1)transition=null;
    }
    controls.update();
    renderer.render(scene,camera);
  }
  requestAnimationFrame(render);
}
