// Shared isometric projection with the infrastructure page. The conversation and badge stand upright on the chip.
(() => {
  const image = document.querySelector('.infra-cover .stack');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.className = image.className;
  canvas.setAttribute('aria-hidden', 'true');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const width = 680, height = 550;
  let yaw, tilt, time = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;

  function project([u, v, z]) {
    const depth = u * Math.sin(yaw) + v * Math.cos(yaw);
    return [340 + u * Math.cos(yaw) - v * Math.sin(yaw),
      372 + depth * Math.sin(tilt) - z * Math.cos(tilt)];
  }

  function line(points, color, weight = 1) {
    ctx.beginPath();
    for (const point of points) ctx.lineTo(...project(point));
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function glow(point, radius, color) {
    const [px, py] = project(point);
    const g = ctx.createRadialGradient(px, py, 0, px, py, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(px-radius, py-radius, radius*2, radius*2);
  }

  // A rounded square swept vertically gives each layer a continuous polished edge.
  function box(u, v, z, size, depth, radius, top, side, rim) {
    const r = size / 2 - radius;
    const ring = [];
    for (let corner = 0; corner < 4; corner++) {
      for (let i = 0; i <= 6; i++) {
        const a = (corner + i / 6) * Math.PI / 2;
        ring.push([u + (corner === 0 || corner === 3 ? r : -r) + radius * Math.cos(a),
          v + (corner < 2 ? r : -r) + radius * Math.sin(a), z]);
      }
    }
    const face = ring.map(project);
    const left = Math.min(...face.map(p => p[0]));
    const right = Math.max(...face.map(p => p[0]));
    const bottomY = face[0][1] + depth * Math.cos(tilt);
    const start = face.findIndex(p => p[0] === right);
    const front = face.slice(start).concat(face.slice(0,start));
    front.length = front.findIndex(p => p[0] === left) + 1;
    const bottom = front.map(([px,py]) => [px,py+depth*Math.cos(tilt)]);
    const middle = (project([u+r,v+r,z])[0] - left) / (right-left);
    const edge = ctx.createLinearGradient(left, 0, right, 0);
    const stops = [0,.025,.10,middle-.055,middle,middle+.055,.93,.985,1];
    side.forEach((c,i) => edge.addColorStop(stops[i], c));
    ctx.beginPath();
    for (const p of front) ctx.lineTo(...p);
    for (const p of bottom.reverse()) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle = edge;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1;
    ctx.stroke();
    const surface = ctx.createLinearGradient(left, bottomY, right, face[14][1]);
    top.forEach((c,i) => surface.addColorStop(i/(top.length-1), c));
    ctx.beginPath();
    for (const p of face) ctx.lineTo(...p);
    ctx.closePath();
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  const glass = ['#53dcac','#117958','#0d4739','#118567','#7df6bb','#0d5b45','#032c24','#0b7159','#39dba2'];
  const metal = ['#4ca987','#174e40','#123d35','#1b5849','#498873','#11392f','#082920','#115241','#26765c'];

  function circuits() {
    for (let i = 0; i < 4; i++) {
      const rotate = (a,b) => [[a,b,0],[-b,a,0],[-a,-b,0],[b,-a,0]][i];
      for (let j = -2; j <= 2; j++) {
        const offset = j * 42;
        const end = 275 + 29 * Math.cos(i*7+j*3);
        const path = [rotate(135,offset),rotate(205,offset),rotate(239,offset+j*13),rotate(end,offset+j*13)];
        line(path,'#63d9a444',1.2);
        const pos = ((time*.55 + i*.23 + j*.37 + 2) % 1) * 3;
        const k = Math.floor(pos);
        const p = path[k].map((a,n) => a+(path[k+1][n]-a)*(pos-k));
        glow(p,11,'#b3ff796b');
        line([p,[p[0],p[1],3]],'#cdff96',3);
        ctx.beginPath();
        ctx.arc(...project(path[3]),3,0,Math.PI*2);
        ctx.strokeStyle = '#80ffc17a';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }
  }

  const question = new Path2D('M-68 0H68Q92 0 92 24V74Q92 98 68 98H-15L-57 130V98H-68Q-92 98-92 74V24Q-92 0-68 0Z');
  const answer = new Path2D('M-115 0H115Q145 0 145 30V140Q145 170 115 170H-54L-109 211V170H-115Q-145 170-145 140V30Q-145 0-115 0Z');
  const badge = new Path2D();
  badge.arc(0,0,57,0,Math.PI*2);
  const spark = new Path2D('M0-35Q3-4 32 0Q3 4 0 35Q-3 4-32 0Q-3-4 0-35Z');

  // Use a local coordinate frame for the two faces. Extrude toward the back of the scene.
  function upright(origin, angle, path, depth, palette, paint) {
    const base = project(origin);
    const dx = Math.cos(angle), dy = Math.sin(angle);
    const along = project([origin[0]+dx, origin[1]+dy, origin[2]]);
    const back = project([origin[0]+dy, origin[1]-dx, origin[2]]);
    ctx.save();
    ctx.transform(along[0]-base[0], along[1]-base[1], 0, Math.cos(tilt), ...base);
    const shiftX = (back[0]-base[0])/(along[0]-base[0]);
    const shiftY = (back[1]-base[1]-shiftX*(along[1]-base[1]))/Math.cos(tilt);
    const side = ctx.createLinearGradient(-45,-42,45,124);
    palette.edge.forEach((c,i)=>side.addColorStop(i/(palette.edge.length-1),c));
    ctx.fillStyle = side;
    ctx.strokeStyle = palette.rim;
    ctx.lineWidth = 1.5;
    for (let n=depth;n>0;n--) {
      ctx.save();
      ctx.translate(n*shiftX,n*shiftY);
      ctx.fill(path);
      if (n === depth) ctx.stroke(path);
      ctx.restore();
    }
    const front = ctx.createLinearGradient(-95,-24,85,152);
    palette.face.forEach((c,i)=>front.addColorStop(i/(palette.face.length-1),c));
    ctx.fillStyle = front;
    ctx.fill(path);
    ctx.stroke(path);
    paint();
    ctx.restore();
  }

  const teal = {
    edge: ['#8bf8cc','#319977','#094534','#168666','#032d2a'],
    face: ['#219971','#166a50','#073a32','#0e6a50'], rim: '#7af7c3'
  };
  const green = {
    edge: ['#caffa0','#76b943','#429658','#78de61','#117350'],
    face: ['#f2ffc9','#c7ff7d','#a0f767','#6ae897'], rim: '#ebffb5'
  };

  function draw() {
    yaw = .73 + x*.25 + Math.sin(time*.46)*.08;
    tilt = .45 + y*.095 + Math.sin(time*.61)*.018;
    ctx.clearRect(0,0,width,height);
    ctx.lineJoin = ctx.lineCap = 'round';
    circuits();
    glow([0,0,15],268,'#00b87980');
    box(0,0,34,300,29,24,['#1c9470','#072b23','#176f57'],glass,'#7effc996');
    box(0,0,47,270,13,18,['#89ffc4','#177557'],metal,'#48fdaa88');
    box(0,0,69,300,22,24,['#22ab79','#0a6249','#083b2e','#11805d'],glass,'#80ffc3');
    box(0,0,70,266,1,17,['#0e6248','#072d27','#0c513a'],metal,'#70efab88');
    for (const side of [0,1]) {
      const point = (a,z) => side ? [150,a,z] : [a,150,z];
      for (let i=0; i<3; i++) line([point(-112+i*16,20),point(-106+i*16,20)],'#c6ff85',4);
      for (let i=0; i<11; i++) line([point(30+i*8,20),point(33+i*8,20)],'#041e1b',5);
      line([point(-110,57), point(105,57)],'#073627',3);
      const pos = -110 + (time*.4%1)*184;
      line([point(pos,57),point(pos+28,57)],'#bfff73',2);
    }

    // A ring of moving points links the conversation to the evaluation layer.
    glow([0,0,74],143,'#b3ff7677');
    for (let i=0; i<44; i++) {
      const a = (i/44)*2*Math.PI;
      const x = Math.cos(a)*104, y = Math.sin(a)*104;
      const level = 74+Math.pow((1+Math.sin(a*3+time*2))/2,4)*16;
      line([[x,y,72],[x,y,level]],'#97f6acb3',2);
    }
    const rear = [-165,28,289+Math.sin(time*1.4)*7];
    upright(rear,-.17,question,17,teal,()=>{
      for(let i=-1;i<=1;i++) {
        ctx.fillStyle = '#d0ff93';
        ctx.beginPath();
        ctx.arc(i*32-7,43+Math.sin(time*3+i)*3,9,0,Math.PI*2);
        ctx.fill();
      }
    });
    const front = [56,36,309+Math.sin(time*1.25+.9)*8];
    glow(front,135,'#caff643b');
    upright(front,-1.28,answer,21,green,()=>{
      ctx.fillStyle='#07533b';
      ctx.save();
      ctx.translate(-82,82);
      ctx.fill(spark);
      ctx.translate(24,-29);
      ctx.scale(.36,.36);
      ctx.fill(spark);
      ctx.restore();
      ctx.strokeStyle='#12593c';
      ctx.lineWidth=11;
      for (const [offset,end] of [[55,98],[84,83],[113,47]]) {
        ctx.beginPath();
        ctx.moveTo(-20,offset);
        ctx.lineTo(end,offset);
        ctx.stroke();
      }
    });
    const check = [187,37,183+Math.sin(time*1.5+2)*7];
    glow(check,99,'#82ffc66b');
    upright(check,-1.18,badge,14,teal,()=>{
      ctx.beginPath();
      ctx.arc(0,0,47,0,Math.PI*2);
      ctx.strokeStyle='#79efb177';
      ctx.lineWidth=1.5;
      ctx.stroke();
      ctx.strokeStyle='#cfff8c';
      ctx.lineWidth=10;
      ctx.beginPath();
      ctx.moveTo(-22,1);
      ctx.lineTo(-6,17);
      ctx.lineTo(24,-17);
      ctx.stroke();
    });
  }

  let visible = false, frame = 0, last = 0;
  function animate(now) {
    frame = 0;
    if (!visible || document.hidden || motion.matches) return;
    const dt = Math.min(now-last,60);
    if (dt >= 30) {
      last = now;
      time += dt/1000;
      x += (targetX-x)*.15;
      y += (targetY-y)*.15;
      draw();
    }
    frame = requestAnimationFrame(animate);
  }
  function refresh() {
    if (motion.matches) {
      x = y = time = 0;
      draw();
    } else if (!frame) frame = requestAnimationFrame(animate);
  }
  function resize() {
    const scale = Math.min(2,devicePixelRatio) * canvas.clientWidth / width;
    if (!scale) return;
    canvas.width = Math.round(width*scale);
    canvas.height = Math.round(height*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    draw();
  }
  canvas.style.aspectRatio = width + ' / ' + height;
  image.replaceWith(canvas);
  resize();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || motion.matches) return;
    targetX = e.offsetX/canvas.clientWidth*2-1;
    targetY = e.offsetY/canvas.clientHeight*2-1;
  });
  canvas.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
})();
