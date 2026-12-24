// landmarkLore.js — the seven landmarks that pull a traveller forward.
// Each is drawn big, named on the map, and discovered by walking close.

export const LANDMARKS = [
  { id: 'lighthouse', name: 'Bell Lighthouse', x: 300, y: 2320, kind: 'lighthouse',
    lore: 'Its bell rings the fishing fleet home through fog.' },
  { id: 'copper-dome', name: 'The Copper Dome', x: 1180, y: 1400, kind: 'dome',
    lore: 'Hammered from one sheet of copper in a single winter.' },
  { id: 'windmill', name: 'Pinewatch Windmill', x: 1240, y: 400, kind: 'windmill',
    lore: 'Four sails, and a miller who talks to the wind.' },
  { id: 'glass-spire', name: 'The Glass Spire', x: 2380, y: 1720, kind: 'spire',
    lore: 'Every lantern in the vale was blown in its shadow.' },
  { id: 'sky-shrine', name: 'Sky Shrine', x: 2120, y: 560, kind: 'shrine',
    lore: 'Three stone lanterns guard the stair to the clouds.' },
  { id: 'stone-arch', name: 'The Stone Arch', x: 1785, y: 700, kind: 'arch',
    lore: 'Older than the road. Nobody remembers the builders.' },
  { id: 'salt-tower', name: 'Salt Watchtower', x: 3120, y: 2050, kind: 'tower',
    lore: 'From its top you can count every white pan in the fields.' },
];

export function landmarkNear(x, y, radius = 190) {
  return LANDMARKS.find(l => Math.hypot(x - l.x, y - l.y) < radius) || null;
}

// Big readable silhouettes: these must read at a glance, shrunk on a sheet.
export function drawLandmark(ctx, lm, time, night) {
  const { x, y } = lm;
  ctx.save();
  ctx.translate(x, y);
  // Ground shadow first, so every landmark sits in the world.
  ctx.fillStyle = 'rgba(40,30,18,0.28)';
  ctx.beginPath(); ctx.ellipse(26, 14, 86, 26, 0, 0, Math.PI * 2); ctx.fill();

  if (lm.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#c2543a' : '#f0e2c4';
      const w = 58 - i * 6;
      ctx.fillRect(-w / 2, -i * 52 - 52, w, 52);
    }
    ctx.fillStyle = '#2b2118'; ctx.fillRect(-26, -292, 52, 34);
    const glow = night > 0.25 ? 0.85 : 0.35;
    ctx.fillStyle = `rgba(255,214,120,${glow})`;
    ctx.beginPath(); ctx.arc(0, -275, 15, 0, Math.PI * 2); ctx.fill();
    if (night > 0.25) {
      const a = time * 0.35;
      ctx.fillStyle = 'rgba(255,224,150,0.16)';
      ctx.beginPath(); ctx.moveTo(0, -275);
      ctx.lineTo(Math.cos(a) * 520, -275 + Math.sin(a) * 150 - 60);
      ctx.lineTo(Math.cos(a) * 520, -275 + Math.sin(a) * 150 + 60);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#7d3a28';
    ctx.beginPath(); ctx.moveTo(-34, -292); ctx.lineTo(0, -330); ctx.lineTo(34, -292); ctx.closePath(); ctx.fill();
  }

  if (lm.kind === 'dome') {
    ctx.fillStyle = '#e8d9b8'; ctx.fillRect(-105, -70, 210, 84);
    ctx.fillStyle = '#d8bd92'; ctx.fillRect(-105, -70, 210, 14);
    for (let i = -3; i <= 3; i++) { ctx.fillStyle = '#8c6a44'; ctx.fillRect(i * 28 - 7, -44, 14, 58); }
    const grad = ctx.createLinearGradient(-95, -210, 95, -70);
    grad.addColorStop(0, '#e08a3c'); grad.addColorStop(0.55, '#b0622a'); grad.addColorStop(1, '#7d441c');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, -70, 98, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,20,0.5)'; ctx.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.arc(0, -70, 98, Math.PI + (i + 2.5) * Math.PI / 5, Math.PI + (i + 2.5) * Math.PI / 5 + 0.01);
      ctx.moveTo(i * 36, -70); ctx.quadraticCurveTo(i * 30, -150, 0, -168); ctx.stroke();
    }
    ctx.fillStyle = '#f3c96b';
    ctx.beginPath(); ctx.arc(0, -182, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-3, -182, 6, 18);
  }

  if (lm.kind === 'windmill') {
    ctx.fillStyle = '#e8d9b8';
    ctx.beginPath(); ctx.moveTo(-44, 10); ctx.lineTo(-30, -170); ctx.lineTo(30, -170); ctx.lineTo(44, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b543a';
    ctx.beginPath(); ctx.moveTo(-38, -168); ctx.lineTo(0, -212); ctx.lineTo(38, -168); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, -168); ctx.rotate(time * 0.22);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = '#f3e5c3'; ctx.fillRect(6, -11, 118, 22);
      ctx.strokeStyle = '#8c6a44'; ctx.lineWidth = 3; ctx.strokeRect(6, -11, 118, 22);
      ctx.beginPath(); ctx.moveTo(36, -11); ctx.lineTo(36, 11); ctx.moveTo(72, -11); ctx.lineTo(72, 11); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#2b2118'; ctx.beginPath(); ctx.arc(0, -168, 10, 0, Math.PI * 2); ctx.fill();
  }

  if (lm.kind === 'spire') {
    const grad = ctx.createLinearGradient(-40, 0, 50, -300);
    grad.addColorStop(0, '#3d7a8c'); grad.addColorStop(0.6, '#7fc4c9'); grad.addColorStop(1, '#cdeef0');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-46, 12); ctx.lineTo(-14, -308); ctx.lineTo(16, -308); ctx.lineTo(48, 12); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(240,255,255,0.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-8, -20); ctx.lineTo(2, -290); ctx.stroke();
    ctx.fillStyle = '#4d7d8c'; ctx.fillRect(-66, -26, 132, 40);
    ctx.fillStyle = 'rgba(255,220,140,0.9)';
    for (let i = -2; i <= 2; i++) ctx.fillRect(i * 24 - 6, -16, 12, 18);
  }

  if (lm.kind === 'shrine') {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#b8a888', '#c9b992', '#d8cfae', '#e8dcc0'][i];
      ctx.fillRect(-120 + i * 16, -i * 26, 240 - i * 32, 26);
    }
    ctx.fillStyle = '#6a5a8c'; ctx.fillRect(-58, -196, 116, 92);
    ctx.fillStyle = '#4a3d66';
    ctx.beginPath(); ctx.moveTo(-78, -196); ctx.lineTo(0, -258); ctx.lineTo(78, -196); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3c96b'; ctx.beginPath(); ctx.arc(0, -150, 17, 0, Math.PI * 2); ctx.fill();
    for (const sx of [-92, 92]) {
      ctx.fillStyle = '#8a7a5c'; ctx.fillRect(sx - 8, -120, 16, 120);
      ctx.fillStyle = night > 0.2 ? '#ffd678' : '#c9b992';
      ctx.fillRect(sx - 14, -146, 28, 28);
    }
  }

  if (lm.kind === 'arch') {
    ctx.fillStyle = '#9a8a72';
    ctx.fillRect(-118, -190, 44, 200); ctx.fillRect(74, -190, 44, 200);
    ctx.beginPath(); ctx.arc(0, -190, 118, Math.PI, 0); ctx.lineTo(118, -150);
    ctx.arc(0, -150, 74, 0, Math.PI, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(70,58,40,0.55)'; ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-118, -150 + i * 38); ctx.lineTo(-74, -150 + i * 38); ctx.stroke(); }
    ctx.fillStyle = '#7d9b4e';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-100 + i * 25, -268 + Math.abs(i - 4) * 9, 13, 0, Math.PI * 2); ctx.fill(); }
  }

  if (lm.kind === 'tower') {
    ctx.fillStyle = '#d8cfae'; ctx.fillRect(-40, -210, 80, 222);
    ctx.fillStyle = '#b8a888';
    for (let i = 0; i < 6; i++) ctx.fillRect(-40, -190 + i * 34, 80, 5);
    ctx.fillStyle = '#8c6a44'; ctx.fillRect(-56, -238, 112, 30);
    ctx.fillStyle = '#6b4a2a';
    ctx.beginPath(); ctx.moveTo(-62, -238); ctx.lineTo(0, -292); ctx.lineTo(62, -238); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd678'; ctx.fillRect(-11, -196, 22, 30);
  }
  ctx.restore();
}
