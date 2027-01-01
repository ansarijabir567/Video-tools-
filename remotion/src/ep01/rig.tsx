import React from 'react';

// Jointed 2D puppets: two-bone arms and legs (IK), a turning head, eyelids, brows and mouth shapes.
// A character stands with its feet at 0,0 (up is negative). Every pose field is a number, so poses blend smoothly.
export const INK = '#1B0F2E';
type P2 = [number, number];
export type Pose = {
  x: number; y: number; s: number; rot: number; lean: number; crouch: number; sx: number;
  hl: P2; hr: P2; bl: number; br: number;           // hands, relative to the shoulders; elbow direction
  fl: P2; fr: P2;                                   // feet, relative to the root
  turn: number; tilt: number; nod: number; brow: number; ang: number; eye: number; look: P2; smile: number; mouth: number; puff: number; wind: number;
};
export const REST: Pose = {x: 0, y: 0, s: 1, rot: 0, lean: 0, crouch: 0, sx: 1, hl: [-34, 150], hr: [34, 150], bl: 1, br: 1, fl: [-34, 0], fr: [34, 0],
  turn: 0, tilt: 0, nod: 0, brow: 0, ang: 0, eye: 1, look: [0, 0], smile: 0.4, mouth: 0, puff: 0, wind: 0};

const ease = (q: number) => 1 + 2.1 * (q - 1) ** 3 + 1.1 * (q - 1) ** 2;                       // slight overshoot, like a hand-drawn settle
export const smooth = (q: number) => { const v = Math.min(1, Math.max(0, q)); return v * v * v * (v * (v * 6 - 15) + 10); };
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
const mix = (a: any, b: any, q: number): any => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * q) : a + (b - a) * q);
// keys: [time, fields to change, seconds to get there, 'soft' for no overshoot]. Fields carry over from key to key.
export type Key = [number, Partial<Pose>, number?, string?];
export const act = (t: number, keys: Key[]): Pose => {
  let cur: Pose = {...REST, ...keys[0][1]};
  for (const [at, ch, d = 0.32, soft] of keys.slice(1)) {
    if (t <= at) break;
    const q = Math.min(1, (t - at) / d), e = soft ? smooth(q) : ease(q); const next: any = {...cur};
    for (const k of Object.keys(ch) as (keyof Pose)[]) next[k] = mix(cur[k], ch[k], e);
    cur = next;
  }
  return cur;
};

const ol = (w = 7) => ({stroke: INK, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const});
// two-bone joint. k (-1..1) says how far and to which side the joint bends; values near 0 read as foreshortening, so the joint never pops
const ik = (a: P2, b: P2, l1: number, l2: number, k: number): [P2, P2] => {
  let dx = b[0] - a[0], dy = b[1] - a[1]; let d = Math.hypot(dx, dy) || 1; const m = (l1 + l2) * 0.998;
  if (d > m) { dx *= m / d; dy *= m / d; d = m; }
  const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)), u = Math.max(0.2, Math.min(0.8, q / d));
  return [[a[0] + dx * u - (dy / d) * h * k, a[1] + dy * u + (dx / d) * h * k], [a[0] + dx, a[1] + dy]];
};
// elbow hangs outward when the arm is down and drops below the arm when the hand is raised
const elbow = (s: number, h: P2) => { const th = Math.atan2(h[0] * s, h[1]) * 57.3; const v = th < -150 ? 180 : th; return s * (1 - 2 * smooth((v - 35) / 40)) * -1; };
type Skin = {base: string; hi: string; lo: string};
export const TAN: Skin = {base: '#D9935A', hi: '#F0B27A', lo: '#A9613A'};
const FAIR: Skin = {base: '#E0A06C', hi: '#F6BF90', lo: '#B06C45'};
const PURP: Skin = {base: '#8347E6', hi: '#B487FF', lo: '#4F20A8'};

const Bone: React.FC<{a: P2; m: P2; b: P2; w: number; w2?: number; c: string; hi: string}> = ({a, m, b, w, w2 = w, c, hi}) => {
  // tapered limb with a soft elbow, outlined, lit from the upper left
  const d = `M${a}L${m}L${b}`; const n = (w - w2) / 2;
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={INK} strokeWidth={w2 + 13} /><path d={`M${a}L${m}`} stroke={INK} strokeWidth={w + 13} />
    <path d={d} stroke={c} strokeWidth={w2} />{n > 0 ? <path d={`M${a}L${m}`} stroke={c} strokeWidth={w} /> : null}
    <path d={d} stroke={hi} strokeWidth={w2 * 0.26} opacity={0.55} transform={`translate(${-w2 * 0.2} ${-w2 * 0.1})`} /></g>;
};
const Hand: React.FC<{at: P2; from: P2; skin: Skin; kind: string; claw?: boolean; s?: number; flip?: number}> = ({at, from, skin, kind, claw, s = 1, flip = 1}) => {
  const r = Math.atan2(at[1] - from[1], at[0] - from[0]) * 180 / Math.PI - 90;
  const F = (a: number, l: number, x: number) => <g key={x} transform={`translate(${x} 20) rotate(${a})`}><path d={`M0 0V${l}`} {...ol(20)} fill="none" /><path d={`M0 0V${l}`} stroke={skin.base} strokeWidth={10} strokeLinecap="round" />{claw ? <path d={`M-6 ${l}L0 ${l + 17}L6 ${l}Z`} fill="#F6E7C8" {...ol(3)} /> : null}</g>;
  return <g transform={`translate(${at}) rotate(${r}) scale(${s * flip} ${s})`}>
    {kind === 'open' ? [F(24, 19, -13), F(5, 25, -4), F(-12, 24, 6), F(-30, 18, 14)] : kind === 'point' ? [F(0, 34, -6)] : null}
    <g transform={`rotate(${kind === 'fist' ? 40 : 62}) translate(4 8)`}><path d="M0 0V22" {...ol(22)} fill="none" /><path d="M0 0V22" stroke={skin.base} strokeWidth={12} strokeLinecap="round" /></g>
    <path d="M-17 -4Q-22 26 -10 32Q4 37 15 30Q23 14 16 -4Z" fill={skin.base} {...ol(6)} />
    {kind !== 'open' ? <path d="M-6 31V21M4 32V22" {...ol(4)} /> : null}<path d="M-10 4Q-13 16 -9 24" stroke={skin.hi} strokeWidth={5} fill="none" strokeLinecap="round" />
  </g>;
};

export type Kind = 'mastu' | 'dada' | 'mummy' | 'shaitan';
const FACE: Record<Kind, string> = {
  mastu: 'M-94 -18C-98 -88 -54 -110 0 -110C54 -110 98 -88 94 -18C97 40 62 92 0 94C-62 92 -97 40 -94 -18Z',
  dada: 'M-84 -30C-86 -98 -46 -114 0 -114C46 -114 86 -98 84 -30C86 40 54 104 0 106C-54 104 -86 40 -84 -30Z',
  mummy: 'M-82 -26C-84 -92 -48 -108 0 -108C48 -108 84 -92 82 -26C82 36 46 92 0 104C-46 92 -82 36 -82 -26Z',
  shaitan: 'M-84 -34C-88 -98 -46 -112 0 -112C46 -112 88 -98 84 -34C82 22 58 56 34 92Q14 122 0 128Q-14 122 -34 92C-58 56 -82 22 -84 -34Z'};

const Eye: React.FC<{s: number; p: Pose; evil?: boolean; skin: Skin; f: number; big?: number; id: string; glow?: number}> = ({s, p, evil, skin, f, big = 1, id, glow = 0}) => {
  const x = s * 38 + f * 22, w = (25 - s * f * 4) * big, o = p.eye, h = 30 * big * Math.min(1.22, Math.max(0.02, o));
  if (o < 0) return <path d={`M${x - w} 2Q${x} ${-30} ${x + w} 2`} fill="none" {...ol(9)} />;            // laughing shut
  if (o < 0.12) return <path d={`M${x - w} 2Q${x} 15 ${x + w} 2`} fill="none" {...ol(8)} />;
  const d = evil ? `M${x - w * 1.1} ${s < 0 ? -h * 0.95 : -h * 0.2}Q${x} ${-h * 1.05} ${x + w * 1.1} ${s < 0 ? -h * 0.2 : -h * 0.95}Q${x + w} ${h} ${x} ${h * 0.95}Q${x - w} ${h} ${x - w * 1.1} ${s < 0 ? -h * 0.95 : -h * 0.2}Z`
    : `M${x - w} 0C${x - w} ${-h * 1.25} ${x + w} ${-h * 1.25} ${x + w} 0C${x + w} ${h * 1.2} ${x - w} ${h * 1.2} ${x - w} 0Z`;
  const px = x + p.look[0] * 11 + f * 4, py = p.look[1] * 12; const wide = o > 1.1;
  return <g><clipPath id={`${id}e${s}`}><path d={d} /></clipPath>
    {evil && glow ? <circle cx={x} cy={0} r={95} fill="url(#eyeglow)" opacity={glow} /> : null}
    <path d={d} fill={evil ? '#FFE35A' : '#fff'} />
    <g clipPath={`url(#${id}e${s})`}><path d={d} fill="none" stroke={evil ? '#FF8A1E' : '#C9C3DD'} strokeWidth={13} opacity={0.6} transform="translate(0 -5)" />
      {evil ? <ellipse cx={px} cy={py} rx={wide ? 5 : 7.5} ry={wide ? 12 : 24} fill={INK} /> : <><circle cx={px} cy={py} r={wide ? 13 : 17} fill="#6A3518" /><circle cx={px} cy={py} r={wide ? 7 : 10} fill={INK} /><circle cx={px + 6} cy={py - 7} r={5} fill="#fff" /><circle cx={px - 5} cy={py + 6} r={2.6} fill="#fff" opacity={0.8} /></>}</g>
    <path d={d} fill="none" {...ol(5)} />{!evil ? <path d={`M${x - w} 0C${x - w} ${-h * 1.25} ${x + w} ${-h * 1.25} ${x + w} 0`} fill="none" {...ol(9)} /> : null}
    {o < 0.8 ? <path d={`M${x - w + 4} ${-h - 7}Q${x} ${-h - 15} ${x + w - 4} ${-h - 7}`} fill="none" stroke={skin.lo} strokeWidth={5} strokeLinecap="round" /> : null}</g>;
};

const FaceBits: React.FC<{kind: Kind; p: Pose; skin: Skin; evil?: boolean; id: string; glow?: number; noTeeth?: boolean; bump?: boolean; t: number; split?: boolean}> = ({kind, p, skin, evil, id, glow, noTeeth, bump, t, split}) => {
  const f = p.turn, big = kind === 'mastu' ? 1.12 : kind === 'mummy' ? 1 : 0.95; const R = split && !evil ? 'mastu' : kind;
  const blinkT = (t + kind.length * 0.73) % 3.3; const q = {...p, eye: p.eye > 0.3 && p.eye < 1.1 && blinkT < 0.13 ? 0.05 : p.eye};
  const o = Math.max(0, p.mouth), sm = p.smile, w = (kind === 'mastu' ? 40 : 34) * (1 - o * 0.18) + sm * 6 + (evil ? 14 : 0), mx = f * 26, my = kind === 'shaitan' ? 66 : kind === 'dada' ? 62 : 50;
  const cy = my - sm * 13, low = my + sm * 13 + o * 36, up = my + sm * 13 - o * 7;
  const lips = `M${mx - w} ${cy}Q${mx} ${up} ${mx + w} ${cy}Q${mx + w * 0.72} ${low + 7} ${mx} ${low + 7}Q${mx - w * 0.72} ${low + 7} ${mx - w} ${cy}Z`;
  const browC = kind === 'dada' ? '#F3EFE8' : INK, bw = kind === 'dada' ? 15 : kind === 'mastu' ? 11 : 12;
  return <g transform={`translate(0 ${p.nod * 14})`}>
    {[-1, 1].map((s) => <ellipse key={s} cx={s * (60 + p.puff * 10) + f * 14} cy={34} rx={20 + p.puff * 16} ry={13 + p.puff * 15} fill={evil ? '#E04BC8' : '#F0563B'} opacity={0.32 + p.puff * 0.35} />)}
    <g transform="translate(0 -8)">{[-1, 1].map((s) => <Eye key={s} s={s} p={q} evil={evil} skin={skin} f={f} big={big} id={id} glow={glow} />)}</g>
    {[-1, 1].map((s) => { const x = s * 38 + f * 22, y = -50 - p.brow * 15 - (big - 1) * 40, a = p.ang * 12; const d = `M${x - s * 27} ${y + a}Q${x} ${y - 13} ${x + s * 28} ${y - a * 0.8 + 3}`;
      return <g key={s} fill="none" strokeLinecap="round">{kind === 'dada' ? <path d={d} stroke={INK} strokeWidth={bw + 8} /> : null}<path d={d} stroke={evil ? '#2A0F55' : browC} strokeWidth={bw} /></g>; })}
    {kind === 'dada' ? null : <path d={kind === 'shaitan' || evil ? `M${f * 32 - 6} 8L${f * 38 + 10} 36L${f * 32 - 9} 38` : `M${f * 34 - 9} 27Q${f * 40} 37 ${f * 34 + 10} 26`} fill="none" stroke={skin.lo} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />}
    {o < 0.07 ? <path d={`M${mx - w} ${cy}Q${mx} ${my + sm * 20} ${mx + w} ${cy}`} fill="none" {...ol(8)} />
      : <g><clipPath id={`${id}m`}><path d={lips} /></clipPath><path d={lips} fill="#6B1027" />
        <g clipPath={`url(#${id}m)`}><ellipse cx={mx} cy={low + 13} rx={w * 0.7} ry={13 + o * 15} fill="#F2697C" />
          {noTeeth ? null : evil ? [-2, -1, 0, 1, 2].map((i) => <path key={i} d={`M${mx + i * 19 - 9} ${cy - 12}L${mx + i * 19} ${cy + 19 + (Math.abs(i) === 1 ? 10 : 0)}L${mx + i * 19 + 9} ${cy - 12}Z`} fill="#FFF7DF" />) : <path d={`M${mx - w} ${cy - 16}H${mx + w}V${cy + 6}Q${mx} ${up + 17} ${mx - w} ${cy + 6}Z`} fill="#fff" />}</g>
        <path d={lips} fill="none" {...ol(6)} /></g>}
    {bump ? <g transform="translate(46 -86) rotate(24)"><rect x={-24} y={-8} width={48} height={16} rx={7} fill="#F9D9B4" {...ol(4)} /><rect x={-8} y={-24} width={16} height={48} rx={7} fill="#F9D9B4" {...ol(4)} /></g> : null}
    {R === 'dada' ? <g><path d={`M${f * 30 - 20} 2Q${f * 30 - 30} 38 ${f * 34} 40Q${f * 30 + 30} 38 ${f * 30 + 18} 2`} fill={skin.base} /><path d={`M${f * 30 - 19} 18Q${f * 30 - 30} 38 ${f * 34} 40Q${f * 30 + 30} 38 ${f * 30 + 19} 18`} fill="none" {...ol(5)} />
      <path d={`M${mx} 44Q${mx - 22} 32 ${mx - 46} 50Q${mx - 66} 64 ${mx - 82} 48Q${mx - 76} 80 ${mx - 40} 74Q${mx - 14} 70 ${mx} 58Q${mx + 14} 70 ${mx + 40} 74Q${mx + 76} 80 ${mx + 82} 48Q${mx + 66} 64 ${mx + 46} 50Q${mx + 22} 32 ${mx} 44Z`} transform={`translate(0 ${-o * 5})`} fill="#FBF8F2" {...ol(6)} />
      {[-1, 1].map((s) => <g key={s}><circle cx={s * 38 + f * 22} cy={-8} r={34} fill="#CFE6FF" opacity={0.16} /><circle cx={s * 38 + f * 22} cy={-8} r={34} fill="none" stroke="#3A2A20" strokeWidth={7} /><path d={`M${s * 38 + f * 22 - 20} -22L${s * 38 + f * 22 - 8} -32`} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.8} /></g>)}<path d={`M${f * 22 - 6} -10H${f * 22 + 6}`} stroke="#3A2A20" strokeWidth={7} /></g> : null}
  </g>;
};

export const Head: React.FC<{kind: Kind; p: Pose; t: number; split?: number; glow?: number; noTeeth?: boolean; bump?: boolean; rim?: string; hornGrow?: number}> = ({kind, p, t, split = 0, glow, noTeeth, bump, rim}) => {
  const id = React.useId().replace(/:/g, ''); const f = p.turn; const skin = kind === 'shaitan' ? PURP : kind === 'mummy' ? FAIR : TAN;
  const face = FACE[kind]; const mid = f * 24;
  const grad = (k: string, s: Skin) => <radialGradient id={`${id}${k}`} cx="34%" cy="26%" r="86%"><stop offset="0" stopColor={s.hi} /><stop offset=".48" stopColor={s.base} /><stop offset="1" stopColor={s.lo} /></radialGradient>;
  const ear = (s: number, sk: Skin, evil: boolean) => evil ? <path key={s} transform={`translate(${s * 82 - f * 13} -2) scale(${s} 1)`} d="M-6 -24Q48 -62 84 -58Q66 0 -2 26Z" fill={sk.base} {...ol()} /> : <g key={s} transform={`translate(${s * 90 - f * 13} 4)`}><ellipse rx={17} ry={23} fill={sk.base} {...ol()} /><path d={`M${-s * 3} -9Q${s * 9} 0 ${-s * 2} 11`} fill="none" stroke={sk.lo} strokeWidth={5} strokeLinecap="round" /></g>;
  const horn = (s: number, k = 1) => <g key={`h${s}`} transform={`translate(${s * 50 + f * 9} -88) scale(${s * k} ${k})`}><path d="M-24 6Q-10 -66 34 -88Q58 -100 60 -122Q92 -66 50 -26Q32 -10 26 16Z" fill="#E7445A" {...ol()} /><path d="M-10 -20L22 -6M4 -48L38 -28M26 -72L56 -52" stroke="#9E1F3C" strokeWidth={6} strokeLinecap="round" /></g>;
  const hairKid = (c = '#2B1712', c2 = '#6B3C28') => <g transform={`translate(${f * 8} 0)`}><path d="M-99 2Q-110 -60 -84 -92Q-104 -100 -112 -88Q-104 -128 -66 -122Q-62 -148 -88 -152Q-30 -166 -2 -134Q40 -152 70 -124Q106 -100 99 2Q88 -20 84 -48Q58 -44 40 -72Q14 -46 -22 -52Q-14 -62 -10 -70Q-46 -48 -84 -46Q-90 -20 -99 2Z" fill={c} {...ol()} /><path d="M-58 -98Q-20 -126 30 -110M-70 -76Q-54 -88 -40 -92" stroke={c2} strokeWidth={8} fill="none" strokeLinecap="round" /></g>;
  const half = split > 0;
  const layer = (sk: Skin, k: string, evil: boolean) => <g>
    <path d={face} fill={`url(#${id}${k})`} />
    <FaceBits kind={kind} p={p} skin={sk} evil={evil} id={`${id}${k}`} glow={glow} noTeeth={noTeeth} bump={bump && evil} t={t} split={half} />
  </g>;
  return <g transform={`rotate(${p.tilt})`}>
    <defs>{grad('a', skin)}{half ? grad('b', PURP) : null}<clipPath id={`${id}f`}><path d={face} /></clipPath>
      <clipPath id={`${id}L`}><rect x={-300} y={-300} width={300 + mid} height={600} /></clipPath><clipPath id={`${id}R`}><rect x={mid} y={-300} width={400} height={600} /></clipPath></defs>
    {kind === 'mummy' ? <><circle cx={-f * 34} cy={-122} r={44} fill="#22121C" {...ol()} /><path d={`M${-f * 34 - 20} -150Q${-f * 34} -160 ${-f * 34 + 18} -146`} stroke="#6A4358" strokeWidth={6} fill="none" /><path d="M-92 60Q-112 -112 0 -122Q112 -112 92 60Z" fill="#22121C" {...ol()} /></> : null}
    {ear(-1, skin, kind === 'shaitan')}{half ? ear(1, PURP, true) : ear(1, skin, kind === 'shaitan')}
    {kind === 'shaitan' ? [horn(-1), horn(1)] : null}{half ? horn(1, 0.72 * Math.min(1, split)) : null}
    {half ? <><g clipPath={`url(#${id}L)`}>{layer(skin, 'a', false)}</g><g clipPath={`url(#${id}R)`}>{layer(PURP, 'b', true)}</g></> : layer(skin, 'a', kind === 'shaitan')}
    {rim ? <g clipPath={`url(#${id}f)`}><path d={face} fill="none" stroke={rim} strokeWidth={17} opacity={0.3} transform="translate(-2 2)" /></g> : null}
    <path d={face} fill="none" {...ol(8)} />
    {kind === 'mastu' ? (half ? <><g clipPath={`url(#${id}L)`}>{hairKid()}</g><g clipPath={`url(#${id}R)`}>{hairKid('#38146E', '#8D5BE0')}</g><path d={`M${mid} -62L${mid - 9} -34L${mid + 8} -8L${mid - 7} 20L${mid + 6} 44M${mid} 84L${mid - 3} 94`} stroke="#EAD4FF" strokeWidth={5} fill="none" strokeLinejoin="round" opacity={0.85} /></> : hairKid()) : null}
    {kind === 'dada' ? <g>{[-1, 1].map((s) => <path key={s} transform={`translate(${-f * 10} 0) scale(${s} 1)`} d="M78 10Q112 2 108 -30Q122 -58 96 -74Q88 -96 66 -82Q80 -60 78 -34Z" fill="#F5F1EA" {...ol()} />)}<path d={`M${-34 + f * 14} -90Q${f * 14} -100 ${34 + f * 14} -90M${-26 + f * 14} -76Q${f * 14} -84 ${26 + f * 14} -76`} stroke={TAN.lo} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.7} /><path d="M-46 -96Q-20 -110 6 -108" stroke="#fff" strokeWidth={9} opacity={0.4} fill="none" strokeLinecap="round" /></g> : null}
    {kind === 'mummy' ? <g><path d={`M-88 18Q-96 -106 0 -114Q96 -106 88 18Q78 -46 ${f * 20 + 2} -92Q-78 -46 -88 18Z`} fill="#2A1620" {...ol()} /><path d={`M${f * 20} -92V-112`} stroke="#E0263E" strokeWidth={8} /><path d="M-66 -62Q-46 -90 -18 -98M66 -62Q46 -90 22 -98" stroke="#6A4358" strokeWidth={6} fill="none" strokeLinecap="round" />
      <circle cx={f * 24} cy={-42 + p.nod * 14} r={9} fill="#E0263E" {...ol(3)} />{[-1, 1].map((s) => <g key={s} transform={`translate(${s * 88 - f * 13} 32) rotate(${Math.sin(t * 5) * 9})`}><path d="M-13 4H13L0 34Z" fill="#FFD24A" {...ol(5)} /><circle r={9} fill="#FFD24A" {...ol(4)} /></g>)}</g> : null}
    {kind === 'shaitan' ? <path d={`M${f * 20 - 15} 106Q${f * 20} 168 ${f * 20 + 24} 160Q${f * 20 + 10} 136 ${f * 20 + 16} 106Z`} fill="#2A0F55" {...ol(6)} /> : null}
  </g>;
};

const BUILD = {
  mastu: {hip: -178, sh: -318, sw: 50, hw: 26, au: 72, al: 68, lu: 84, ll: 83, w: 34, hs: 1.02, neck: 104},
  dada: {hip: -270, sh: -470, sw: 70, hw: 34, au: 104, al: 96, lu: 131, ll: 129, w: 42, hs: 0.92, neck: 110},
  mummy: {hip: -280, sh: -478, sw: 60, hw: 34, au: 100, al: 94, lu: 142, ll: 140, w: 36, hs: 0.94, neck: 112},
  shaitan: {hip: -330, sh: -560, sw: 82, hw: 32, au: 128, al: 124, lu: 162, ll: 160, w: 36, hs: 1, neck: 124}};

export type CharProps = {kind: Kind; p: Pose; t: number; handL?: string; handR?: string; split?: number; glow?: number; noTeeth?: boolean; bump?: boolean; legs?: boolean; rim?: string; holdL?: React.ReactNode; holdR?: React.ReactNode; dark?: boolean; seated?: boolean};
export const Char: React.FC<CharProps> = ({kind, p, t, handL = 'relaxed', handR = 'relaxed', split = 0, glow, noTeeth, bump, legs = true, rim, holdL, holdR, dark}) => {
  const id = React.useId().replace(/:/g, ''); const B = BUILD[kind]; const breathe = Math.sin(t * 2.4 + kind.length) * 3;
  const hipY = B.hip + p.crouch; const a = (p.lean * Math.PI) / 180;
  const rot = (x: number, y: number): P2 => [x * Math.cos(a) - y * Math.sin(a), hipY + x * Math.sin(a) + y * Math.cos(a)];
  const top = B.sh - B.hip; const sL = rot(-B.sw, top + 12 + breathe), sR = rot(B.sw, top + 12 + breathe), nk = rot(p.turn * 6, top - B.neck + breathe);
  const [eL, hL] = ik(sL, [sL[0] + p.hl[0], sL[1] + p.hl[1]], B.au, B.al, elbow(-1, p.hl) * p.bl), [eR, hR] = ik(sR, [sR[0] + p.hr[0], sR[1] + p.hr[1]], B.au, B.al, elbow(1, p.hr) * p.br);
  const half = split > 0; const S = kind === 'shaitan' ? PURP : kind === 'mummy' ? FAIR : TAN; const SR = half ? PURP : S;
  const sleeve = {mastu: ['#FF8A34', '#FFB36B'], dada: ['#F4EEDF', '#fff'], mummy: ['#B01450', '#E2447D'], shaitan: [PURP.base, PURP.hi]}[kind];
  const slR = half ? ['#4A2399', '#7E4BD8'] : sleeve; const trou = {mastu: ['#2F63D8', '#6C97F5'], dada: ['#E7DFCB', '#fff'], mummy: ['#C81E5B', '#F05A8D'], shaitan: ['#5A28BD', PURP.hi]}[kind]; const trR = half ? ['#34208C', '#6A4BD0'] : trou;
  const leg = (s: number) => { const h = rot(s * B.hw, 0); const foot = s < 0 ? p.fl : p.fr; const [k, an] = ik(h, [foot[0], foot[1] - 14], B.lu, B.ll, Math.abs(p.turn) > 0.35 ? -Math.sign(p.turn) : -s);
    const c = s > 0 ? trR : trou, sk = s > 0 ? SR : S; const dir = Math.abs(p.turn) > 0.35 ? Math.sign(p.turn) : s * 0.8;
    return <g key={s}><Bone a={h} m={k} b={an} w={B.w + 10} w2={B.w + (kind === 'shaitan' ? -8 : 2)} c={c[0]} hi={c[1]} />
      {kind === 'shaitan' ? <path transform={`translate(${an}) scale(${dir} 1)`} d="M-22 -12L-18 16H36L22 2 20 -12Z" fill="#2A0F55" {...ol()} /> : <path transform={`translate(${an}) scale(${dir} 1)`} d="M-19 -8Q-24 16 -14 17H40Q46 2 24 -4L16 -10Z" fill={kind === 'dada' ? '#8A4B25' : sk.base} {...ol()} />}</g>; };
  const arm = (s: number) => { const [A, m, b] = s < 0 ? [sL, eL, hL] : [sR, eR, hR]; const c = s > 0 ? slR : sleeve, sk = s > 0 ? SR : S; const long = kind === 'mastu' || kind === 'dada';
    const mid: P2 = [m[0] + (b[0] - m[0]) * 0.72, m[1] + (b[1] - m[1]) * 0.72], el: P2 = [A[0] + (m[0] - A[0]) * 0.62, A[1] + (m[1] - A[1]) * 0.62];
    return <g key={s}>{s < 0 ? holdL && <g transform={`translate(${b}) rotate(${Math.atan2(b[1] - m[1], b[0] - m[0]) * 57.3 - 90})`}>{holdL}</g> : holdR && <g transform={`translate(${b}) rotate(${Math.atan2(b[1] - m[1], b[0] - m[0]) * 57.3 - 90})`}>{holdR}</g>}
      <Bone a={A} m={m} b={b} w={B.w - 4} w2={B.w - 11} c={sk.base} hi={sk.hi} />
      {long ? <Bone a={A} m={m} b={mid} w={B.w + 5} w2={B.w + 3} c={c[0]} hi={c[1]} /> : kind === 'mummy' ? <Bone a={A} m={[(A[0] + el[0]) / 2, (A[1] + el[1]) / 2]} b={el} w={B.w + 6} c={c[0]} hi={c[1]} /> : null}
      {kind === 'mummy' ? [0.74, 0.82, 0.9].map((q, i) => <circle key={q} cx={m[0] + (b[0] - m[0]) * q} cy={m[1] + (b[1] - m[1]) * q} r={15} fill="none" stroke={i === 1 ? '#E0263E' : '#FFD24A'} strokeWidth={5} />) : null}
      {kind === 'shaitan' ? <path d={`M${m}L${b}`} strokeDasharray="0 150 26" /> : null}
      <Hand at={b} from={m} skin={sk} kind={s < 0 ? handL : handR} claw={kind === 'shaitan' || (half && s > 0)} s={(kind === 'mastu' ? 0.86 : 1.02)} flip={s} /></g>; };
  const T = `translate(0 ${hipY}) rotate(${p.lean})`; const w = p.wind + Math.sin(t * 3) * 0.12;
  const grd = (k: string, c1: string, c2: string, c3: string) => <linearGradient id={`${id}${k}`} x1="0" y1="0" x2="1" y2=".55"><stop offset="0" stopColor={c1} /><stop offset=".5" stopColor={c2} /><stop offset="1" stopColor={c3} /></linearGradient>;
  const kid = `M-60 ${top + 6}Q0 ${top - 12} 60 ${top + 6}Q66 -40 62 26Q0 40 -62 26Q-66 -40 -60 ${top + 6}Z`;
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot}) scale(${p.s * p.sx} ${p.s * (2 - p.sx)})`} style={dark ? {filter: 'brightness(0.02)'} : undefined}>
      <defs>{grd('o', '#FFB057', '#FF8427', '#C9500F')}{grd('v', '#7C4AD6', '#4A2399', '#27105C')}{grd('k', '#FFFDF6', '#EFE7D4', '#B9AE98')}{grd('w', '#A8683A', '#7A4522', '#4B2611')}{grd('m', '#F0437C', '#C81E5B', '#7E0D3D')}{grd('y', '#FFE07A', '#FFB92E', '#C97A0E')}{grd('c', '#C4234A', '#7D1236', '#3A0620')}{grd('d', '#A273FF', '#7A3FE0', '#451A9A')}
        <clipPath id={`${id}bl`}><rect x={-300} y={-900} width={300 + p.turn * 10} height={1200} /></clipPath><clipPath id={`${id}br`}><rect x={p.turn * 10} y={-900} width={300} height={1200} /></clipPath></defs>
      {kind === 'shaitan' ? <g transform={T}>
        <path d={`M20 10Q${120 + w * 40} 60 ${150 + w * 60} -40Q${170 + w * 60} -120 ${120 + Math.sin(t * 4) * 20} -150`} fill="none" stroke={INK} strokeWidth={26} strokeLinecap="round" /><path d={`M20 10Q${120 + w * 40} 60 ${150 + w * 60} -40Q${170 + w * 60} -120 ${120 + Math.sin(t * 4) * 20} -150`} fill="none" stroke={PURP.base} strokeWidth={14} strokeLinecap="round" />
        <path transform={`translate(${120 + Math.sin(t * 4) * 20} -150) rotate(-24)`} d="M-26 6L0 -48L26 6Q0 -8 -26 6Z" fill="#E7445A" {...ol()} />
        <path d={`M-92 ${top + 2}Q${-190 - w * 90} -40 ${-170 - w * 170} ${240 - Math.abs(w) * 90 + Math.sin(t * 5) * 9}L${-92 - w * 150} ${204 - Math.abs(w) * 80}L${-30 - w * 130} ${254 - Math.abs(w) * 90 + Math.sin(t * 5 + 1) * 10}L${40 - w * 110} ${208 - Math.abs(w) * 80}L${120 - w * 130} ${246 - Math.abs(w) * 90 + Math.sin(t * 5 + 2) * 9}Q${170 - w * 60} -40 92 ${top + 2}Z`} fill={`url(#${id}c)`} {...ol(8)} />
      </g> : null}
      {legs ? kind === 'mummy' ? <g>
        <path d={`M${p.fl[0] - 14} ${p.fl[1]}h46q4 -18 -14 -20h-26z`} fill={FAIR.base} {...ol()} /><path d={`M${p.fr[0] - 14} ${p.fr[1]}h46q4 -18 -14 -20h-26z`} fill={FAIR.base} {...ol()} />
        <path d={`M-52 ${hipY - 10}Q-92 ${hipY + 90} ${Math.min(p.fl[0], p.fr[0]) - 52} -16Q0 4 ${Math.max(p.fl[0], p.fr[0]) + 56} -16Q92 ${hipY + 90} 54 ${hipY - 10}Z`} fill={`url(#${id}m)`} {...ol(8)} />
        <path d={`M${Math.min(p.fl[0], p.fr[0]) - 50} -38Q0 -18 ${Math.max(p.fl[0], p.fr[0]) + 54} -38`} stroke="#FFC93D" strokeWidth={13} fill="none" /><path d={`M-14 ${hipY + 20}Q-30 -130 ${p.fl[0] * 0.5 - 14} -30M4 ${hipY + 20}Q4 -130 ${p.fr[0] * 0.3} -26M22 ${hipY + 20}Q44 -130 ${p.fr[0] * 0.8 + 14} -30`} stroke="#7E0D3D" strokeWidth={6} fill="none" opacity={0.7} strokeLinecap="round" /></g>
        : <>{leg(-1)}{leg(1)}</> : null}
      <g transform={T}>
        <path d={`M-19 ${top + 16}V${top - 34}H19V${top + 16}Z`} fill={S.lo} {...ol()} />{half ? <path d={`M0 ${top + 14}V${top - 34}H18V${top + 14}Z`} fill={PURP.lo} /> : null}
        {kind === 'mastu' ? <><path d={`M-52 -14H52L60 40H-60Z`} fill={trou[0]} {...ol()} />{half ? <path d="M2 -14H52L58 37H2Z" fill={trR[0]} /> : null}<path d={kid} fill={`url(#${id}o)`} />{half ? <g clipPath={`url(#${id}br)`}><path d={kid} fill={`url(#${id}v)`} /></g> : null}<path d={kid} fill="none" {...ol(8)} />
          <path d={`M-26 ${top - 1}Q0 ${top + 22} 26 ${top - 1}`} fill="none" stroke={half ? '#FFD24A' : '#FFE0B0'} strokeWidth={9} strokeLinecap="round" /><path transform={`translate(${p.turn * 10} -62) scale(.95)`} d="M0-34l10 22 24 3-18 17 5 24-21-12-21 12 5-24-18-17 24-3z" fill="#FFE14D" {...ol(5)} /><path d="M-46 8Q-30 -2 -20 6M44 4Q30 -6 18 4" stroke={INK} opacity={0.3} strokeWidth={5} fill="none" strokeLinecap="round" /></> : null}
        {kind === 'dada' ? <><path d={`M-78 ${top + 10}Q0 ${top - 16} 78 ${top + 10}Q84 -40 92 112Q0 134 -92 112Q-84 -40 -78 ${top + 10}Z`} fill={`url(#${id}k)`} {...ol(8)} /><path d={`M-78 ${top + 10}Q-50 ${top - 4} -30 ${top - 6}Q-10 -60 -22 30Q-54 38 -80 28Q-84 -60 -78 ${top + 10}ZM78 ${top + 10}Q50 ${top - 4} 30 ${top - 6}Q10 -60 22 30Q54 38 80 28Q84 -60 78 ${top + 10}Z`} fill={`url(#${id}w)`} {...ol()} />{[-110, -70, -30].map((y) => <circle key={y} cx={0} cy={y} r={5} fill={INK} />)}<path d="M-60 -52h24M36 -52h24" {...ol(6)} /></> : null}
        {kind === 'mummy' ? <><path d={`M-68 ${top + 8}Q0 ${top - 14} 68 ${top + 8}Q58 -80 58 6Q0 24 -58 6Q-58 -80 -68 ${top + 8}Z`} fill={`url(#${id}m)`} {...ol(8)} /><path d="M-50 -64Q0 -50 50 -64L54 -20Q0 -4 -54 -20Z" fill={FAIR.base} {...ol()} /><path d={`M70 ${top + 4}Q40 ${top - 8} 30 ${top}Q-10 -90 -62 -30L-62 26Q24 6 74 ${top + 60}Q${84 + w * 40} -10 ${70 + w * 80} 150L${112 + w * 80} 132Q${108 + w * 30} -60 70 ${top + 4}Z`} fill={`url(#${id}y)`} {...ol(7)} /><path d={`M${36} ${top + 10}Q-4 -72 -58 -16`} stroke="#E0263E" strokeWidth={7} fill="none" /><path d={`M-24 ${top + 6}Q0 ${top + 36} 24 ${top + 6}`} stroke="#FFD24A" strokeWidth={7} fill="none" /></> : null}
        {kind === 'shaitan' ? <><path d={`M-88 ${top + 8}Q0 ${top - 18} 88 ${top + 8}Q74 -90 50 14Q0 30 -50 14Q-74 -90 -88 ${top + 8}Z`} fill={`url(#${id}d)`} {...ol(8)} /><path d="M-40 -140Q0 -112 40 -140M0 -124V-30M-26 -84Q0 -74 26 -84M-22 -50Q0 -42 22 -50" stroke="#451A9A" strokeWidth={6} fill="none" strokeLinecap="round" /><path d="M-56 -6Q0 12 56 -6L62 60 34 40 18 86 0 48 -18 86 -34 40 -62 60Z" fill="#2A0F55" {...ol()} /><path d="M-56 -8Q0 10 56 -8L56 16Q0 34 -56 16Z" fill="#FFC93D" {...ol()} /><circle cy={14} r={17} fill="#E7445A" {...ol()} />
          <path d={`M-96 ${top + 22}Q-120 ${top - 60} -84 ${top - 86}Q-60 ${top - 20} 0 ${top + 34}Q60 ${top - 20} 84 ${top - 86}Q120 ${top - 60} 96 ${top + 22}Q40 ${top + 16} 0 ${top + 52}Q-40 ${top + 16} -96 ${top + 22}Z`} fill="#A3183F" {...ol()} /></> : null}
      </g>
      <g transform={`translate(${nk}) rotate(${p.lean * 0.4}) scale(${B.hs})`}><Head kind={kind} p={p} t={t} split={split} glow={glow} noTeeth={noTeeth} bump={bump} rim={rim} /></g>
      {arm(-1)}{arm(1)}
    </g>
  );
};
// feet and bob for a walk cycle; dir 1 = right
export const walk = (ph: number, stride: number, lift: number, dir = 1): Partial<Pose> => {
  const f = (a: number): P2 => [Math.cos(a) * stride * dir, -Math.max(0, Math.sin(a)) * lift];
  return {fl: f(-ph), fr: f(-ph + Math.PI)};
};
