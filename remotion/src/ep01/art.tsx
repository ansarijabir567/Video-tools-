import React from 'react';

// Masti Nagar cast and props, drawn in the logo's style: flat colour, thick ink outline.
export const INK = '#150A2B';
export const FONT = 'Poppins';
const o = (w = 14) => ({stroke: INK, strokeWidth: w, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const});
type P = [number, number];

// Soft shade along the lower right of a shape: everything inside `d` but outside the same shape shifted up-left.
const Shade: React.FC<{d: string; o?: number}> = ({d, o: op = 0.17}) => {
  const id = React.useId().replace(/:/g, '');
  return <g><clipPath id={`s${id}`}><path d={d} /></clipPath><mask id={`k${id}`}><rect x={-900} y={-900} width={1800} height={3000} fill="#fff" /><path d={d} transform="translate(-34 -34)" fill="#000" /></mask>
    <g clipPath={`url(#s${id})`}><rect x={-900} y={-900} width={1800} height={3000} fill={INK} opacity={op} mask={`url(#k${id})`} /></g></g>;
};

export const Limb: React.FC<{from: P; to: P; bend?: number; color: string; hand?: string; w?: number}> = ({from, to, bend = 60, color, hand, w = 52}) => {
  const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2 + bend;
  const d = `M${from[0]} ${from[1]}Q${mx} ${my} ${to[0]} ${to[1]}`;
  return <g><path d={d} fill="none" stroke={INK} strokeWidth={w + 26} strokeLinecap="round" />
    <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" />
    {hand ? <circle cx={to[0]} cy={to[1]} r={w * 0.72} fill={hand} {...o(13)} /> : null}</g>;
};

export type HeroProps = {devil?: number; mouth?: number; smile?: number; eyes?: 'open' | 'shut' | 'wide' | 'half'; look?: P; t: number; glow?: number; bump?: boolean};
// Head centred on 0,0, radius 285. devil 0..1 wipes the purple half in from the right.
export const HeroHead: React.FC<HeroProps> = ({devil = 0, mouth = 0, smile = 1, eyes = 'open', look = [0, 0], t, glow = 0, bump}) => {
  const id = React.useId().replace(/:/g, '');
  const x0 = 300 - 300 * Math.min(1, devil * 1.3);            // left edge of the devil side
  const blink = t % 3.1 < 0.12;
  const shut = eyes === 'shut' || (blink && eyes === 'open');
  const r = eyes === 'wide' ? 92 : 78;
  const h = 26 + mouth * 135, my = 78, c = 38 * smile;
  const mouthD = `M-172 ${my}Q0 ${my + c * 1.6} 172 ${my}Q150 ${my + c + h * 1.25} 0 ${my + c + h * 1.25}Q-150 ${my + c + h * 1.25} -172 ${my}Z`;
  const cap = 'M-262 -118Q-250 -190 -190 -218Q-262 -250 -292 -222Q-262 -300 -170 -272Q-120 -262 -100 -246Q-112 -320 -160 -330Q-70 -350 -30 -282Q110 -312 214 -200Q250 -160 262 -118Q130 -190 0 -178Q-130 -190 -262 -118Z';
  return (
    <g>
      <defs>
        <radialGradient id={`y${id}`} cx="65%" cy="35%" r="80%"><stop offset="0" stopColor="#FFF08A" /><stop offset=".55" stopColor="#FFDA45" /><stop offset="1" stopColor="#FFC21E" /></radialGradient>
        <radialGradient id={`v${id}`} cx="45%" cy="35%" r="75%"><stop offset="0" stopColor="#A876FF" /><stop offset=".6" stopColor="#7E40EA" /><stop offset="1" stopColor="#6129CF" /></radialGradient>
        <clipPath id={`d${id}`}><rect x={x0} y={-600} width={900} height={1200} /></clipPath>
        <clipPath id={`h${id}`}><rect x={-600} y={-600} width={600 + x0} height={1200} /></clipPath>
        <clipPath id={`m${id}`}><path d={mouthD} /></clipPath>
      </defs>
      <circle cx={-290} cy={18} r={46} fill="#FFC21E" {...o(17)} />
      {devil < 0.9 ? <circle cx={290} cy={18} r={46} fill="#FFC21E" {...o(17)} /> : null}
      {devil > 0.25 ? <g transform={`translate(262 10) scale(${Math.min(1, (devil - 0.25) * 1.6)})`}>
        <path d="M0 -40Q95 -105 122 -58Q128 40 0 62Z" fill="#7E40EA" {...o(17)} /></g> : null}
      {devil > 0.4 ? <g transform={`translate(190 -205) scale(${Math.min(1, (devil - 0.4) * 1.9)})`}>
        <path d="M-44 -28Q-18 -140 52 -134Q28 -64 52 16Q0 -10 -44 -28Z" fill="#FF4D6D" {...o(16)} />
        {bump ? <g><path d="M-26 -78L44 -60M-34 -56L38 -38" stroke="#fff" strokeWidth={17} strokeLinecap="round" /></g> : null}</g> : null}
      <circle r={285} fill={`url(#y${id})`} />
      <g clipPath={`url(#d${id})`}><circle r={285} fill={`url(#v${id})`} /></g>
      <Shade d="M-285 0A285 285 0 1 1 285 0A285 285 0 1 1 -285 0Z" />
      <circle r={285} fill="none" {...o(18)} />
      <g clipPath={`url(#h${id})`}><path d={cap} fill="#3A1C14" {...o(14)} /></g>
      {devil > 0.75 ? <path d="M0 -178L-18 -125 18 -75 -14 -30 12 12" fill="none" {...o(10)} /> : null}
      <ellipse cx={-200} cy={72} rx={38} ry={24} fill="#FF7A59" opacity={0.65} />
      <ellipse cx={200} cy={72} rx={38} ry={24} fill={devil > 0.5 ? '#D94FD0' : '#FF7A59'} opacity={0.65} />
      {/* eyes */}
      {[-1, 1].map((s) => {
        const evil = s === 1 && devil > 0.6;
        if (shut) return <path key={s} d={`M${s * 115 - 62} -48Q${s * 115} ${eyes === 'shut' ? -98 : -20} ${s * 115 + 62} -48`} fill="none" {...o(17)} />;
        if (evil) return <g key={s}>
          {glow ? <circle cx={118} cy={-46} r={120} fill="#FFE14D" opacity={0.35 * glow} /> : null}
          <path d={eyes === 'wide' ? 'M34 -80Q118 -140 202 -80Q205 50 118 50Q32 50 34 -80Z' : 'M40 -88Q118 -128 196 -82Q196 32 122 34Q48 32 40 -88Z'} fill="#FFE14D" {...o(14)} />
          <ellipse cx={118 + look[0] * 24} cy={-42 + look[1] * 16} rx={eyes === 'wide' ? 11 : 17} ry={eyes === 'wide' ? 26 : 42} fill={INK} /></g>;
        return <g key={s}><circle cx={s * 115} cy={-48} r={r} fill="#fff" {...o(14)} />
          <circle cx={s * 115 + look[0] * 30} cy={-44 + look[1] * 26} r={eyes === 'wide' ? 26 : 40} fill={INK} />
          <circle cx={s * 115 + look[0] * 30 + 14} cy={-60 + look[1] * 26} r={13} fill="#fff" />
          {eyes === 'half' ? <path d={`M${s * 115 - 80} -48A80 80 0 0 1 ${s * 115 + 80} -48Z`} fill="#FFDA45" {...o(12)} /> : null}</g>;
      })}
      <path d={eyes === 'wide' ? 'M-185 -165Q-120 -205 -55 -165' : 'M-190 -138Q-120 -172 -58 -142'} fill="none" {...o(20)} />
      <path d={devil > 0.6 ? (eyes === 'wide' ? 'M55 -165Q120 -190 190 -150' : 'M40 -118L190 -168') : eyes === 'wide' ? 'M55 -165Q120 -205 185 -165' : 'M58 -142Q120 -172 190 -138'} fill="none" {...o(20)} />
      {/* mouth */}
      <path d={mouthD} fill="#650E2B" />
      <g clipPath={`url(#m${id})`}>
        <path d={`M-190 ${my - 30}H${devil > 0.6 ? 0 : 190}V${my + c + 34}Q-60 ${my + c + 44} -190 ${my + 20}Z`} fill="#fff" />
        {devil > 0.6 ? <><path d={`M30 ${my}L98 ${my}L66 ${my + c + 58}Z`} fill="#fff" {...o(8)} /><path d={`M108 ${my - 12}L158 ${my - 20}L140 ${my + c + 34}Z`} fill="#fff" {...o(8)} /></> : null}
        <ellipse cx={-10} cy={my + c + h * 1.25 + 14} rx={86} ry={26 + mouth * 34} fill="#FF6B81" />
      </g>
      <path d={mouthD} fill="none" {...o(15)} />
    </g>
  );
};

export const HeroBody: React.FC<{devil?: number; handL: P; handR: P; bendL?: number; bendR?: number; walk?: number}> = ({devil = 0, handL, handR, bendL, bendR, walk}) => {
  const foot = (k: number): P => (walk === undefined ? [k * 80, 760] : [k * 40 + Math.sin(walk + (k > 0 ? Math.PI : 0)) * 95, 760 - Math.max(0, Math.cos(walk + (k > 0 ? Math.PI : 0))) * 70]);
  return (
  <g>
    {[-1, 1].map((k) => { const [x, y] = foot(k); return <g key={k}><Limb from={[k * 70, 560]} to={[x, y]} bend={0} color={k > 0 && devil > 0.6 ? '#7E40EA' : '#FFDA45'} w={60} />
      <path transform={`translate(${x} ${y - 760})`} d={k < 0 ? 'M-70 790Q-70 740 0 740Q50 740 46 790Z' : 'M70 790Q70 740 0 740Q-50 740 -46 790Z'} fill="#E8213F" {...o(14)} /></g>; })}
    <path d="M-150 480H150L165 640H18L0 590 -18 640H-165Z" fill="#2B5CD9" {...o(16)} />
    <path d="M-120 250H120Q165 262 168 520H-168Q-165 262 -120 250Z" fill="#FF7A2E" {...o(16)} />
    {devil > 0.6 ? <path d="M0 258H118Q157 270 160 512H0Z" fill="#3A1D80" /> : null}
    <path d="M-124 256H124Q150 268 158 330Q0 400 -158 330Q-150 268 -124 256Z" fill={INK} opacity={0.22} />
    <path d="M0 380l14 30 33 4-24 23 6 33-29-16-29 16 6-33-24-23 33-4z" fill="#FFE14D" {...o(8)} />
    <Limb from={[-132, 320]} to={handL} bend={bendL ?? 70} color="#FFDA45" hand="#FFDA45" />
    <Limb from={[132, 320]} to={handR} bend={bendR ?? 70} color={devil > 0.6 ? '#7E40EA' : '#FFDA45'} hand={devil > 0.6 ? '#7E40EA' : '#FFDA45'} />
  </g>
  );
};

export const Dentures: React.FC<{open?: number}> = ({open = 0}) => (
  <g>
    <path d={`M-70 ${-8 - open * 22}Q0 ${-62 - open * 22} 70 ${-8 - open * 22}Q0 ${-22 - open * 22} -70 ${-8 - open * 22}Z`} fill="#FF7C93" {...o(9)} />
    <path d={`M-62 ${-8 - open * 22}Q0 ${-26 - open * 22} 62 ${-8 - open * 22}V${10 - open * 14}Q0 ${0 - open * 14} -62 ${10 - open * 14}Z`} fill="#fff" {...o(8)} />
    <path d={`M-62 ${10 + open * 14}Q0 ${0 + open * 14} 62 ${10 + open * 14}V${28 + open * 22}Q0 ${40 + open * 22} -62 ${28 + open * 22}Z`} fill="#fff" {...o(8)} />
    {[-32, 0, 32].map((x) => <path key={x} d={`M${x} ${-14 - open * 22}V${4 - open * 14}M${x} ${8 + open * 14}V${30 + open * 22}`} {...o(5)} />)}
  </g>
);

export const Dada: React.FC<{mouth?: number; asleep?: boolean; t: number; teeth?: number}> = ({mouth = 0, asleep, t, teeth}) => (
  <g>
    <path d="M-360 1700Q-350 330 -120 290H120Q350 330 360 1700Z" fill="#F4EFE2" {...o(18)} />
    <path d="M0 300V1700M-60 296L0 380 60 296" fill="none" {...o(12)} /><circle cx={26} cy={460} r={9} fill={INK} /><circle cx={26} cy={550} r={9} fill={INK} />
    <circle cx={-262} cy={20} r={50} fill="#E89B62" {...o(16)} /><circle cx={262} cy={20} r={50} fill="#E89B62" {...o(16)} />
    <path d="M-250 -60Q-240 -300 0 -300Q240 -300 250 -60Q270 210 130 285Q0 330 -130 285Q-270 210 -250 -60Z" fill="#F5B27C" {...o(18)} /><Shade d="M-250 -60Q-240 -300 0 -300Q240 -300 250 -60Q270 210 130 285Q0 330 -130 285Q-270 210 -250 -60Z" />
    <path d="M-258 -30Q-320 -110 -262 -170Q-225 -190 -215 -120ZM258 -30Q320 -110 262 -170Q225 -190 215 -120Z" fill="#fff" {...o(13)} />
    <path d="M-110 -205Q0 -235 110 -205M-90 -165Q0 -190 90 -165" fill="none" stroke="#C97B45" strokeWidth={9} strokeLinecap="round" />
    {[-1, 1].map((s) => <g key={s}><circle cx={s * 105} cy={-45} r={78} fill={asleep ? '#F8C79C' : '#fff'} {...o(15)} />
      {asleep ? <path d={`M${s * 105 - 40} -38Q${s * 105} -8 ${s * 105 + 40} -38`} fill="none" {...o(12)} />
        : t % 2.7 < 0.1 ? <g><circle cx={s * 105} cy={-45} r={71} fill="#F8C79C" /><path d={`M${s * 105 - 44} -40H${s * 105 + 44}`} {...o(13)} /></g> : <circle cx={s * 105} cy={-42} r={24} fill={INK} />}
      <path d={asleep ? `M${s * 150} -148Q${s * 105} -168 ${s * 55} -148` : `M${s * 170} -168Q${s * 105} -178 ${s * 42} -128`} fill="none" stroke={INK} strokeWidth={34} strokeLinecap="round" />
      <path d={asleep ? `M${s * 150} -148Q${s * 105} -168 ${s * 55} -148` : `M${s * 170} -168Q${s * 105} -178 ${s * 42} -128`} fill="none" stroke="#fff" strokeWidth={15} strokeLinecap="round" /></g>)}
    <path d="M-27 -45H27" {...o(14)} />
    <ellipse cx={0} cy={188 + mouth * 14} rx={82} ry={16 + mouth * 58} fill="#650E2B" {...o(13)} />
    {teeth !== undefined ? <g transform={`translate(0 ${190 + teeth * 14}) scale(${0.75 + teeth * 0.45})`}><Dentures open={0.15} /></g> : null}
    <path d="M0 95Q-60 60 -120 118Q-175 165 -215 118Q-190 215 -95 186Q-35 170 0 138Q35 170 95 186Q190 215 215 118Q175 165 120 118Q60 60 0 95Z" fill="#fff" {...o(14)} />
    <path d="M-48 62Q-58 100 0 104Q58 100 48 62Q30 10 0 10Q-30 10 -48 62Z" fill="#EC9C62" {...o(13)} />
  </g>
);

export const Mummy: React.FC<{mouth?: number; t: number; calm?: boolean; glow?: number; hand?: P; slipper?: boolean}> = ({mouth = 0, t, calm, glow = 0, hand = [300, 120], slipper = true}) => (
  <g>
    <circle cx={0} cy={-330} r={105} fill="#241030" {...o(17)} />
    <path d="M-290 330Q-350 -330 0 -330Q350 -330 290 330Z" fill="#241030" {...o(17)} />
    <path d="M-340 1700Q-340 400 -150 320H150Q340 400 340 1700Z" fill="#D81E5B" {...o(18)} />
    <path d="M150 322Q-60 520 -322 900L-330 1090Q60 700 262 430Z" fill="#FFB92E" {...o(14)} />
    <path d="M-60 250H60V340Q0 390 -60 340Z" fill="#D98A52" {...o(14)} />
    <path d="M-225 -60Q-215 -262 0 -262Q215 -262 225 -60Q235 170 90 265Q0 315 -90 265Q-235 170 -225 -60Z" fill="#EFA76C" {...o(18)} /><Shade d="M-225 -60Q-215 -262 0 -262Q215 -262 225 -60Q235 170 90 265Q0 315 -90 265Q-235 170 -225 -60Z" />
    <path d="M-232 -20Q-240 -250 0 -270Q240 -250 232 -20Q170 -190 0 -225Q-170 -190 -232 -20Z" fill="#241030" {...o(13)} />
    <circle cx={0} cy={-128} r={21} fill="#E8213F" {...o(7)} />
    {[-1, 1].map((s) => <g key={s}>
      <circle cx={s * 232} cy={80} r={26} fill="#FFE14D" {...o(10)} /><path d={`M${s * 232 - 30} 116H${s * 232 + 30}L${s * 232} 176Z`} fill="#FFE14D" {...o(10)} />
      {glow ? <circle cx={s * 98} cy={-20} r={110} fill="#FFE14D" opacity={0.45 * glow} /> : null}
      <ellipse cx={s * 98} cy={-20} rx={62} ry={calm ? 48 : 56} fill={glow > 0.5 ? '#FFE14D' : '#fff'} {...o(13)} />
      {glow > 0.5 ? <ellipse cx={s * 98} cy={-20} rx={12} ry={38} fill={INK} /> : <circle cx={s * 98} cy={-14} r={27} fill={INK} />}
      <path d={calm ? `M${s * 160} -96Q${s * 98} -122 ${s * 42} -92` : `M${s * 170} -118L${s * 38} -66`} fill="none" {...o(22)} />
      <ellipse cx={s * 158} cy={82} rx={34} ry={20} fill="#F0653F" opacity={0.6} /></g>)}
    <path d="M-20 62Q0 82 20 62" fill="none" {...o(11)} />
    {calm ? <path d={`M-92 128Q0 ${160 + mouth * 10} 92 128Q60 ${205 + mouth * 60} 0 ${205 + mouth * 60}Q-60 ${205 + mouth * 60} -92 128Z`} fill="#A3123B" {...o(12)} />
      : <path d={`M-78 ${172 + mouth * 8}Q0 ${126 - mouth * 12} 78 ${172 + mouth * 8}Q50 ${190 + mouth * 62} 0 ${190 + mouth * 62}Q-50 ${190 + mouth * 62} -78 ${172 + mouth * 8}Z`} fill="#A3123B" {...o(12)} />}
    <Limb from={[-235, 430]} to={[-300, 640]} bend={90} color="#EFA76C" hand="#EFA76C" w={62} />
    {slipper ? <g transform={`translate(${hand[0] + 10} ${hand[1] - 90}) rotate(18)`}><Slipper /></g> : null}
    <Limb from={[225, 430]} to={hand} bend={90} color="#EFA76C" hand="#EFA76C" w={62} />
  </g>
);

export const Slipper: React.FC = () => (
  <g><path d="M-52 120Q-62 40 -50 -20Q-78 -150 0 -158Q78 -150 50 -20Q62 40 52 120Q0 168 -52 120Z" fill="#2D8CFF" {...o(15)} />
    <path d="M-60 -20Q-30 -60 0 -112Q30 -60 60 -20" fill="none" stroke={INK} strokeWidth={36} strokeLinecap="round" />
    <path d="M-60 -20Q-30 -60 0 -112Q30 -60 60 -20" fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" /></g>
);

export const Cat: React.FC<{t: number; teeth: boolean; shock: number}> = ({t, teeth, shock}) => (
  <g>
    <path d={`M190 520Q420 500 380 ${280 + Math.sin(t * 5) * 40}Q370 190 300 220`} fill="none" stroke={INK} strokeWidth={84} strokeLinecap="round" />
    <path d={`M190 520Q420 500 380 ${280 + Math.sin(t * 5) * 40}Q370 190 300 220`} fill="none" stroke="#8A93A8" strokeWidth={56} strokeLinecap="round" />
    <path d="M-190 600Q-230 200 0 190Q230 200 190 600Z" fill="#8A93A8" {...o(17)} /><path d="M-90 600Q-100 330 0 320Q100 330 90 600Z" fill="#E6EAF2" />
    <path d="M-250 -120L-235 -330 -90 -220ZM250 -120L235 -330 90 -220Z" fill="#8A93A8" {...o(17)} /><path d="M-214 -180L-208 -272 -140 -218ZM214 -180L208 -272 140 -218Z" fill="#FF9BB0" />
    <ellipse rx={275} ry={235} fill="#8A93A8" {...o(18)} />
    <path d="M-40 -230V-160M0 -236V-150M40 -230V-160" {...o(16)} />
    {[-1, 1].map((s) => <g key={s}><circle cx={s * 112} cy={-40} r={62 + shock * 24} fill="#C9F26B" {...o(14)} />
      <ellipse cx={s * 112} cy={-40} rx={shock > 0.5 ? 12 : 24} ry={shock > 0.5 ? 18 : 46} fill={INK} />
      <path d={`M${s * 150} 60L${s * 330} 36M${s * 150} 84L${s * 330} 100`} {...o(8)} /></g>)}
    <path d="M-24 34H24L0 60Z" fill="#FF7C93" {...o(9)} />
    {teeth ? <g transform="translate(0 116) scale(1.75 1.35)"><Dentures open={0.12} /></g> : <path d="M-60 92Q-30 124 0 92Q30 124 60 92" fill="none" {...o(12)} />}
  </g>
);

export const Laddu: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 46}) => (
  <g><circle cx={x} cy={y} r={r} fill="#FFA31F" {...o(11)} />{[[-14, -12], [12, -18], [4, 10], [-20, 14], [22, 8]].map(([a, b]) => <circle key={a} cx={x + a} cy={y + b} r={5} fill="#D96A00" />)}</g>
);

export const Moon: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => <path transform={`translate(${x} ${y}) scale(${s})`} fill="#FFF5D0" d="M56 2A59 59 0 1 0 114 82 50 50 0 0 1 56 2Z" />;

export const Bedroom: React.FC<{t: number; flash?: number}> = ({t, flash = 0}) => (
  <g>
    <defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#241A63" /><stop offset="1" stopColor="#5529B0" /></linearGradient></defs>
    <rect x={-200} y={-200} width={1480} height={2320} fill="url(#wall)" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={-160 + i * 185} y={-200} width={70} height={2320} fill="#fff" opacity={0.035} />)}
    <rect x={650} y={230} width={330} height={400} rx={18} fill={flash > 0.3 ? '#DCE4FF' : '#0E0A33'} {...o(20)} />
    <Moon x={780} y={330} s={0.9} />{[[700, 300], [930, 290], [720, 560], [920, 540]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={5 + 2 * Math.sin(t * 5 + i)} fill="#fff" />)}
    <path d="M815 230V630M650 430H980" {...o(14)} />
    {/* curtains, fairy lights, poster */}
    {[-1, 1].map((k) => <path key={k} d={`M${815 + k * 130} 190H${815 + k * 235}Q${815 + k * (225 + Math.sin(t * 1.6 + k) * 14)} 480 ${815 + k * 240} 720H${815 + k * 170}Q${815 + k * (190 + Math.sin(t * 1.6) * 10)} 420 ${815 + k * 130} 190Z`} fill="#E8518D" {...o(14)} />)}
    <path d="M540 190H1090" {...o(24)} />
    <path d="M-60 60Q250 170 540 70Q830 170 1140 50" fill="none" {...o(7)} />
    {[...Array(12)].map((_, i) => { const x = i * 95 + 10, q = (x + 60) / 1200, y = 66 + 74 * Math.sin(q * Math.PI * 2) ** 2; const on = Math.sin(t * 4 + i * 1.9) > -0.2;
      return <g key={i}>{on ? <circle cx={x} cy={y + 18} r={38} fill={['#FFE14D', '#FF6B9A', '#6EC8FF'][i % 3]} opacity={0.22} /> : null}<circle cx={x} cy={y + 18} r={14} fill={on ? ['#FFE14D', '#FF6B9A', '#6EC8FF'][i % 3] : '#574A86'} {...o(7)} /></g>; })}
    <g transform="translate(190 430) rotate(-4)"><rect x={-115} y={-150} width={230} height={300} fill="#FFB92E" {...o(13)} /><path d="M0 -110Q56 -40 40 60H-40Q-56 -40 0 -110ZM-40 20L-76 76 -40 62ZM40 20L76 76 40 62Z" fill="#fff" {...o(9)} /><circle cy={-22} r={17} fill="#2D8CFF" {...o(7)} /><path d="M-20 66Q0 130 20 66Z" fill="#FF5638" /></g>
    <rect x={-200} y={1500} width={1480} height={620} fill="#4A2472" /><path d="M-200 1500H1280" {...o(16)} /><rect x={-200} y={1462} width={1480} height={38} fill="#7A4BC4" {...o(12)} />
    {[1610, 1740, 1880].map((y, i) => <path key={y} d={`M-200 ${y}H1280M${200 + i * 190} ${y - 120}V${y}M${780 - i * 160} ${y - 120}V${y}`} stroke="#371957" strokeWidth={8} />)}
    <path d="M690 640L960 640 700 1900H-60Z" fill="#BFD0FF" opacity={0.09 + flash * 0.25} />
    <g transform="translate(985 1640)"><circle r={78} fill="#E8213F" {...o(13)} /><path d="M-74 -18Q0 26 74 -18M-20 -75Q30 0 -20 75" fill="none" stroke="#fff" strokeWidth={13} /></g>
    <g transform="translate(95 1650)"><rect x={-70} y={-10} width={96} height={96} rx={8} fill="#2D8CFF" {...o(12)} /><rect x={-20} y={-104} width={92} height={92} rx={8} fill="#3DBB6B" transform="rotate(8)" {...o(12)} /></g>
    {[...Array(12)].map((_, i) => <circle key={i} cx={(i * 197 + Math.sin(t * 0.7 + i) * 40) % 1080} cy={(i * 331 - t * 26 + 3000) % 1700} r={3 + (i % 3) * 1.6} fill="#DCE4FF" opacity={0.35} />)}
  </g>
);

export const Kitchen: React.FC<{t: number}> = ({t}) => (
  <g>
    <rect x={-200} y={-200} width={1480} height={2320} fill="#1F6F78" />
    {[...Array(9)].map((_, i) => <path key={i} d={`M-200 ${i * 170 - 60}H1280M${i * 170 - 100} -200V1300`} stroke="#17575F" strokeWidth={9} />)}
    <rect x={60} y={300} width={960} height={36} fill="#9C5A2C" {...o(14)} />
    {[[150, '#E8213F'], [310, '#FFB92E'], [470, '#5E2DBD'], [790, '#2D8CFF'], [930, '#3DBB6B']].map(([x, c]) => <g key={x}><rect x={(x as number) - 55} y={170} width={110} height={130} rx={18} fill={c as string} {...o(13)} /><rect x={(x as number) - 45} y={140} width={90} height={34} rx={8} fill="#F4EFE2" {...o(11)} /></g>)}
    {[[180, 'M-10 0H10V130Q52 142 40 186Q0 214 -40 186Q-52 142 -10 130Z', '#D5DDE8'], [345, 'M-10 0H10V110H34V210H-34V110H-10Z', '#D5DDE8'], [850, 'M-10 0H10V90A72 72 0 1 1 -10 90Z', '#50587A']].map(([x, d, c], i) => <g key={i} transform={`translate(${x} 344) rotate(${Math.sin(t * 2.3 + i) * 6})`}><path d={d as string} fill={c as string} {...o(11)} /></g>)}
    {/* the fridge: a hint for episode 2 */}
    <g><rect x={905} y={560} width={400} height={760} rx={30} fill="#EAF0F7" {...o(17)} /><path d="M905 800H1300" {...o(13)} /><path d="M948 640V740M948 850V1010" {...o(20)} /><path d="M912 806H1300" stroke="#B06BFF" strokeWidth={9} opacity={0.55 + 0.45 * Math.sin(t * 5)} /><rect x={1000} y={640} width={56} height={66} fill="#FFE14D" transform="rotate(6 1028 670)" {...o(8)} /></g>
    {/* pressure cooker */}
    <g transform={`translate(120 1290) rotate(${Math.sin(t * 40) * 0.8})`}><path d="M-100 0V-130H100V0Z" fill="#B9C3D3" {...o(14)} /><path d="M-112 -130Q0 -190 112 -130Z" fill="#D5DDE8" {...o(14)} /><path d="M100 -100H176" {...o(26)} /><rect x={-14} y={-196} width={28} height={38} fill="#E8213F" {...o(9)} /></g>
    {[0, 1, 2].map((i) => { const q = (t * 0.7 + i / 3) % 1; return <circle key={i} cx={120 + Math.sin(q * 7 + i) * 24} cy={1080 - q * 240} r={18 + q * 42} fill="#fff" opacity={0.42 * (1 - q)} />; })}
    <rect x={-200} y={1290} width={1480} height={60} fill="#F4EFE2" {...o(16)} /><rect x={-200} y={1350} width={1480} height={800} fill="#9C5A2C" {...o(16)} />
    {[40, 560].map((x) => <g key={x}><rect x={x} y={1410} width={480} height={420} rx={14} fill="#B96F3A" {...o(13)} /><circle cx={x + 240} cy={1470} r={16} fill="#FFE14D" {...o(9)} /></g>)}
  </g>
);
