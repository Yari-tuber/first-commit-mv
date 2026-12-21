// scene.js —— 《第一次提交》MV 画面（全部用代码画：夜灯纸片剪影）
// 画风思路参考：Miranda Dixon-Luinenburg 的 paper-cut（MIT）的分层色纸、投影、纸边高光、关节剪影画法。
// 故事、场景、分镜全部来自这首歌。画面只由时间 t 决定，随机全部用 hash。
const W = 1920, H = 1080, TAU = Math.PI * 2;
const PAL = {
  bg: '#0b1220', paper: '#f7efe0', cream: '#fff3d6', gold: '#ffd166', amber: '#ffb454', orange: '#ff8a4c',
  coral: '#ff6b4a', cyan: '#58d6ff', green: '#7ee787', blue: '#16233b', blue2: '#1c2c48', blue3: '#24395c',
  ink: '#070d18', ink2: '#0a1426'
};
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (i, j = 0) => { let h = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const easeOut3 = t => 1 - (1 - t) ** 3;
const easeOutBack = (t, s = 1.8) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
const inOut2 = t => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const F900 = px => `${px}px "NotoSansSC-900", "Arial Black", sans-serif`;
const F500 = px => `${px}px "NotoSansSC-500", sans-serif`;
const FMONO = px => `${px}px "Consolas", "Courier New", monospace`;

// ---------------- 基础形状 / 纸片工具 ----------------
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }
function poly(ctx, pts) { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); }
function fillPoly(ctx, pts, color) { ctx.fillStyle = color; poly(ctx, pts); ctx.fill(); }
function paperRR(ctx, x, y, w, h, r, color, opt = {}) {
  const sh = opt.shadow ?? 10;
  if (sh) { ctx.save(); ctx.translate(opt.sx || 0, sh); ctx.fillStyle = opt.shadowColor || 'rgba(4,8,16,.30)'; rr(ctx, x, y, w, h, r); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = color; rr(ctx, x, y, w, h, r); ctx.fill();
  if (opt.rim) { ctx.strokeStyle = opt.rim; ctx.lineWidth = opt.rimW || 2.5; rr(ctx, x + 1, y + 1, w - 2, h - 2, Math.max(0, r - 1)); ctx.stroke(); }
}
function taper(ctx, x0, y0, x1, y1, w0, w1, color) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); ctx.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2);
  ctx.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); ctx.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(x0, y0, w0 / 2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(x1, y1, w1 / 2, 0, TAU); ctx.fill();
}
function glow(ctx, x, y, r, rgb, a = 0.5) {
  if (a <= 0.002 || !isFinite(x) || !isFinite(y)) return;
  const gr = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  ctx.save(); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}
function bez(p, P0, P1, P2) { const u = 1 - p; return [u * u * P0[0] + 2 * u * p * P1[0] + p * p * P2[0], u * u * P0[1] + 2 * u * p * P1[1] + p * p * P2[1]]; }
function bezT(p, P0, P1, P2) { return [2 * (1 - p) * (P1[0] - P0[0]) + 2 * p * (P2[0] - P1[0]), 2 * (1 - p) * (P1[1] - P0[1]) + 2 * p * (P2[1] - P1[1])]; }

// ---------------- 环境元素 ----------------
function stars(ctx, t, n = 42, seed = 3, x0 = 0, x1 = W, y0 = 0, y1 = 520, alpha = 1) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, hash(i, seed)), y = lerp(y0, y1, hash(i, seed + 1));
    const tw = 0.5 + 0.5 * Math.sin(t * (0.7 + hash(i, seed + 2) * 1.7) + i * 1.9);
    const r = 1.2 + hash(i, seed + 3) * 2.3;
    ctx.globalAlpha = alpha * (0.30 + 0.55 * Math.max(0, tw));
    ctx.fillStyle = hash(i, seed + 4) > 0.8 ? '#ffe6b0' : '#cfe6ff';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function motes(ctx, t, n = 18, seed = 5, color = '255,230,180', alpha = 1) {
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = (hash(i, seed) * (W + 80) + t * (8 + hash(i, seed + 1) * 16)) % (W + 80) - 40;
    const y = H * 0.16 + hash(i, seed + 2) * H * 0.78 + Math.sin(t * (0.5 + hash(i, seed + 3)) + i) * 16;
    const a = (0.10 + 0.16 * (0.5 + 0.5 * Math.sin(t * (0.8 + hash(i, seed + 4)) + i * 2))) * alpha;
    ctx.fillStyle = `rgba(${color},${a})`;
    ctx.beginPath(); ctx.arc(x, y, 1.4 + hash(i, seed + 5) * 2.4, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function cloudPuff(ctx, cx, cy, s, body, rim = 'rgba(244,234,216,.20)', shadow = true, seed = 1) {
  const blobs = [[-140, 22, 40], [-86, 10, 54], [-38, -24, 68], [18, -8, 60], [76, 14, 46], [126, 24, 38], [0, 28, 58]];
  const wr = (dx, dy, color) => {
    ctx.fillStyle = color;
    for (let i = 0; i < blobs.length; i++) {
      const b = blobs[i]; const jx = (hash(i + seed * 13, 1) - 0.5) * 18;
      ctx.beginPath(); ctx.arc(cx + (b[0] + dx + jx) * s, cy + (b[1] + dy) * s, b[2] * s * (0.92 + hash(i + seed, 2) * 0.16), 0, TAU); ctx.fill();
    }
  };
  if (shadow) { ctx.save(); ctx.globalAlpha *= 0.32; wr(0, 16 / s, '#050b16'); ctx.restore(); }
  wr(0, 0, body);
  if (rim) {
    ctx.strokeStyle = rim; ctx.lineWidth = 3.2 * s;
    for (let i = 1; i < 6; i++) {
      const b = blobs[i];
      ctx.beginPath(); ctx.arc(cx + b[0] * s, cy + b[1] * s, b[2] * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  }
}

// ---------------- 窗 / 夜城 ----------------
function windowCut(ctx, x, y, w, h, lit, interior, opt = {}) {
  const frame = opt.frame || '#2b4268';
  paperRR(ctx, x - 16, y - 16, w + 32, h + 32, 14, frame, { shadow: 16, rim: 'rgba(244,234,216,.16)' });
  ctx.save(); rr(ctx, x, y, w, h, 4); ctx.clip();
  if (lit) {
    const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, opt.top || '#ffe1a3'); gr.addColorStop(1, opt.bot || '#ffad5c');
    ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
  } else {
    const gr = ctx.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, opt.top || '#182b4a'); gr.addColorStop(1, opt.bot || '#0c162b');
    ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
  }
  if (interior) interior(ctx);
  ctx.restore();
  // mullions
  ctx.fillStyle = opt.mullion || '#1a2946';
  ctx.fillRect(x + w / 2 - 7, y, 14, h); ctx.fillRect(x, y + h * 0.44 - 7, w, 14);
  // sill
  paperRR(ctx, x - 26, y + h + 2, w + 52, 20, 6, opt.frame || '#2f466d', { shadow: 8, rim: 'rgba(244,234,216,.14)' });
}
function cityRow(ctx, t, seed = 0, litProb = 0.16, topMin = 430, topMax = 720) {
  const cols = ['#0d1830', '#13213a', '#182a48'];
  let x = -50, i = 0;
  while (x < W + 60) {
    const w = 120 + hash(i, 71 + seed) * 125, top = lerp(topMin, topMax, hash(i, 72 + seed)) + (i % 3) * 26;
    ctx.fillStyle = cols[i % 3]; ctx.fillRect(x, top, w, H - top + 10);
    if (hash(i, 73 + seed) > 0.55) ctx.fillRect(x + w * 0.18, top - 26, w * 0.16, 26);
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) {
      const wx = x + 18 + c * (w - 36) / 4, wy = top + 34 + r * 52;
      if (wy > H - 50) continue;
      const lit = hash(i * 31 + r * 7 + c, 77 + seed) < litProb;
      const tw = 0.72 + 0.28 * Math.sin(t * 1.5 + i * 1.3 + c * 2.1 + r * 0.7);
      ctx.fillStyle = lit ? `rgba(255,196,110,${0.55 + 0.4 * tw})` : 'rgba(9,17,32,.85)';
      ctx.fillRect(wx, wy, 15, 22);
    }
    x += w + 16 + hash(i, 74 + seed) * 30; i++;
  }
}
function miniDesk(ctx, x, y, s, alpha) {
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  // desk slab
  ctx.fillStyle = '#13213a'; rr(ctx, -190, 40, 380, 26, 8); ctx.fill();
  ctx.fillStyle = '#22375c'; ctx.fillRect(-190, 40, 380, 5);
  // monitor
  paperRR(ctx, 40, -80, 150, 100, 10, '#0a1324', { shadow: 8, rim: 'rgba(88,214,255,.25)' });
  ctx.fillStyle = '#10233f'; ctx.fillRect(48, -72, 134, 84);
  for (let r = 0; r < 4; r++) { ctx.fillStyle = ['#7ee787', '#58d6ff', '#ffd166', '#f7efe0'][r]; ctx.globalAlpha = alpha * 0.8; ctx.fillRect(56, -64 + r * 17, 40 + hash(r, 3) * 70, 8); }
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#0a1324'; ctx.fillRect(104, 20, 22, 20); ctx.fillRect(80, 38, 70, 8);
  // cup
  ctx.fillStyle = '#f7efe0'; rr(ctx, -110, -8, 44, 48, 8); ctx.fill();
  ctx.fillStyle = '#2b3a55'; ctx.beginPath(); ctx.ellipse(-88, -8, 22, 6, 0, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------- 代码 / 显示器 ----------------
function monitorShell(ctx, x, y, w, h, opt = {}) {
  // stand
  paperRR(ctx, x + w * 0.44, y + h - 4, w * 0.12, h * 0.13 + 18, 8, '#0c1528', { shadow: 10, rim: 'rgba(88,214,255,.10)' });
  paperRR(ctx, x + w * 0.30, y + h + h * 0.10, w * 0.40, h * 0.045, 10, '#0c1528', { shadow: 12, rim: 'rgba(88,214,255,.10)' });
  paperRR(ctx, x - 16, y - 16, w + 32, h + 32, 26, '#0a1324', { shadow: 22, rim: opt.rim || 'rgba(88,214,255,.22)' });
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.clip();
  const gr = ctx.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#102340'); gr.addColorStop(1, '#0a1529');
  ctx.fillStyle = gr; ctx.fillRect(x, y, w, h);
  return () => ctx.restore();
}
function tokenRow(ctx, x, y, w, seed, alpha = 1, rowH = 20, bright = 1) {
  const palette = ['#7ee787', '#58d6ff', '#ffd166', '#f7efe0', '#b48cff'];
  let cx = x, i = 0;
  ctx.save();
  while (cx < x + w - 30 && i < 7) {
    const tw = 44 + hash(seed, i) * 128;
    const ww = Math.min(tw, x + w - cx);
    if (ww < 16) break;
    ctx.fillStyle = palette[Math.floor(hash(seed + 5, i) * palette.length)];
    ctx.globalAlpha = alpha * (0.50 + 0.50 * hash(seed + 9, i));
    ctx.beginPath(); ctx.roundRect(cx, y, ww, rowH, rowH / 2); ctx.fill();
    cx += ww + 14 + hash(seed + 3, i) * 22; i++;
  }
  ctx.restore();
  if (bright > 1) {
    // 亮字：再叠一层低透明高亮
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(0.5, (bright - 1) * 0.5);
    cx = x; i = 0;
    while (cx < x + w - 30 && i < 7) {
      const tw = 44 + hash(seed, i) * 128; const ww = Math.min(tw, x + w - cx); if (ww < 16) break;
      ctx.fillStyle = '#bff7d0'; ctx.beginPath(); ctx.roundRect(cx, y, ww, rowH, rowH / 2); ctx.fill();
      cx += ww + 14 + hash(seed + 3, i) * 22; i++;
    }
    ctx.restore();
  }
}
function drawCodeScreen(ctx, x, y, w, h, t, opt = {}) {
  const rows = opt.rows || 6, rowH = opt.rowH || 18, gap = opt.gap || 58;
  const x0 = x + (opt.padX || 64), y0 = y + (opt.padY || 72);
  const lit = opt.lit ?? 1;
  // 左侧行号
  ctx.save(); ctx.globalAlpha = 0.55;
  for (let i = 0; i < rows; i++) {
    const rev = opt.reveal ? clamp((opt.reveal - i) / 0.85) : 1;
    if (rev <= 0.01) continue;
    ctx.globalAlpha = 0.5 * rev * lit;
    ctx.fillStyle = '#5c769c'; ctx.font = FMONO(Math.round(rowH + 2)); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1).padStart(2, '0'), x0 - 26, y0 + i * gap + rowH / 2);
  }
  ctx.restore();
  for (let i = 0; i < rows; i++) {
    const rev = opt.reveal ? clamp((opt.reveal - i) / 0.85) : 1;
    if (rev <= 0.01) continue;
    const indent = i % 3 === 2 ? 46 : i % 2 === 1 ? 22 : 0;
    const seed = (opt.seed || 10) + i * 11;
    const rowW = (w - (x0 - x) - 90) * (0.55 + hash(i, seed) * 0.38);
    const a = rev * lit * (0.88 + 0.12 * Math.sin(t * 2.2 + i));
    tokenRow(ctx, x0 + indent, y0 + i * gap, rowW, seed, a, rowH, opt.bright || 1);
  }
  // 光标
  if (opt.cursor !== false) {
    const blink = Math.floor(t * 2.6) % 2 === 0 || (opt.reveal !== undefined && opt.reveal < rows);
    if (blink) {
      const last = Math.min(rows - 1, Math.floor(opt.reveal !== undefined ? opt.reveal : rows - 1));
      const indent = last % 3 === 2 ? 46 : last % 2 === 1 ? 22 : 0;
      const rowW = (w - (x0 - x) - 90) * (0.55 + hash(last, (opt.seed || 10) + last * 11) * 0.38);
      ctx.fillStyle = opt.cursorColor || '#ffd166';
      ctx.fillRect(x0 + indent + rowW + 10, y0 + last * gap - 2, 12, rowH + 6);
    }
  }
}

// ---------------- 人物：关节剪影 ----------------
function ik2(sx, sy, tx, ty, l1, l2, bend = 1) {
  const dx = tx - sx, dy = ty - sy; let d = Math.hypot(dx, dy) || 0.001;
  const dd = Math.min(Math.max(d, Math.abs(l1 - l2) + 1), l1 + l2 - 1);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + dd * dd - l2 * l2) / (2 * l1 * dd), -1, 1));
  const a1 = a + bend * b, ex = sx + Math.cos(a1) * l1, ey = sy + Math.sin(a1) * l1;
  return { ex, ey, hx: sx + Math.cos(a) * dd, hy: sy + Math.sin(a) * dd };
}
function drawDev(ctx, px, py, s, pose, t, opt = {}) {
  const face = opt.face || 1;
  const col = opt.color || '#08101f', farCol = opt.far || '#0b1526';
  const rim = opt.rim || 'rgba(255,217,160,0.36)';
  const glasses = opt.glasses !== false, hair = opt.hair || 'cowlick';
  const bob = Math.sin(t * 1.8 + (opt.seed || 0)) * 2.2;
  const POSE = {
    type: { lean: 0.22, look: 0.06 }, lean: { lean: -0.06, look: -0.04 }, think: { lean: 0.30, look: 0.16 },
    worried: { lean: 0.16, look: 0.30 }, cheer: { lean: -0.02, look: -0.10 }, wave: { lean: 0.02, look: -0.02 },
    idle: { lean: 0.10, look: 0.04 }
  };
  const ps = POSE[pose] || POSE.idle;
  ctx.save();
  ctx.translate(px, py + (opt.noBob ? 0 : bob));
  if (opt.jump) ctx.translate(0, opt.jump);
  ctx.scale(face * s, s);
  // 椅子
  if (opt.chair) {
    ctx.fillStyle = '#0c1830'; rr(ctx, -58, -2, 112, 16, 7); ctx.fill();
    ctx.fillRect(-54, 12, 12, 132); ctx.fillRect(40, 12, 12, 132);
    ctx.fillStyle = '#0a1424'; rr(ctx, -68, -166, 16, 168, 6); ctx.fill();
    ctx.strokeStyle = rim; ctx.globalAlpha *= 0.5; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-52, -162); ctx.lineTo(-52, -4); ctx.stroke(); ctx.globalAlpha /= 0.5;
  }
  const lean = ps.lean + (opt.lean || 0), look = ps.look || 0;
  const S = [Math.sin(lean) * 148, -Math.cos(lean) * 148];
  const Hc = [S[0] + Math.sin(lean + look) * 76 + 8, S[1] - Math.cos(lean + look) * 76];
  // 目标手位
  let near = [122, -22], farT = [102, -34];
  if (pose === 'type') {
    const ty = Math.sin(t * 9.5) * 4, ty2 = Math.cos(t * 9.5) * 3;
    near = [124 + ty2, -22 + ty]; farT = [102 - ty2, -34 - ty];
  } else if (pose === 'lean') { near = [80, -8]; farT = [56, -18]; }
  else if (pose === 'think') { near = [Hc[0] + 24, Hc[1] + 34]; farT = [86, -18]; }
  else if (pose === 'worried') { near = [Hc[0] + 8, Hc[1] - 16]; farT = [Hc[0] - 16, Hc[1] - 8]; }
  else if (pose === 'cheer') {
    const wv = Math.sin(t * 5) * 9;
    near = [132 + wv, -250]; farT = [-22 - wv, -244];
  } else if (pose === 'wave') {
    const wv = Math.sin(t * 7) * 22;
    near = [156 + wv, -236]; farT = [26, -30];
  } else if (pose === 'idle') { near = [128, -24]; farT = [98, -34]; }
  const ua = 88, fa = 82;
  const farArm = ik2(S[0] - 6, S[1] + 4, farT[0], farT[1], ua, fa, 1);
  const nearArm = ik2(S[0] + 4, S[1] + 4, near[0], near[1], ua, fa, 1);
  // 远侧手臂
  taper(ctx, S[0] - 6, S[1] + 4, farArm.ex, farArm.ey, 25, 21, farCol);
  taper(ctx, farArm.ex, farArm.ey, farArm.hx, farArm.hy, 21, 17, farCol);
  ctx.fillStyle = farCol; ctx.beginPath(); ctx.arc(farArm.hx, farArm.hy, 11, 0, TAU); ctx.fill();
  // 腿（坐姿）
  if (!opt.hideLegs) {
    taper(ctx, -4, 2, 100, 8, 36, 26, farCol); taper(ctx, 100, 8, 108, 112, 26, 19, farCol);
    poly(ctx, [[92, 108], [112, 104], [164, 118], [168, 130], [94, 128]]); ctx.fillStyle = farCol; ctx.fill();
    taper(ctx, 0, 4, 108, 10, 38, 28, col); taper(ctx, 108, 10, 116, 114, 28, 21, col);
    poly(ctx, [[100, 110], [120, 106], [174, 120], [178, 132], [102, 130]]); ctx.fillStyle = col; ctx.fill();
  }
  // 躯干 + 卫衣帽子
  taper(ctx, 0, 0, S[0], S[1], 90, 76, col);
  ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(S[0] - 16, S[1] + 10, 38, 30, -0.3, 0, TAU); ctx.fill();
  // 开衫下摆（朋友在窗里，下半身被窗台挡住）
  if (opt.hem) { ctx.fillStyle = col; poly(ctx, [[-48, -12], [48, -12], [68, 86], [-68, 86]]); ctx.fill(); }
  // 脖子 + 头
  taper(ctx, S[0], S[1], Hc[0], Hc[1], 30, 26, col);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(Hc[0], Hc[1], 41, 0, TAU); ctx.fill();
  if (hair === 'bob') {
    ctx.beginPath(); ctx.ellipse(Hc[0] - 12, Hc[1] + 8, 50, 54, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(Hc[0] - 30, Hc[1] + 36, 26, 24, 0.3, 0, TAU); ctx.fill();
  } else {
    // 乱发：一撮向前翘的呆毛 + 后脑碎发 + 前额刘海
    fillPoly(ctx, [[Hc[0] - 12, Hc[1] - 38], [Hc[0] + 2, Hc[1] - 62], [Hc[0] + 28, Hc[1] - 66], [Hc[0] + 24, Hc[1] - 46], [Hc[0] + 10, Hc[1] - 35]], col);
    fillPoly(ctx, [[Hc[0] - 34, Hc[1] - 22], [Hc[0] - 58, Hc[1] - 8], [Hc[0] - 32, Hc[1] + 2]], col);
    fillPoly(ctx, [[Hc[0] - 12, Hc[1] - 38], [Hc[0] + 24, Hc[1] - 48], [Hc[0] + 34, Hc[1] - 22], [Hc[0] + 14, Hc[1] - 34]], col);
    fillPoly(ctx, [[Hc[0] - 40, Hc[1] - 8], [Hc[0] - 54, Hc[1] + 16], [Hc[0] - 24, Hc[1] + 8]], col);
  }
  // 近侧手臂
  taper(ctx, S[0] + 4, S[1] + 4, nearArm.ex, nearArm.ey, 27, 23, col);
  taper(ctx, nearArm.ex, nearArm.ey, nearArm.hx, nearArm.hy, 23, 19, col);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(nearArm.hx, nearArm.hy, 12, 0, TAU); ctx.fill();
  // 纸边高光
  ctx.save(); ctx.globalAlpha *= 0.9;
  ctx.strokeStyle = rim; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(Hc[0], Hc[1], 40, -Math.PI * 0.92, -Math.PI * 0.16); ctx.stroke();
  ctx.globalAlpha *= 0.6;
  ctx.beginPath(); ctx.moveTo(S[0] + 28, S[1] + 14); ctx.quadraticCurveTo(26, -80, 34, -6); ctx.stroke();
  ctx.restore();
  // 圆框眼镜 / 耳钉
  if (glasses) {
    ctx.strokeStyle = opt.glass || 'rgba(255,227,179,.9)'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(Hc[0] + 24, Hc[1] - 1, 13, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(Hc[0] + 11, Hc[1] - 3); ctx.lineTo(Hc[0] - 26, Hc[1] - 6); ctx.stroke();
  } else if (opt.earring) {
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(Hc[0] - 10, Hc[1] + 26, 6, 0, TAU); ctx.fill();
  }
  if (opt.after) opt.after(ctx, { Hc, S, nearArm });
  ctx.restore();
}

// ---------------- 咖啡杯 / 蒸汽 ----------------
function coffeeCup(ctx, x, y, s, cold, opt = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(4,8,16,.35)'; ctx.beginPath(); ctx.ellipse(0, 100, 152, 26, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1c2c48'; ctx.beginPath(); ctx.ellipse(0, 88, 144, 24, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2a4168'; ctx.beginPath(); ctx.ellipse(0, 82, 134, 22, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#f7efe0'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(106, 10, 48, -1.15, 1.22); ctx.stroke();
  const gr = ctx.createLinearGradient(-90, -80, 100, 80); gr.addColorStop(0, '#f7efe0'); gr.addColorStop(1, '#d9cbb4');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(-88, -70); ctx.lineTo(88, -70); ctx.lineTo(68, 72); ctx.quadraticCurveTo(0, 94, -68, 72); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.beginPath(); ctx.ellipse(0, -70, 88, 22, 0, 0, TAU); ctx.fill();
  const cgr = ctx.createRadialGradient(0, -70, 4, 0, -70, 78); cgr.addColorStop(0, cold ? '#4a7aa8' : '#7a4a2c'); cgr.addColorStop(1, cold ? '#1f3d61' : '#4b2a18');
  ctx.fillStyle = cgr; ctx.beginPath(); ctx.ellipse(0, -70, 74, 16, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(18,32,58,.25)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, -70, 88, 22, 0, 0, TAU); ctx.stroke();
  // 杯身小标签
  ctx.fillStyle = cold ? '#58d6ff' : '#ffb454'; ctx.beginPath(); ctx.arc(-28, 6, 15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#16233b'; ctx.beginPath(); ctx.arc(-28, 6, 6, 0, TAU); ctx.fill();
  if (!cold) {
    ctx.fillStyle = 'rgba(255,214,150,.9)'; ctx.beginPath(); ctx.arc(-28, 6, 2.5, 0, TAU); ctx.fill();
  }
  if (opt.rim) { ctx.strokeStyle = opt.rim; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, -70, 88, 22, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }
  ctx.restore();
}
function steamWisp(ctx, x, y, s, t, amount, alpha = 0.5) {
  if (amount <= 0.01) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = `rgba(255,236,210,${alpha * amount})`; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    ctx.lineWidth = 9 - k * 2; ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const u = i / 12, px = (k - 1) * 22 + Math.sin(u * 5 + t * 2.2 + k * 1.7) * 16 * u, py = -u * (78 + k * 16) * (0.55 + 0.45 * amount);
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}
function iceCrystal(ctx, x, y, r, rot, alpha) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha;
  ctx.strokeStyle = '#bfeaff'; ctx.lineWidth = Math.max(2, r * 0.16); ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(-Math.cos(a) * r, -Math.sin(a) * r); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke(); }
  ctx.fillStyle = '#e8f8ff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, TAU); ctx.fill();
  ctx.restore();
}

// ---------------- 浏览器页 / 版本卡 / 日历 ----------------
function browserPage(ctx, x, y, w, h, state, t, opt = {}) {
  paperRR(ctx, x, y, w, h, 24, '#f7efe0', { shadow: 18, rim: 'rgba(255,255,255,.35)' });
  ctx.save(); rr(ctx, x, y, w, h, 24); ctx.clip();
  ctx.fillStyle = '#16233b'; ctx.fillRect(x, y, w, 64);
  ['#ff6b4a', '#ffd166', '#7ee787'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 34 + i * 30, y + 32, 9, 0, TAU); ctx.fill(); });
  paperRR(ctx, x + 130, y + 14, w - 170, 36, 18, '#0b1220', { shadow: 0 });
  ctx.fillStyle = state === 'done' ? '#7ee787' : '#ffb454'; ctx.beginPath(); ctx.arc(x + 154, y + 32, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = state === 'done' ? '#ffe6b0' : '#9fb3d1'; ctx.font = FMONO(20); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(opt.url || 'localhost:3000', x + 174, y + 33, w - 240);
  const cx = x + 40, cy = y + 96, cw = w - 80, ch = h - 132;
  if (state === 'draft') {
    const jit = i => (hash(i + (opt.jitSeed || 0), 5) - 0.5) * 20 * (opt.jitter ?? 1);
    ctx.fillStyle = '#d8ceba'; rr(ctx, cx + jit(1), cy + 8, cw * 0.55 + jit(2), 36, 8); ctx.fill();
    const ix0 = cx + jit(3), iy0 = cy + 70, iw = cw * 0.44, ih = ch * 0.50;
    ctx.fillStyle = '#e7dcc8'; ctx.fillRect(ix0, iy0, iw, ih);
    ctx.strokeStyle = '#b7a98f'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.strokeRect(ix0, iy0, iw, ih); ctx.setLineDash([]);
    const ix = ix0 + iw * 0.5, iy = iy0 + ih * 0.5, is = Math.min(iw, ih) * 0.20;
    ctx.strokeStyle = '#ff8666'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ix - is, iy - is); ctx.lineTo(ix + is, iy + is); ctx.moveTo(ix + is, iy - is); ctx.lineTo(ix - is, iy + is); ctx.stroke();
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i === 0 ? '#cbbfa8' : '#e3d8c4'; rr(ctx, cx + cw * 0.52, cy + 78 + i * 46, cw * (0.28 + hash(i, 9) * 0.14) + jit(i + 5), 18, 8); ctx.fill(); }
    for (let i = 0; i < 3; i++) paperRR(ctx, cx + i * (cw * 0.33) + jit(i + 11), cy + 64 + ch * 0.56 + jit(i + 15), cw * 0.29, ch * 0.30, 10, '#e9dfcc', { shadow: 5 });
    // 加载转圈
    const sa = t * 5.5; ctx.strokeStyle = '#ff8a4c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(x + w - 74, y + 122, 18, sa, sa + Math.PI * 1.2); ctx.stroke();
    // 警告三角
    const wx = x + w - 150, wy = y + 92;
    ctx.fillStyle = '#ffb454'; poly(ctx, [[wx, wy], [wx + 28, wy + 46], [wx - 28, wy + 46]]); ctx.fill();
    ctx.fillStyle = '#16233b'; ctx.font = F900(28); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', wx, wy + 28);
  } else {
    const pop = opt.pop === false ? 1 : clamp(opt.p || 0);
    const k = d => opt.pop === false ? 1 : easeOut3(clamp(pop * 2.6 - d));
    // hero 面板
    ctx.save(); ctx.globalAlpha *= clamp(k(0));
    const hx = cx, hy = cy, hw = cw * 0.44, hh = ch * 0.54;
    const hg = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh); hg.addColorStop(0, '#ffd166'); hg.addColorStop(1, '#ff9f43');
    ctx.fillStyle = hg; rr(ctx, hx, hy, hw, hh, 16); ctx.fill();
    ctx.fillStyle = '#16233b'; ctx.beginPath(); ctx.arc(hx + hw * 0.26, hy + hh * 0.36, hh * 0.22, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(hx + hw * 0.26, hy + hh * 0.36, hh * 0.13, 0, TAU); ctx.fill();
    fillPoly(ctx, [[hx + hw * 0.28, hy + hh * 0.66], [hx + hw * 0.62, hy + hh * 0.50], [hx + hw * 0.44, hy + hh * 0.76]], '#16233b');
    // 小云
    ctx.fillStyle = '#f7efe0'; ctx.beginPath(); ctx.arc(hx + hw * 0.70, hy + hh * 0.22, hh * 0.07, 0, TAU); ctx.arc(hx + hw * 0.78, hy + hh * 0.22, hh * 0.09, 0, TAU); ctx.arc(hx + hw * 0.86, hy + hh * 0.22, hh * 0.06, 0, TAU); ctx.fill();
    ctx.restore();
    // 右侧标题和按钮
    ctx.save(); ctx.globalAlpha *= clamp(k(0.10));
    ctx.fillStyle = '#16233b'; rr(ctx, cx + cw * 0.50, cy + 12, cw * 0.42, 32, 10); ctx.fill();
    ctx.fillStyle = '#8896ad'; rr(ctx, cx + cw * 0.50, cy + 62, cw * 0.33, 15, 8); ctx.fill(); rr(ctx, cx + cw * 0.50, cy + 90, cw * 0.38, 15, 8); ctx.fill();
    ctx.fillStyle = '#ffd166'; rr(ctx, cx + cw * 0.50, cy + 130, Math.min(190, cw * 0.26), 46, 23); ctx.fill();
    ctx.fillStyle = '#16233b'; ctx.font = F500(21); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('查看作品', cx + cw * 0.50 + Math.min(190, cw * 0.26) / 2, cy + 154);
    ctx.restore();
    // 三张功能卡
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.globalAlpha *= clamp(k(0.22 + i * 0.10));
      const bx = cx + i * (cw * 0.335), by = cy + ch * 0.59, bw = cw * 0.30, bh = ch * 0.35;
      paperRR(ctx, bx, by, bw, bh, 14, '#16233b', { shadow: 6, rim: 'rgba(255,255,255,.08)' });
      ctx.fillStyle = i === 0 ? '#ffd166' : i === 1 ? '#58d6ff' : '#7ee787'; ctx.beginPath(); ctx.arc(bx + 32, by + 34, 13, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f7efe0'; ctx.beginPath(); ctx.arc(bx + bw - 32, by + 30, 10, 0, TAU); ctx.fill();
      ctx.fillStyle = i === 0 ? '#ffd166' : i === 1 ? '#58d6ff' : '#7ee787'; ctx.beginPath(); ctx.arc(bx + bw - 32, by + 30, 5.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3b5075'; rr(ctx, bx + 22, by + bh - 38, bw * 0.62, 13, 6); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
function drawCracks(ctx, w, h, amt, seed = 2) {
  if (amt <= 0.01) return;
  ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 26); ctx.clip();
  const branches = [
    [[-w * 0.10, -h * 0.52], [-w * 0.04, -h * 0.20], [-w * 0.18, h * 0.02], [-w * 0.06, h * 0.28], [w * 0.02, h * 0.52]],
    [[-w * 0.04, -h * 0.20], [w * 0.20, -h * 0.06], [w * 0.34, h * 0.10]],
    [[-w * 0.18, h * 0.02], [-w * 0.36, h * 0.12], [-w * 0.48, h * 0.02]],
    [[-w * 0.04, -h * 0.20], [-w * 0.30, -h * 0.28]]
  ];
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  branches.forEach((pts, bi) => {
    const total = pts.length - 1, n = Math.max(1, Math.ceil(amt * total));
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= total; i++) {
      const k = clamp(amt * total - (i - 1), 0, 1); const p = pts[i - 1], q = pts[i];
      if (k <= 0) break;
      const jx = (hash(bi * 7 + i, seed) - 0.5) * 16, jy = (hash(bi * 11 + i, seed + 3) - 0.5) * 16;
      ctx.lineTo(lerp(p[0], q[0], k) + jx, lerp(p[1], q[1], k) + jy);
    }
    ctx.strokeStyle = 'rgba(5,11,22,.45)'; ctx.lineWidth = 11; ctx.stroke();
    ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = '#ffd2c2'; ctx.lineWidth = 2; ctx.stroke();
  });
  ctx.restore();
}
function versionCard(ctx, x, y, w, h, rot, opt = {}) {
  const alpha = opt.alpha ?? 1, broken = opt.broken || 0, sc = Math.min(w / 560, h / 380);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha;
  if (opt.glow > 0) glow(ctx, 0, 0, w * 0.78, '255,209,102', 0.30 * opt.glow);
  ctx.save(); ctx.translate(0, 14 * Math.max(0.5, sc)); ctx.fillStyle = 'rgba(4,8,16,.35)'; rr(ctx, -w / 2, -h / 2, w, h, 26 * Math.max(0.5, sc)); ctx.fill(); ctx.restore();
  const gr = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); gr.addColorStop(0, opt.c0 || '#fff6e6'); gr.addColorStop(1, opt.c1 || '#eadbc0');
  ctx.fillStyle = gr; rr(ctx, -w / 2, -h / 2, w, h, 26 * Math.max(0.5, sc)); ctx.fill();
  ctx.strokeStyle = opt.rim || 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(2, 3 * sc); rr(ctx, -w / 2 + 2, -h / 2 + 2, w - 4, h - 4, 24 * Math.max(0.5, sc)); ctx.stroke();
  const bandH = Math.max(34, 58 * Math.max(0.62, sc)), r0 = Math.max(0.55, sc);
  ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 26 * Math.max(0.5, sc)); ctx.clip();
  ctx.fillStyle = opt.band || '#ffb454'; ctx.fillRect(-w / 2, -h / 2, w, bandH);
  ctx.restore();
  ctx.fillStyle = opt.bandInk || '#16233b'; ctx.font = F500(Math.round(26 * r0)); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(opt.tagLeft ?? '版本记录', -w / 2 + 28 * r0, -h / 2 + bandH / 2);
  ctx.textAlign = 'right'; ctx.fillText(opt.tagRight ?? '今天', w / 2 - 28 * r0, -h / 2 + bandH / 2);
  ctx.fillStyle = opt.ink || '#16233b'; ctx.font = F900(Math.round(h * 0.40)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(opt.big || 'v1', 0, h * 0.02);
  if (opt.sub !== '') {
    ctx.fillStyle = opt.subInk || '#6b7b95'; ctx.font = F500(Math.round(28 * r0));
    ctx.fillText(opt.sub ?? '第一次提交 · 今天', 0, h * 0.29);
  }
  if (opt.check !== false) {
    const bx = w / 2 - 56 * r0, by = h / 2 - 56 * r0, br = 30 * r0;
    ctx.fillStyle = opt.badge || '#7ee787'; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#0b1220'; ctx.lineWidth = Math.max(3, 8 * sc); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx - br * 0.5, by); ctx.lineTo(bx - br * 0.12, by + br * 0.36); ctx.lineTo(bx + br * 0.56, by - br * 0.38); ctx.stroke();
  }
  drawCracks(ctx, w, h, broken, opt.seed || 2);
  if (opt.err) {
    const a = opt.err; ctx.save(); ctx.globalAlpha *= a;
    [[-w * 0.30, h * 0.08, Math.min(w, h) * 0.11], [w * 0.28, -h * 0.12, Math.min(w, h) * 0.075]].forEach(([ex, ey, er], idx) => {
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(idx ? 0.22 : -0.18);
      ctx.strokeStyle = '#ff6b4a'; ctx.lineWidth = Math.max(4, 11 * sc); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-er, -er); ctx.lineTo(er, er); ctx.moveTo(er, -er); ctx.lineTo(-er, er); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, er * 1.45, 0, TAU); ctx.lineWidth = Math.max(3, 7 * sc); ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }
  if (opt.seal > 0) {
    const s0 = easeOutBack(clamp(opt.seal), 2.2);
    ctx.save(); ctx.translate(-w / 2 + 92 * r0, h / 2 - 66 * r0); ctx.rotate(-0.22); ctx.scale(s0, s0); ctx.globalAlpha *= clamp(opt.seal * 1.6);
    ctx.strokeStyle = '#ff7a4d'; ctx.lineWidth = Math.max(4, 8 * sc); ctx.beginPath(); ctx.arc(0, 0, 48 * r0, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ff7a4d'; ctx.font = F900(Math.round(30 * r0)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('已存', 0, 2);
    ctx.restore();
  }
  ctx.restore();
}
function calendarPage(ctx, cx, cy, w, h, label, flip, opt = {}) {
  ctx.save(); ctx.translate(cx, cy);
  if (opt.rot) ctx.rotate(opt.rot);
  ctx.save(); ctx.translate(0, 14); ctx.fillStyle = 'rgba(4,8,16,.35)'; rr(ctx, -w / 2, -h / 2, w, h, 18); ctx.fill(); ctx.restore();
  ctx.fillStyle = opt.page || '#f7efe0'; rr(ctx, -w / 2, -h / 2, w, h, 18); ctx.fill();
  ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 18); ctx.clip(); ctx.fillStyle = opt.band || '#16233b'; ctx.fillRect(-w / 2, -h / 2, w, 74); ctx.restore();
  for (let i = 0; i < 7; i++) { ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(-w / 2 + 38 + i * (w - 76) / 6, -h / 2 + 2, 10, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ffe6b0'; ctx.font = F500(26); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(opt.head || 'VERSION LOG', 0, -h / 2 + 38);
  ctx.fillStyle = opt.ink || '#16233b'; ctx.font = F900(Math.round(h * 0.34)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 22);
  if (opt.sub) { ctx.fillStyle = '#8694aa'; ctx.font = F500(26); ctx.fillText(opt.sub, 0, h * 0.30); }
  if (opt.corner) {
    ctx.fillStyle = '#e5d6bc'; poly(ctx, [[w / 2 - 90, h / 2], [w / 2, h / 2 - 90], [w / 2, h / 2]]); ctx.fill();
    ctx.strokeStyle = 'rgba(22,35,59,.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w / 2 - 90, h / 2); ctx.lineTo(w / 2, h / 2 - 90); ctx.stroke();
  }
  if (flip > 0 && flip < 1) {
    const sy = Math.cos(flip * Math.PI);
    ctx.save(); ctx.translate(0, -h / 2); ctx.rotate(-flip * 0.16); ctx.scale(1, Math.max(0.02, Math.abs(sy)));
    ctx.fillStyle = sy > 0 ? '#fff6e6' : '#d9cbb4'; rr(ctx, -w / 2, 0, w, h, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(22,35,59,.2)'; ctx.lineWidth = 3; rr(ctx, -w / 2, 0, w, h, 14); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// ---------------- 地址 / 纸飞机 / 倒带 ----------------
function urlTag(ctx, cx, cy, w, h, url, shown, opt = {}) {
  ctx.save(); ctx.translate(cx, cy); if (opt.rot) ctx.rotate(opt.rot); ctx.globalAlpha *= opt.alpha ?? 1;
  if (opt.glow) glow(ctx, 0, 0, w * 0.72, '255,209,102', 0.26 * opt.glow);
  const sh = opt.shadow ?? 10;
  if (sh) { ctx.save(); ctx.translate(0, sh); ctx.fillStyle = 'rgba(4,8,16,.32)'; rr(ctx, -w / 2, -h / 2, w, h, h * 0.32); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = opt.fill || '#f7efe0'; rr(ctx, -w / 2, -h / 2, w, h, h * 0.32); ctx.fill();
  ctx.strokeStyle = opt.rim || '#ffb454'; ctx.lineWidth = opt.rimW ?? Math.max(4, h * 0.045); rr(ctx, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, h * 0.28); ctx.stroke();
  const lr = h * 0.16, lx = -w / 2 + h * 0.66;
  ctx.strokeStyle = '#2f9e6a'; ctx.lineWidth = Math.max(3, h * 0.07); ctx.beginPath(); ctx.arc(lx, -lr * 0.35, lr * 0.72, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#2f9e6a'; rr(ctx, lx - lr, -lr * 0.25, lr * 2, lr * 1.55, lr * 0.35); ctx.fill();
  const fs = h * 0.40; ctx.font = FMONO(Math.round(fs)); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const str = url.slice(0, Math.max(0, Math.min(url.length, Math.floor(shown + 1e-6))));
  ctx.fillStyle = opt.ink || '#16233b'; ctx.fillText(str, lx + lr + fs * 0.62, 4);
  if (opt.cursor) {
    const tw = ctx.measureText(str).width;
    if (Math.floor((opt.t || 0) * 2.6) % 2 === 0) { ctx.fillStyle = '#ff8a4c'; ctx.fillRect(lx + lr + fs * 0.62 + tw + 6, -fs * 0.48, fs * 0.09, fs * 0.96); }
  }
  ctx.restore();
}
function paperPlane(ctx, x, y, rot, sc, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha *= alpha;
  ctx.save(); ctx.translate(0, 14); ctx.fillStyle = 'rgba(4,8,16,.30)'; poly(ctx, [[-70, -12], [78, 0], [-28, 44], [-18, 10]]); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#f7efe0'; poly(ctx, [[-70, -12], [78, 0], [-28, 44], [-18, 10]]); ctx.fill();
  ctx.fillStyle = '#d9cbb4'; poly(ctx, [[-70, -12], [-18, 10], [78, 0]]); ctx.fill();
  ctx.fillStyle = '#ffb454'; poly(ctx, [[-70, -12], [-30, 8], [-50, 16]]); ctx.fill();
  ctx.strokeStyle = 'rgba(22,35,59,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-70, -12); ctx.lineTo(78, 0); ctx.lineTo(-28, 44); ctx.stroke();
  ctx.restore();
}
function rewindDial(ctx, cx, cy, r, t, alpha = 1, pulse = 0) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + 0.07 * pulse, 1 + 0.07 * pulse); ctx.globalAlpha *= alpha;
  ctx.fillStyle = 'rgba(4,8,16,.32)'; ctx.beginPath(); ctx.arc(0, 10, r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#16233b'; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, 0, r - 10, 0, TAU); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * TAU / 12; ctx.strokeStyle = 'rgba(247,239,224,.35)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r - 26), Math.sin(a) * (r - 26)); ctx.lineTo(Math.cos(a) * (r - 42), Math.sin(a) * (r - 42)); ctx.stroke();
  }
  const rot = -t * 2.8;
  ctx.strokeStyle = '#58d6ff'; ctx.lineWidth = 20; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.56, rot + 0.35, rot + TAU * 0.78); ctx.stroke();
  const ea = rot + TAU * 0.78, ex = Math.cos(ea) * r * 0.56, ey = Math.sin(ea) * r * 0.56;
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(ea + Math.PI / 2); ctx.fillStyle = '#58d6ff'; poly(ctx, [[-26, -8], [20, 0], [-26, 26]]); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 40 + 14, -36); ctx.lineTo(i * 40 - 14, 0); ctx.lineTo(i * 40 + 14, 36); ctx.stroke(); }
  ctx.restore();
}
function heart(ctx, x, y, s, rot = 0, alpha = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); ctx.globalAlpha *= alpha;
  ctx.save(); ctx.translate(0, 10); ctx.fillStyle = 'rgba(4,8,16,.28)'; ctx.beginPath(); ctx.moveTo(0, 28); ctx.bezierCurveTo(-56, -10, -34, -46, 0, -18); ctx.bezierCurveTo(34, -46, 56, -10, 0, 28); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#ff7a6b'; ctx.beginPath(); ctx.moveTo(0, 28); ctx.bezierCurveTo(-56, -10, -34, -46, 0, -18); ctx.bezierCurveTo(34, -46, 56, -10, 0, 28); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,220,.55)'; ctx.beginPath(); ctx.ellipse(-16, -14, 9, 12, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}
function starShape(ctx, x, y, r, rot, fill, stroke) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; const px = Math.cos(a) * rr2, py = Math.sin(a) * rr2; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(3, r * 0.12); ctx.lineJoin = 'round'; ctx.stroke(); } ctx.restore();
}
function sparkle(ctx, x, y, r, color, alpha = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= alpha; ctx.fillStyle = color;
  ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr2 = i % 2 ? r * 0.22 : r; const px = Math.cos(a) * rr2, py = Math.sin(a) * rr2; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fill(); ctx.restore();
}

MV.scene({
  bg: '#0b1220',
  setup(M) {
    // 夜蓝房间底
    M.cached('roomBg', W, H, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#182845'); gr.addColorStop(0.5, '#101d35'); gr.addColorStop(1, '#080f1c');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const r = M.rng(11);
      for (let i = 0; i < 700; i++) {
        const x = r() * W, y = r() * H;
        g.fillStyle = `rgba(${190 + r() * 50 | 0},${205 + r() * 35 | 0},${230 + r() * 20 | 0},${0.015 + r() * 0.035})`;
        g.fillRect(x, y, 2 + r() * 4, 1 + r() * 2);
      }
    });
    // 云层天空底
    M.cached('skyBg', W, H, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#173861'); gr.addColorStop(0.55, '#0f2543'); gr.addColorStop(1, '#09152a');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const r = M.rng(23);
      for (let i = 0; i < 500; i++) {
        const x = r() * W, y = r() * H;
        g.fillStyle = `rgba(210,230,255,${0.015 + r() * 0.03})`;
        g.fillRect(x, y, 2 + r() * 4, 1 + r() * 2);
      }
    });
    // 清晨房间底
    M.cached('dawnBg', W, H, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, '#17284a'); gr.addColorStop(0.55, '#253a5e'); gr.addColorStop(1, '#3f3f57');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const r = M.rng(37);
      for (let i = 0; i < 600; i++) {
        const x = r() * W, y = r() * H;
        g.fillStyle = `rgba(255,220,190,${0.012 + r() * 0.03})`;
        g.fillRect(x, y, 2 + r() * 4, 1 + r() * 2);
      }
    });
  },

  shots: {
    // ---------- 0 · 开场：深夜房间 ----------
    intro(ctx, s, M) {
      const t = s.t, W2 = W, H2 = H;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      // 吊灯
      ctx.strokeStyle = '#0a1424'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(250, 0); ctx.lineTo(250, 118); ctx.stroke();
      fillPoly(ctx, [[178, 180], [322, 180], [286, 108], [214, 108]], '#1e3152');
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(250, 182, 54, 14, 0, 0, TAU); ctx.fill();
      glow(ctx, 250, 240, 480, '255,186,96', 0.22 + 0.05 * Math.sin(t * 4.2));
      // 窗户
      windowCut(ctx, 1340, 150, 420, 360, false, (c) => {
        stars(c, t, 22, 8, 1340, 1760, 150, 460, 0.9);
        c.fillStyle = '#ffe6b0'; c.beginPath(); c.arc(1670, 230, 44, 0, TAU); c.fill();
        c.fillStyle = '#182b4a'; c.beginPath(); c.arc(1692, 216, 40, 0, TAU); c.fill();
      });
      // 桌面
      ctx.fillStyle = '#13213a'; ctx.fillRect(0, 760, W, 320);
      ctx.fillStyle = '#24395c'; ctx.fillRect(0, 760, W, 6);
      // 书桌显示器
      const on = smooth(0.18, 0.85, t);
      const mx = 1080, my = 360, mw = 500, mh = 330;
      const end = monitorShell(ctx, mx, my, mw, mh, { rim: 'rgba(88,214,255,.18)' });
      ctx.fillStyle = `rgba(12,28,50,${1 - on * 0.5})`; ctx.fillRect(mx, my, mw, mh);
      if (on > 0.02) drawCodeScreen(ctx, mx, my, mw, mh, t, { rows: 4, rowH: 12, gap: 46, padX: 46, padY: 54, seed: 31, bright: 1, cursor: on > 0.7, reveal: 1 + on * 3 });
      ctx.restore();
      glow(ctx, mx + mw / 2, my + mh / 2, 460, '88,214,255', 0.26 * on);
      // 人物 + 咖啡
      drawDev(ctx, 370, 800, 1.0, 'type', t, { chair: true, rim: 'rgba(255,217,160,.32)' });
      coffeeCup(ctx, 760, 672, 0.85, false);
      if (on < 0.5) steamWisp(ctx, 760, 610, 0.85, t, 0.5 * (1 - on * 1.6), 0.35);
      motes(ctx, t, 16, 9, '200,225,255', 0.8);
    },

    // ---------- 1 · line1 书桌中景 ----------
    desk_night(ctx, s, M) {
      const t = s.t;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      // 吊灯
      ctx.strokeStyle = '#0a1424'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(236, 0); ctx.lineTo(236, 120); ctx.stroke();
      fillPoly(ctx, [[160, 186], [312, 186], [274, 108], [198, 108]], '#1e3152');
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(236, 188, 58, 15, 0, 0, TAU); ctx.fill();
      glow(ctx, 236, 250, 520 * (1 + 0.08 * barP), '255,186,96', 0.20 + 0.10 * barP + 0.03 * kick);
      // 桌面
      ctx.fillStyle = '#13213a'; ctx.fillRect(0, 738, W, 342);
      ctx.fillStyle = '#263d62'; ctx.fillRect(0, 738, W, 6);
      ctx.fillStyle = 'rgba(5,11,22,.25)'; ctx.fillRect(0, 744, W, 16);
      // 显示器
      const mx = 1010, my = 128, mw = 770, mh = 545;
      const bright = 1 + 0.22 * barP + 0.10 * kick;
      const end = monitorShell(ctx, mx, my, mw, mh);
      drawCodeScreen(ctx, mx, my, mw, mh, t, { rows: 6, rowH: 20, gap: 64, padX: 70, padY: 78, seed: 17, bright, cursor: true, reveal: 6 });
      // 屏幕轻扫光
      const scan = ((t * 0.35) % 1) * mh; ctx.fillStyle = 'rgba(126,231,135,.06)'; ctx.fillRect(mx, my + scan, mw, 26);
      ctx.restore();
      glow(ctx, mx + mw / 2, my + mh / 2, 620, '88,214,255', 0.22 + 0.10 * barP);
      // 键盘
      paperRR(ctx, 512, 720, 286, 30, 8, '#0e1a30', { shadow: 8, rim: 'rgba(244,234,216,.12)' });
      for (let r = 0; r < 2; r++) for (let c = 0; c < 10; c++) { ctx.fillStyle = 'rgba(120,150,190,.35)'; rr(ctx, 522 + c * 26.5, 726 + r * 11, 20, 7, 3); ctx.fill(); }
      // 人物
      drawDev(ctx, 372, 772, 1.28, 'type', t, { chair: true, rim: 'rgba(255,217,160,.36)' });
      // 咖啡杯（跟拍轻弹）
      const cupY = 652, cupX = 838, cs = 1.12;
      ctx.save(); ctx.translate(cupX, 744); ctx.scale(1 + 0.035 * barP, 1 + 0.035 * barP); ctx.translate(-cupX, -744);
      glow(ctx, cupX, cupY, 190, '255,180,90', 0.12 + 0.14 * barP);
      coffeeCup(ctx, cupX, cupY, cs, false, { rim: 'rgba(255,220,170,.5)' });
      ctx.restore();
      // 早就凉了：只剩一缕越来越弱的余汽
      const weak = 0.42 * (1 - 0.45 * smooth(2.2, 3.44, t));
      steamWisp(ctx, cupX, cupY - 70 * cs - 10, cs * 0.9, t, weak, 0.34);
      motes(ctx, t, 20, 13, '210,225,255', 0.8);
      glow(ctx, 60, 900, 520, '255,170,90', 0.08);
    },

    // ---------- 2 · line1@凉 杯口特写 ----------
    desk_cold(ctx, s, M) {
      const t = s.t, p = s.p;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      ctx.fillStyle = 'rgba(8,20,42,.50)'; ctx.fillRect(0, 0, W, H);
      glow(ctx, 1760, 520, 760, '88,214,255', 0.32 + 0.05 * Math.sin(t * 6));
      // 右侧显示器边缘
      ctx.fillStyle = '#0a1324'; ctx.fillRect(1690, 250, 260, 620);
      ctx.fillStyle = 'rgba(88,214,255,.22)'; ctx.fillRect(1690, 250, 10, 620);
      // 桌面
      ctx.fillStyle = '#0f1c33'; ctx.fillRect(0, 872, W, 208);
      ctx.fillStyle = '#2a4168'; ctx.fillRect(0, 872, W, 6);
      // 冷光光晕
      const cold = 0.55 + 0.25 * p;
      glow(ctx, 860, 500, 520, '88,214,255', 0.24 * cold);
      // 杯子特写
      const cx = 840, cy = 660, cs = 2.32;
      coffeeCup(ctx, cx, cy, cs, true, { rim: 'rgba(160,225,255,.65)' });
      // 冷圈从杯沿扩开
      const rimY = cy - 70 * cs, rimX = 88 * cs, rimYY = 22 * cs;
      ctx.save();
      for (let k = 0; k < 2; k++) {
        const q = clamp(p * 1.25 - k * 0.18);
        if (q <= 0) continue;
        ctx.strokeStyle = `rgba(120,222,255,${0.55 * (1 - q * 0.65)})`; ctx.lineWidth = 7 - k * 2;
        ctx.beginPath(); ctx.ellipse(cx, rimY, rimX + 38 * q + k * 26, rimYY + 10 * q + k * 8, 0, 0, TAU); ctx.stroke();
      }
      ctx.restore();
      // 杯沿霜花
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.08 + 0.84 * hash(i, 41 + Math.floor(p * 2)));
        const q = easeOutBack(clamp(p * 1.4 - hash(i, 42) * 0.35));
        if (q <= 0.01) continue;
        const fx = cx + Math.cos(a) * rimX * 1.04, fy = rimY + Math.sin(a) * rimYY * 0.35 - 8;
        iceCrystal(ctx, fx, fy, 13 * q, a + p * 2, 0.85 * (0.6 + 0.4 * hash(i, 43)));
      }
      // 冻住的余汽：一小截蓝色卷须，末端冰晶往下落
      ctx.save();
      ctx.strokeStyle = 'rgba(175,232,255,.62)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(842, rimY - 18);
      ctx.bezierCurveTo(816, rimY - 66, 880, rimY - 96, 842, rimY - 140);
      ctx.bezierCurveTo(824, rimY - 160, 858, rimY - 170, 848, rimY - 184);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220,246,255,.28)'; ctx.lineWidth = 14; ctx.stroke();
      ctx.restore();
      const fall = clamp((p - 0.15) / 0.8);
      const icy = rimY - 184 + fall * fall * 250;
      iceCrystal(ctx, 848 + Math.sin(p * 7) * 10, icy, 17, p * 3.2, 0.95);
      if (fall > 0.25) {
        const sp = clamp((p - 0.75) / 0.25);
        ctx.strokeStyle = `rgba(160,226,255,${0.6 * (1 - sp)})`; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.ellipse(cx, 842, 60 + 50 * sp, 14 + 10 * sp, 0, 0, TAU); ctx.stroke();
      }
      // 冷气小点
      ctx.save();
      for (let i = 0; i < 12; i++) {
        const a = hash(i, 51) * TAU, rr2 = 170 + hash(i, 52) * 150 + p * 60;
        const x = cx + Math.cos(a) * rr2 * 1.4, y = rimY - 30 + Math.sin(a) * 90 - p * 30;
        ctx.fillStyle = `rgba(190,236,255,${0.25 + 0.35 * hash(i, 53)})`;
        ctx.beginPath(); ctx.arc(x, y, 2 + hash(i, 54) * 3, 0, TAU); ctx.fill();
      }
      ctx.restore();
    },

    // ---------- 3 · line2 屏幕与代码行 ----------
    code_screen(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      glow(ctx, 120, 300, 460, '255,176,90', 0.16 + 0.08 * barP);
      // 桌面
      ctx.fillStyle = '#13213a'; ctx.fillRect(0, 746, W, 334);
      ctx.fillStyle = '#263d62'; ctx.fillRect(0, 746, W, 6);
      // 显示器
      const mx = 540, my = 104, mw = 1080, mh = 560;
      const power = 0.55 + 0.45 * smooth(0, 0.20, lt);
      const reveal = clamp((t - 4.38) / 1.75) * 7.2;
      const bright = (1 + 0.16 * barP + 0.07 * kick) * power;
      const end = monitorShell(ctx, mx, my, mw, mh);
      drawCodeScreen(ctx, mx, my, mw, mh, t, { rows: 6, rowH: 24, gap: 70, padX: 78, padY: 76, seed: 23, bright, cursor: true, reveal });
      // 侧栏细线
      ctx.fillStyle = 'rgba(88,214,255,.10)'; ctx.fillRect(mx + 26, my + 50, 4, mh - 100);
      ctx.restore();
      glow(ctx, mx + mw / 2, my + mh / 2, 760, '88,214,255', 0.20 + 0.12 * barP + 0.05 * kick);
      // 键盘
      paperRR(ctx, 384, 728, 286, 30, 8, '#0e1a30', { shadow: 8, rim: 'rgba(244,234,216,.12)' });
      for (let r = 0; r < 2; r++) for (let c = 0; c < 10; c++) { ctx.fillStyle = 'rgba(120,150,190,.35)'; rr(ctx, 394 + c * 26.5, 734 + r * 11, 20, 7, 3); ctx.fill(); }
      // 人物
      drawDev(ctx, 246, 778, 1.32, 'type', t, { chair: true, rim: 'rgba(126,231,135,.30)' });
      motes(ctx, t, 22, 17, '180,230,255', 0.85);
      // 小台灯暖光
      glow(ctx, 70, 640, 240, '255,180,90', 0.14);
    },

    // ---------- 4 · line2@亮 屏幕全亮 ----------
    code_glow(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      ctx.fillStyle = 'rgba(4,10,22,.34)'; ctx.fillRect(0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      const flare = Math.exp(-lt / 0.55);
      glow(ctx, 960, 420, 980, '126,231,135', 0.26 + 0.20 * flare + 0.08 * barP);
      // 近景显示器
      const mx = 330, my = 70, mw = 1230, mh = 660;
      const end = monitorShell(ctx, mx, my, mw, mh, { rim: 'rgba(126,231,135,.35)' });
      const bright = 1.32 + 0.55 * flare + 0.25 * barP + 0.12 * kick;
      drawCodeScreen(ctx, mx, my, mw, mh, t, { rows: 7, rowH: 26, gap: 78, padX: 86, padY: 82, seed: 29, bright, cursor: true, reveal: 7 });
      // 全屏亮光
      const gr = ctx.createRadialGradient(mx + mw * 0.55, my + mh * 0.48, 40, mx + mw * 0.55, my + mh * 0.48, mw * 0.7);
      gr.addColorStop(0, `rgba(160,255,190,${0.16 + 0.22 * flare})`); gr.addColorStop(1, 'rgba(160,255,190,0)');
      ctx.fillStyle = gr; ctx.fillRect(mx, my, mw, mh);
      const scan = ((t * 0.45) % 1) * mh; ctx.fillStyle = `rgba(200,255,220,${0.05 + 0.08 * flare})`; ctx.fillRect(mx, my + scan, mw, 30);
      ctx.restore();
      // 前景人物（越肩）
      drawDev(ctx, 250, 900, 1.85, 'type', t, { chair: false, rim: 'rgba(126,231,135,.55)', glass: 'rgba(160,255,190,.95)' });
      // 光里浮着的代码火星
      ctx.save();
      for (let i = 0; i < 18; i++) {
        const x = 620 + hash(i, 91) * 1100, y = 140 + hash(i, 92) * 560 - ((t * 20 + hash(i, 93) * 60) % 80);
        const a = 0.25 + 0.45 * Math.max(0, Math.sin(t * 2.6 + i * 1.7));
        ctx.fillStyle = `rgba(160,255,190,${a})`; ctx.fillRect(x, y, 5, 14);
      }
      ctx.restore();
      motes(ctx, t, 16, 19, '160,255,200', 0.9);
    },

    // ---------- 5 · line3 改了又改 ----------
    edit_loop(ctx, s, M) {
      const t = s.t;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      const L3 = M.lineN(3), c = L3.chars;
      const rev = (t >= c[3].t ? 2 : 0) + (t >= c[0].t ? 1 : 0); // 两次「改」
      const since2 = t - c[3].t, chg2 = t >= c[3].t ? Math.exp(-since2 / 0.26) : 0;
      const sinceYou = t - c[2].t, chgY = t >= c[2].t ? Math.exp(-sinceYou / 0.22) : 0;
      glow(ctx, 960, 420, 900, '255,176,90', 0.10 + 0.06 * barP);
      // 桌面
      ctx.fillStyle = '#13213a'; ctx.fillRect(0, 782, W, 298);
      ctx.fillStyle = '#263d62'; ctx.fillRect(0, 782, W, 6);
      // 显示器
      const mx = 430, my = 96, mw = 1080, mh = 630;
      const end = monitorShell(ctx, mx, my, mw, mh, { rim: 'rgba(255,180,90,.25)' });
      // 编辑器顶栏
      ctx.fillStyle = 'rgba(22,35,59,.85)'; ctx.fillRect(mx, my, mw, 48);
      ctx.fillStyle = '#ffd166'; rr(ctx, mx + 30, my + 16, 120, 16, 8); ctx.fill();
      ctx.fillStyle = 'rgba(247,239,224,.25)'; rr(ctx, mx + 170, my + 16, 90, 16, 8); ctx.fill();
      // 代码行
      const x0 = mx + 104, y0 = my + 104, gap = 72;
      for (let i = 0; i < 6; i++) {
        const yy = y0 + i * gap;
        if (i === 2) {
          // 高亮行底板
          ctx.fillStyle = `rgba(255,209,102,${0.10 + 0.22 * chg2 + 0.10 * chgY})`;
          ctx.fillRect(mx + 70, yy - 16, mw - 140, 60);
          ctx.fillStyle = '#ffd166'; ctx.fillRect(mx + 70, yy - 16, 8, 60);
          ctx.fillStyle = 'rgba(255,209,102,.9)'; ctx.font = FMONO(26); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText('03', mx + 92, yy + 14);
          // 被改的那一行：token 随 rev 立刻换形
          const rowW = mw - 250;
          tokenRow(ctx, x0 + 22, yy, rowW, 70 + rev * 17, 0.95, 24, 1);
          // + / - diff 提示
          if (chg2 > 0.04) {
            ctx.save(); ctx.globalAlpha = clamp(chg2 * 1.8);
            ctx.fillStyle = '#ff6b4a'; rr(ctx, x0 + 6, yy - 34, 150, 12, 6); ctx.fill();
            ctx.fillStyle = '#7ee787'; rr(ctx, x0 + 40, yy + 30, 200 + 80 * (1 - chg2), 12, 6); ctx.fill();
            ctx.restore();
          }
          if (chgY > 0.04) {
            ctx.save(); ctx.globalAlpha = clamp(chgY * 1.6);
            ctx.fillStyle = '#ffd166'; rr(ctx, x0 + rowW - 90, yy + 4, 14, 16, 4); ctx.fill(); ctx.fillRect(x0 + rowW - 84, yy - 10, 4, 44);
            ctx.restore();
          }
          // 光标
          if (Math.floor(t * 3.0) % 2 === 0) { ctx.fillStyle = '#ffd166'; ctx.fillRect(x0 + 22 + rowW + 8, yy - 2, 10, 28); }
        } else {
          ctx.fillStyle = 'rgba(92,118,156,.55)'; ctx.font = FMONO(26); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
          ctx.fillText(String(i + 1).padStart(2, '0'), mx + 92, yy + 14);
          tokenRow(ctx, x0 + (i % 2 ? 26 : 0), yy, (mw - 250) * (0.6 + hash(i, 33) * 0.3), 40 + i * 13, 0.72, 24, 1);
        }
      }
      ctx.restore();
      glow(ctx, mx + mw / 2, my + mh / 2, 720, '88,214,255', 0.17 + 0.07 * barP);
      // 键盘 + 人物
      paperRR(ctx, 290, 760, 260, 28, 8, '#0e1a30', { shadow: 8, rim: 'rgba(244,234,216,.12)' });
      for (let r = 0; r < 2; r++) for (let ci = 0; ci < 9; ci++) { ctx.fillStyle = 'rgba(120,150,190,.35)'; rr(ctx, 300 + ci * 26.5, 766 + r * 11, 20, 7, 3); ctx.fill(); }
      drawDev(ctx, 181, 816, 1.24, 'type', t, { chair: true, rim: 'rgba(255,217,160,.34)' });
      motes(ctx, t, 16, 23, '255,220,170', 0.8);
    },

    // ---------- 6 · line3@存了一版 卡片砸下 ----------
    save_version(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.30 });
      glow(ctx, 960, 480, 820, '255,196,110', 0.14 + 0.12 * barP);
      // 左侧暗下去的编辑器
      const mx = 70, my = 150, mw = 520, mh = 400;
      const end = monitorShell(ctx, mx, my, mw, mh, { rim: 'rgba(255,180,90,.18)' });
      drawCodeScreen(ctx, mx, my, mw, mh, t, { rows: 5, rowH: 15, gap: 50, padX: 50, padY: 58, seed: 61, bright: 0.75, cursor: false, reveal: 5 });
      ctx.restore();
      // 右侧暗下去的编辑器
      const mx2 = 1310, my2 = 150, mw2 = 520, mh2 = 400;
      const end2 = monitorShell(ctx, mx2, my2, mw2, mh2, { rim: 'rgba(255,180,90,.18)' });
      drawCodeScreen(ctx, mx2, my2, mw2, mh2, t, { rows: 5, rowH: 15, gap: 50, padX: 50, padY: 58, seed: 67, bright: 0.75, cursor: false, reveal: 5 });
      ctx.restore();
      // 桌面
      ctx.fillStyle = '#13213a'; ctx.fillRect(0, 800, W, 280);
      ctx.fillStyle = '#263d62'; ctx.fillRect(0, 800, W, 6);
      // 版本架
      paperRR(ctx, 600, 706, 720, 38, 12, '#1c2c48', { shadow: 10, rim: 'rgba(255,209,102,.2)' });
      // 卡片落点
      const land = clamp(lt / 0.30), e = easeOut3(land);
      const wp = M.word(3, '版'); // 10.88
      const stampP = clamp((t - wp) / 0.14);
      const sealP = t >= wp ? clamp((t - wp) / 0.20) : 0;
      let cy = lerp(-360, 462, e);
      let rot = lerp(-0.34, -0.045, e);
      if (lt > 0.30) { const d = lt - 0.30; cy += -16 * Math.exp(-d / 0.11) * Math.sin(d * 26); }
      if (t >= wp) { cy += -10 * Math.exp(-(t - wp) / 0.10) * Math.sin((t - wp) * 30); }
      const bscale = (t >= wp ? 1 + 0.06 * Math.exp(-(t - wp) / 0.13) : 1) * (1 + 0.012 * barP);
      // 落地纸屑
      const conf = lt - 0.28;
      if (conf > 0 && conf < 0.9) {
        ctx.save();
        for (let i = 0; i < 18; i++) {
          const a = hash(i, 81) * TAU, sp = 220 + hash(i, 82) * 380, q = clamp(conf / 0.85), dist = easeOut3(q) * sp;
          const x = 960 + Math.cos(a) * dist * 1.25, y = 670 + Math.sin(a) * dist * 0.45 + q * q * 180;
          ctx.save(); ctx.translate(x, y); ctx.rotate(q * 6 + i); ctx.globalAlpha = (1 - q) * 0.9;
          ctx.fillStyle = ['#ffd166', '#ffb454', '#f7efe0', '#58d6ff'][i % 4]; rr(ctx, -8, -4, 16, 8, 2); ctx.fill(); ctx.restore();
        }
        ctx.restore();
      }
      // 卡片
      ctx.save(); ctx.translate(960, cy); ctx.scale(bscale, bscale); ctx.translate(-960, -462);
      versionCard(ctx, 960, 462, 620, 420, rot, {
        big: 'v1', tagLeft: '版本记录', tagRight: '今天', sub: '第一次提交 · 今天', glow: 0.35 + 0.25 * barP + 0.35 * stampP,
        seal: sealP, band: '#ffb454'
      });
      // 盖章墨圈
      if (sealP > 0) {
        ctx.save(); ctx.translate(960 - 220, 462 + 128); ctx.rotate(-0.22); ctx.scale(easeOutBack(sealP, 2.4), easeOutBack(sealP, 2.4)); ctx.globalAlpha = clamp(sealP * 2);
        ctx.strokeStyle = 'rgba(255,106,74,.85)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 74, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      glow(ctx, 960, 470, 460, '255,209,102', 0.16 + 0.22 * stampP);
      // 人物小小站在左边看
      drawDev(ctx, 300, 812, 1.05, 'idle', t, { chair: true, rim: 'rgba(255,209,102,.35)' });
      motes(ctx, t, 18, 29, '255,220,170', 0.9);
    },

    // ---------- 7 · line4 草稿页 ----------
    preview_draft(ctx, s, M) {
      const t = s.t;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      glow(ctx, 900, 420, 780, '255,176,90', 0.10 + 0.05 * barP);
      // 桌面
      ctx.fillStyle = '#13213a'; ctx.fillRect(0, 800, W, 280);
      ctx.fillStyle = '#263d62'; ctx.fillRect(0, 800, W, 6);
      // 浏览器草稿
      const jitter = 0.75 + 0.35 * barP + 0.25 * kick + 0.5 * Math.exp(-Math.max(0, t - 12.32) / 0.25);
      browserPage(ctx, 560, 146, 900, 540, 'draft', t, { url: 'localhost:3000', jitter, jitSeed: Math.floor(t * 5) });
      // 人物发愁
      drawDev(ctx, 215, 792, 1.26, 'think', t, { chair: true, rim: 'rgba(255,176,90,.32)' });
      motes(ctx, t, 14, 31, '220,220,240', 0.75);
      glow(ctx, 200, 420, 360, '255,176,90', 0.10);
    },

    // ---------- 8 · line4@像样了 成品页 ----------
    preview_done(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      glow(ctx, 1010, 430, 900, '255,196,110', 0.16 + 0.10 * barP + 0.12 * Math.exp(-lt / 0.4));
      // 桌面
      ctx.fillStyle = '#13213a'; ctx.fillRect(0, 800, W, 280);
      ctx.fillStyle = '#263d62'; ctx.fillRect(0, 800, W, 6);
      // 浏览器完稿
      const pop = clamp((t - 13.44) / 0.62);
      browserPage(ctx, 560, 146, 900, 540, 'done', t, { url: 'first-submit.page', p: pop, pop: true });
      // 「了」字上弹出金色星星贴纸
      const wl = M.word(4, '了'); // 14.24
      const starP = clamp((t - (wl - 0.04)) / 0.20);
      if (starP > 0) {
        ctx.save(); ctx.translate(1412, 170); ctx.rotate(-0.22 + 0.05 * Math.sin(t * 3)); const ss = easeOutBack(starP, 2.4);
        ctx.scale(ss, ss);
        starShape(ctx, 0, 0, 108, 0, '#ffd166', '#16233b');
        starShape(ctx, 0, 0, 76, 0, '#fff3d6', null);
        ctx.fillStyle = '#ffb454'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill();
        ctx.restore();
        // 小星星火花
        ctx.save();
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * TAU + 0.3, d = 120 + 90 * easeOut3(starP) + 20 * Math.sin(t * 3 + i);
          sparkle(ctx, 1412 + Math.cos(a) * d, 170 + Math.sin(a) * d, 14 * (0.6 + 0.4 * Math.sin(t * 4 + i)), '#ffe6a0', clamp(starP) * 0.9, t + i);
        }
        ctx.restore();
      }
      // 页边闪光
      for (let i = 0; i < 9; i++) {
        const tw = Math.max(0, Math.sin(t * 3.2 + i * 1.7));
        if (tw < 0.2) continue;
        const x = 520 + hash(i, 61) * 980, y = 110 + hash(i, 62) * 620;
        sparkle(ctx, x, y, 10 + 10 * tw, '#fff3d6', tw * 0.75 * smooth(13.44, 14.1, t), t * 0.5 + i);
      }
      // 人物靠回椅背，轻轻点头
      drawDev(ctx, 220, 792, 1.26, 'lean', t, { chair: true, rim: 'rgba(255,209,102,.42)', lean: 0.02 * Math.sin(t * 2.2) });
      motes(ctx, t, 18, 33, '255,225,180', 0.9);
      glow(ctx, 180, 380, 420, '255,196,110', 0.12 + 0.08 * barP);
    },

    // ---------- 9 · bar9 回车键特写 ----------
    hand_hover(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      ctx.fillStyle = 'rgba(5,10,22,.45)'; ctx.fillRect(0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.32 }), kick = M.pulse('kick', { decay: 0.12 });
      // 屏幕冷光从右上打过来
      glow(ctx, 1680, 160, 900, '88,214,255', 0.30 + 0.06 * barP);
      // 远处屏幕边
      ctx.fillStyle = '#0a1324'; poly(ctx, [[1500, 0], [1920, 0], [1920, 560], [1600, 480]]); ctx.fill();
      ctx.strokeStyle = 'rgba(88,214,255,.35)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(1530, 10); ctx.lineTo(1660, 470); ctx.stroke();
      // 光标行
      ctx.fillStyle = '#7ee787'; ctx.font = FMONO(54); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText('>', 1560, 250);
      if (Math.floor(t * 2.6) % 2 === 0) { ctx.fillStyle = '#7ee787'; ctx.fillRect(1604, 222, 26, 56); }
      // 键盘大键
      const wp = M.word(5, '推'); // not used for press; 把 at 16.88
      const press = smooth(16.86, 16.93, t);
      const keyX = 890, keyY = 548, kw = 610, kh = 300;
      // 键盘底板
      paperRR(ctx, 420, 360, 1160, 680, 34, '#12203a', { shadow: 26, rim: 'rgba(88,214,255,.18)' });
      // 旁边的键帽
      const sideKeys = [[500, 420, 250, 190, 'SHIFT'], [790, 420, 250, 190, 'TAB'], [1080, 420, 250, 190, 'ESC'], [500, 650, 250, 190, 'ALT'], [1080, 650, 250, 190, 'CTRL'], [500, 880, 250, 140, 'SPACE'], [1080, 880, 250, 140, 'SPACE']];
      sideKeys.forEach(([x, y, w, h, lab], i) => {
        paperRR(ctx, x, y + 14, w, h, 22, '#0a1324', { shadow: 0 });
        paperRR(ctx, x, y, w, h, 22, '#1a2c4b', { shadow: 0, rim: 'rgba(244,234,216,.10)' });
        ctx.fillStyle = 'rgba(247,239,224,.28)'; ctx.font = F500(28); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(lab, x + w / 2, y + h / 2 + 4);
      });
      // ENTER 键帽
      const ky = keyY + 22 * press;
      paperRR(ctx, keyX - kw / 2, ky + 28, kw, kh, 42, '#0a1324', { shadow: 0 });
      paperRR(ctx, keyX - kw / 2, ky, kw, kh, 42, press > 0.05 ? '#ffe2a8' : '#f7efe0', { shadow: 0, rim: 'rgba(255,255,255,.5)' });
      ctx.strokeStyle = '#16233b'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // 回车箭头
      ctx.beginPath(); ctx.moveTo(keyX + 150, ky + 96); ctx.lineTo(keyX + 150, ky + 190); ctx.lineTo(keyX - 130, ky + 190); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(keyX - 86, ky + 146); ctx.lineTo(keyX - 134, ky + 190); ctx.lineTo(keyX - 86, ky + 234); ctx.stroke();
      ctx.fillStyle = '#16233b'; ctx.font = F900(76); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ENTER', keyX + 20, ky + 160);
      if (press > 0.01) glow(ctx, keyX, ky + 150, 420, '255,209,102', 0.35 * press);
      // 指尖进入
      const hover = 1 - press;
      const tipX = 748, tipY = 486 - 36 * hover + 26 * press;
      // 小臂 + 手掌（剪影）
      const hcol = '#070e1c', hrim = 'rgba(255,217,160,.45)';
      taper(ctx, 880, 1180, 520, 890, 190, 150, hcol);
      ctx.save(); ctx.translate(430, 820); ctx.rotate(-0.50); ctx.fillStyle = hcol; rr(ctx, -10, -86, 190, 190, 62); ctx.fill(); ctx.restore();
      taper(ctx, 560, 760, tipX, tipY, 68, 44, hcol);
      taper(ctx, 556, 790, 640, 706, 52, 38, hcol); // 拇指
      ctx.strokeStyle = hrim; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(758, 474 - 36 * hover + 26 * press); ctx.quadraticCurveTo(662, 610, 548, 742); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(tipX - 4, tipY - 8, 24, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
      // 浮尘
      motes(ctx, t, 16, 37, '170,225,255', 0.85);
    },

    // ---------- 10 · bar10 推上云端 ----------
    push_cloud(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('skyBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.32 }), kick = M.pulse('kick', { decay: 0.12 });
      const wp = M.word(5, '推'), wc = M.word(5, '云端');
      const pushP = t >= wp ? Math.exp(-(t - wp) / 0.18) : 0;
      const enterP = t >= wc ? Math.exp(-(t - wc) / 0.22) : 0;
      stars(ctx, t, 56, 5, 0, W, 0, 620, 0.95);
      // 上方云层
      glow(ctx, 1480, 300, 560, '150,210,255', 0.22 + 0.22 * enterP);
      const drift = t * 14;
      cloudPuff(ctx, 250 - (drift * 0.4) % 80, 230, 1.15, '#1c3559', 'rgba(200,230,255,.16)');
      cloudPuff(ctx, 760 + Math.sin(t * 0.8) * 14, 150, 0.95, '#203c63', 'rgba(200,230,255,.16)');
      cloudPuff(ctx, 1700, 160, 1.05, '#1b3459', 'rgba(200,230,255,.16)');
      cloudPuff(ctx, 1360, 760, 1.35, '#1b355b', 'rgba(200,230,255,.14)');
      cloudPuff(ctx, 420, 640, 1.25, '#223f68', 'rgba(200,230,255,.16)');
      // 落点云团（暖色纸云）
      const cs = 1.45 + 0.05 * barP + 0.10 * enterP;
      glow(ctx, 1460, 360, 420, '255,209,102', 0.16 + 0.28 * enterP);
      cloudPuff(ctx, 1460, 368 + 6 * Math.sin(t * 1.6), cs, '#3b6494', 'rgba(255,236,200,.42)', true, 3);
      cloudPuff(ctx, 1420, 392, 0.85, '#7199c4', 'rgba(255,246,224,.5)', false, 4);
      cloudPuff(ctx, 1520, 404, 0.70, '#587fae', 'rgba(255,246,224,.45)', false, 7);
      // 底部大云
      cloudPuff(ctx, 960, 1030, 1.7, '#102544', 'rgba(180,220,255,.10)', false, 9);
      // 卡片飞行路径
      const P0 = [470, 880], P1 = [560, 380], P2 = [1450, 342];
      let prog;
      if (t < wp) prog = 0.17 * easeOut3(clamp(lt / Math.max(0.05, wp - s.t0)));
      else if (t < wc) prog = 0.17 + 0.71 * inOut2(clamp((t - wp) / (wc - wp)));
      else prog = 0.88 + 0.12 * easeOut3(clamp((t - wc) / 0.45));
      // 光尾
      ctx.save();
      for (let k = 0; k < 16; k++) {
        const pk = prog - k * 0.042;
        if (pk <= 0) continue;
        const pt = bez(pk, P0, P1, P2), rr2 = 16 * (1 - k / 17) * (0.8 + 0.4 * pushP);
        ctx.fillStyle = k % 3 === 0 ? `rgba(255,243,214,${0.75 * (1 - k / 18)})` : `rgba(255,209,102,${0.7 * (1 - k / 18)})`;
        ctx.beginPath(); ctx.arc(pt[0] + Math.sin(t * 8 + k) * 8, pt[1] + 10 + Math.cos(t * 7 + k) * 8, rr2, 0, TAU); ctx.fill();
      }
      ctx.restore();
      // 推的瞬间速度线
      if (pushP > 0.03) {
        ctx.save(); ctx.globalAlpha = clamp(pushP * 1.2); ctx.strokeStyle = '#fff3d6'; ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) { ctx.lineWidth = 8 - i; ctx.beginPath(); ctx.moveTo(400 + i * 34, 960 + i * 16); ctx.lineTo(450 + i * 38, 800 + i * 12); ctx.stroke(); }
        ctx.restore();
      }
      // 卡片（成品页）
      const cp = bez(prog, P0, P1, P2), tan = bezT(prog, P0, P1, P2), ang = Math.atan2(tan[1], tan[0]);
      const cRot = ang * 0.18 + Math.sin(prog * 7) * 0.06 * (1 - prog) - 0.10 * (1 - prog);
      const cScale = lerp(0.42, 0.86, prog) * (1 + 0.14 * pushP + 0.10 * enterP + 0.015 * barP);
      glow(ctx, cp[0], cp[1], 260 * cScale, '255,209,102', 0.36 + 0.2 * enterP);
      ctx.save(); ctx.translate(cp[0], cp[1]); ctx.rotate(cRot); ctx.scale(cScale, cScale); ctx.translate(-450, -280);
      browserPage(ctx, 0, 0, 900, 560, 'done', t, { url: 'first-submit.page', pop: false });
      ctx.restore();
      // 入云小星星
      if (enterP > 0.03) {
        ctx.save();
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * TAU + 0.4, d = 150 + 120 * (1 - enterP) + 30 * Math.sin(t * 5 + i);
          sparkle(ctx, 1460 + Math.cos(a) * d * 1.4, 360 + Math.sin(a) * d * 0.8, 16 * enterP, '#fff3d6', enterP * 0.9, t + i);
        }
        ctx.restore();
      }
      // 脚下迅速远去的书桌
      if (prog < 0.6) miniDesk(ctx, 470, 900 + prog * 420, 0.9 - prog * 0.4, clamp(1 - prog / 0.55));
      motes(ctx, t, 20, 41, '200,230,255', 0.9);
    },

    // ---------- 11 · bar11 云上地址栏 ----------
    cloud_link(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('skyBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.32 }), kick = M.pulse('kick', { decay: 0.12 });
      stars(ctx, t, 48, 7, 0, W, 0, 600, 0.9);
      glow(ctx, 960, 480, 760, '255,209,102', 0.18 + 0.20 * Math.exp(-lt / 0.35) + 0.08 * barP);
      // 远近云
      cloudPuff(ctx, 180, 130, 1.20, '#1c365c', 'rgba(200,230,255,.15)');
      cloudPuff(ctx, 1750, 140, 1.15, '#1c365c', 'rgba(200,230,255,.15)');
      cloudPuff(ctx, 200, 900, 1.7, '#172e52', 'rgba(200,230,255,.12)');
      cloudPuff(ctx, 1740, 900, 1.6, '#172e52', 'rgba(200,230,255,.12)');
      const cs = 1 + 0.02 * barP + 0.02 * Math.sin(t * 1.8);
      cloudPuff(ctx, 960, 800, 1.55 * cs, '#284a77', 'rgba(230,244,255,.34)', true, 5);
      cloudPuff(ctx, 640, 840, 1.0, '#3b6596', 'rgba(230,244,255,.36)', false, 6);
      cloudPuff(ctx, 1300, 850, 1.05, '#35608f', 'rgba(230,244,255,.34)', false, 8);
      // 左上角小云里的成品卡
      cloudPuff(ctx, 250, 238, 0.72, '#284a77', 'rgba(230,244,255,.3)', true, 2);
      ctx.save(); ctx.translate(250, 248 + 8 * Math.sin(t * 1.5)); ctx.rotate(-0.06); ctx.scale(0.34, 0.34); ctx.translate(-450, -280);
      browserPage(ctx, 0, 0, 900, 560, 'done', t, { url: 'first-submit.page', pop: false });
      ctx.restore();
      // 地址栏从云里升起
      const rise = easeOut3(clamp(lt / 0.36));
      const barY = lerp(760, 462, rise) + Math.sin(t * 1.7) * 4;
      const barW = 1120, barH = 154;
      const url = 'first-submit.page';
      const shown = clamp((t - 18.82) / 0.72) * url.length;
      const done = t >= 18.82 + 0.72;
      const pulse = done ? Math.exp(-(t - (18.82 + 0.72)) / 0.3) : 0;
      urlTag(ctx, 960, barY, barW, barH, url, shown, {
        t, cursor: !done, glow: 0.35 + 0.4 * pulse + 0.2 * barP, rim: done ? '#ffd166' : '#ffb454',
        rot: lerp(-0.04, 0, rise) + 0.006 * Math.sin(t * 2.2), alpha: clamp(lt / 0.15)
      });
      // 进度条
      const px = 560, py = 640, pw = 800, ph = 30;
      const up = inOut2(clamp((t - 18.90) / 0.72));
      paperRR(ctx, px, py, pw, ph, 15, '#0d1b33', { shadow: 10, rim: 'rgba(200,230,255,.18)' });
      const fw = Math.max(ph, pw * up);
      ctx.save(); rr(ctx, px, py, fw, ph, 15); ctx.clip();
      const pg = ctx.createLinearGradient(px, 0, px + pw, 0); pg.addColorStop(0, '#58d6ff'); pg.addColorStop(0.65, '#7ee787'); pg.addColorStop(1, '#ffd166');
      ctx.fillStyle = pg; ctx.fillRect(px, py, fw, ph);
      ctx.restore();
      ctx.fillStyle = up >= 0.999 ? '#7ee787' : '#fff3d6'; ctx.font = FMONO(34); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(Math.round(up * 100) + '%', px + pw + 34, py + ph / 2 + 2);
      // 完成徽章
      if (done) {
        const dp = clamp((t - (18.82 + 0.72)) / 0.16), ds = easeOutBack(dp, 2.4);
        ctx.save(); ctx.translate(px - 44, py + ph / 2); ctx.scale(ds, ds);
        ctx.fillStyle = '#7ee787'; ctx.beginPath(); ctx.arc(0, 0, 38, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#0b1220'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-4, 14); ctx.lineTo(20, -14); ctx.stroke();
        ctx.restore();
        glow(ctx, px - 44, py + ph / 2, 120, '126,231,135', 0.35 * dp);
      }
      // 完成瞬间的纸屑星
      if (done) {
        const q = clamp((t - (18.82 + 0.72)) / 0.6);
        if (q < 1) {
          ctx.save();
          for (let i = 0; i < 14; i++) {
            const a = i / 14 * TAU + hash(i, 101) * 0.4, d = 180 + 260 * easeOut3(q);
            sparkle(ctx, 960 + Math.cos(a) * d, barY + Math.sin(a) * d * 0.55, 15 * (1 - q * 0.5), i % 3 ? '#ffe6a0' : '#9fe8ff', 0.9 * (1 - q), t + i);
          }
          ctx.restore();
        }
      }
      motes(ctx, t, 20, 43, '200,230,255', 0.9);
    },

    // ---------- 12 · line6 敲出网址 ----------
    url_typed(ctx, s, M) {
      const t = s.t;
      // 夜空
      const gr = ctx.createLinearGradient(0, 0, 0, 700); gr.addColorStop(0, '#0d1a34'); gr.addColorStop(0.6, '#152746'); gr.addColorStop(1, '#203556');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      stars(ctx, t, 46, 11, 0, W, 0, 520, 0.9);
      // 月亮
      ctx.fillStyle = '#ffe6b0'; ctx.beginPath(); ctx.arc(1660, 120, 46, 0, TAU); ctx.fill();
      ctx.fillStyle = '#142342'; ctx.beginPath(); ctx.arc(1682, 106, 42, 0, TAU); ctx.fill();
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      // 城市
      cityRow(ctx, t, 2, 0.15 + 0.03 * barP, 470, 720);
      glow(ctx, 960, 520, 720, '255,209,102', 0.12 + 0.06 * barP);
      // 我的窗（左，亮）
      windowCut(ctx, 110, 404, 320, 344, true, (c) => {
        drawDev(c, 360, 705, 0.78, 'type', t, { chair: false, hideLegs: true, rim: 'rgba(255,243,214,.5)', color: '#1b2942', far: '#22314e', glass: 'rgba(22,35,59,.85)' });
        // 窗里的小屏幕
        paperRR(c, 120, 560, 96, 74, 6, '#0e1a30', { shadow: 4 });
        c.fillStyle = 'rgba(126,231,135,.75)'; c.fillRect(130, 570, 60, 8); c.fillRect(130, 586, 42, 8); c.fillRect(130, 602, 52, 8);
      }, { frame: '#2f466d', mullion: '#243a5e' });
      glow(ctx, 270, 576, 300, '255,190,110', 0.22 + 0.08 * barP);
      // 你的窗（右，暗）
      windowCut(ctx, 1490, 404, 320, 344, false, (c) => { c.fillStyle = 'rgba(8,15,28,.55)'; c.fillRect(1490, 404, 320, 344); }, { frame: '#263b60', mullion: '#1e3050' });
      // 窗台小盆栽（剪影）
      ctx.fillStyle = '#1b2b48'; ctx.fillRect(1746, 742, 46, 42); ctx.beginPath(); ctx.ellipse(1768, 720, 34, 40, 0, 0, TAU); ctx.fill();
      // 巨大地址栏
      const url = 'first-submit.page';
      const shown = clamp((t - 20.38) / 0.66) * url.length;
      const done = t >= 20.38 + 0.66;
      const dp = done ? Math.exp(-(t - (20.38 + 0.66)) / 0.25) : 0;
      urlTag(ctx, 960, 574, 840, 148, url, shown, { t, cursor: !done, glow: 0.28 + 0.4 * dp + 0.18 * barP, rim: done ? '#ffd166' : '#ffb454', rot: 0.004 * Math.sin(t * 2.4) });
      // 发送小箭头
      if (done) {
        const ap = clamp((t - (20.38 + 0.68)) / 0.16), as = easeOutBack(ap, 2.2);
        ctx.save(); ctx.translate(1360, 574); ctx.scale(as, as);
        ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.fill();
        ctx.fillStyle = '#16233b'; poly(ctx, [[-18, -16], [24, 0], [-18, 16], [-8, 0]]); ctx.fill();
        ctx.restore();
      }
      // 前景屋顶线
      ctx.fillStyle = '#0b1428'; ctx.fillRect(0, 1000, W, 80);
      ctx.fillStyle = '#182a4c'; ctx.fillRect(0, 1000, W, 5);
      motes(ctx, t, 16, 47, '200,225,255', 0.8);
    },

    // ---------- 13 · line6@发给你看 纸飞机飞出 ----------
    link_fly(ctx, s, M) {
      const t = s.t, lt = s.lt;
      const gr = ctx.createLinearGradient(0, 0, 0, 760); gr.addColorStop(0, '#0c1830'); gr.addColorStop(0.6, '#142544'); gr.addColorStop(1, '#1e3254');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      stars(ctx, t, 60, 13, 0, W, 0, 600, 0.95);
      // 月亮
      ctx.fillStyle = '#ffe6b0'; ctx.beginPath(); ctx.arc(260, 120, 42, 0, TAU); ctx.fill();
      ctx.fillStyle = '#122040'; ctx.beginPath(); ctx.arc(280, 106, 38, 0, TAU); ctx.fill();
      glow(ctx, 980, 520, 820, '255,209,102', 0.08 + 0.10 * barP);
      cityRow(ctx, t, 4, 0.17 + 0.04 * barP, 430, 730);
      // 我的窗（左，亮）
      windowCut(ctx, 86, 430, 290, 330, true, (c) => {
        drawDev(c, 320, 700, 0.72, 'cheer', t, { chair: false, hideLegs: true, rim: 'rgba(255,243,214,.5)', color: '#1b2942', far: '#22314e', glass: 'rgba(22,35,59,.85)' });
        paperRR(c, 100, 590, 86, 66, 6, '#0e1a30', { shadow: 4 });
        c.fillStyle = 'rgba(126,231,135,.75)'; c.fillRect(110, 600, 54, 8); c.fillRect(110, 614, 38, 8);
      }, { frame: '#2f466d', mullion: '#243a5e' });
      glow(ctx, 231, 595, 300, '255,190,110', 0.26 + 0.08 * barP);
      // 你的窗（右，暗）
      windowCut(ctx, 1544, 430, 290, 330, false, (c) => { c.fillStyle = 'rgba(8,15,28,.55)'; c.fillRect(1544, 430, 290, 330); }, { frame: '#263b60', mullion: '#1e3050' });
      // 飞行
      const p = inOut2(clamp(lt / 0.94));
      const P0 = [360, 600], P1 = [1020, 190], P2 = [1560, 590];
      const pos = bez(p, P0, P1, P2), tan = bezT(Math.min(0.999, Math.max(0.001, p)), P0, P1, P2);
      let ang = Math.atan2(tan[1], tan[0]);
      // 光尾
      ctx.save();
      for (let k = 1; k <= 20; k++) {
        const pk = p - k * 0.032; if (pk <= 0) continue;
        const pt = bez(pk, P0, P1, P2), r = 13 * (1 - k / 22);
        ctx.fillStyle = k % 4 === 0 ? `rgba(255,246,224,${0.8 * (1 - k / 22)})` : `rgba(255,209,102,${0.72 * (1 - k / 22)})`;
        ctx.beginPath(); ctx.arc(pt[0], pt[1] + 34 + Math.sin(t * 6 + k) * 10, r, 0, TAU); ctx.fill();
      }
      ctx.restore();
      // 速度线
      ctx.save(); ctx.strokeStyle = 'rgba(255,243,214,.5)'; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) { ctx.lineWidth = 7 - i; ctx.beginPath(); ctx.moveTo(pos[0] - Math.cos(ang) * (110 + i * 34), pos[1] - Math.sin(ang) * (110 + i * 34) + (i - 1.5) * 12); ctx.lineTo(pos[0] - Math.cos(ang) * (190 + i * 44), pos[1] - Math.sin(ang) * (190 + i * 44) + (i - 1.5) * 12); ctx.stroke(); }
      ctx.restore();
      // 纸飞机 + 地址牌
      const wob = Math.sin(t * 9) * 0.04;
      glow(ctx, pos[0], pos[1], 170, '255,209,102', 0.35);
      paperPlane(ctx, pos[0], pos[1], ang * 0.35 + wob, 1.15, 1);
      urlTag(ctx, pos[0] + 6, pos[1] + 96 + 4 * Math.sin(t * 4), 330, 68, 'first-submit.page', 17, { rot: ang * 0.08 + wob * 0.5, glow: 0.35, rim: '#ffd166', shadow: 8, cursor: false });
      // 起飞瞬间的星
      const q = clamp(lt / 0.5);
      if (q < 1) {
        ctx.save();
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * TAU, d = 60 + 200 * easeOut3(q);
          sparkle(ctx, 360 + Math.cos(a) * d, 600 + Math.sin(a) * d * 0.8, 15 * (1 - q * 0.6), '#ffe6a0', (1 - q) * 0.9, t + i);
        }
        ctx.restore();
      }
      // 前景屋顶
      ctx.fillStyle = '#0b1428'; ctx.fillRect(0, 1000, W, 80);
      ctx.fillStyle = '#182a4c'; ctx.fillRect(0, 1000, W, 5);
      motes(ctx, t, 22, 53, '200,225,255', 0.9);
      stars(ctx, t, 10, 91, pos[0] - 200, pos[0] + 240, pos[1] - 180, pos[1] + 180, 0.30);
    },

    // ---------- 14 · line6@你 朋友看到了 ----------
    you_see(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      stars(ctx, t, 40, 17, 0, W, 0, 700, 0.85);
      const barP = M.pulse('bar', { decay: 0.30 }), kick = M.pulse('kick', { decay: 0.12 });
      // 建筑立面
      paperRR(ctx, 700, 300, 1040, 780, 18, '#14233f', { shadow: 26, rim: 'rgba(244,234,216,.12)' });
      for (let i = 0; i < 5; i++) { ctx.fillStyle = 'rgba(8,15,28,.25)'; ctx.fillRect(700, 380 + i * 130, 1040, 4); }
      // 左边远处我的小窗
      windowCut(ctx, 120, 470, 240, 260, true, (c) => {
        drawDev(c, 300, 690, 0.58, 'cheer', t, { chair: false, hideLegs: true, rim: 'rgba(255,243,214,.5)', color: '#1b2942', far: '#22314e', glass: 'rgba(22,35,59,.85)' });
      }, { frame: '#2f466d', mullion: '#243a5e' });
      glow(ctx, 240, 600, 250, '255,190,110', 0.22);
      // 飞来的弧线轨迹
      ctx.save(); ctx.strokeStyle = 'rgba(255,209,102,.35)'; ctx.lineWidth = 5; ctx.setLineDash([4, 16]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(360, 600); ctx.quadraticCurveTo(700, 360, 930, 560); ctx.stroke(); ctx.restore();
      // 你的窗
      const wk = M.word(6, '看'); // 23.04
      const lit = smooth(22.24, 22.48, t);
      const heartP = clamp((t - wk) / 0.18);
      glow(ctx, 1210, 620, 620, '255,176,90', 0.18 + 0.32 * lit + 0.10 * barP);
      windowCut(ctx, 900, 362, 620, 512, true, (c) => {
        // 窗里暖光和家具剪影
        const gr = c.createLinearGradient(0, 362, 0, 874); gr.addColorStop(0, '#ffe1a3'); gr.addColorStop(1, '#ff9f55');
        c.fillStyle = gr; c.fillRect(900, 362, 620, 512);
        c.fillStyle = 'rgba(22,35,59,.20)'; c.fillRect(900, 760, 620, 114);
        // 朋友剪影（齐肩短发、开衫、耳钉；看到链接先愣一下，唱到「看」抬手挥动）
        const pose = t >= wk ? 'wave' : 'idle';
        drawDev(c, 1250, 806, 1.05, pose, t, { chair: false, hideLegs: true, hem: true, face: -1, hair: 'bob', glasses: false, earring: true, color: '#16233b', far: '#1b2b48', rim: 'rgba(255,243,214,.65)', seed: 4 });
        // 窗边小桌上的链接通知卡
        c.save(); c.translate(1010, 700); c.rotate(-0.08); paperRR(c, -50, -32, 100, 64, 10, '#f7efe0', { shadow: 6, rim: 'rgba(255,255,255,.5)' });
        c.fillStyle = '#2f9e6a'; c.beginPath(); c.arc(-22, 0, 12, 0, TAU); c.fill(); c.fillStyle = '#f7efe0'; c.beginPath(); c.arc(-22, 0, 5, 0, TAU); c.fill();
        c.fillStyle = '#8896ad'; rr(c, -2, -10, 38, 6, 3); c.fill(); rr(c, -2, 4, 26, 6, 3); c.fill(); c.restore();
        // 纸心在「看」字上弹出
        if (heartP > 0) {
          const hp = easeOutBack(heartP, 2.2);
          heart(c, 1062, 520 - 26 * easeOut3(heartP) + 6 * Math.sin(t * 4), 1.15 * hp, -0.14 + 0.05 * Math.sin(t * 3.2), clamp(heartP * 1.6));
          c.save();
          for (let i = 0; i < 6; i++) {
            const a = i / 6 * TAU + 0.5, d = 78 + 70 * easeOut3(heartP);
            sparkle(c, 1062 + Math.cos(a) * d, 512 + Math.sin(a) * d, 13 * heartP, '#fff3d6', heartP * 0.9, t + i);
          }
          c.restore();
        }
      }, { frame: '#31507c', mullion: '#22375a' });
      // 窗台暖光
      glow(ctx, 1210, 880, 420, '255,180,100', 0.16 * lit + 0.10 * (heartP > 0 ? Math.exp(-(t - wk) / 0.4) : 0));
      // 窗下小盆栽
      ctx.fillStyle = '#1b2b48'; ctx.fillRect(1580, 880, 54, 46); ctx.beginPath(); ctx.ellipse(1607, 852, 40, 46, 0, 0, TAU); ctx.fill();
      // 飞入的小纸飞机（刚落在窗边）
      if (lt < 0.42) {
        const fp = clamp(lt / 0.34), fx = lerp(820, 966, easeOut3(fp)), fy = lerp(606, 600, fp) - 20 * Math.sin(fp * Math.PI);
        paperPlane(ctx, fx, fy, -0.35 + fp * 0.2, 0.9 - 0.3 * fp, 1 - smooth(0.28, 0.42, lt));
      }
      motes(ctx, t, 18, 59, '255,225,180', 0.85);
    },

    // ---------- 15 · line7 明天 ----------
    tomorrow(ctx, s, M) {
      const t = s.t;
      ctx.drawImage(M.cached('dawnBg', W, H, () => {}), 0, 0, W, H);
      stars(ctx, t, 24, 23, 0, W, 0, 360, 0.55);
      const wf = M.word(7, '明天'); // 24.56
      const flip = clamp((t - (wf - 0.20)) / 0.40);
      const after = flip >= 0.5;
      const sunRise = clamp((t - 24.16) / 3.2);
      // 右侧窗：天亮了
      windowCut(ctx, 1430, 120, 390, 400, false, (c) => {
        const g2 = c.createLinearGradient(0, 120, 0, 520); g2.addColorStop(0, after ? '#5a7fb5' : '#263f6b'); g2.addColorStop(0.62, after ? '#ffbe7a' : '#c0786e'); g2.addColorStop(1, after ? '#ffd9a0' : '#6b5878');
        c.fillStyle = g2; c.fillRect(1430, 120, 390, 400);
        glow(c, 1625, 502 - 86 * sunRise, 220, '255,209,102', 0.55);
        c.fillStyle = '#ffd166'; c.beginPath(); c.arc(1625, 502 - 86 * sunRise, 54, 0, TAU); c.fill();
        // 远处屋顶
        c.fillStyle = 'rgba(22,35,59,.62)'; c.fillRect(1430, 466, 390, 54);
        for (let i = 0; i < 6; i++) c.fillRect(1448 + i * 62, 430 - hash(i, 5) * 46, 44, 90);
      }, { frame: '#3a527c', mullion: '#2c4168' });
      // 桌面
      ctx.fillStyle = '#16243f'; ctx.fillRect(0, 800, W, 280);
      ctx.fillStyle = '#304a76'; ctx.fillRect(0, 800, W, 6);
      // 人物在窗前看日历（下半身被桌面挡住）
      drawDev(ctx, 1640, 850, 0.92, 'idle', t, { chair: false, hideLegs: true, face: -1, rim: 'rgba(255,226,170,.45)' });
      ctx.fillStyle = '#16243f'; ctx.fillRect(0, 800, W, 280); ctx.fillStyle = '#304a76'; ctx.fillRect(0, 800, W, 6);
      // 日历
      const label = flip < 0.5 ? '今天' : '明天';
      calendarPage(ctx, 520, 470, 450, 520, label, flip, {
        band: flip < 0.5 ? '#ffb454' : '#4b86c9', ink: flip < 0.5 ? '#16233b' : '#183a66',
        head: flip < 0.5 ? 'TODAY' : 'TOMORROW', sub: flip < 0.5 ? '· 今天保存的这一版 ·' : '· 明天 ·'
      });
      // 版本卡片
      const cardGlow = 0.3 + 0.25 * Math.exp(-Math.max(0, t - wf) / 0.3);
      versionCard(ctx, 1180, 470, 480, 340, 0.035 + 0.01 * Math.sin(t * 2), {
        big: 'v1', tagLeft: '版本记录', tagRight: after ? '明天' : '今天', sub: after ? '明天 · 这一版' : '今天 · 这一版',
        band: after ? '#4b86c9' : '#ffb454', glow: cardGlow
      });
      // 翻页时的小纸屑
      const fp = clamp((t - (wf - 0.1)) / 0.55);
      if (fp > 0 && fp < 1) {
        ctx.save();
        for (let i = 0; i < 10; i++) {
          const a = hash(i, 111) * TAU, d = 60 + 170 * easeOut3(fp);
          ctx.save(); ctx.translate(520 + Math.cos(a) * d, 470 + Math.sin(a) * d * 0.6); ctx.rotate(fp * 5 + i); ctx.globalAlpha = (1 - fp) * 0.8;
          ctx.fillStyle = i % 2 ? '#ffd166' : '#9fd2ff'; rr(ctx, -7, -4, 14, 8, 2); ctx.fill(); ctx.restore();
        }
        ctx.restore();
      }
      motes(ctx, t, 18, 61, '255,225,190', 0.85);
      glow(ctx, 1625, 420, 480, '255,190,110', 0.12 + 0.06 * Math.sin(t * 1.5));
    },

    // ---------- 16 · line7@改坏 裂开的卡片 ----------
    broken(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('dawnBg', W, H, () => {}), 0, 0, W, H);
      ctx.fillStyle = 'rgba(8,12,28,.42)'; ctx.fillRect(0, 0, W, H);
      // 故障强度
      const g0 = Math.exp(-lt / 0.35);
      const wb = M.word(7, '改坏'); // 25.44
      const badT = 25.68; // 坏
      const endT = 26.32; // 了
      const poke = (t >= badT ? Math.exp(-(t - badT) / 0.28) : 0) + (t >= endT ? Math.exp(-(t - endT) / 0.4) : 0);
      const barP = M.pulse('bar', { decay: 0.3 }), snare = M.pulse('snare', { decay: 0.12 });
      const glitch = clamp(g0 + 0.75 * poke + 0.45 * barP + 0.25 * snare);
      const jx = (hash(Math.floor(t * 30), 3) - 0.5) * 26 * glitch, jy = (hash(Math.floor(t * 30), 9) - 0.5) * 10 * glitch;
      stars(ctx, t, 20, 23, 0, W, 0, 340, 0.25);
      // 右侧窗：阴掉
      windowCut(ctx, 1430, 120, 390, 400, false, (c) => {
        const g2 = c.createLinearGradient(0, 120, 0, 520); g2.addColorStop(0, '#1b2a4a'); g2.addColorStop(0.7, '#3c3f63'); g2.addColorStop(1, '#4a3f58');
        c.fillStyle = g2; c.fillRect(1430, 120, 390, 400);
        // 乌云
        cloudPuff(c, 1590 + Math.sin(t * 0.7) * 16, 250, 0.55, '#27395c', 'rgba(255,200,180,.16)', true, 4);
        cloudPuff(c, 1750, 290, 0.45, '#223252', 'rgba(255,200,180,.12)', true, 6);
        c.fillStyle = 'rgba(18,26,46,.75)'; c.fillRect(1430, 468, 390, 52);
        for (let i = 0; i < 6; i++) c.fillRect(1448 + i * 62, 432 - hash(i, 5) * 46, 44, 90);
      }, { frame: '#2b3b60', mullion: '#223255' });
      // 桌面
      ctx.fillStyle = '#111c34'; ctx.fillRect(0, 800, W, 280);
      ctx.fillStyle = '#263b62'; ctx.fillRect(0, 800, W, 6);
      // 人物抱头
      drawDev(ctx, 1640, 852, 0.92, 'worried', t, { chair: false, hideLegs: true, face: -1, rim: 'rgba(255,140,110,.5)', seed: 3, lean: 0.02 * Math.sin(t * 15) * glitch });
      ctx.fillStyle = '#111c34'; ctx.fillRect(0, 800, W, 280); ctx.fillStyle = '#263b62'; ctx.fillRect(0, 800, W, 6);
      // 日历（明天，歪了）
      calendarPage(ctx, 520 + jx * 0.4, 470 + jy * 0.5, 450, 520, '明天', 0, {
        band: '#37588c', ink: '#1d3a66', head: 'TOMORROW', sub: '· 被改坏了 ·', corner: true, rot: -0.05 + 0.015 * Math.sin(t * 20) * glitch
      });
      // 裂开的卡片
      const crack = clamp((t - wb) / 0.42 + 0.45 * poke);
      const cx = 1180 + jx, cy = 470 + jy;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.065 + 0.02 * Math.sin(t * 17) * glitch); ctx.translate(-cx, -cy);
      versionCard(ctx, cx, cy, 480, 340, 0, {
        big: 'v1', tagLeft: '版本记录', tagRight: '明天', sub: '被改坏了…', band: '#3d6aa4', glow: 0,
        broken: crack, err: clamp(0.25 + 0.75 * clamp((t - badT) / 0.16)), seed: 5
      });
      ctx.restore();
      // 横向故障条
      if (glitch > 0.08) {
        ctx.save();
        for (let i = 0; i < 7; i++) {
          const yy = 300 + hash(i, Math.floor(t * 18)) * 340, hh = 8 + hash(i + 5, 4) * 22;
          const dx = (hash(i + 9, Math.floor(t * 20)) - 0.5) * 190 * glitch;
          ctx.globalAlpha = 0.42 * glitch;
          ctx.fillStyle = i % 3 === 0 ? '#58d6ff' : i % 3 === 1 ? '#ff6b4a' : '#fff3d6';
          ctx.fillRect(940 + dx, yy, 500, hh);
        }
        ctx.restore();
      }
      // 红色警告小三角
      const wp = clamp((t - badT) / 0.16), ws = easeOutBack(wp, 2.2);
      if (wp > 0) {
        ctx.save(); ctx.translate(900, 300); ctx.scale(ws, ws); ctx.rotate(-0.14);
        ctx.fillStyle = '#ff6b4a'; poly(ctx, [[0, -34], [38, 32], [-38, 32]]); ctx.fill();
        ctx.fillStyle = '#16233b'; ctx.font = F900(42); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, 12);
        ctx.restore();
      }
      // 掉落的碎纸片
      const fallT = t - wb;
      if (fallT > 0) {
        ctx.save();
        for (let i = 0; i < 12; i++) {
          const q = clamp((fallT - hash(i, 121) * 0.4) / 1.5);
          if (q <= 0 || q >= 1) continue;
          const x = 980 + hash(i, 122) * 420 + Math.sin(t * 3 + i) * 30, y = 360 + q * 520 + hash(i, 123) * 80;
          ctx.save(); ctx.translate(x, y); ctx.rotate(q * 5 + i); ctx.globalAlpha = clamp((1 - q) * 1.5) * 0.9;
          ctx.fillStyle = ['#ff6b4a', '#ffd2c2', '#f7efe0', '#58d6ff'][i % 4]; poly(ctx, [[-9, -5], [8, -6], [4, 7]]); ctx.fill(); ctx.restore();
        }
        ctx.restore();
      }
      // 整屏轻故障抖动
      if (glitch > 0.25) {
        ctx.save(); ctx.globalAlpha = 0.10 * glitch; ctx.fillStyle = '#ff6b4a'; ctx.fillRect(0, 0, W, H); ctx.restore();
      }
      motes(ctx, t, 10, 67, '255,170,150', 0.65);
    },

    // ---------- 17 · line8 倒带 ----------
    rewind(ctx, s, M) {
      const t = s.t, lt = s.lt;
      // 底色从故障冷色回到暖色
      const warm = smooth(27.6, 28.9, t);
      const gr = ctx.createLinearGradient(0, 0, 0, H);
      const c0 = [26, 42, 74], c1 = [16, 28, 52];
      const d0 = [35, 58, 96], d1 = [22, 38, 66];
      gr.addColorStop(0, `rgb(${Math.round(lerp(c0[0], d0[0], warm) + 14 * warm)},${Math.round(lerp(c0[1], d0[1], warm) + 8 * warm)},${Math.round(lerp(c0[2], d0[2], warm))})`);
      gr.addColorStop(1, '#0a1428');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
      stars(ctx, t, 44, 29, 0, W, 0, 640, 0.8);
      const barP = M.pulse('bar', { decay: 0.3 });
      const wr = M.word(8, '回到'); // 28.24
      const dialPulse = t >= wr ? Math.exp(-(t - wr) / 0.28) : 0;
      glow(ctx, 470, 470, 600, '88,214,255', 0.16 + 0.18 * dialPulse + 0.06 * barP);
      glow(ctx, 1160, 480, 620, '255,196,110', 0.14 + 0.16 * warm);
      // 横向倒带速度线
      ctx.save(); ctx.strokeStyle = 'rgba(159,220,255,.22)'; ctx.lineCap = 'round'; ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) {
        const y = 140 + hash(i, 131) * 780, len = 120 + hash(i, 132) * 240;
        const x = ((hash(i, 133) * W - t * (520 + hash(i, 134) * 380)) % (W + 500) + W + 500) % (W + 500) - 250;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
      }
      ctx.restore();
      // 远处飞过的旧版本卡（从右往左 = 倒带）
      for (let i = 0; i < 5; i++) {
        const ph = ((t - 27.6) * (0.72 + i * 0.06) + i * 0.23) % 1.3;
        if (ph < 0.04 || ph > 1.24) continue;
        const u = (ph - 0.04) / 1.2;
        const x = lerp(1900, 520, u), y = 470 + Math.sin(i * 2.1 + 0.4) * 150 - u * 40;
        versionCard(ctx, x, y, 250, 175, 0.32 - u * 0.6, {
          big: 'v' + (6 - i), tagLeft: '版本', tagRight: '', sub: '', check: false,
          band: ['#2f4f7c', '#35588a', '#3c6298', '#2c4a74', '#35588a'][i],
          alpha: Math.sin(Math.PI * u) * 0.85, glow: 0
        });
      }
      // 倒带大表盘
      rewindDial(ctx, 470, 470, 226, t, 1, dialPulse + 0.25 * barP);
      // 主卡片：裂纹/红叉/故障往回缩
      const rw = inOut2(clamp((t - 27.6) / 1.06));
      const brokenLeft = 1 - rw;
      const gl = brokenLeft * 0.6;
      ctx.save();
      ctx.translate(1170 + (hash(Math.floor(t * 30), 3) - 0.5) * 18 * gl, 470 + (hash(Math.floor(t * 30), 9) - 0.5) * 8 * gl);
      ctx.rotate(lerp(0.105, 0.03, rw));
      versionCard(ctx, 0, 0, 480, 340, 0, {
        big: 'v1', tagLeft: '版本记录', tagRight: rw < 0.45 ? '明天' : '今天',
        sub: rw < 0.45 ? '明天 · 这一版' : '今天 · 这一版', band: rw < 0.45 ? '#3d6aa4' : '#ffb454',
        broken: brokenLeft, err: clamp(brokenLeft * 1.4), seed: 5, glow: 0.2 + 0.4 * rw + 0.15 * dialPulse
      });
      ctx.restore();
      // 倒带箭头扫过卡片
      const sweep = clamp((t - 27.6) / 1.1);
      ctx.save(); ctx.strokeStyle = `rgba(159,220,255,${0.55 * (1 - sweep * 0.5)})`; ctx.lineWidth = 12; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const ax = 780 + i * 90 + ((t * 220) % 90), ay = 320 + i * 70;
        ctx.beginPath(); ctx.moveTo(ax + 36, ay); ctx.lineTo(ax, ay + 26); ctx.lineTo(ax + 36, ay + 52); ctx.stroke();
      }
      ctx.restore();
      motes(ctx, t, 20, 71, '200,230,255', 0.85);
    },

    // ---------- 18 · line8@今天这一版 版本卡片落正 ----------
    version_stack(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('dawnBg', W, H, () => {}), 0, 0, W, H);
      stars(ctx, t, 30, 31, 0, W, 0, 420, 0.55);
      const barP = M.pulse('bar', { decay: 0.3 }), kick = M.pulse('kick', { decay: 0.12 });
      glow(ctx, 960, 460, 820, '255,196,110', 0.16 + 0.12 * barP);
      // 桌面
      ctx.fillStyle = '#17263f'; ctx.fillRect(0, 782, W, 298);
      ctx.fillStyle = '#2e4873'; ctx.fillRect(0, 782, W, 6);
      // 人物在左边看
      drawDev(ctx, 300, 850, 1.1, 'idle', t, { chair: false, hideLegs: true, rim: 'rgba(255,226,170,.45)', seed: 2 });
      ctx.fillStyle = '#17263f'; ctx.fillRect(0, 782, W, 298); ctx.fillStyle = '#2e4873'; ctx.fillRect(0, 782, W, 6);
      // 飞过的旧卡片
      for (let i = 0; i < 5; i++) {
        const ph = ((t - 29.12) * 1.35 + i * 0.21) % 1.28;
        if (ph < 0.03 || ph > 1.25) continue;
        const u = (ph - 0.03) / 1.22;
        const x = lerp(1860, -220, u), y = 460 + Math.sin(i * 1.9 + 0.8) * 150 - u * 50;
        versionCard(ctx, x, y, 270, 190, 0.3 - u * 0.62, {
          big: 'v' + (6 - i), tagLeft: '版本', tagRight: '', sub: '', check: false,
          band: ['#2f4f7c', '#35588a', '#3c6298', '#2c4a74', '#35588a'][i], alpha: Math.sin(Math.PI * u) * 0.9, glow: 0
        });
      }
      // 版本架
      paperRR(ctx, 580, 700, 760, 40, 12, '#1f355a', { shadow: 12, rim: 'rgba(255,209,102,.22)' });
      // 主卡 v1 落正
      const landP = easeOut3(clamp((t - 29.12) / 0.92));
      const landed = t - (29.12 + 0.92);
      let cx = lerp(1720, 960, landP), cy = 458;
      if (landed > 0) cy += -12 * Math.exp(-landed / 0.12) * Math.sin(landed * 25);
      const rot = lerp(0.30, -0.035, landP) + 0.006 * Math.sin(t * 2.1);
      // 蓄力金环
      const ringCx = 960, ringCy = 458, ringR = 306;
      const frac = clamp((t - 30.08) / (31.66 - 30.08));
      ctx.save();
      ctx.strokeStyle = 'rgba(255,209,102,.20)'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(ringCx, ringCy, ringR, 0, TAU); ctx.stroke();
      if (frac > 0.002) {
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 16; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(ringCx, ringCy, ringR, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke();
        glow(ctx, ringCx, ringCy, ringR + 120, '255,209,102', 0.20 * frac + 0.15 * barP);
      }
      // 绕环小星
      for (let i = 0; i < 3; i++) {
        const a = t * 1.8 + i * TAU / 3;
        sparkle(ctx, ringCx + Math.cos(a) * ringR, ringCy + Math.sin(a) * ringR, 13 + 4 * Math.sin(t * 4 + i), '#fff3d6', 0.85 * smooth(29.5, 30.2, t), t + i);
      }
      ctx.restore();
      versionCard(ctx, cx, cy, 570, 390, rot, {
        big: 'v1', tagLeft: '版本记录', tagRight: '今天', sub: '第一次提交 · 今天', band: '#ffb454',
        glow: 0.35 + 0.25 * barP + 0.25 * frac, seal: t > 30.04 ? clamp((t - 30.04) / 0.25) : 0
      });
      // 落定小纸屑
      if (landed > 0 && landed < 0.85) {
        const q = landed / 0.85; ctx.save();
        for (let i = 0; i < 14; i++) {
          const a = hash(i, 141) * TAU, d = 120 + 280 * easeOut3(q);
          ctx.save(); ctx.translate(960 + Math.cos(a) * d, 640 + Math.sin(a) * d * 0.35 + q * q * 110); ctx.rotate(q * 5 + i); ctx.globalAlpha = (1 - q) * 0.85;
          ctx.fillStyle = ['#ffd166', '#ffb454', '#f7efe0'][i % 3]; rr(ctx, -7, -4, 14, 8, 2); ctx.fill(); ctx.restore();
        }
        ctx.restore();
      }
      motes(ctx, t, 22, 73, '255,225,180', 0.9);
    },

    // ---------- 19 · line8@版 金色恢复 ----------
    restore_big(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('roomBg', W, H, () => {}), 0, 0, W, H);
      const q = clamp(lt / 0.55), qe = easeOut3(q);
      // 暖金底光 + 放射线
      ctx.save(); ctx.translate(960, 458);
      glow(ctx, 0, 0, 1100, '255,196,110', 0.42 + 0.18 * Math.sin(t * 9));
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * TAU + t * 0.4, w = 0.055 + 0.02 * Math.sin(i * 2.3 + t * 3);
        ctx.fillStyle = `rgba(255,209,102,${0.10 + 0.07 * Math.sin(t * 6 + i)})`;
        poly(ctx, [[Math.cos(a - w) * 260, Math.sin(a - w) * 260], [Math.cos(a - w * 0.4) * 1250, Math.sin(a - w * 0.4) * 1250], [Math.cos(a + w * 0.4) * 1250, Math.sin(a + w * 0.4) * 1250], [Math.cos(a + w) * 260, Math.sin(a + w) * 260]]); ctx.fill();
      }
      // 冲击金环
      if (lt < 0.6) {
        ctx.strokeStyle = `rgba(255,209,102,${0.8 * (1 - lt / 0.6)})`; ctx.lineWidth = 24 * (1 - lt / 0.7);
        ctx.beginPath(); ctx.arc(0, 0, 250 + 760 * qe, 0, TAU); ctx.stroke();
      }
      ctx.restore();
      // 碎纸屑（裂痕碎掉）
      ctx.save();
  for (let i = 0; i < 34; i++) {
        const a = hash(i, 151) * TAU, d = 140 + (420 + hash(i, 152) * 520) * easeOut3(clamp(lt / 0.6));
        const x = 960 + Math.cos(a) * d * 1.25, y = 458 + Math.sin(a) * d * 0.8 + q * q * 140;
        ctx.save(); ctx.translate(x, y); ctx.rotate(q * 7 + i); ctx.globalAlpha = clamp((1 - q * 0.85)) * 0.95;
        ctx.fillStyle = ['#ffd166', '#ffb454', '#f7efe0', '#ff6b4a', '#58d6ff'][i % 5];
        poly(ctx, [[-11, -6], [10, -7], [5, 9]]); ctx.fill(); ctx.restore();
      }
      ctx.restore();
      // 桌面
      ctx.fillStyle = '#17263f'; ctx.fillRect(0, 800, W, 280);
      ctx.fillStyle = '#304a76'; ctx.fillRect(0, 800, W, 6);
      // 人物举双手
      const jump = -26 * Math.abs(Math.sin(clamp(lt / 0.45) * Math.PI * 1.5));
      drawDev(ctx, 300, 852, 1.2, 'cheer', t, { chair: false, hideLegs: true, rim: 'rgba(255,226,170,.65)', jump, seed: 5 });
      ctx.fillStyle = '#17263f'; ctx.fillRect(0, 800, W, 280); ctx.fillStyle = '#304a76'; ctx.fillRect(0, 800, W, 6);
      // 中央卡片
      const sc = lerp(1.16, 1.0, easeOut3(clamp(lt / 0.32))) + 0.012 * Math.sin(t * 20) * (1 - clamp(lt / 0.5));
      ctx.save(); ctx.translate(960, 458); ctx.rotate(-0.045 + 0.01 * Math.sin(t * 14)); ctx.scale(sc, sc); ctx.translate(-960, -458);
      versionCard(ctx, 960, 458, 570, 390, 0, {
        big: 'v1', tagLeft: '版本记录', tagRight: '今天', sub: '第一次提交 · 今天', band: '#ffb454',
        glow: 0.9, seal: 1, badge: '#7ee787'
      });
      ctx.restore();
      // 白色十字星
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * TAU + 0.2, d = 330 + 180 * qe + 24 * Math.sin(t * 6 + i);
        sparkle(ctx, 960 + Math.cos(a) * d * 1.25, 458 + Math.sin(a) * d * 0.8, 22 * (1 - q * 0.4), i % 2 ? '#fff3d6' : '#ffd166', 0.9, t + i);
      }
      motes(ctx, t, 24, 79, '255,230,180', 1);
    },

    // ---------- 20 · bar19 片名《第一次提交》 ----------
    title_dawn(ctx, s, M) {
      const t = s.t, lt = s.lt;
      ctx.drawImage(M.cached('dawnBg', W, H, () => {}), 0, 0, W, H);
      const barP = M.pulse('bar', { decay: 0.36 }), kick = M.pulse('kick', { decay: 0.14 });
      stars(ctx, t, 26, 37, 0, W, 0, 380, 0.35 * (1 - clamp(lt / 2.8)));
      // 右侧窗：日出
      const rise = clamp(lt / 3.4);
      windowCut(ctx, 1436, 104, 388, 392, false, (c) => {
        const g2 = c.createLinearGradient(0, 104, 0, 496);
        g2.addColorStop(0, `rgb(${Math.round(lerp(38, 86, rise))},${Math.round(lerp(62, 116, rise))},${Math.round(lerp(108, 168, rise))})`);
        g2.addColorStop(0.58, `rgb(${Math.round(lerp(196, 255, rise))},${Math.round(lerp(134, 184, rise))},${Math.round(lerp(126, 130, rise))})`);
        g2.addColorStop(1, `rgb(255,${Math.round(lerp(190, 224, rise))},${Math.round(lerp(150, 176, rise))})`);
        c.fillStyle = g2; c.fillRect(1436, 104, 388, 392);
        glow(c, 1630, 456 - 90 * rise, 260, '255,209,102', 0.55 + 0.10 * barP);
        c.fillStyle = '#ffd166'; c.beginPath(); c.arc(1630, 456 - 90 * rise, 58, 0, TAU); c.fill();
        // 云
        cloudPuff(c, 1520 + Math.sin(t * 0.3) * 12, 354, 0.42, '#ffd9b0', 'rgba(255,255,255,.45)', false, 3);
        cloudPuff(c, 1730, 402, 0.34, '#ffc79f', 'rgba(255,255,255,.4)', false, 5);
        // 远处屋顶
        c.fillStyle = 'rgba(22,35,59,.70)'; c.fillRect(1436, 446, 388, 50);
        for (let i = 0; i < 6; i++) c.fillRect(1450 + i * 62, 410 - hash(i, 5) * 44, 44, 86);
      }, { frame: '#3d5886', mullion: '#2e456f' });
      // 飞鸟
      ctx.save(); ctx.strokeStyle = 'rgba(18,30,52,.8)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const bx = 1480 + i * 62 + ((lt * 34 + i * 20) % 120), by = 250 + i * 26 + Math.sin(t * 2 + i) * 8;
        ctx.beginPath(); ctx.moveTo(bx - 14, by); ctx.quadraticCurveTo(bx - 5, by - 9, bx, by); ctx.quadraticCurveTo(bx + 5, by - 9, bx + 14, by); ctx.stroke();
      }
      ctx.restore();
      // 桌面
      ctx.fillStyle = '#17263f'; ctx.fillRect(0, 870, W, 210);
      ctx.fillStyle = '#304a76'; ctx.fillRect(0, 870, W, 6);
      ctx.fillStyle = 'rgba(5,11,22,.22)'; ctx.fillRect(0, 876, W, 14);
      // 人物靠坐
      drawDev(ctx, 306, 888, 1.14, 'idle', t, { chair: false, hideLegs: true, rim: 'rgba(255,226,170,.5)', seed: 7 });
      ctx.fillStyle = '#17263f'; ctx.fillRect(0, 870, W, 210); ctx.fillStyle = '#304a76'; ctx.fillRect(0, 870, W, 6);
      // 显示器：发布好的页面
      const mx = 654, my = 446, mw = 566, mh = 366;
      const bright = 0.92 + 0.08 * barP + 0.04 * kick;
      const end = monitorShell(ctx, mx, my, mw, mh, { rim: 'rgba(255,209,102,.32)' });
      ctx.save(); ctx.translate(mx + 14, my + 14); const msc = (mw - 28) / 900; ctx.scale(msc, msc);
      browserPage(ctx, 0, 0, 900, (mh - 28) / msc, 'done', t, { url: 'first-submit.page', pop: false });
      ctx.restore();
      ctx.fillStyle = `rgba(255,236,200,${0.06 + 0.08 * barP})`; ctx.fillRect(mx, my, mw, mh);
      ctx.restore();
      glow(ctx, mx + mw / 2, my + mh / 2, 580, '255,196,110', 0.18 + 0.10 * barP + 0.05 * kick);
      // 咖啡杯（首尾呼应）
      const cupX = 1310, cupY = 770, cs = 1.0;
      glow(ctx, cupX, cupY, 190, '255,196,110', 0.16 + 0.06 * barP);
      coffeeCup(ctx, cupX, cupY, cs, true, { rim: 'rgba(255,226,170,.6)' });
      // 桌上小相框/便签？保持简洁
      // 片名
      const titleP = easeOut3(clamp(lt / 0.36));
      const tScale = lerp(1.26, 1, titleP) + 0.006 * Math.sin(t * 2.2);
      const ty = 232 + 5 * Math.sin(t * 1.6) - (1 - titleP) * 40;
      ctx.save(); ctx.translate(940, ty); ctx.scale(tScale, tScale); ctx.rotate(-0.012);
      ctx.font = F900(172); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.fillStyle = 'rgba(5,11,22,.45)'; ctx.fillText('第一次提交', 10, 14);
      ctx.strokeStyle = '#0a1220'; ctx.lineWidth = 20; ctx.strokeText('第一次提交', 0, 0);
      const tg = ctx.createLinearGradient(0, -92, 0, 92); tg.addColorStop(0, '#fff7e3'); tg.addColorStop(0.55, '#ffe08a'); tg.addColorStop(1, '#ffb454');
      ctx.fillStyle = tg; ctx.fillText('第一次提交', 0, 0);
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff8e8'; ctx.fillText('第一次提交', -3, -4); ctx.globalAlpha = 1;
      ctx.restore();
      // 下划线
      const ul = easeOut3(clamp((lt - 0.42) / 0.6));
      if (ul > 0) {
        const uw = 700 * ul, y0 = 344;
        ctx.fillStyle = '#ffd166'; rr(ctx, 940 - uw / 2, y0, uw, 9, 4.5); ctx.fill();
        glow(ctx, 940, y0, 300, '255,209,102', 0.18 * ul + 0.12 * barP);
      }
      // 副标题
      const subA = smooth(0.62, 1.05, lt);
      if (subA > 0) {
        ctx.save(); ctx.globalAlpha = subA;
        ctx.font = F500(44); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(5,11,22,.5)'; ctx.fillText('v1  ·  今天  ·  first-submit.page', 942, 404 + (1 - subA) * 12);
        ctx.fillStyle = '#ffe6b0'; ctx.fillText('v1  ·  今天  ·  first-submit.page', 940, 402 + (1 - subA) * 12);
        ctx.restore();
      }
      // 片名出现时的小纸屑
      if (lt < 0.7) {
        const q = clamp(lt / 0.7); ctx.save();
        for (let i = 0; i < 16; i++) {
          const a = hash(i, 161) * TAU, d = 120 + 300 * easeOut3(q);
          ctx.save(); ctx.translate(940 + Math.cos(a) * d * 1.3, ty + Math.sin(a) * d * 0.5 + q * q * 80); ctx.rotate(q * 6 + i); ctx.globalAlpha = (1 - q) * 0.85;
          ctx.fillStyle = ['#ffd166', '#ffb454', '#f7efe0'][i % 3]; rr(ctx, -7, -4, 14, 8, 2); ctx.fill(); ctx.restore();
        }
        ctx.restore();
      }
      // 片尾署名
      ctx.save(); ctx.globalAlpha = subA * 0.55; ctx.font = F500(26); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe6c4'; ctx.fillText('Music / Lyrics：用户提供    MV：mv-director', 1852, 1034); ctx.restore();
      // 暖光呼吸
      glow(ctx, 1630, 380, 620, '255,200,120', 0.14 + 0.08 * rise + 0.08 * barP);
      motes(ctx, t, 26, 83, '255,226,180', 0.9);
    }
  },

  camera(cam, M) {
    // 全片极轻的呼吸，保证再安静的镜头也有细微运动
    cam.zoom *= 1 + 0.0035 * (0.5 + 0.5 * Math.sin(M.t * 1.35));
  },

  film(ctx, M) {
    // 黑白老胶片：全局去色 + 银盐暖调 + 逐帧曝光闪烁 + 轻微片门抖动 + 粗颗粒 + 划痕/灰尘/暗角
    const t = M.t, SC = M.SC;
    const T = M.layer('filmTmp'), tc = T.getContext('2d');
    tc.setTransform(1, 0, 0, 1, 0, 0);
    tc.globalAlpha = 1; tc.globalCompositeOperation = 'source-over'; tc.filter = 'none';
    tc.drawImage(ctx.canvas, 0, 0);
    const PW = T.width, PH = T.height, fr = Math.floor(t * 24);
    // 曝光闪烁 + 片门抖动
    const flick = 1 + 0.05 * M.noise(t * 17, 3.1) + 0.03 * (M.hash(fr, 11) - 0.5);
    const dx = M.noise(t * 9.7, 1.7) * 2.0, dy = M.noise(t * 11.3, 5.3) * 1.5;
    const rot = M.noise(t * 6.1, 8.2) * 0.0016;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const z = 1.025;
    ctx.translate(PW / 2 + dx * SC, PH / 2 + dy * SC);
    ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-PW / 2, -PH / 2);
    ctx.filter = `grayscale(1) contrast(1.16) brightness(${(0.94 * flick).toFixed(3)}) sepia(0.06)`;
    ctx.drawImage(T, 0, 0);
    ctx.filter = 'none';
    // 银盐相纸的微暖色
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#e2c08d'; ctx.fillRect(-20, -20, PW + 40, PH + 40);
    ctx.restore();
    // 粗颗粒
    const grain = M.cached('filmGrain', 512, 512, (c) => {
      const d = c.createImageData(512, 512), r = M.rng(19);
      for (let i = 0; i < d.data.length; i += 4) { const v = 70 + r() * 185; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
      c.putImageData(d, 0, 0);
    });
    ctx.save();
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.17;
    const gx = Math.floor(M.hash(fr, 5) * 512), gy = Math.floor(M.hash(fr, 6) * 512);
    ctx.translate(-gx, -gy);
    ctx.fillStyle = ctx.createPattern(grain, 'repeat');
    ctx.fillRect(0, 0, W + 512, H + 512);
    ctx.restore();
    // 纵向划痕
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const seed = Math.floor(t * 1.7 + i * 37.3);
      if (M.hash(seed, 91) <= 0.28) continue;
      const x = (M.hash(seed, 17) * 0.94 + 0.03) * W + Math.sin(t * 2.1 + i * 2) * 4 + (M.hash(fr, 31 + i) - 0.5) * 3;
      const a = 0.08 + M.hash(fr, 41 + i) * 0.16;
      const y0 = M.hash(seed, 29) * H * 0.5, y1 = Math.min(H + 20, y0 + H * (0.45 + M.hash(seed, 33) * 0.6));
      ctx.strokeStyle = `rgba(245,238,220,${a.toFixed(3)})`;
      ctx.lineWidth = 1 + M.hash(seed, 23) * 1.5;
      ctx.beginPath(); ctx.moveTo(x, y0);
      ctx.bezierCurveTo(x + (M.hash(fr, 7) - .5) * 5, lerp(y0, y1, .33), x + (M.hash(fr, 8) - .5) * 5, lerp(y0, y1, .66), x, y1);
      ctx.stroke();
      ctx.strokeStyle = `rgba(12,10,8,${(a * 0.5).toFixed(3)})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(x + 2.5, y0); ctx.lineTo(x + 2.5, y1); ctx.stroke();
    }
    // 灰尘颗粒
    for (let i = 0; i < 18; i++) {
      const h1 = M.hash(fr * 131 + i, 7);
      if (h1 < 0.45) continue;
      const x = M.hash(fr * 131 + i, 13) * W, y = M.hash(fr * 131 + i, 19) * H;
      const r0 = 0.8 + M.hash(fr * 131 + i, 23) * 3.2;
      const a = 0.18 + M.hash(fr * 131 + i, 29) * 0.4;
      const dark = M.hash(fr * 131 + i, 31) > 0.35;
      ctx.fillStyle = dark ? `rgba(15,13,10,${a.toFixed(3)})` : `rgba(248,242,224,${Math.min(1, a * 0.9).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(x, y, r0, r0 * (0.5 + M.hash(fr * 131 + i, 37) * 0.8), M.hash(fr * 131 + i, 41) * TAU, 0, TAU); ctx.fill();
    }
    // 偶发毛絮
    const hf = Math.floor(t * 12);
    if (M.hash(hf, 71) > 0.86) {
      const x = M.hash(hf, 73) * W, y = M.hash(hf, 79) * H;
      ctx.strokeStyle = 'rgba(15,13,10,.34)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + (M.hash(hf, 83) - .5) * 140, y + (M.hash(hf, 89) - .5) * 90, x + (M.hash(hf, 97) - .5) * 160, y + (M.hash(hf, 101) - .5) * 120, x + (M.hash(hf, 103) - .5) * 100, y + (M.hash(hf, 107) - .5) * 80);
      ctx.stroke();
    }
    ctx.restore();
    // 老镜头重暗角与片门黑边
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.26, W / 2, H / 2, H * 1.02);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(0.66, 'rgba(0,0,0,.10)'); vg.addColorStop(1, 'rgba(0,0,0,.64)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 26; ctx.strokeRect(0, 0, W, H);
  },

  overlay(ctx, M) {
    const t = M.t, dur = M.dur || 36.024;
    // 片尾淡出
    if (t > dur - 0.62) { ctx.save(); ctx.globalAlpha = smooth(dur - 0.62, dur - 0.02, t) * 0.96; ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  }
});
