// weatherClock.js — the vale's day: dawn, noon, dusk and lantern-lit
// night, with rain showers that drift over the districts. The clock
// drives sky tint, window light, shade mites and the HUD timepiece.

export function createClock(startHour = 9.2) {
  return { hour: startHour, day: 1, rain: 0, rainTarget: 0, showerTimer: 70 };
}

export function advanceClock(clock, dt) {
  clock.hour += dt / 75; // a full day in about thirty minutes of play
  if (clock.hour >= 24) { clock.hour -= 24; clock.day += 1; }
  clock.showerTimer -= dt;
  if (clock.showerTimer <= 0) {
    clock.rainTarget = clock.rainTarget > 0 ? 0 : 0.75;
    clock.showerTimer = clock.rainTarget > 0 ? 45 : 110;
  }
  clock.rain += (clock.rainTarget - clock.rain) * Math.min(1, dt * 0.25);
  return clock;
}

// 0 at noon, 1 in deep night; smooth through dawn and dusk.
export function nightAmount(hour) {
  const sun = Math.sin((hour - 6) / 12 * Math.PI); // 6h sunrise, 18h sunset
  return Math.max(0, Math.min(1, 0.62 - sun * 0.85));
}

export function duskAmount(hour) {
  const near = (centre) => Math.max(0, 1 - Math.abs(hour - centre) / 1.5);
  return Math.max(near(6.4), near(17.8));
}

export function clockLabel(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  const names = [
    [5, 'Dawn'], [8, 'Morning'], [12, 'Midday'], [15, 'Afternoon'],
    [18.2, 'Dusk'], [20.5, 'Night'], [24, 'Deep night'],
  ];
  const name = names.find(([until]) => hour < until)?.[1] || 'Night';
  return { time: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, name };
}

// Sky wash over the whole scene plus rain streaks and puddle sparkle.
export function paintSky(ctx, width, height, clock, time) {
  const night = nightAmount(clock.hour);
  const dusk = duskAmount(clock.hour);
  if (dusk > 0.03) {
    ctx.fillStyle = `rgba(224,120,60,${dusk * 0.20})`;
    ctx.fillRect(0, 0, width, height);
  }
  if (night > 0.03) {
    ctx.fillStyle = `rgba(24,32,54,${night * 0.46})`;
    ctx.fillRect(0, 0, width, height);
  }
  if (clock.rain > 0.04) {
    ctx.fillStyle = `rgba(70,90,110,${clock.rain * 0.16})`;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = `rgba(210,230,240,${clock.rain * 0.55})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 150 * clock.rain; i++) {
      const x = ((i * 173 + time * 420) % (width + 80)) - 40;
      const y = ((i * 269 + time * 780) % (height + 60)) - 30;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
  return { night, dusk };
}

// Stars only where the sky strip shows at the top of the frame at night.
export function paintStars(ctx, width, night, time) {
  if (night < 0.35) return;
  ctx.save();
  ctx.fillStyle = `rgba(255,244,200,${(night - 0.3) * 0.9})`;
  for (let i = 0; i < 70; i++) {
    const x = (i * 211) % width;
    const y = (i * 97) % 150;
    const twinkle = 0.6 + Math.sin(time * 2 + i) * 0.4;
    ctx.globalAlpha = twinkle;
    ctx.beginPath(); ctx.arc(x, y, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
