// ---------------------------------------------------------------------------
// Share card generator. Renders the Dev Wrapped share card on a <canvas> so
// it can be previewed and downloaded as a PNG.
//
// Formats: portrait 1080x1350 and square 1080x1080.
// Design: black/burgundy gradient background with pink, green and orange
// radial glows, pink-to-orange gradient "2026", name, total contributions,
// top repo, top language, persona, roast line, "Dev Wrapped 2026" footer.
// ---------------------------------------------------------------------------

import type { DevProfile, RoastIntensity } from './sample-data';
import { fmt } from './sample-data';

export type ShareFormat = 'portrait' | 'square';

export const SHARE_SIZES: Record<ShareFormat, { w: number; h: number; label: string }> = {
  portrait: { w: 1080, h: 1350, label: 'Portrait 1080 x 1350' },
  square: { w: 1080, h: 1080, label: 'Square 1080 x 1080' },
};

function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function drawShareCard(
  canvas: HTMLCanvasElement,
  profile: DevProfile,
  intensity: RoastIntensity,
  format: ShareFormat,
) {
  const { w: W, h: H } = SHARE_SIZES[format];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const s = W / 1080; // scale factor
  const cx = W / 2;
  const pad = 90 * s;

  // Background: black base.
  ctx.fillStyle = '#0B0B0F';
  ctx.fillRect(0, 0, W, H);

  // Radial glows: pink top right, burgundy bottom left, green bottom right.
  const glow = (
    x: number,
    y: number,
    r: number,
    color: string,
  ) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(11,11,15,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  glow(W * 0.92, H * 0.02, W * 0.75, 'rgba(246,51,154,0.42)');
  glow(W * 0.02, H * 0.98, W * 0.7, 'rgba(122,30,60,0.55)');
  glow(W * 0.95, H * 0.95, W * 0.5, 'rgba(61,220,151,0.22)');
  glow(W * 0.05, H * 0.35, W * 0.4, 'rgba(255,159,67,0.16)');

  // Top pill: SAMPLE DATA badge.
  ctx.font = `700 ${Math.round(26 * s)}px Arial, sans-serif`;
  const badgeText = profile.source ? 'DEV WRAPPED  ·  PUBLIC GITHUB DATA' : 'DEV WRAPPED  ·  SAMPLE DATA';
  const badgeW = ctx.measureText(badgeText).width + 56 * s;
  const badgeH = 58 * s;
  ctx.fillStyle = '#D9FF4A';
  rr(ctx, cx - badgeW / 2, H * 0.055, badgeW, badgeH, badgeH / 2);
  ctx.fill();
  ctx.fillStyle = '#0B0B0F';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, cx, H * 0.055 + badgeH / 2 + 1);

  // Title: "2026" in a pink-to-orange gradient.
  const titleGrad = ctx.createLinearGradient(W * 0.2, 0, W * 0.8, 0);
  titleGrad.addColorStop(0, '#F6339A');
  titleGrad.addColorStop(1, '#FF9F43');
  ctx.fillStyle = titleGrad;
  ctx.font = `900 ${Math.round(240 * s)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('2026', cx, H * 0.3);

  // Name.
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(72 * s)}px Arial, sans-serif`;
  ctx.fillText(profile.name, cx, H * 0.37, W - 2 * pad);

  // Divider.
  ctx.fillStyle = '#3DDC97';
  rr(ctx, cx - 60 * s, H * 0.4, 120 * s, 8 * s, 4 * s);
  ctx.fill();

  // Total contributions, the big number.
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `900 ${Math.round(150 * s)}px Arial, sans-serif`;
  ctx.fillText(fmt(profile.totalContrib), cx, H * 0.52);
  ctx.fillStyle = '#C9C9D4';
  ctx.font = `700 ${Math.round(30 * s)}px Arial, sans-serif`;
  ctx.fillText('TOTAL CONTRIBUTIONS', cx, H * 0.565);

  // Stat rows: top repo, top language, persona.
  const rows: [string, string][] = [
    ['TOP REPO', profile.topRepo],
    ['TOP LANGUAGE', profile.topLang],
    ['PERSONA', profile.persona],
  ];
  let ry = H * 0.63;
  rows.forEach(([label, value]) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8E8EA0';
    ctx.font = `700 ${Math.round(26 * s)}px Arial, sans-serif`;
    ctx.fillText(label, pad, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(34 * s)}px Arial, sans-serif`;
    const available = W - 2 * pad - (label === 'PERSONA' ? 180 : 290) * s;
    if (label === 'PERSONA' && ctx.measureText(value).width > available) {
      ctx.font = `800 ${Math.round(25 * s)}px Arial, sans-serif`;
      const lines = wrapText(ctx, value, available);
      if (lines.length === 2) {
        ctx.fillText(lines[0], W - pad, ry - 14 * s, available);
        ctx.fillText(lines[1], W - pad, ry + 13 * s, available);
      } else {
        ctx.fillText(value, W - pad, ry, available);
      }
    } else {
      ctx.fillText(value, W - pad, ry, available);
    }
    ry += 62 * s;
  });

  // Roast, wrapped, in pink italic.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F6339A';
  // Fit the complete generated roast between the persona row and the footer.
  const width = W - 2 * pad;
  const start = ry - 62 * s + 22 * s;
  const space = H * 0.92 - start;
  let size = 40 * s;
  let roastLines: string[];
  do {
    ctx.font = `italic 700 ${size}px Georgia, serif`;
    roastLines = wrapText(ctx, `“${profile.roasts[intensity]}”`, width);
    if (roastLines.length * size * 1.2 <= space || size <= 14) break;
    size -= 1;
  } while (true);
  const lineHeight = Math.min(size * 1.2, space / roastLines.length);
  roastLines.forEach((line, index) => {
    ctx.fillText(line, cx, start + (index + 0.85) * lineHeight, width);
  });

  // Footer.
  ctx.fillStyle = '#8E8EA0';
  ctx.font = `700 ${Math.round(26 * s)}px Arial, sans-serif`;
  ctx.fillText('DEV WRAPPED 2026', cx, H * 0.95);
}

export function shareCaption(profile: DevProfile, intensity: RoastIntensity): string {
  return (
    `My 2026 in code: ${fmt(profile.totalContrib)} contributions, ${fmt(profile.commits)} commits. ` +
    `${profile.persona}. ${profile.personaLine} ` +
    (profile.topRepo && profile.topLang ? `${profile.topRepo} was home base and ${profile.topLang} ruled the year. ` : '') +
    `${profile.roasts[intensity]} #DevWrapped2026`
  );
}
