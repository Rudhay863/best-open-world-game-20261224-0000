// characterRig.js — people of the vale: the traveller with the brass
// lantern, and the neighbours who wander their districts. Drawn as small
// cloaked figures with a walk bob, swinging arms and a lantern glow,
// readable from the pulled-back camera the open world needs.

export function drawPerson(ctx, person, time, night) {
  const { x, y } = person;
  const speed = person.speedNow || 0;
  const bob = speed > 4 ? Math.abs(Math.sin(time * 9 + (person.phase || 0))) * 4 : Math.sin(time * 2 + (person.phase || 0)) * 1.2;
  const swing = speed > 4 ? Math.sin(time * 9 + (person.phase || 0)) * 7 : 0;
  ctx.save();
  ctx.translate(x, y);
  // Shadow and soft lantern pool at dusk.
  ctx.fillStyle = 'rgba(40,30,18,0.30)';
  ctx.beginPath(); ctx.ellipse(4, 16, 20, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (person.hasLantern && night > 0.12) {
    const glow = ctx.createRadialGradient(14, -6, 4, 14, -6, 92);
    glow.addColorStop(0, `rgba(255,206,110,${0.42 * night})`);
    glow.addColorStop(1, 'rgba(255,206,110,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(14, -6, 92, 0, Math.PI * 2); ctx.fill();
  }
  const face = person.facing ?? 1;
  ctx.scale(face, 1);
  ctx.translate(0, -bob);
  // Boots stepping under the cloak hem.
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(-11 + swing, 8, 9, 12);
  ctx.fillRect(3 - swing, 8, 9, 12);
  // Cloak body, wider at the hem, with a lighter inner fold.
  ctx.fillStyle = person.cloak;
  ctx.beginPath();
  ctx.moveTo(-7, -34); ctx.quadraticCurveTo(-20, -6, -17, 14);
  ctx.lineTo(17, 14); ctx.quadraticCurveTo(20, -6, 7, -34);
  ctx.quadraticCurveTo(0, -40, -7, -34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.moveTo(0, -36); ctx.quadraticCurveTo(12, -8, 10, 13); ctx.lineTo(2, 13);
  ctx.quadraticCurveTo(4, -10, 0, -36); ctx.closePath(); ctx.fill();
  // Belt and satchel.
  ctx.fillStyle = '#5a4028'; ctx.fillRect(-13, -8, 26, 6);
  ctx.fillStyle = '#8c6a44'; ctx.fillRect(-19, -4, 11, 13);
  ctx.fillStyle = '#f3c96b'; ctx.fillRect(-3, -8, 6, 6);
  // Arms: one swings with the stride, the other may carry the lantern.
  ctx.strokeStyle = person.cloak; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-9, -28); ctx.lineTo(-16, -8 + swing * 0.8); ctx.stroke();
  if (person.hasLantern) {
    ctx.beginPath(); ctx.moveTo(9, -28); ctx.lineTo(19, -12); ctx.stroke();
    drawHandLantern(ctx, 21, -4, time, night);
  } else {
    ctx.beginPath(); ctx.moveTo(9, -28); ctx.lineTo(16, -8 - swing * 0.8); ctx.stroke();
  }
  // Head, hair or hood, and a scarf knot that flutters when running.
  ctx.fillStyle = person.skin || '#d9a06b';
  ctx.beginPath(); ctx.arc(0, -46, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = person.hair || '#3a2a1c';
  ctx.beginPath(); ctx.arc(-1, -51, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-13, -52, 5, 16);
  ctx.fillStyle = person.scarf || '#e08a3c';
  ctx.beginPath();
  ctx.moveTo(-8, -36); ctx.lineTo(8, -36); ctx.lineTo(4, -27); ctx.lineTo(-4, -27);
  ctx.closePath(); ctx.fill();
  const flutter = speed > 200 ? 10 : 3;
  ctx.beginPath();
  ctx.moveTo(-4, -30);
  ctx.quadraticCurveTo(-16 - flutter, -26 + Math.sin(time * 7) * 3, -22 - flutter, -16);
  ctx.lineTo(-10, -20); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function drawHandLantern(ctx, x, y, time, night) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 3.2) * 1.6);
  ctx.strokeStyle = '#5a4028'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -4); ctx.stroke();
  ctx.fillStyle = '#8c5a24'; ctx.fillRect(-7, -5, 14, 17);
  const lit = 0.55 + night * 0.45 + Math.sin(time * 11) * 0.06;
  ctx.fillStyle = `rgba(255,214,120,${lit})`;
  ctx.fillRect(-4.5, -2, 9, 11);
  ctx.fillStyle = '#5a4028'; ctx.fillRect(-8, 11, 16, 3);
  ctx.restore();
}

// A name plate so neighbours read as people, not props.
export function drawNamePlate(ctx, x, y, name, accent) {
  ctx.save();
  ctx.font = '600 15px "Avenir Next","Segoe UI",sans-serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(name).width + 20;
  ctx.fillStyle = 'rgba(43,33,24,0.78)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y, w, 24, 12);
  ctx.fill();
  ctx.fillStyle = accent || '#f3c96b';
  ctx.beginPath(); ctx.arc(x - w / 2 + 12, y + 12, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f7ecd2';
  ctx.fillText(name, x + 6, y + 17);
  ctx.restore();
}

// Shade mites: the small night hazards a lantern swing keeps away.
export function drawShadeMite(ctx, mite, time) {
  ctx.save();
  ctx.translate(mite.x, mite.y + Math.sin(time * 5 + mite.phase) * 5);
  ctx.fillStyle = 'rgba(24,20,38,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 16, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2742';
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + time * 1.6;
    ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.lineTo(Math.cos(a + 0.4) * 14, Math.sin(a + 0.4) * 14);
  }
  ctx.fill();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(-6, -3, 3.2, 0, Math.PI * 2); ctx.arc(6, -3, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
