/* character3d.js — 阳呱呱 3D 角色（Blender 建模 → glTF）
 * - three.js 与模型都是“懒加载”：首屏先用 2D 立绘顶上，加载失败 / WebGL 不可用时自动降级
 * - 关节：髋 → 脊柱 → 头 / 发尾；肩 → 肘 → 腕；腿 → 膝 → 踝。手臂与腿用两骨 IK 驱动（脚踩地、手跟编舞目标）
 * - 编舞：四种风格各有固定舞步，切换时 0.6s 混合；音高 / 鼓点 / 和弦 / 判定 / 意图回应 叠加表情与动作
 */
(function (RP) {
  'use strict';
  const U = RP.util, bus = RP.bus;
  const C = RP.char3d = { state: 'idle', ready: false };
  let T = null, renderer = null, scene, camera, root, girl, shadow, zoomFit = 1;
  const J = {}, R = { len: {}, dir: {}, foot: {} }, nodes = {}, bulbs = [], woofers = [], lights = {}, outlines = [], tmp = {};
  let frame = 0, blushMat = null, bulbBase = null, colA = null, colB = null, AXIS_Y = null, girlQ0 = null, spinQ = null;
  const st = C.st = {
    styleId: 'lofi', prevStyle: 'lofi', blend: 1, expr: 'open', exprUntil: 0, exprPri: 0, blinkAt: 2, blinkUntil: 0,
    react: null, reactT0: 0, reactDur: 1, mouth: 0, pitch: 0.5, kick: 0, snare: 0, snareSign: 1, browUp: 0,
    lookX: 0, lookY: 0, lx: 0, ly: 0, hair: { x: 0, z: 0, vx: 0, vz: 0 }, lastHx: 0, lastHy: 0,
    yaw: 0, yawT: 0, pitchT: 0, pitchC: 0, zoomT: 1, zoom: 1, ended: false, beatCount: 0,
    skirt: { x: 0, z: 0, vx: 0, vz: 0, flare: 0 }, aho: { x: 0, z: 0, vx: 0, vz: 0 }, lastNod: 0, lastTilt: 0, lastSpin: 0, spinVel: 0,
    eye: { x: 0, y: 0, sx: 0, sy: 0, next: 1 }, micOut: 0, move: '', lastPhrase: -1
  };
  const nowS = () => performance.now() / 1000;

  function hasWebGL() { try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; } }
  async function getGLB() {
    if (/^https?:$/.test(location.protocol) && window.fetch) {
      try { const r = await fetch('assets/yangguagua_rig.glb'); if (r.ok) return await r.arrayBuffer(); } catch (e) { /* 回退到内嵌数据 */ }
    }
    if (!window.RP_GLB_B64) await U.loadScript('assets/yangguagua_rig.glb.js'); // file:// 下用 base64 内嵌版本
    const b64 = window.RP_GLB_B64; if (!b64) throw new Error('模型数据缺失');
    const bin = atob(b64), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    window.RP_GLB_B64 = null;
    return u8.buffer;
  }

  C.load = async function () {
    if (C.state === 'loading' || C.state === 'ready') return;
    C.state = 'loading'; bus.emit('char3d', { state: 'loading' });
    const t0 = performance.now();
    try {
      if (!hasWebGL()) throw new Error('当前环境不支持 WebGL');
      if (!window.THREE) await U.loadScript('vendor/three.min.js');
      T = window.THREE;
      if (!T.GLTFLoader) await U.loadScript('vendor/GLTFLoader.js');
      const buf = await getGLB();
      const gltf = await new Promise((res, rej) => new T.GLTFLoader().parse(buf, '', res, rej));
      setup(gltf.scene);
      C.state = 'ready'; C.ready = true;
      bus.emit('char3d', { state: 'ready', ms: Math.round(performance.now() - t0) });
    } catch (e) {
      console.warn('[char3d]', e);
      C.state = 'failed';
      bus.emit('char3d', { state: 'failed', error: String((e && e.message) || e) });
    }
  };

  function setup(gscene) {
    const canvas = document.getElementById('gl');
    const p = RP.perf.p;
    renderer = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: p.aa, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = T.sRGBEncoding;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); C.ready = false; C.state = 'failed'; bus.emit('char3d', { state: 'failed', error: 'WebGL 上下文丢失' }); });
    scene = new T.Scene();
    camera = new T.PerspectiveCamera(28, 1, 0.1, 100);
    root = gscene; scene.add(root);
    AXIS_Y = new T.Vector3(0, 1, 0);
    const V = () => new T.Vector3(), Q = () => new T.Quaternion();
    Object.assign(tmp, { pH: V(), qH: Q(), pS: V(), qS: Q(), S: V(), Tg: V(), T2: V(), E: V(), pole: V(), dir: V(), rd: V(), d: V(), w: V(), qA: Q(), qB: Q(), eul: new T.Euler(), yawQ: Q(), m: V() });

    // 卡通三阶色调
    const grad = new T.DataTexture(new Uint8Array([88, 88, 88, 255, 160, 160, 160, 255, 222, 222, 222, 255, 255, 255, 255, 255]), 4, 1);
    grad.minFilter = grad.magFilter = T.LinearFilter; grad.generateMipmaps = false; grad.needsUpdate = true;
    const cache = new Map(), meshes = [];
    root.traverse((o) => { if (o.isMesh) meshes.push(o); });
    meshes.forEach((o) => {
      const m = o.material; let nm = cache.get(m);
      if (!nm) {
        nm = new T.MeshToonMaterial({ color: m.color ? m.color.clone() : new T.Color(1, 1, 1), gradientMap: grad, emissive: m.emissive ? m.emissive.clone() : new T.Color(0), emissiveIntensity: m.emissiveIntensity || 1 });
        nm.name = m.name; cache.set(m, nm);
        if (m.name === 'Blush') { nm.transparent = true; nm.opacity = 0.7; nm.depthWrite = false; blushMat = nm; }
      }
      o.material = nm;
    });

    const get = (n) => root.getObjectByName(n);
    girl = get('Girl');
    ['Hips', 'Spine', 'Head', 'HairBack', 'Shoulder_L', 'Shoulder_R', 'Elbow_L', 'Elbow_R', 'Hand_L', 'Hand_R', 'Leg_L', 'Leg_R', 'Knee_L', 'Knee_R', 'Foot_L', 'Foot_R'].forEach((n) => {
      J[n] = get('J_' + n); if (!J[n]) throw new Error('模型缺少关节 J_' + n);
      R[n] = J[n].position.clone();
    });
    // 可选关节（新版模型）：裙摆、呆毛
    ['Skirt', 'Ahoge'].forEach((n) => { J[n] = get('J_' + n) || null; });
    girlQ0 = girl.quaternion.clone(); spinQ = new T.Quaternion();
    ['L', 'R'].forEach((s) => {
      R.len['up' + s] = J['Elbow_' + s].position.length(); R.dir['up' + s] = J['Elbow_' + s].position.clone().normalize();
      R.len['fo' + s] = J['Hand_' + s].position.length(); R.dir['fo' + s] = J['Hand_' + s].position.clone().normalize();
      R.len['th' + s] = J['Knee_' + s].position.length(); R.dir['th' + s] = J['Knee_' + s].position.clone().normalize();
      R.len['sh' + s] = J['Foot_' + s].position.length(); R.dir['sh' + s] = J['Foot_' + s].position.clone().normalize();
      R.foot[s] = R.Hips.clone().add(R['Leg_' + s]).add(R['Knee_' + s]).add(R['Foot_' + s]);
    });
    nodes.expr = { soft: get('Expr_Soft'), happy: get('Expr_Happy'), dizzy: get('Expr_Dizzy'), open: get('Expr_Open'), star: get('Expr_Star') };
    nodes.mouthOpen = get('Mouth_Open'); nodes.smile = get('Mouth_Smile'); nodes.brows = get('Brows'); nodes.mic = get('Mic');
    nodes.browsY = nodes.brows ? nodes.brows.position.y : 0;
    nodes.iris = ['Iris_L', 'Iris_R'].map(get).filter(Boolean).map((o) => ({ o: o, x: o.position.x, y: o.position.y }));
    nodes.eyeOpenL = get('EyeOpenG_L'); nodes.happyR = get('EyeHappy_R');
    for (let i = 0; i < 36; i++) { const b = get('Stage_Bulb_' + String(i).padStart(2, '0')); if (b && b.material) { b.material = b.material.clone(); bulbs.push(b); } }
    bulbBase = bulbs.length ? bulbs[0].material.emissive.clone() : new T.Color(1, 0.8, 0.3);
    woofers.push.apply(woofers, [get('Speaker_L_Woofer'), get('Speaker_R_Woofer')].filter(Boolean));

    // 描边：屏幕空间等宽的背面外扩（只在高画质开启）
    const olMat = new T.ShaderMaterial({
      uniforms: { uThick: { value: 0.00079 }, uColor: { value: new T.Color('#2a1c44') } },
      vertexShader: 'uniform float uThick; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * uThick * (-mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0); }',
      side: T.BackSide
    });
    const skip = /^(Pearl|Hem|Embroidery|Stage|Speaker|HairStar|Bow_Gold|Eye|Brow|Smile|Blush|MouthShape|Tongue|Stage_Bulb|Stage_Star|Ruffle_|Nose|HairHi|MicGrille|MicBand)/;
    meshes.forEach((o) => { if (skip.test(o.name)) return; const ol = new T.Mesh(o.geometry, olMat); ol.name = o.name + '_ol'; o.add(ol); outlines.push(ol); });
    outlines.forEach((o) => { o.visible = RP.perf.p.outline; });

    lights.hemi = new T.HemisphereLight(0xfff6ff, 0xbb9ac8, 0.56); scene.add(lights.hemi);
    lights.key = new T.DirectionalLight(0xfff5f1, 0.51); lights.key.position.set(-4, 7, 6); scene.add(lights.key);
    lights.rimL = new T.PointLight(0xff8fd0, 0.7, 16); lights.rimL.position.set(-4.5, 3.6, -1.5); scene.add(lights.rimL);
    lights.rimR = new T.PointLight(0x7fc8ff, 0.7, 16); lights.rimR.position.set(4.5, 3.6, -1.5); scene.add(lights.rimR);
    colA = new T.Color(); colB = new T.Color();

    const sc = document.createElement('canvas'); sc.width = sc.height = 128;
    const g = sc.getContext('2d'), rg = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    rg.addColorStop(0, 'rgba(40,20,80,0.5)'); rg.addColorStop(1, 'rgba(40,20,80,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    shadow = new T.Mesh(new T.PlaneGeometry(1.7, 1.05), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sc), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(0, 0.395, 0.2); scene.add(shadow);

    Object.keys(nodes.expr).forEach((k) => { if (nodes.expr[k]) nodes.expr[k].visible = k === 'open'; });
    if (nodes.smile) nodes.smile.visible = true;
    if (nodes.mouthOpen) nodes.mouthOpen.visible = false;
    C.resize(C._w || innerWidth, C._h || innerHeight, C._lay || { cx: innerWidth / 2, cy: innerHeight * 0.42, left: 0, right: 0 });
  }

  C.resize = function (w, h, lay) {
    C._w = w; C._h = h; C._lay = lay;
    if (!renderer) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, RP.perf.p.glDpr));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, -(lay.cx - w / 2), -(lay.cy - h / 2), w, h);
    const avail = Math.max(200, w - lay.left - lay.right);
    zoomFit = Math.min(lay.left || lay.right ? 1.05 : 1.2, (avail / h) * 6.28 / 6.9);
    if (lay.intro) zoomFit = lay.mobile ? Math.min(.63,.99*w/h) : Math.min(1.22,.628*w/h);
    else if (!lay.left && !lay.right) zoomFit = Math.min(1.02,1.22*w/h);
    camera.zoom = zoomFit * st.zoom;
    camera.updateProjectionMatrix();
  };
  bus.on('tier', () => { if (!renderer) return; outlines.forEach((o) => { o.visible = RP.perf.p.outline; }); C.resize(C._w, C._h, C._lay); });

  // ---------- 交互输入 ----------
  C.look = function (x, y) { st.lookX = U.clamp(x, -1, 1); st.lookY = U.clamp(y, -1, 1); };
  C.drag = function (dx, dy) { st.yawT = U.clamp(st.yawT - dx * 0.006, -0.8, 0.8); st.pitchT = U.clamp(st.pitchT + dy * 0.002, -0.12, 0.3); };
  C.wheel = function (d) { st.zoomT = U.clamp(st.zoomT * (d > 0 ? 0.94 : 1.06), 0.75, 1.5); };
  C.resetView = function () { st.yawT = 0; st.pitchT = 0; st.zoomT = 1; };

  // ---------- 表情与反应 ----------
  function setExpr(name, dur, pri) {
    const n = nowS(); pri = pri || 0;
    if (n < st.exprUntil && pri < st.exprPri) return;
    st.expr = name; st.exprUntil = n + dur; st.exprPri = pri;
  }
  function react(name, dur) { st.react = name; st.reactT0 = nowS(); st.reactDur = dur; }
  bus.on('kick', (e) => { st.kick = Math.min(1, e.v || 1); });
  bus.on('snare', () => { st.snare = 1; st.snareSign *= -1; });
  bus.on('lead', (e) => { st.mouth = 0.45 + 0.55 * e.norm; st.pitch = e.norm; });
  bus.on('beat', () => { st.beatCount++; });
  bus.on('chord', (e) => {
    const q = e.chord.q;
    setExpr(q === 'maj' ? 'happy' : q === 'min' ? 'soft' : 'open', 0.7, 0);
    if (q === 'dom') st.browUp = 1;
  });
  bus.on('styleChange', (e) => {
    if (e.to !== st.styleId) { st.prevStyle = st.styleId; st.styleId = e.to; st.blend = 0; }
    if (e.source !== 'start') { react('switch', 0.6); setExpr('open', 0.6, 1); st.browUp = 1; }
  });
  bus.on('judge', (e) => {
    if (e.grade === 'miss' && !RP.seq.challenge) return;
    if (e.grade === 'miss') { if (!st.react || st.react === 'miss') react('miss', 0.45); setExpr('dizzy', 0.4, 1); }
    else if (e.grade === 'perfect' && RP.metrics.combo && RP.metrics.combo % 25 === 0) setExpr('wink', 0.9, 1);
    else if (e.grade === 'perfect' && RP.metrics.combo && RP.metrics.combo % 10 === 0) setExpr('star', 0.8, 1);
  });
  bus.on('judged', () => {
    const c = RP.metrics.combo;
    if (c && c%8 === 0) { react(c%16 ? 'salute' : 'skip', 1.15); setExpr(c%16 ? 'wink' : 'happy', .68, 2); }
  });
  bus.on('mark', () => { react('salute', 1.45); setExpr('happy',1.1,2); });
  const EXPR_OF = { soothe: 'soft', focus: 'open', release: 'star' };
  bus.on('promptResolved', (p) => {
    if (p.outcome === 'correct') { react(p.intent, 1.4); setExpr(EXPR_OF[p.intent], 1.2, 2); if (p.intent === 'focus') st.browUp = -1; }
    else if (p.outcome === 'wrong') { react('wrong', 0.6); setExpr('dizzy', 0.6, 2); }
  });
  bus.on('intentIdle', (e) => { react(e.intent, 1.0); setExpr(EXPR_OF[e.intent], 0.9, 2); });
  bus.on('sessionStart', () => { st.ended = false; });
  bus.on('sessionEnd', () => { st.ended = true; react('bow', 2.6); setExpr('happy', 3, 3); });

  // ---------- 编舞（手部目标在脊柱局部坐标；R = 持麦手） ----------
  const NK = ['hx', 'hy', 'hz', 'hrx', 'hry', 'hrz', 'srx', 'sry', 'srz', 'nod', 'turn', 'tilt', 'spin', 'micOut'], AK = ['L', 'R', 'fL', 'fR'];
  function P0() { return { hx: 0, hy: 0, hz: 0, hrx: 0, hry: 0, hrz: 0, srx: 0, sry: 0, srz: 0, nod: 0, turn: 0, tilt: 0, spin: 0, micOut: 0, L: [0.42, -0.12, 0.12], R: [-0.17, 0.06, 0.4], fL: [0, 0, 0], fR: [0, 0, 0] }; }
  function lerpPose(a, b, k) {
    const o = {};
    for (let i = 0; i < NK.length; i++) o[NK[i]] = a[NK[i]] + (b[NK[i]] - a[NK[i]]) * k;
    for (let i = 0; i < AK.length; i++) { const x = a[AK[i]], y = b[AK[i]]; o[AK[i]] = [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k]; }
    return o;
  }
  const PI = Math.PI, fr = U.frac, pulse = (ph, k) => Math.exp(-fr(ph) * (k || 6));
  const DANCE = {
    sway(ph) {
      const p = P0(), s = Math.sin(ph * PI / 2), b = pulse(ph, 5);
      p.hx = 0.035 * s; p.hy = -0.03 * b; p.hrz = 0.05 * s; p.srz = -0.06 * s; p.tilt = 0.12 * s; p.nod = 0.08 * b;
      p.L = [0.5 + 0.03 * s, -0.06 + 0.1 * Math.sin(ph * PI / 2 + 1.2), 0.14]; p.R = [-0.17 + 0.015 * s, 0.06, 0.4];
      return p;
    },
    step(ph) {
      const p = P0(), s = Math.sin(ph * PI / 2), b = pulse(ph, 6), lift = Math.abs(Math.sin(PI * ph)), even = Math.floor(ph) % 2 === 0;
      const snap = even ? 0 : pulse(ph, 4);
      p.hx = 0.08 * s; p.hrz = 0.04 * s; p.hry = 0.16 * s; p.sry = -0.08 * s; p.hy = -0.035 * b; p.nod = 0.07 * b; p.tilt = -0.08 * s;
      p.fL = [0.07 * s, even ? 0.07 * lift : 0, 0]; p.fR = [0.07 * s, even ? 0 : 0.07 * lift, 0];
      p.L = [0.46 - 0.1 * snap, -0.1 + 0.42 * snap, 0.15 + 0.08 * snap]; p.R = [-0.17, 0.07, 0.4];
      return p;
    },
    drive(ph) {
      const p = P0(), b = pulse(ph, 4), e8 = 0.5 + 0.5 * Math.cos(2 * PI * ph * 2);
      p.hy = -0.045 * e8; p.nod = 0.13 * b; p.srx = 0.07; p.hry = 0.1 * Math.sin(ph * PI / 4); p.tilt = 0.06 * Math.sin(ph * PI / 2);
      p.L = [0.34, 0.0 + 0.26 * b, 0.2 + 0.24 * b]; p.R = [-0.17, 0.07, 0.4];
      return p;
    },
    hype(ph) {
      const p = P0(), j = fr(ph / 2) * 2, b = pulse(ph, 5);
      const jump = j < 0.55 ? Math.sin(PI * j / 0.55) * 0.2 : 0, crouch = j > 1.6 ? (j - 1.6) / 0.4 : 0;
      p.hy = jump - 0.08 * crouch; p.fL = [0, jump * 0.85, 0]; p.fR = [0, jump * 0.85, 0];
      p.nod = 0.2 * b; p.hry = 0.18 * Math.sin(ph * PI / 2); p.srz = 0.05 * Math.sin(ph * PI);
      p.L = [0.4, 0.04 + 0.36 * b, 0.08]; p.R = [-0.18, 0.06, 0.4];
      return p;
    }
  };
  C.DANCE = DANCE;
  // ---------- 舞步库：每 2 小节（8 拍）换一个动作，按风格家族循环；换动作时 0.6 拍平滑过渡 ----------
  const ss = (x) => { x = U.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  function spinAt(p, ph, from, len, armsOpen) { // 在乐句第 from 拍开始，用 len 拍转一圈
    const lp = fr(ph / 8) * 8, e = ss((lp - from) / len), a = Math.sin(PI * e);
    p.spin = e * 2 * PI; p.hy += 0.035 * a; if (armsOpen) p.L = lerp3(p.L, [0.56, 0.16, 0.02], a);
    p.tilt += 0.1 * a; return p;
  }
  const MOVES = {
    // 舒缓（晨光 / Lo-fi）
    sway: DANCE.sway,
    conduct(ph) {
      const p=DANCE.sway(ph), a=PI*ph/2, lift=.5+.5*Math.sin(a-.6);
      p.L=[.40+.18*Math.cos(a),.04+.31*lift+.055*Math.cos(ph*2*PI),.23+.12*Math.sin(a)];
      p.turn=.18*Math.cos(a); p.sry=.09*Math.sin(a); p.tilt=.10*Math.cos(a);
      p.R=[-.22,.02+.045*lift,.36]; p.hx=.056*Math.sin(a-.2);
      return p;
    },
    listen(ph) {
      const p=MOVES.idle(ph), k=.5-.5*Math.cos(PI*ph/4);
      p.L=lerp3(p.L,[.53,.43,.35],k); p.turn=-.26*k; p.tilt=-.17*k;
      p.srx+=.08*k; p.R=[-.25,-.06,.32]; return p;
    },
    glide(ph) {
      const p=DANCE.step(ph), a=PI*ph/2, s=Math.sin(a);
      p.hx=.11*s; p.hry=.23*s; p.hy=-.05*Math.abs(s);
      p.fL=[.13*Math.max(0,s),.065*Math.max(0,s),.07*Math.max(0,s)];
      p.fR=[.13*Math.min(0,s),.065*Math.max(0,-s),.07*Math.max(0,-s)];
      p.L=[.44+.16*s,.21+.22*Math.cos(a),.18]; p.tilt=-.1*s; return p;
    },
    swayWave(ph) { const p = DANCE.sway(ph), w = Math.sin(ph * PI); p.L = [0.36 + 0.1 * w, 0.6, 0.14]; p.tilt += 0.05 * w; p.turn += 0.12; return p; },
    swayHeart(ph) { const p = DANCE.sway(ph); p.L = [0.05, 0.12, 0.27]; p.tilt = 0.2 + 0.05 * Math.sin(ph * PI / 2); p.nod += 0.05; p.hrz += 0.03; return p; },
    swayCheek(ph) { const p = DANCE.sway(ph), s = Math.sin(ph * PI / 2); p.L = [0.17, 0.4, 0.2]; p.tilt = 0.22 + 0.04 * s; p.turn -= 0.08; p.hx += 0.02 * s; return p; },
    twirl(ph) { return spinAt(DANCE.sway(ph), ph, 5, 2.6, true); },
    // City Pop
    step: DANCE.step,
    stepPoint(ph) {
      const p = DANCE.step(ph), up = Math.floor(ph) % 2 === 0, b = pulse(ph, 5);
      p.L = up ? [0.5, 0.56 + 0.04 * b, 0.18] : [0.1, -0.16, 0.32]; p.turn += up ? 0.18 : -0.06; p.tilt += up ? 0.1 : -0.04; p.hrz += up ? -0.05 : 0.04;
      return p;
    },
    stepKick(ph) {
      const p = DANCE.step(ph), odd = Math.floor(ph) % 2 === 1, l = Math.sin(PI * fr(ph));
      if (odd) { p.fL = [0.02, 0.07 * l, 0.17 * l]; p.srx -= 0.06 * l; p.hy += 0.02 * l; } else p.fL = [0, 0, 0];
      p.L = [0.44, 0.08 + 0.1 * l, 0.12]; return p;
    },
    stepSpin(ph) { return spinAt(DANCE.step(ph), ph, 6, 1.6, true); },
    // Synthwave
    drive: DANCE.drive,
    driveReach(ph) { const p = DANCE.drive(ph), s = Math.sin(ph * PI / 4); p.L = [0.22 + 0.24 * s, 0.22, 0.52]; p.turn += 0.28 * s; p.sry += 0.12 * s; return p; },
    driveLean(ph) { const p = DANCE.drive(ph), b = pulse(ph, 4); p.srx = -0.08; p.L = [0.33, -0.26, -0.02]; p.nod = 0.06 + 0.14 * b; p.tilt -= 0.08; p.hrz += 0.04; return p; },
    driveSpin(ph) { return spinAt(DANCE.drive(ph), ph, 5.5, 2, true); },
    // Breakbeat
    hype: DANCE.hype,
    hypeMic(ph) { const p = DANCE.hype(ph), b = pulse(ph, 5); p.micOut = 1; p.R = [-0.4, 0.48, 0.28]; p.L = [0.32, 0.28 + 0.3 * b, 0.2]; p.turn -= 0.15; p.nod -= 0.05; return p; },
    hypePump(ph) { const p = DANCE.hype(ph), b = pulse(ph, 6); p.L = [0.28, 0.32 + 0.34 * b, 0.16]; p.nod = 0.24 * b - 0.04; p.srx = 0.06 * b; return p; },
    hypeSpinJump(ph) { const p = spinAt(DANCE.hype(ph), ph, 6, 1.4, true), lp = fr(ph / 8) * 8, j = Math.sin(PI * ss((lp - 6) / 1.4)); p.hy += 0.12 * j; p.fL[1] += 0.1 * j; p.fR[1] += 0.1 * j; return p; },
    // 待机（没在演出时）
    idle(ph) {
      const p = P0(), s = Math.sin(ph * PI / 8), br = Math.sin(ph * PI / 2);
      p.hx = 0.03 * s; p.hrz = 0.04 * s; p.tilt = 0.08 * s; p.srx = 0.012 * br; p.nod = 0.02 * br;
      p.fL = [0, 0.012 * Math.max(0, s), 0]; p.fR = [0, 0.012 * Math.max(0, -s), 0];
      p.L = [0.43, -0.12 + 0.02 * br, 0.12]; return p;
    },
    idleWave(ph) {
      const p = MOVES.idle(ph), lp = fr(ph / 8) * 8, k = Math.sin(PI * ss(lp / 7.5)), w = Math.sin(ph * PI * 2.4);
      p.L = lerp3(p.L, [0.36 + 0.07 * w, 0.6, 0.22], k); p.tilt += 0.14 * k; p.turn += 0.06 * k; return p;
    },
    idleLook(ph) { const p = MOVES.idle(ph), lp = fr(ph / 8) * 8; p.turn += 0.38 * Math.sin(lp / 8 * 2 * PI); p.nod -= 0.06 * Math.sin(lp / 8 * PI); return p; },
    idleStretch(ph) {
      const p = MOVES.idle(ph), lp = fr(ph / 8) * 8, k = Math.sin(PI * ss((lp - 1) / 5));
      p.L = lerp3(p.L, [0.22, 0.66, 0.04], k); p.srx -= 0.08 * k; p.nod -= 0.12 * k; p.hy += 0.02 * k; return p;
    }
  };
  const FAM = {
    sway: ['conduct','listen','swayWave','twirl','swayCheek','swayHeart'],
    step: ['stepKick','stepSpin','glide','step','glide','stepPoint'],
    drive: ['drive', 'driveReach', 'drive', 'driveLean', 'driveReach', 'driveSpin'],
    hype: ['hype', 'hypeMic', 'hypePump', 'hype', 'hypeMic', 'hypeSpinJump'],
    idle: ['idleWave','idleLook','listen','idleStretch','idle','conduct']
  };
  function famPose(fam, ph) {
    const list = FAM[fam] || FAM.sway, ix = Math.floor(ph / 8), lp = ph - ix * 8;
    const cur = list[((ix % list.length) + list.length) % list.length];
    let p = MOVES[cur](ph);
    if (lp < 0.6 && ix > 0) { const prev = list[(((ix - 1) % list.length) + list.length) % list.length]; if (prev !== cur) p = lerpPose(MOVES[prev](ph), p, ss(lp / 0.6)); }
    st.move = cur;
    if (cur === 'idleWave' && st.lastPhrase !== ix) setExpr('wink', 0.7, 0);
    st.lastPhrase = ix;
    return p;
  }
  C.MOVES = MOVES; C.FAM = FAM;
  function reactPose(name, p, k, t) {
    const q = lerpPose(p, p, 0), el = t - st.reactT0;
    switch (name) {
      case 'salute':
        q.L=[.47-.29*Math.sin(el*PI),.37,.41]; q.tilt=.18; q.turn=.12; q.srx=.08; break;
      case 'skip': {
        const u=U.clamp((el-.15)/.55,0,1), rise=.18*4*u*(1-u);
        q.hy=rise; q.fL=[.06,rise*1.4,-rise]; q.fR=[0,rise,0];
        q.L=[.5,.52,.18]; q.tilt=-.14; break;
      }
      case 'soothe': q.L = [0.06, 0.04, 0.27]; q.tilt += 0.24; q.nod += 0.06; q.hy -= 0.02; break;
      case 'focus': q.L = [0.22, 0.22, 0.56]; q.nod -= 0.06; q.sry -= 0.12; break;
      case 'release': {
        const j = Math.sin(Math.min(1, el / 0.5) * PI);
        q.L = [0.3, 0.58, 0.06]; q.hy += 0.2 * j; q.fL = [q.fL[0], q.fL[1] + 0.17 * j, 0]; q.fR = [q.fR[0], q.fR[1] + 0.17 * j, 0]; q.nod -= 0.12;
        break;
      }
      case 'miss': q.turn += 0.2 * Math.sin(el * 30); q.tilt -= 0.08; break;
      case 'wrong': q.tilt -= 0.2; q.turn += 0.12 * Math.sin(el * 24); q.L = [0.36, -0.22, 0.05]; break;
      case 'switch': q.hy += 0.05; q.nod -= 0.1; break;
      case 'bow': q.srx = 0.42; q.nod = 0.32; q.hy = -0.05; q.L = [0.16, -0.12, 0.26]; q.R = [-0.14, -0.04, 0.3]; break;
      default: break;
    }
    return lerpPose(p, q, k);
  }

  // ---------- 两骨 IK ----------
  function solve(S, Tg, a, b, pole, E, Tout) {
    const d = tmp.d.copy(Tg).sub(S);
    let L = d.length(); if (L < 1e-5) { d.set(0, -1, 0); L = 1e-5; } else d.divideScalar(L);
    L = U.clamp(L, Math.abs(a - b) + 1e-3, (a + b) * 0.9995);
    Tout.copy(d).multiplyScalar(L).add(S);
    const cosA = U.clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    const w = tmp.w.copy(pole).addScaledVector(d, -pole.dot(d));
    if (w.lengthSq() < 1e-8) w.set(0, 0, 1).addScaledVector(d, -d.z);
    w.normalize();
    E.copy(S).addScaledVector(d, a * cosA).addScaledVector(w, a * sinA);
  }
  function armIK(side, tgt, rig) {
    const t = tmp;
    const Sp = t.S.copy(R['Shoulder_' + side]).applyQuaternion(t.qS).add(t.pS);
    const Tg = t.Tg.set(tgt[0], tgt[1], tgt[2]).applyQuaternion(t.qS).add(t.pS);
    const picking=RP.recital.active && side==='R' && (RP.recital.mode==='guitar'||rig!==J);
    const pole = (picking?t.pole.set(-1,.62,.88):t.pole.set(side === 'L' ? 0.7 : -0.7, -1, -0.3)).applyQuaternion(t.qS);
    solve(Sp, Tg, R.len['up' + side], R.len['fo' + side], pole, t.E, t.T2);
    t.dir.copy(t.E).sub(Sp).normalize();
    t.rd.copy(R.dir['up' + side]).applyQuaternion(t.qS);
    t.qA.setFromUnitVectors(t.rd, t.dir).multiply(t.qS);
    rig['Shoulder_' + side].quaternion.copy(t.qS).invert().multiply(t.qA);
    t.dir.copy(t.T2).sub(t.E).normalize();
    t.rd.copy(R.dir['fo' + side]).applyQuaternion(t.qA);
    t.qB.setFromUnitVectors(t.rd, t.dir).multiply(t.qA);
    rig['Elbow_' + side].quaternion.copy(t.qA).invert().multiply(t.qB);
  }
  function legIK(side, off, p, rig) {
    const t = tmp;
    const Hp = t.S.copy(R['Leg_' + side]).applyQuaternion(t.qH).add(t.pH);
    const F = t.Tg.copy(R.foot[side]); F.x += off[0]; F.y += off[1]; F.z += off[2];
    t.yawQ.setFromAxisAngle(AXIS_Y, p.hry * 0.6);
    const pole = t.pole.set(side === 'L' ? 0.14 : -0.14, 0, 1).applyQuaternion(t.yawQ);
    solve(Hp, F, R.len['th' + side], R.len['sh' + side], pole, t.E, t.T2);
    t.dir.copy(t.E).sub(Hp).normalize();
    t.rd.copy(R.dir['th' + side]).applyQuaternion(t.qH);
    t.qA.setFromUnitVectors(t.rd, t.dir).multiply(t.qH);
    rig['Leg_' + side].quaternion.copy(t.qH).invert().multiply(t.qA);
    t.dir.copy(t.T2).sub(t.E).normalize();
    t.rd.copy(R.dir['sh' + side]).applyQuaternion(t.qA);
    t.qB.setFromUnitVectors(t.rd, t.dir).multiply(t.qA);
    rig['Knee_' + side].quaternion.copy(t.qA).invert().multiply(t.qB);
    rig['Foot_' + side].quaternion.copy(t.qB).invert().multiply(t.yawQ);
  }
  function applyPose(p,rig=J,model=girl) {
    const t = tmp;
    spinQ.setFromAxisAngle(AXIS_Y, p.spin || 0);model.quaternion.copy(girlQ0).multiply(spinQ);
    rig.Hips.position.set(R.Hips.x + p.hx, R.Hips.y + p.hy, R.Hips.z + p.hz);
    t.eul.set(p.hrx, p.hry, p.hrz, 'YXZ'); rig.Hips.quaternion.setFromEuler(t.eul);
    t.eul.set(p.srx, p.sry, p.srz, 'YXZ'); rig.Spine.quaternion.setFromEuler(t.eul);
    t.eul.set(p.nod, p.turn, p.tilt, 'YXZ'); rig.Head.quaternion.setFromEuler(t.eul);
    t.qH.copy(rig.Hips.quaternion); t.pH.copy(rig.Hips.position);
    t.qS.copy(t.qH).multiply(rig.Spine.quaternion); t.pS.copy(R.Spine).applyQuaternion(t.qH).add(t.pH);
    armIK('L', p.L,rig); armIK('R', p.R,rig);
    legIK('L', p.fL, p,rig); legIK('R', p.fR, p,rig);
  }

  let instruments;
  function seated(guitar,angle,phase){
    const pose=P0(), music=RP.recital;
    pose.spin=angle;
    pose.hy=-.216;
    pose.fL=[.036,0,.298];pose.fR=[-.035,0,.332];
    pose.srx=.03+.016*Math.sin(phase*PI);
    pose.srz=.022*Math.sin(phase*PI*.5);
    pose.turn=(guitar?.1:-.23)+.07*Math.sin(phase*.63);
    pose.nod=.08+.04*Math.sin(phase*PI)+music.pick*.035;
    pose.tilt=.05*Math.cos(phase*.73);
    if(guitar){
      pose.L=[music.fret,.079+(music.fret-.34)*.28,.324];
      pose.R=[-.15,.01-.103*music.pick,.416];
    }else{
      pose.L=[music.leftX,-.018-.043*music.left,.426];
      pose.R=[music.rightX,-.017-.044*music.right,.431];
    }
    return pose;
  }

  function hairSpring(p, dt) {
    const h = st.hair, vx = (p.hx - st.lastHx) / Math.max(dt, 1e-3), vy = (p.hy - st.lastHy) / Math.max(dt, 1e-3);
    st.lastHx = p.hx; st.lastHy = p.hy;
    const tz = U.clamp(-vx * 0.25 - p.tilt * 0.35, -0.35, 0.35), tx = U.clamp(vy * 0.15 + 0.03 + p.nod * 0.2, -0.3, 0.35);
    h.vz += ((tz - h.z) * 70 - h.vz * 9) * dt; h.vx += ((tx - h.x) * 70 - h.vx * 9) * dt;
    h.z = U.clamp(h.z + h.vz * dt, -0.45, 0.45); h.x = U.clamp(h.x + h.vx * dt, -0.4, 0.45);
    J.HairBack.rotation.set(h.x, 0, h.z);
  }

  function spring(s, tx, tz, k, d, dt, lim) {
    s.vz += ((tz - s.z) * k - s.vz * d) * dt; s.vx += ((tx - s.x) * k - s.vx * d) * dt;
    s.z = U.clamp(s.z + s.vz * dt, -lim, lim); s.x = U.clamp(s.x + s.vx * dt, -lim, lim);
  }
  function secondary(p, dt, n) {
    let dsp = (p.spin || 0) - st.lastSpin; if (Math.abs(dsp) > PI) dsp = 0; st.lastSpin = p.spin || 0;
    st.spinVel = U.damp(st.spinVel, dsp / Math.max(dt, 1e-3), 8, dt);
    if (J.Skirt) {
      const sk = st.skirt, vx = (p.hx - st.lastHx) / Math.max(dt, 1e-3);
      spring(sk, U.clamp(-p.srx * 0.4 + p.hy * 0.4, -0.2, 0.2), U.clamp(vx * 0.5 + p.hrz * -0.5, -0.2, 0.2), 90, 10, dt, 0.25);
      sk.flare = U.damp(sk.flare, U.clamp(Math.abs(st.spinVel) / 9, 0, 1), 6, dt);
      J.Skirt.rotation.set(sk.x, 0, sk.z);
      const f = sk.flare; J.Skirt.scale.set(1 + 0.14 * f, 1 - 0.1 * f, 1 + 0.14 * f);
    }
    if (J.Ahoge) {
      const a = st.aho, vn = (p.nod - st.lastNod) / Math.max(dt, 1e-3), vt = (p.tilt - st.lastTilt) / Math.max(dt, 1e-3);
      st.lastNod = p.nod; st.lastTilt = p.tilt;
      spring(a, U.clamp(-vn * 0.12 - st.kick * 0.25, -0.6, 0.6), U.clamp(-vt * 0.12 - st.spinVel * 0.03, -0.6, 0.6), 160, 7, dt, 0.7);
      J.Ahoge.rotation.set(a.x, 0, a.z);
    }
    // 眼神：跟随鼠标 + 不时的小扫视；转圈时看向前方
    const e = st.eye;
    if (n > e.next) { e.sx = (Math.random() - 0.5) * 0.7; e.sy = (Math.random() - 0.5) * 0.5; e.next = n + 0.8 + Math.random() * 2.4; }
    const tx = U.clamp(st.lx * 0.9 + e.sx * 0.5, -1, 1), ty = U.clamp(-st.ly * 0.7 + e.sy * 0.5 + (st.pitch - 0.5) * 0.4, -1, 1);
    e.x = U.damp(e.x, tx, 14, dt); e.y = U.damp(e.y, ty, 14, dt);
    for (let i = 0; i < nodes.iris.length; i++) { const it = nodes.iris[i]; it.o.position.x = it.x + e.x * 0.012; it.o.position.y = it.y + e.y * 0.008; }
    st.micOut = U.damp(st.micOut, p.micOut || 0, 8, dt);
  }

  function expressions(n, ctx) {
    let e = n < st.exprUntil ? st.expr : 'open';
    if (st.ended && n >= st.exprUntil) e = 'happy';
    if (e === 'open') {
      if (n > st.blinkAt) { st.blinkUntil = n + 0.12; st.blinkAt = n + 2.4 + Math.random() * 3; }
      if (n < st.blinkUntil) e = 'soft';
    }
    for (const k in nodes.expr) if (nodes.expr[k]) nodes.expr[k].visible = k === e || (e === 'wink' && (k === 'open' || k === 'happy'));
    if (nodes.eyeOpenL) nodes.eyeOpenL.visible = e !== 'wink';
    if (nodes.happyR) nodes.happyR.visible = e !== 'wink';
    const m = Math.max(st.mouth, st.react === 'release' ? 0.8 : 0, e === 'star' ? 0.5 : 0);
    const open = m > 0.1;
    if (nodes.mouthOpen) { nodes.mouthOpen.visible = open; if (open) nodes.mouthOpen.scale.set(1 - 0.1 * m, 0.26 + .78 * m, 1); }
    if (nodes.smile) nodes.smile.visible = !open;
    if (nodes.brows) nodes.brows.position.y = nodes.browsY + 0.016 * (st.pitch - 0.5) + 0.014 * st.browUp - (e === 'dizzy' ? 0.01 : 0);
    if (blushMat) blushMat.opacity = 0.45 + 0.5 * U.clamp(ctx.flow, 0, 1);
  }

  function stageFx(dt, ctx) {
    const low = RP.perf.tier === 'low';
    colA.setRGB(ctx.accent[0] / 255, ctx.accent[1] / 255, ctx.accent[2] / 255).convertSRGBToLinear();
    colB.setRGB(ctx.glow[0] / 255, ctx.glow[1] / 255, ctx.glow[2] / 255).convertSRGBToLinear();
    lights.rimL.color.copy(colA); lights.rimR.color.copy(colB);
    const li = 0.37 + 0.24 * st.kick + 0.18 * ctx.arousal;
    lights.rimL.intensity = li; lights.rimR.intensity = li;
    if (!low || frame % 3 === 0) {
      for (let i = 0; i < bulbs.length; i++) {
        const mat = bulbs[i].material, lit = ((i + st.beatCount * 3) % 6) < 2;
        mat.emissiveIntensity = U.damp(mat.emissiveIntensity, lit ? 3.2 + 2.5 * st.kick : 0.45, 10, dt * (low ? 3 : 1));
        mat.emissive.copy(bulbBase).lerp(colA, 0.55);
      }
    }
    const s = 1 + 0.16 * st.kick;
    for (let i = 0; i < woofers.length; i++) woofers[i].scale.set(s, s, s);
    const k = 1.38, jump = Math.max(0, J.Hips.position.y - R.Hips.y);
    shadow.position.x = J.Hips.position.x * k; shadow.position.z = 0.2 + J.Hips.position.z * k;
    const sc = 1 - Math.min(0.45, jump * 2.2); shadow.scale.set(sc, sc, 1); shadow.material.opacity = sc;
  }

  function cameraUpdate(dt, n) {
    const idle = RP.perf.reduced ? 0 : Math.sin(n * 0.13) * 0.07;
    st.yaw = U.damp(st.yaw, st.yawT + idle, 4, dt); st.pitchC = U.damp(st.pitchC, st.pitchT, 4, dt); st.zoom = U.damp(st.zoom, st.zoomT, 5, dt);
    const concert=RP.recital.active;
    const dist = 12.6, ty = concert?1.61:1.62;
    camera.position.set(Math.sin(st.yaw) * dist, ty + (concert?3.95:1.05) + st.pitchC * 3, Math.cos(st.yaw) * dist + 0.1);
    camera.lookAt(0, ty, 0.1);
    const recitalFit=RP.recital.focused?Math.min(1.48,1.31*camera.aspect):
      C._lay.mobile?Math.min(.66,1.18*camera.aspect):Math.min(1.32,.75*camera.aspect);
    const fit=concert?recitalFit:zoomFit;
    const z = fit * st.zoom;
    if (Math.abs(camera.zoom - z) > 1e-3) { camera.zoom = z; camera.updateProjectionMatrix(); }
  }

  // ctx: { phase, running, flow, arousal, accent:[r,g,b], glow:[r,g,b] }
  C.update = function (dt, ctx) {
    if (!C.ready) return;
    frame++;
    const n = nowS();
    st.kick *= Math.exp(-dt * 9); st.snare *= Math.exp(-dt * 8); st.mouth = Math.max(0, st.mouth - dt * 2.6); st.browUp *= Math.exp(-dt * 3);
    st.blend = Math.min(1, st.blend + dt / 0.6);
    st.lx = U.damp(st.lx, st.lookX, 5, dt); st.ly = U.damp(st.ly, st.lookY, 5, dt);
    const STY = RP.seq.styles, ph = ctx.phase;
    const famOf = (id) => (ctx.running ? (STY[id] || STY.lofi).dance : (RP.seq.running ? 'sway' : 'idle'));
    let p = famPose(famOf(st.styleId), ph);
    if (st.blend < 1) { const k = st.blend * st.blend * (3 - 2 * st.blend); p = lerpPose(famPose(famOf(st.prevStyle), ph), p, k); }
    if (st.ended && !st.react) p = lerpPose(p, MOVES.idleWave(ph), 0.8);
    if (st.react) {
      const t = (n - st.reactT0) / st.reactDur;
      if (t >= 1) st.react = null;
      else { const k = t < 0.15 ? t / 0.15 : t > 0.7 ? (1 - t) / 0.3 : 1; p = reactPose(st.react, p, k, n); }
    }
    p.nod += -(st.pitch - 0.5) * 0.16 + st.ly * 0.14;
    p.turn += st.lx * 0.38;
    p.hy -= 0.02 * st.kick;
    p.srz += 0.035 * st.snare * st.snareSign;
    p.srx += 0.012 * Math.sin(n * 2.1);   // 呼吸
    const music=RP.recital;
    if(music.active && !instruments)instruments=RP.makeRecitalStage(T,girl);
    if(instruments)instruments.update(music,n);
    const singing=music.active&&music.mode==='vocal';
    if(nodes.mic)nodes.mic.visible=!music.active||singing;
    if(singing){
      p=DANCE.sway(ph);
      p.R=[-.09,.105,.38];
      p.L=[.34+.085*Math.sin(ph),.05*Math.sin(ph*1.5),.31];
      st.mouth=U.damp(st.mouth,music.voice||0,22,dt);
      st.kick=music.pick*.38;
      st.beatCount=Math.floor(ph);
    }else if(music.active){
      const guitar=music.mode==='guitar',duet=music.mode==='duet';
      p=seated(guitar,guitar?-.09:duet?1.32:1.52,ph);
      if(duet){
        applyPose(seated(true,-.16,ph+.3),instruments.joints,instruments.partner);
        if(instruments.joints.Skirt)instruments.joints.Skirt.scale.z=.88;
      }
      st.beatCount=Math.floor(ph);
      st.kick=Math.max(music.left,music.right,music.pick)*.38;
    }
    // 平滑肢体目标，保留转身的完整角度，避免跨越 2π 时反转。
    if (st.previous) {
      const spin=p.spin;
      p=lerpPose(st.previous,p,1-Math.exp(-dt*17)); p.spin=spin;
    }
    st.previous=p;
    J.Hand_L.rotation.z=.16*Math.sin(ph*PI)+.2*p.L[1];
    applyPose(p);
    secondary(p, dt, n);
    if(music.active && !singing && J.Skirt)J.Skirt.scale.z=.88;
    hairSpring(p, dt);
    expressions(n, ctx);
    stageFx(dt, ctx);
    if(music.active){shadow.position.x=girl.position.x;shadow.position.z=girl.position.z}
    cameraUpdate(dt, n);
  };
  C.render = function () {
    if (!C.ready) return;
    const every = RP.perf.p.glEvery;
    if (every > 1 && frame % every) return;
    root.updateMatrixWorld(true);
    if (nodes.mic && nodes.mouthOpen) {
      nodes.mouthOpen.getWorldPosition(tmp.m); tmp.m.x -= 0.02; tmp.m.y -= 0.12; tmp.m.z += 0.3;
      if (st.micOut > 0.01) { nodes.mic.getWorldPosition(tmp.pS); tmp.pS.x -= 1.2; tmp.pS.y += 1.6; tmp.pS.z += 2.4; tmp.m.lerp(tmp.pS, st.micOut); }
      nodes.mic.lookAt(tmp.m.x, tmp.m.y, tmp.m.z);
    }
    renderer.render(scene, camera);
  };
})(window.RP = window.RP || {});
