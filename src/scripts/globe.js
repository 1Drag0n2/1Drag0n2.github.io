const canvas = document.querySelector('[data-globe]');

if (canvas instanceof HTMLCanvasElement) {
  const context = canvas.getContext('2d');
  if (context) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const locations = [
      { name: 'NEXUS', lon: 12, lat: 52 },
      { name: 'ARCHIVE-07', lon: 112, lat: 34 },
      { name: 'BLACKSITE', lon: -68, lat: -16 },
      { name: 'GHOST RELAY', lon: -122, lat: 39 },
      { name: 'NULL SECTOR', lon: 22, lat: -28 },
      { name: 'THE VAULT', lon: 142, lat: -25 },
    ];

    // Simplified, hand-drawn geographic silhouettes in longitude/latitude.
    const continents = [
      [[-168,70],[-145,72],[-128,60],[-125,52],[-132,48],[-124,40],[-117,32],[-108,27],[-100,20],[-91,18],[-84,9],[-78,9],[-80,25],[-68,45],[-58,52],[-78,61],[-103,72],[-135,75]],
      [[-82,12],[-70,10],[-60,5],[-51,-3],[-45,-16],[-49,-28],[-57,-39],[-67,-55],[-74,-43],[-77,-24]],
      [[-11,72],[22,72],[42,62],[60,58],[78,60],[98,54],[119,49],[135,42],[145,32],[131,22],[112,18],[102,7],[91,8],[80,20],[67,24],[54,28],[43,38],[31,40],[22,34],[13,42],[2,48],[-8,57]],
      [[-18,36],[-5,37],[10,33],[25,30],[35,12],[43,-11],[35,-25],[25,-34],[16,-35],[8,-28],[-1,-15],[-8,3],[-16,15]],
      [[112,-11],[130,-10],[146,-17],[153,-28],[145,-39],[130,-43],[116,-34]],
      [[-52,82],[-28,78],[-22,67],[-38,59],[-52,63],[-60,72]],
      [[45,-13],[50,-17],[49,-25],[45,-24]],
      [[130,32],[140,36],[144,43],[139,45],[133,40]],
    ];

    let width = 0;
    let height = 0;
    let rotation = -0.45;
    let frame = 0;
    let previousTime = 0;

    const toVector = (longitude, latitude) => {
      const lon = longitude * Math.PI / 180 + rotation;
      const lat = latitude * Math.PI / 180;
      const cosLat = Math.cos(lat);
      const x = cosLat * Math.sin(lon);
      const y = Math.sin(lat);
      const z = cosLat * Math.cos(lon);
      return { x, y, z };
    };

    const project = (point, radius, cx, cy) => ({
      x: cx + point.x * radius,
      y: cy - point.y * radius,
      z: point.z,
    });

    const clipToFront = (points) => {
      const output = [];
      for (let i = 0; i < points.length; i += 1) {
        const current = points[i];
        const next = points[(i + 1) % points.length];
        const currentInside = current.z >= 0;
        const nextInside = next.z >= 0;
        if (currentInside) output.push(current);
        if (currentInside !== nextInside) {
          const t = current.z / (current.z - next.z);
          output.push({
            x: current.x + (next.x - current.x) * t,
            y: current.y + (next.y - current.y) * t,
            z: 0,
          });
        }
      }
      return output;
    };

    const drawCurve = (coordinates, radius, cx, cy, color, lineWidth) => {
      context.beginPath();
      let drawing = false;
      for (const [longitude, latitude] of coordinates) {
        const point = toVector(longitude, latitude);
        if (point.z > 0.008) {
          const p = project(point, radius, cx, cy);
          if (!drawing) context.moveTo(p.x, p.y);
          else context.lineTo(p.x, p.y);
          drawing = true;
        } else {
          drawing = false;
        }
      }
      context.strokeStyle = color;
      context.lineWidth = lineWidth;
      context.stroke();
    };

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect.width * dpr));
      const nextHeight = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
        canvas.width = nextWidth;
        canvas.height = nextHeight;
      }
      width = rect.width;
      height = rect.height;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);

      const size = Math.min(width, height);
      const radius = size * 0.465;
      const cx = width / 2;
      const cy = height / 2;
      if (radius < 2) return;

      context.save();
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.clip();

      const base = context.createRadialGradient(cx - radius * 0.34, cy - radius * 0.42, radius * 0.04, cx, cy, radius * 1.12);
      base.addColorStop(0, '#485362');
      base.addColorStop(0.48, '#202a37');
      base.addColorStop(1, '#080c13');
      context.fillStyle = base;
      context.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Geographic grid: each line is clipped to the visible hemisphere.
      for (let latitude = -75; latitude <= 75; latitude += 15) {
        const points = [];
        for (let longitude = -180; longitude <= 180; longitude += 3) points.push([longitude, latitude]);
        drawCurve(points, radius, cx, cy, 'rgba(188, 202, 220, 0.13)', 0.65);
      }
      for (let longitude = -180; longitude < 180; longitude += 15) {
        const points = [];
        for (let latitude = -90; latitude <= 90; latitude += 3) points.push([longitude, latitude]);
        drawCurve(points, radius, cx, cy, 'rgba(188, 202, 220, 0.12)', 0.65);
      }

      // Continents are projected onto the sphere, not rotated as a flat layer.
      for (const shape of continents) {
        const vectors = shape.map(([lon, lat]) => toVector(lon, lat));
        const visible = clipToFront(vectors);
        if (visible.length < 3) continue;
        context.beginPath();
        visible.forEach((point, index) => {
          const p = project(point, radius, cx, cy);
          if (index === 0) context.moveTo(p.x, p.y);
          else context.lineTo(p.x, p.y);
        });
        context.closePath();
        context.fillStyle = 'rgba(174, 190, 210, 0.27)';
        context.strokeStyle = 'rgba(205, 218, 235, 0.34)';
        context.lineWidth = 0.8;
        context.fill();
        context.stroke();
      }

      // Research locations are real points on the globe. The far hemisphere is never drawn.
      for (const location of locations) {
        const point = toVector(location.lon, location.lat);
        if (point.z <= 0.12) continue;
        const p = project(point, radius, cx, cy);
        const depth = Math.min(1, (point.z - 0.12) / 0.55);
        context.globalAlpha = 0.5 + depth * 0.5;
        context.beginPath();
        context.arc(p.x, p.y, 2.2 + depth * 0.5, 0, Math.PI * 2);
        context.fillStyle = '#e1e9f4';
        context.shadowColor = '#c7d8f3';
        context.shadowBlur = 10;
        context.fill();
        context.shadowBlur = 0;
        context.beginPath();
        context.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
        context.strokeStyle = 'rgba(208, 222, 242, 0.38)';
        context.lineWidth = 0.7;
        context.stroke();
        context.font = '600 8px ui-monospace, SFMono-Regular, Menlo, monospace';
        context.letterSpacing = '1px';
        context.fillStyle = '#e0e8f3';
        context.fillText(location.name, p.x + 9, p.y - 7);
      }
      context.globalAlpha = 1;

      // Fixed lighting makes the sphere read as a volume while the map moves beneath it.
      const light = context.createRadialGradient(cx - radius * 0.38, cy - radius * 0.42, radius * 0.06, cx - radius * 0.08, cy - radius * 0.02, radius * 1.12);
      light.addColorStop(0, 'rgba(220, 232, 248, 0.15)');
      light.addColorStop(0.52, 'rgba(15, 22, 33, 0.04)');
      light.addColorStop(1, 'rgba(1, 4, 9, 0.78)');
      context.fillStyle = light;
      context.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
      context.restore();

      // A restrained atmospheric rim, separate from the rotating surface.
      context.beginPath();
      context.arc(cx, cy, radius + 1, 0, Math.PI * 2);
      context.strokeStyle = 'rgba(190, 210, 236, 0.46)';
      context.lineWidth = 1.1;
      context.shadowColor = 'rgba(156, 184, 220, 0.34)';
      context.shadowBlur = 13;
      context.stroke();
      context.shadowBlur = 0;
    };

    const tick = (time) => {
      if (document.hidden) {
        frame = 0;
        return;
      }
      if (previousTime && !reducedMotion) {
        const delta = Math.min(time - previousTime, 40);
        rotation += delta * 0.000115;
      }
      previousTime = time;
      draw();
      if (!reducedMotion) frame = window.requestAnimationFrame(tick);
    };

    const observer = new ResizeObserver(() => draw());
    observer.observe(canvas);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !reducedMotion && !frame) {
        previousTime = 0;
        frame = window.requestAnimationFrame(tick);
      }
    });
    frame = window.requestAnimationFrame(tick);
  }
}
