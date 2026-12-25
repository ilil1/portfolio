// Project the server layers and individual modules from a shared 3D coordinate system.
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
      361 + depth * Math.sin(tilt) - z * Math.cos(tilt)];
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
  const lime = ['#e8ffbe','#cbff77','#a3f553','#baff63','#edffb8','#87e34a','#4bbf63','#6de45b','#cfff83'];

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

  function draw() {
    yaw = .73 + x*.32 + Math.sin(time*.46)*.105;
    tilt = .48 + y*.105 + Math.sin(time*.61)*.02;
    ctx.clearRect(0,0,width,height);
    ctx.lineJoin = ctx.lineCap = 'round';
    circuits();
    glow([0,0,15],265,'#00b87988');
    for (let i=0; i<3; i++) {
      const z = 25+i*49;
      box(0,0,z,308,27,19,['#1c9470','#072b23','#176f57'],glass,'#7effc996');
      for (const side of [0,1]) {
        const point = a => side ? [154,a,z-14] : [a,154,z-14];
        for (let j=0;j<3;j++) {
          const start = -122+j*14;
          line([point(start),point(start+5)],'#caff86',3.5);
        }
        for (let j=0;j<12;j++) {
          const start = 26+j*8;
          line([point(start),point(start+3)],'#041e1b',5);
        }
      }
      if (i<2) box(0,0,z+18,273,18,16,['#64ffc1','#177557'],metal,'#48fdaa88');
    }

    const cells = [];
    for (let u=-94;u<=94;u+=94) for (let v=-94;v<=94;v+=94) {
      if (u||v) cells.push([u,v,123]);
    }
    cells.sort((a,b)=>project(a)[1]-project(b)[1]);
    for (const [u,v] of cells) {
      box(u,v,182,86,56,10,['#267d61','#154e40','#428e6e'],metal,'#82ddb4');
      box(u,v,184,76,2,8,['#23795c','#093d31','#20654e'],glass,'#79e0a882');
      line([[u-22,v+43,163],[u-7,v+43,163]],'#80efad',2.6);
    }
    const lift = 283+Math.sin(time*1.6)*9;
    glow([0,0,191],129,'#b7ff6399');
    ctx.setLineDash([3,5]);
    for (const [u,v] of [[-41,41],[41,41],[41,-41]]) {
      line([[u,v,180],[u,v,lift-77]],'#caff8fc4',1.5);
    }
    ctx.setLineDash([]);
    box(0,0,lift,86,78,10,['#f6ffce','#beff69','#ecffab'],lime,'#ecffbc');
    glow([0,0,lift-35],105,'#cfff6344');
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
