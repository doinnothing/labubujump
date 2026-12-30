/**
 * Cached procedural offscreen Canvas2D textures (seamless tileable patterns)
 * giving terrain, masonry, wood, and castle walls hand-crafted surface grain
 * with zero runtime image loading or external dependencies.
 */

export interface TextureAtlas {
  dirtMeadow: CanvasPattern | null;
  dirtForest: CanvasPattern | null;
  dirtMines: CanvasPattern | null;
  brickTerracotta: CanvasPattern | null;
  stoneMeadow: CanvasPattern | null;
  stoneCastle: CanvasPattern | null;
  stoneForest: CanvasPattern | null;
  stoneMines: CanvasPattern | null;
  woodPlank: CanvasPattern | null;
  castleWallBg: CanvasPattern | null;
  mossSurface: CanvasPattern | null;
}

const atlasCache = new WeakMap<CanvasRenderingContext2D, TextureAtlas>();

// Fast deterministic pseudo-random generator (Mulberry32) so textures look organic yet stable
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeTile(w: number, h: number, draw: (tctx: CanvasRenderingContext2D) => void): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const tctx = c.getContext('2d');
  if (!tctx) return null;
  draw(tctx);
  return c;
}

function drawTileableEllipse(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number
): void {
  for (const ox of [-w, 0, w]) {
    for (const oy of [-h, 0, h]) {
      if (x + ox + rx < 0 || x + ox - rx > w || y + oy + ry < 0 || y + oy - ry > h) continue;
      ctx.beginPath();
      ctx.ellipse(x + ox, y + oy, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function buildDirtTile(opts: {
  base: string;
  bandA: string;
  bandB: string;
  pebbleDark: string;
  pebbleLight: string;
  speckA: string;
  speckB: string;
  seed: number;
  withMycelium?: boolean;
  withOreFlecks?: boolean;
}): HTMLCanvasElement | null {
  const S = 128;
  return makeTile(S, S, (ctx) => {
    const r = rng(opts.seed);
    ctx.fillStyle = opts.base;
    ctx.fillRect(0, 0, S, S);

    // Soft geological strata bands
    for (let y = 0; y < S; y += 22) {
      ctx.fillStyle = Math.floor(y / 22) % 2 === 0 ? opts.bandA : opts.bandB;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= S; x += 16) {
        ctx.lineTo(x, y + Math.sin((x / S) * Math.PI * 2 + y * 0.1) * 3);
      }
      ctx.lineTo(S, y + 12);
      ctx.lineTo(0, y + 12);
      ctx.closePath();
      ctx.fill();
    }

    // Fine organic grain speckles
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = r() > 0.5 ? opts.speckA : opts.speckB;
      const sx = r() * S;
      const sy = r() * S;
      const sz = 1 + r() * 2.2;
      ctx.fillRect(sx, sy, sz, sz * (0.7 + r() * 0.6));
    }

    // Rounded embedded pebbles with top highlights
    for (let i = 0; i < 18; i++) {
      const px = r() * S;
      const py = r() * S;
      const rx = 4 + r() * 6.5;
      const ry = 2.8 + r() * 4;
      const rot = (r() - 0.5) * 0.6;
      ctx.fillStyle = opts.pebbleDark;
      drawTileableEllipse(ctx, S, S, px, py + 1.2, rx, ry, rot);
      ctx.fillStyle = opts.pebbleLight;
      drawTileableEllipse(ctx, S, S, px - 0.6, py - 0.6, rx * 0.62, ry * 0.52, rot);
    }

    // Subtle bioluminescent mycelium veins in Mystic Forest soil
    if (opts.withMycelium) {
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.16)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const sx = r() * S;
        const sy = r() * S;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + 18, sy + (r() - 0.5) * 28, sx + 32, sy + (r() - 0.5) * 24, sx + 48, sy + (r() - 0.5) * 20);
        ctx.stroke();
      }
    }

    // Glittering diamond, amethyst & gold flecks embedded in deep mine rock
    if (opts.withOreFlecks) {
      const oreColors = [
        'rgba(103, 232, 249, 0.72)',
        'rgba(192, 132, 252, 0.65)',
        'rgba(250, 204, 21, 0.52)',
      ];
      for (let i = 0; i < 11; i++) {
        const ox = r() * S;
        const oy = r() * S;
        const sz = 2.6 + r() * 3.8;
        ctx.fillStyle = oreColors[i % oreColors.length];
        ctx.beginPath();
        ctx.moveTo(ox, oy - sz);
        ctx.lineTo(ox + sz * 0.78, oy);
        ctx.lineTo(ox, oy + sz);
        ctx.lineTo(ox - sz * 0.78, oy);
        ctx.closePath();
        ctx.fill();
      }
    }
  });
}

function buildBrickTile(): HTMLCanvasElement | null {
  const W = 96;
  const H = 48;
  return makeTile(W, H, (ctx) => {
    const r = rng(404);
    // Warm recessed mortar
    ctx.fillStyle = '#5e2e1b';
    ctx.fillRect(0, 0, W, H);

    const rows = 2;
    const cols = 2;
    const bh = H / rows;
    const bw = W / cols;
    const shades = ['#cf6f44', '#c2623a', '#d77a4d', '#b85a34'];

    for (let row = 0; row < rows; row++) {
      const offset = row % 2 === 1 ? bw / 2 : 0;
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + offset;
        const y = row * bh;
        ctx.fillStyle = shades[Math.floor(r() * shades.length)];
        ctx.beginPath();
        ctx.roundRect(x + 2, y + 2, bw - 4, bh - 4, 3);
        ctx.fill();

        // Sunlit top bevel highlight
        ctx.fillStyle = 'rgba(255, 224, 186, 0.28)';
        ctx.fillRect(x + 4, y + 3, bw - 8, 3);
        // Bottom shadowed lip
        ctx.fillStyle = 'rgba(61, 24, 12, 0.28)';
        ctx.fillRect(x + 4, y + bh - 5, bw - 8, 3);

        // Clay pores & mineral flecks
        for (let k = 0; k < 10; k++) {
          ctx.fillStyle = r() > 0.5 ? 'rgba(60, 24, 12, 0.22)' : 'rgba(255, 220, 180, 0.16)';
          ctx.fillRect(x + 4 + r() * (bw - 10), y + 4 + r() * (bh - 10), 1.8, 1.8);
        }
      }
    }
  });
}

function buildStoneTile(opts: {
  mortar: string;
  shades: string[];
  highlight: string;
  shadow: string;
  speckDark: string;
  speckLight: string;
  mossColor?: string;
  seed: number;
  withCracks?: boolean;
}): HTMLCanvasElement | null {
  const W = 96;
  const H = 96;
  return makeTile(W, H, (ctx) => {
    const r = rng(opts.seed);
    ctx.fillStyle = opts.mortar;
    ctx.fillRect(0, 0, W, H);

    const rows = 4;
    const cols = 2;
    const bh = H / rows;
    const bw = W / cols;

    for (let row = 0; row < rows; row++) {
      const offset = row % 2 === 1 ? bw / 2 : 0;
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + offset;
        const y = row * bh;
        ctx.fillStyle = opts.shades[Math.floor(r() * opts.shades.length)];
        ctx.beginPath();
        ctx.roundRect(x + 1.5, y + 1.5, bw - 3, bh - 3, 2.5);
        ctx.fill();

        // Top & left chiseled bevel
        ctx.fillStyle = opts.highlight;
        ctx.fillRect(x + 3, y + 2.5, bw - 6, 2.5);
        ctx.fillRect(x + 2.5, y + 3, 2, bh - 6);

        // Bottom & right bevel shadow
        ctx.fillStyle = opts.shadow;
        ctx.fillRect(x + 3, y + bh - 4.5, bw - 6, 2.5);

        // Fine granite mineral grain
        for (let k = 0; k < 12; k++) {
          ctx.fillStyle = r() > 0.45 ? opts.speckDark : opts.speckLight;
          ctx.fillRect(x + 4 + r() * (bw - 9), y + 4 + r() * (bh - 9), 1.6, 1.5);
        }

        // Occasional hairline fracture
        if (opts.withCracks && r() > 0.72) {
          ctx.strokeStyle = opts.mortar;
          ctx.lineWidth = 1;
          ctx.beginPath();
          const cx = x + 10 + r() * (bw - 20);
          ctx.moveTo(cx, y + 3);
          ctx.lineTo(cx + (r() - 0.5) * 8, y + bh * 0.5);
          ctx.lineTo(cx + (r() - 0.5) * 10, y + bh - 4);
          ctx.stroke();
        }

        // Subtle lichen / moss specks along horizontal joints
        if (opts.mossColor && r() > 0.58) {
          ctx.fillStyle = opts.mossColor;
          ctx.beginPath();
          ctx.ellipse(x + 10 + r() * (bw - 20), y + 2.5, 5 + r() * 6, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
}

function buildWoodTile(): HTMLCanvasElement | null {
  const W = 96;
  const H = 48;
  return makeTile(W, H, (ctx) => {
    const r = rng(909);
    ctx.fillStyle = '#a06a3f';
    ctx.fillRect(0, 0, W, H);

    // Wavy wood grain fibers
    for (let i = 0; i < 20; i++) {
      const y = (i / 20) * H;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(66, 36, 14, 0.2)' : 'rgba(244, 200, 140, 0.16)';
      ctx.lineWidth = 1.2 + r() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= W; x += 16) {
        ctx.lineTo(x, y + Math.sin((x / W) * Math.PI * 2 + i * 0.8) * 2.2);
      }
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = 'rgba(48, 24, 10, 0.42)';
    ctx.fillRect(0, H / 2 - 1, W, 2);

    // Small knot oval
    ctx.strokeStyle = 'rgba(58, 30, 12, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(28, 12, 6.5, 2.6, 0.08, 0, Math.PI * 2);
    ctx.stroke();
  });
}

function buildCastleWallBgTile(): HTMLCanvasElement | null {
  const W = 160;
  const H = 80;
  return makeTile(W, H, (ctx) => {
    const r = rng(666);
    ctx.fillStyle = 'rgba(18, 11, 28, 0)';
    ctx.fillRect(0, 0, W, H);

    const rows = 2;
    const cols = 2;
    const bh = H / rows;
    const bw = W / cols;
    for (let row = 0; row < rows; row++) {
      const ox = row % 2 === 1 ? bw / 2 : 0;
      for (let col = -1; col <= cols; col++) {
        const x = col * bw + ox;
        const y = row * bh;
        const a = 0.04 + r() * 0.06;
        ctx.fillStyle = `rgba(186, 168, 224, ${a})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        ctx.strokeStyle = 'rgba(10, 5, 16, 0.38)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, bw - 2, bh - 2);
        // Subtle vertical stone grain scratch
        for (let k = 0; k < 6; k++) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
          ctx.fillRect(x + 5 + r() * (bw - 12), y + 4 + r() * (bh - 10), 2, 1.5);
        }
      }
    }
  });
}

function buildMossTile(): HTMLCanvasElement | null {
  const S = 64;
  return makeTile(S, S, (ctx) => {
    const r = rng(777);
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = r() > 0.45 ? 'rgba(167, 243, 208, 0.22)' : 'rgba(6, 78, 59, 0.22)';
      drawTileableEllipse(ctx, S, S, r() * S, r() * S, 2 + r() * 3.5, 1.4 + r() * 2, r() * Math.PI);
    }
  });
}

export function getTextures(ctx: CanvasRenderingContext2D): TextureAtlas {
  const cached = atlasCache.get(ctx);
  if (cached) return cached;

  const mk = (c: HTMLCanvasElement | null) => (c ? ctx.createPattern(c, 'repeat') : null);

  const atlas: TextureAtlas = {
    dirtMeadow: mk(
      buildDirtTile({
        base: '#8c5a37',
        bandA: 'rgba(116, 72, 43, 0.45)',
        bandB: 'rgba(155, 102, 62, 0.28)',
        pebbleDark: 'rgba(84, 49, 28, 0.72)',
        pebbleLight: 'rgba(196, 146, 102, 0.42)',
        speckA: 'rgba(56, 32, 18, 0.24)',
        speckB: 'rgba(218, 174, 128, 0.16)',
        seed: 101,
      })
    ),
    dirtForest: mk(
      buildDirtTile({
        base: '#3b2b27',
        bandA: 'rgba(42, 30, 28, 0.5)',
        bandB: 'rgba(68, 52, 46, 0.3)',
        pebbleDark: 'rgba(20, 14, 14, 0.76)',
        pebbleLight: 'rgba(82, 118, 108, 0.32)',
        speckA: 'rgba(12, 10, 12, 0.32)',
        speckB: 'rgba(110, 231, 183, 0.08)',
        seed: 202,
        withMycelium: true,
      })
    ),
    dirtMines: mk(
      buildDirtTile({
        base: '#241838',
        bandA: 'rgba(30, 18, 48, 0.6)',
        bandB: 'rgba(54, 34, 79, 0.36)',
        pebbleDark: 'rgba(15, 9, 28, 0.82)',
        pebbleLight: 'rgba(124, 92, 168, 0.32)',
        speckA: 'rgba(10, 6, 18, 0.42)',
        speckB: 'rgba(192, 132, 252, 0.14)',
        seed: 808,
        withOreFlecks: true,
      })
    ),
    brickTerracotta: mk(buildBrickTile()),
    stoneMeadow: mk(
      buildStoneTile({
        mortar: '#475569',
        shades: ['#9aa6b4', '#8e9aa8', '#a6b1be', '#8793a1'],
        highlight: 'rgba(255, 255, 255, 0.28)',
        shadow: 'rgba(30, 41, 59, 0.26)',
        speckDark: 'rgba(51, 65, 85, 0.22)',
        speckLight: 'rgba(241, 245, 249, 0.24)',
        seed: 303,
        withCracks: true,
      })
    ),
    stoneCastle: mk(
      buildStoneTile({
        mortar: '#160f21',
        shades: ['#3c314c', '#332942', '#443857', '#2f253d'],
        highlight: 'rgba(196, 181, 253, 0.18)',
        shadow: 'rgba(12, 7, 18, 0.44)',
        speckDark: 'rgba(10, 6, 16, 0.34)',
        speckLight: 'rgba(216, 180, 254, 0.1)',
        seed: 505,
        withCracks: true,
      })
    ),
    stoneForest: mk(
      buildStoneTile({
        mortar: '#11221e',
        shades: ['#35544d', '#2e4a44', '#3f6159', '#2b453f'],
        highlight: 'rgba(167, 243, 208, 0.2)',
        shadow: 'rgba(10, 26, 22, 0.38)',
        speckDark: 'rgba(9, 24, 20, 0.3)',
        speckLight: 'rgba(103, 232, 249, 0.14)',
        mossColor: 'rgba(52, 211, 153, 0.45)',
        seed: 606,
        withCracks: true,
      })
    ),
    stoneMines: mk(
      buildStoneTile({
        mortar: '#110a1f',
        shades: ['#31214a', '#291b3f', '#3a2757', '#241738'],
        highlight: 'rgba(196, 181, 253, 0.24)',
        shadow: 'rgba(10, 5, 20, 0.5)',
        speckDark: 'rgba(9, 5, 18, 0.42)',
        speckLight: 'rgba(103, 232, 249, 0.24)',
        mossColor: 'rgba(192, 132, 252, 0.35)',
        seed: 919,
        withCracks: true,
      })
    ),
    woodPlank: mk(buildWoodTile()),
    castleWallBg: mk(buildCastleWallBgTile()),
    mossSurface: mk(buildMossTile()),
  };

  atlasCache.set(ctx, atlas);
  return atlas;
}
