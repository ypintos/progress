// ============================================================
// charts.js — mini gráficos de línea en canvas, sin dependencias
// ============================================================

function drawLineChart(canvas, points, opts = {}) {
  // points: [{x: label, y: number|null}]
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 320;
  const cssH = opts.height || 140;
  canvas.width = cssW * dpr;
  canvas.height = cssH * dpr;
  canvas.style.height = cssH + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0,0,cssW,cssH);

  const valid = points.filter(p => p.y !== null && p.y !== undefined);
  if (valid.length < 1) {
    ctx.fillStyle = '#B7ACA2';
    ctx.font = '13px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Aún no hay datos suficientes', cssW/2, cssH/2);
    return;
  }

  const padL = 34, padR = 12, padT = 16, padB = 22;
  const ys = valid.map(p=>p.y);
  let minY = Math.min(...ys), maxY = Math.max(...ys);
  if (minY === maxY) { minY -= 1; maxY += 1; }
  const rangePad = (maxY - minY) * 0.15;
  minY -= rangePad; maxY += rangePad;

  const plotW = cssW - padL - padR;
  const plotH = cssH - padT - padB;
  const n = points.length;
  const xFor = (i) => padL + (n<=1 ? plotW/2 : (i/(n-1))*plotW);
  const yFor = (v) => padT + plotH - ((v - minY)/(maxY-minY))*plotH;

  // grid lines (3)
  ctx.strokeStyle = '#EFE7DC';
  ctx.lineWidth = 1;
  ctx.font = '10px Inter, sans-serif';
  ctx.fillStyle = '#B7ACA2';
  ctx.textAlign = 'right';
  for (let i=0;i<=2;i++) {
    const v = minY + (maxY-minY)*(i/2);
    const y = yFor(v);
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(cssW-padR, y); ctx.stroke();
    ctx.fillText(Utils.fmt1(v), padL-6, y+3);
  }

  // line
  const color = opts.color || '#C77B88';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let started = false;
  points.forEach((p,i) => {
    if (p.y === null || p.y === undefined) { started = false; return; }
    const x = xFor(i), y = yFor(p.y);
    if (!started) { ctx.moveTo(x,y); started = true; } else { ctx.lineTo(x,y); }
  });
  ctx.stroke();

  // fill under line
  ctx.lineTo(xFor(n-1), padT+plotH);
  ctx.lineTo(xFor(0), padT+plotH);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0,padT,0,padT+plotH);
  grad.addColorStop(0, color + '33');
  grad.addColorStop(1, color + '02');
  ctx.fillStyle = grad;
  ctx.fill();

  // points
  points.forEach((p,i) => {
    if (p.y === null || p.y === undefined) return;
    const x = xFor(i), y = yFor(p.y);
    ctx.beginPath();
    ctx.arc(x,y,3.2,0,Math.PI*2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();
  });

  // x labels (first, middle, last)
  ctx.fillStyle = '#B7ACA2';
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'center';
  const idxs = n <= 5 ? points.map((_,i)=>i) : [0, Math.floor(n/2), n-1];
  idxs.forEach(i => {
    ctx.fillText(points[i].x, xFor(i), cssH-6);
  });
}

window.Charts = { drawLineChart };
