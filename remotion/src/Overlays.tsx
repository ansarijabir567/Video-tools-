import React from 'react';
import {AbsoluteFill, Easing, OffthreadVideo, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Scene, SceneProps} from './Scenes';

// Motion-graphic B-roll drawn in code (no stock footage, no app logos).
export type Overlay =
  | {type: 'confetti'; at: number; dur: number}
  | {type: 'calendar'; at: number; dur: number; big: string; head: string; sub: string; color?: string}
  | {type: 'clock'; at: number; dur: number; from: string; to: string; spin?: number; label?: string; color?: string}
  | {type: 'hearts'; at: number; dur: number; n?: number}
  | {type: 'phone'; at: number; dur: number; speed?: number}
  | {type: 'notify'; at: number; dur: number; title: string; body: string}
  | {type: 'xlist'; at: number; dur: number; items: {at: number; text: string}[]}
  | {type: 'dawa'; at: number; dur: number; text: string}
  | {type: 'label'; at: number; dur: number; text: string; top?: number; size?: number}
  | {type: 'flash'; at: number; dur: number; color?: string}
  | {type: 'dip'; at: number; dur: number}
  | {type: 'feed'; at: number; dur: number; mode?: 'full' | 'inset'; per?: number; start?: number; likeAt?: number[]}
  | {type: 'trophy'; at: number; dur: number; title: string; big: string; sub: string}
  | {type: 'vhs'; at: number; dur: number; text?: string}
  | {type: 'sticker'; at: number; dur: number; lines: string[]; top?: number; rotate?: number}
  | {type: 'glow'; at: number; dur: number; x: number; y: number; r?: number; color?: string}
  | {type: 'puppet'; at: number; dur: number; points: [number, number][]}
  | {type: 'screentime'; at: number; dur: number; keys: [number, number][]}   // [time, minutes]
  | {type: 'chains'; at: number; dur: number}
  | {type: 'leak'; at: number; dur: number; warm?: boolean}
  | {type: 'clip'; at: number; dur: number; src: string; from?: number; zoom?: [number, number]; text?: string; cut?: boolean; half?: number}   // real footage, full screen (cutaway); cut: hard cuts, no fade; half: only the top `half` px (pair with a `cut` split so the speaker stays visible below)
  | PanelProps
  | {type: 'endcard'; at: number; dur: number; head: string; lines: {at: number; text: string}[]; share: {at: number; text: string}; thanks: {at: number; text: string}};

const FONT = 'Poppins, "Noto Sans Devanagari", "Noto Color Emoji", sans-serif';
const shadow = '0 18px 50px rgba(0,0,0,0.45)';
const outline = [...Array(12)].map((_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return `${(Math.cos(a) * 4).toFixed(1)}px ${(Math.sin(a) * 4).toFixed(1)}px 0 #000`;
}).join(',');

// in/out envelope: spring in, quick fade out
const useLife = (at: number, dur: number) => {
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  const local = frame - Math.round(at * fps); const end = Math.round(dur * fps);
  const enter = spring({frame: local, fps, config: {damping: 12, stiffness: 140}});
  const exit = interpolate(local, [end - 8, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return {local, end, fps, enter, exit, t: local / fps, visible: local >= 0 && local <= end};
};

const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };

const Confetti: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {visible, t, exit} = useLife(at, dur);
  if (!visible) return null;
  const cols = ['#FFE14D', '#FF4D6D', '#4DD2FF', '#7CFF6B', '#B98CFF', '#FF9F1C'];
  return (
    <AbsoluteFill style={{opacity: exit}}>
      {[...Array(90)].map((_, i) => {
        const x = random(`x${i}`) * 1080, vy = 500 + random(`v${i}`) * 700, sway = 40 + random(`s${i}`) * 60;
        const y = -60 - random(`d${i}`) * 400 + vy * t, r = random(`r${i}`) * 360 + t * (200 + random(`w${i}`) * 400);
        const w = 14 + random(`z${i}`) * 14;
        return <div key={i} style={{position: 'absolute', left: x + Math.sin(t * 4 + i) * sway, top: y, width: w, height: w * 0.45,
          background: cols[i % cols.length], borderRadius: 3, transform: `rotate(${r}deg)`}} />;
      })}
    </AbsoluteFill>
  );
};

const Calendar: React.FC<Extract<Overlay, {type: 'calendar'}>> = ({at, dur, big, head, sub, color = '#E53935'}) => {
  const {visible, enter, exit, local, fps} = useLife(at, dur);
  if (!visible) return null;
  const tick = spring({frame: local - 10, fps, config: {damping: 9}});
  return (
    <div style={{position: 'absolute', top: 150, right: 56, width: 340, borderRadius: 34, overflow: 'hidden', background: '#fff',
      boxShadow: shadow, transform: `scale(${enter}) rotate(${(1 - enter) * -14 + 4}deg)`, opacity: exit, fontFamily: FONT}}>
      <div style={{background: color, color: '#fff', fontWeight: 900, fontSize: 40, textAlign: 'center', padding: '12px 0'}}>{head}</div>
      <div style={{fontWeight: 900, fontSize: 150, lineHeight: 1.05, textAlign: 'center', color: '#111', paddingTop: 8}}>{big}</div>
      <div style={{fontWeight: 800, fontSize: 38, textAlign: 'center', color: '#333', paddingBottom: 18}}>
        {sub} <span style={{display: 'inline-block', transform: `scale(${tick})`}}>✅</span></div>
    </div>
  );
};

const Clock: React.FC<Extract<Overlay, {type: 'clock'}>> = ({at, dur, from, to, spin, label, color = '#FFE14D'}) => {
  const {visible, enter, exit, t} = useLife(at, dur);
  if (!visible) return null;
  const s = Math.min(spin ?? dur * 0.7, dur);
  let a = toMin(from), b = toMin(to); if (b < a) b += 24 * 60;
  const p = interpolate(t, [0.15, 0.15 + s], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const m = a + (b - a) * p; const hh = Math.floor(m / 60) % 24, mm = Math.floor(m % 60);
  const disp = `${((hh + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
  const R = 130;
  return (
    <div style={{position: 'absolute', top: 140, right: 60, width: 320, display: 'flex', flexDirection: 'column', alignItems: 'center',
      transform: `scale(${enter})`, opacity: exit, fontFamily: FONT}}>
      <svg width={2 * R + 20} height={2 * R + 20} viewBox={`${-R - 10} ${-R - 10} ${2 * R + 20} ${2 * R + 20}`} style={{filter: 'drop-shadow(0 14px 30px rgba(0,0,0,.5))'}}>
        <circle r={R} fill="#fff" stroke="#111" strokeWidth={12} />
        {[...Array(12)].map((_, i) => <line key={i} x1={0} y1={-R + 16} x2={0} y2={-R + (i % 3 ? 30 : 42)} stroke="#111" strokeWidth={i % 3 ? 5 : 9}
          transform={`rotate(${i * 30})`} strokeLinecap="round" />)}
        <line x1={0} y1={10} x2={0} y2={-R * 0.52} stroke="#111" strokeWidth={14} strokeLinecap="round" transform={`rotate(${(m / 60) * 30})`} />
        <line x1={0} y1={14} x2={0} y2={-R * 0.8} stroke="#E53935" strokeWidth={8} strokeLinecap="round" transform={`rotate(${(m % 60) * 6})`} />
        <circle r={12} fill="#111" />
      </svg>
      <div style={{marginTop: 10, fontWeight: 900, fontSize: 56, color, textShadow: outline}}>{disp}</div>
      {label ? <div style={{fontWeight: 900, fontSize: 46, color: '#fff', textShadow: outline, opacity: p > 0.98 ? 1 : 0}}>{label}</div> : null}
    </div>
  );
};

const Heart: React.FC<{size: number; color?: string}> = ({size, color = '#FF2D55'}) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path fill={color} stroke="#fff" strokeWidth={1.2}
    d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.2 4.5 6 4.5c2.2 0 3.6 1.3 6 3.7 2.4-2.4 3.8-3.7 6-3.7 3.8 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21z" /></svg>
);

const Hearts: React.FC<{at: number; dur: number; n?: number}> = ({at, dur, n = 14}) => {
  const {visible, t, local, fps, exit} = useLife(at, dur);
  if (!visible) return null;
  const big = spring({frame: local, fps, config: {damping: 7, stiffness: 180}});
  return (
    <AbsoluteFill style={{opacity: exit}}>
      <div style={{position: 'absolute', right: 120, top: 760, transform: `scale(${big * 1.0}) rotate(-8deg)`}}><Heart size={260} /></div>
      <div style={{position: 'absolute', right: 150, top: 1010, fontFamily: FONT, fontWeight: 900, fontSize: 70, color: '#fff', textShadow: outline,
        transform: `scale(${big})`}}>+1</div>
      {[...Array(n)].map((_, i) => {
        const d = random(`hd${i}`) * 0.5; const tt = Math.max(0, t - d);
        const x = 760 + random(`hx${i}`) * 260 + Math.sin(tt * 5 + i) * 30, y = 1500 - tt * (600 + random(`hv${i}`) * 500);
        return tt > 0 ? <div key={i} style={{position: 'absolute', left: x, top: y, opacity: interpolate(tt, [0, 0.1, 1.4], [0, 1, 0], {extrapolateRight: 'clamp'})}}>
          <Heart size={50 + random(`hs${i}`) * 50} color={i % 3 ? '#FF2D55' : '#FF7AA2'} /></div> : null;
      })}
    </AbsoluteFill>
  );
};

const Phone: React.FC<{at: number; dur: number; speed?: number}> = ({at, dur, speed = 1}) => {
  const {visible, enter, exit, t} = useLife(at, dur);
  if (!visible) return null;
  const tiles = ['#FF6B6B,#FFD93D', '#6BCB77,#4D96FF', '#B983FF,#FF6FB5', '#FF9F45,#F94C66', '#00C9A7,#845EC2', '#FFC75F,#FF6F91'];
  const H = 640, off = (t * 1100 * speed) % (tiles.length * H);
  return (
    <div style={{position: 'absolute', right: 70, top: 300, width: 380, height: 760, borderRadius: 56, background: '#111', padding: 18,
      boxShadow: shadow, transform: `translateX(${(1 - enter) * 500}px) rotate(6deg)`, opacity: exit}}>
      <div style={{width: '100%', height: '100%', borderRadius: 40, overflow: 'hidden', position: 'relative', background: '#000'}}>
        {[...Array(tiles.length * 2)].map((_, i) => (
          <div key={i} style={{position: 'absolute', left: 0, right: 0, height: H - 10, top: i * H - off,
            background: `linear-gradient(160deg,${tiles[i % tiles.length]})`, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', padding: 24}}>
            <div style={{display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'center'}}>
              <Heart size={62} /><div style={{width: 54, height: 54, borderRadius: 27, background: 'rgba(255,255,255,.85)'}} />
            </div>
          </div>
        ))}
        <div style={{position: 'absolute', top: 18, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 34,
          color: '#fff', textShadow: outline}}>⬆ स्क्रॉल ⬆</div>
      </div>
    </div>
  );
};

const Notify: React.FC<Extract<Overlay, {type: 'notify'}>> = ({at, dur, title, body}) => {
  const {visible, enter, exit} = useLife(at, dur);
  if (!visible) return null;
  return (
    <div style={{position: 'absolute', top: 120, left: 60, right: 60, borderRadius: 36, background: 'rgba(250,250,252,0.96)', padding: '26px 30px',
      display: 'flex', gap: 24, alignItems: 'center', boxShadow: shadow, transform: `translateY(${(1 - enter) * -300}px)`, opacity: exit, fontFamily: FONT}}>
      <div style={{width: 96, height: 96, borderRadius: 24, background: 'linear-gradient(135deg,#FF7A00,#E0218A,#7B2FF7)', display: 'flex',
        alignItems: 'center', justifyContent: 'center', fontSize: 56}}>🔔</div>
      <div><div style={{fontWeight: 900, fontSize: 40, color: '#111'}}>{title}</div><div style={{fontWeight: 700, fontSize: 34, color: '#444'}}>{body}</div></div>
    </div>
  );
};

const XList: React.FC<Extract<Overlay, {type: 'xlist'}>> = ({at, dur, items}) => {
  const {visible, exit} = useLife(at, dur);
  const frame = useCurrentFrame(); const {fps} = useVideoConfig();
  if (!visible) return null;
  return (
    <div style={{position: 'absolute', top: 120, left: 50, right: 50, display: 'flex', flexWrap: 'wrap', gap: 22, justifyContent: 'center', opacity: exit}}>
      {items.map((it, i) => {
        const l = frame - Math.round(it.at * fps); if (l < 0) return null;
        const s = spring({frame: l, fps, config: {damping: 10, stiffness: 170}});
        const x = spring({frame: l - 6, fps, config: {damping: 8, stiffness: 200}});
        return (
          <div key={i} style={{position: 'relative', padding: '16px 44px 16px 34px', marginRight: 18, borderRadius: 26, background: '#fff', boxShadow: shadow, transform: `scale(${s})`,
            fontFamily: FONT, fontWeight: 900, fontSize: 52, color: '#222'}}>
            {it.text}
            <div style={{position: 'absolute', right: -40, top: -40, fontSize: 56, transform: `scale(${x}) rotate(${(1 - x) * 90}deg)`}}>❌</div>
          </div>
        );
      })}
    </div>
  );
};

const Dawa: React.FC<{at: number; dur: number; text: string}> = ({at, dur, text}) => {
  const {visible, enter, exit, t} = useLife(at, dur);
  if (!visible) return null;
  const bob = Math.sin(t * 5) * 10;
  return (
    <div style={{position: 'absolute', top: 130, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26,
      opacity: exit, transform: `scale(${enter})`, fontFamily: FONT}}>
      <div style={{width: 300, height: 120, borderRadius: 60, overflow: 'hidden', display: 'flex', boxShadow: shadow, border: '6px solid #fff',
        transform: `rotate(${-18 + Math.sin(t * 3) * 6}deg) translateY(${bob}px)`}}>
        <div style={{flex: 1, background: 'linear-gradient(180deg,#FF5A5F,#C81D25)'}} />
        <div style={{flex: 1, background: 'linear-gradient(180deg,#FFFFFF,#DDE3EA)'}} />
      </div>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '18px 34px', borderRadius: 999, background: '#fff', boxShadow: shadow}}>
        <svg width="58" height="58" viewBox="0 0 24 24"><path fill="#111" d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2z" /></svg>
        <span style={{fontWeight: 900, fontSize: 54, color: '#111'}}>{text}</span>
      </div>
    </div>
  );
};

const Label: React.FC<Extract<Overlay, {type: 'label'}>> = ({at, dur, text, top = 200, size = 64}) => {
  const {visible, enter, exit} = useLife(at, dur);
  if (!visible) return null;
  return <div style={{position: 'absolute', top, left: 40, right: 40, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: size,
    color: '#fff', textShadow: outline, transform: `scale(${enter})`, opacity: exit}}>{text}</div>;
};

const Flash: React.FC<{at: number; dur: number; color?: string; dip?: boolean}> = ({at, dur, color = '#fff', dip}) => {
  const {visible, t} = useLife(at, dur);
  if (!visible) return null;
  const o = dip ? interpolate(t, [0, dur / 2, dur], [0, 1, 0]) : interpolate(t, [0, 0.05, dur], [0, 0.9, 0]);
  return <AbsoluteFill style={{background: dip ? '#000' : color, opacity: o}} />;
};

// ---------- realistic reel feed (phone-screen POV) ----------
const REELS = [
  {bg: '#7B2FF7,#F107A3', actor: '🐱', extra: '🎶', cap: 'बिल्ली का डांस देखो 😂', user: '@billi_queen', likes: '1.2M', com: '8.4K'},
  {bg: '#FF8C00,#FF2E63', actor: '🫓', extra: '🔥', cap: '100 रोटी चैलेंज 🫓🔥', user: '@roti_master', likes: '845K', com: '5.1K'},
  {bg: '#00B4DB,#0083B0', actor: '🏍️', extra: '💨', cap: 'भाई ने कमाल कर दिया 😱', user: '@stunt_bhai', likes: '2.3M', com: '12K'},
  {bg: '#11998E,#38EF7D', actor: '💸', extra: '🤑', cap: '5 मिनट में अमीर बनो 💸', user: '@paisa_guru', likes: '640K', com: '22K'},
  {bg: '#1E3C72,#2A5298', actor: '🐟', extra: '🔪', cap: 'जापान वाले भैया 🐟', user: '@fish_cutting', likes: '3.1M', com: '9.8K'},
  {bg: '#F857A6,#FF5858', actor: '🤣', extra: '😂', cap: 'हँसी रुकेगी नहीं 🤣', user: '@comedy_adda', likes: '1.9M', com: '31K'},
  {bg: '#C31432,#240B36', actor: '🍜', extra: '🌙', cap: 'रात 2 बजे की भूख 🍜', user: '@midnight_food', likes: '990K', com: '4.4K'},
  {bg: '#F7971E,#FFD200', actor: '🐶', extra: '⚽', cap: 'कुत्ते ने गोल मार दिया ⚽', user: '@doggo_fc', likes: '2.7M', com: '15K'},
];
const Icon: React.FC<{children: React.ReactNode; label?: string}> = ({children, label}) => (
  <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4}}>
    {children}{label ? <span style={{fontFamily: FONT, fontWeight: 800, fontSize: 34, color: '#fff', textShadow: '0 2px 6px #000'}}>{label}</span> : null}
  </div>
);
const ReelCard: React.FC<{r: typeof REELS[number]; t: number; liked: number}> = ({r, t, liked}) => (
  <div style={{position: 'absolute', inset: 0, background: `linear-gradient(165deg,${r.bg})`, overflow: 'hidden'}}>
    {[...Array(10)].map((_, i) => (   // drifting background confetti of the reel's own emoji
      <div key={i} style={{position: 'absolute', left: (random(`fx${r.user}${i}`) * 1000), top: ((random(`fy${r.user}${i}`) * 1900 - t * 220 * (1 + i % 3)) % 1920 + 1920) % 1920,
        fontSize: 70, opacity: 0.35, transform: `rotate(${t * 60 * (i % 2 ? 1 : -1)}deg)`}}>{r.extra}</div>
    ))}
    <div style={{position: 'absolute', left: 0, right: 0, top: 560, textAlign: 'center', fontSize: 420,
      transform: `translateY(${Math.sin(t * 9) * 40}px) rotate(${Math.sin(t * 6) * 12}deg) scale(${1 + Math.sin(t * 12) * 0.05})`,
      filter: 'drop-shadow(0 30px 40px rgba(0,0,0,.35))'}}>{r.actor}</div>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 260, background: 'linear-gradient(rgba(0,0,0,.45),transparent)'}} />
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 620, background: 'linear-gradient(transparent,rgba(0,0,0,.7))'}} />
    <div style={{position: 'absolute', right: 34, bottom: 380, display: 'flex', flexDirection: 'column', gap: 44, alignItems: 'center'}}>
      <div style={{width: 96, height: 96, borderRadius: 48, background: '#fff', border: '5px solid #fff', fontSize: 60, display: 'flex',
        alignItems: 'center', justifyContent: 'center'}}>{r.actor}</div>
      <Icon label={r.likes}><div style={{transform: `scale(${1 + liked * 0.35})`}}><Heart size={96} color={liked > 0 ? '#FF2D55' : 'rgba(255,255,255,.95)'} /></div></Icon>
      <Icon label={r.com}><svg width="88" height="88" viewBox="0 0 24 24"><path fill="#fff" d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-4 4V5a2 2 0 0 1 2-2z" /></svg></Icon>
      <Icon label="शेयर"><svg width="88" height="88" viewBox="0 0 24 24"><path fill="#fff" d="M14 5l7 7-7 7v-4c-6 0-9 2-11 6 1-6 4-11 11-12V5z" /></svg></Icon>
    </div>
    <div style={{position: 'absolute', left: 40, right: 200, bottom: 70, fontFamily: FONT, color: '#fff', textShadow: '0 2px 8px #000'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, fontWeight: 900, fontSize: 44}}>{r.user}
        <span style={{border: '3px solid #fff', borderRadius: 14, padding: '2px 18px', fontSize: 34}}>Follow</span></div>
      <div style={{fontWeight: 800, fontSize: 52, marginTop: 14}}>{r.cap}</div>
      <div style={{fontWeight: 700, fontSize: 34, marginTop: 14, opacity: 0.9}}>♪ original audio · {r.user.slice(1)}</div>
    </div>
  </div>
);
const Feed: React.FC<Extract<Overlay, {type: 'feed'}>> = ({at, dur, mode = 'full', per = 0.55, start = 0, likeAt = []}) => {
  const {visible, t, enter, exit} = useLife(at, dur);
  if (!visible) return null;
  const sw = 0.24;                                   // swipe takes 0.24 s, then the reel plays
  const k = Math.floor(t / per), ph = t - k * per;
  const move = ph > per - sw ? Easing.inOut(Easing.cubic)((ph - (per - sw)) / sw) : 0;
  const pos = k + move;
  const blur = Math.sin(Math.PI * move) * 10;
  const cards = [Math.floor(pos), Math.floor(pos) + 1];
  const liked = likeAt.reduce((m, l) => Math.max(m, t >= l - at && t < l - at + 0.6 ? 1 - (t - (l - at)) / 0.6 : 0), 0);
  const inner = (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#000'}}>
      {cards.map((c) => (
        <div key={c} style={{position: 'absolute', left: 0, top: (c - pos) * 1920, width: 1080, height: 1920, filter: `blur(${blur}px)`}}>
          <ReelCard r={REELS[(c + start) % REELS.length]} t={t + c * 0.7} liked={liked} />
        </div>
      ))}
      <div style={{position: 'absolute', top: 70, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 50, color: '#fff',
        textShadow: '0 2px 8px #000'}}>रील्स</div>
      <div style={{position: 'absolute', left: 0, bottom: 30, height: 8, width: `${((ph % per) / per) * 100}%`, background: 'rgba(255,255,255,.9)'}} />
      {move > 0 ? <div style={{position: 'absolute', right: 300, top: 1500 - move * 700, fontSize: 170, opacity: 0.9,
        filter: 'drop-shadow(0 10px 20px rgba(0,0,0,.5))'}}>👆</div> : null}
      {liked > 0 ? <div style={{position: 'absolute', left: 300, top: 700, transform: `scale(${1.6 - liked * 0.6})`, opacity: liked}}><Heart size={420} /></div> : null}
    </div>
  );
  if (mode === 'full') return <AbsoluteFill style={{opacity: Math.min(enter * 1.5, 1) * exit}}>{inner}</AbsoluteFill>;
  return (
    <div style={{position: 'absolute', left: 60, top: 230, width: 1080 * 0.47 + 36, height: 1920 * 0.47 + 36, borderRadius: 70, background: '#0b0b0b',
      padding: 18, boxShadow: shadow, transform: `translateX(${(1 - enter) * -700}px) rotate(-5deg)`, opacity: exit}}>
      <div style={{width: 1080 * 0.47, height: 1920 * 0.47, borderRadius: 54, overflow: 'hidden', position: 'relative'}}>
        <div style={{width: 1080, height: 1920, transform: 'scale(0.47)', transformOrigin: 'top left', position: 'relative'}}>{inner}</div>
      </div>
    </div>
  );
};

const Trophy: React.FC<Extract<Overlay, {type: 'trophy'}>> = ({at, dur, title, big, sub}) => {
  const {visible, enter, exit, t, local, fps} = useLife(at, dur);
  if (!visible) return null;
  const shine = ((t * 0.9) % 1.4) / 1.4;
  const bigIn = spring({frame: local - 14, fps, config: {damping: 8, stiffness: 150}});
  return (
    <div style={{position: 'absolute', top: 120, right: 40, width: 400, padding: '22px 10px 26px', borderRadius: 40, textAlign: 'center', overflow: 'hidden',
      background: 'linear-gradient(160deg,#2b1a00,#6b4300 55%,#2b1a00)', border: '6px solid #FFD54F', boxShadow: `${shadow}, 0 0 40px rgba(255,213,79,.55)`,
      transform: `scale(${enter}) rotate(${(1 - enter) * 20 + 3}deg)`, opacity: exit, fontFamily: FONT}}>
      <div style={{position: 'absolute', top: 0, bottom: 0, width: 120, left: `${shine * 160 - 30}%`, background: 'linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent)',
        transform: 'skewX(-20deg)'}} />
      <div style={{fontSize: 150, lineHeight: 1, transform: `rotate(${Math.sin(t * 6) * 6}deg)`}}>🏆</div>
      <div style={{fontWeight: 900, fontSize: 40, color: '#FFE082', marginTop: 6}}>{title}</div>
      <div style={{fontWeight: 900, fontSize: 104, lineHeight: 1.05, color: '#fff', textShadow: outline, transform: `scale(${bigIn})`}}>{big}</div>
      <div style={{fontWeight: 800, fontSize: 36, color: '#FFE082'}}>{sub}</div>
    </div>
  );
};

const VHS: React.FC<{at: number; dur: number; text?: string}> = ({at, dur, text = '⏪ REWIND'}) => {
  const {visible, t} = useLife(at, dur);
  if (!visible) return null;
  const tc = `00:${String(59 - Math.floor(t * 40) % 60).padStart(2, '0')}:${String(Math.floor(t * 900) % 60).padStart(2, '0')}`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 3px,transparent 3px 7px)', mixBlendMode: 'multiply'}} />
      {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 0, right: 0, height: 26 + i * 10, top: ((t * (900 + i * 400) + i * 600) % 2100) - 100,
        background: 'rgba(255,255,255,.22)', filter: 'blur(3px)'}} />)}
      <div style={{position: 'absolute', top: 120, left: 60, fontFamily: 'monospace', fontWeight: 900, fontSize: 84, color: '#fff',
        textShadow: '4px 0 #f0f, -4px 0 #0ff, 0 0 20px rgba(255,255,255,.6)', opacity: Math.floor(t * 6) % 2 ? 1 : 0.75}}>{text}</div>
      <div style={{position: 'absolute', bottom: 330, right: 60, fontFamily: 'monospace', fontWeight: 900, fontSize: 56, color: '#fff',
        textShadow: '3px 0 #f0f, -3px 0 #0ff'}}>{tc}</div>
    </AbsoluteFill>
  );
};

const Sticker: React.FC<Extract<Overlay, {type: 'sticker'}>> = ({at, dur, lines, top = 260, rotate = -6}) => {
  const frame = useCurrentFrame(); const {visible, exit, fps} = useLife(at, dur);
  if (!visible) return null;
  return (
    <div style={{position: 'absolute', top, left: 40, right: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, opacity: exit}}>
      {lines.map((l, i) => {
        const s = spring({frame: frame - Math.round((at + i * 0.35) * fps), fps, config: {damping: 9, stiffness: 200}});
        return <div key={i} style={{fontFamily: FONT, fontWeight: 900, fontSize: i ? 74 : 120, color: i ? '#111' : '#FFE14D',
          background: i ? '#fff' : 'transparent', padding: i ? '10px 34px' : 0, borderRadius: 24, textShadow: i ? 'none' : outline,
          boxShadow: i ? shadow : 'none', transform: `scale(${s}) rotate(${rotate * (i ? -0.6 : 1)}deg)`}}>{l}</div>;
      })}
    </div>
  );
};

const Glow: React.FC<Extract<Overlay, {type: 'glow'}>> = ({at, dur, x, y, r = 520, color = '120,170,255'}) => {
  const {visible, t} = useLife(at, dur);
  if (!visible) return null;
  const flick = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 2.3);
  return <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.55 * flick,
    background: `radial-gradient(circle ${r}px at ${x}px ${y}px, rgba(${color},0.75), rgba(${color},0.25) 45%, transparent 75%)`}} />;
};

const EndCard: React.FC<Extract<Overlay, {type: 'endcard'}>> = ({at, dur, head, lines, share, thanks}) => {
  const frame = useCurrentFrame(); const {visible, enter, exit, fps, t} = useLife(at, dur);
  if (!visible) return null;
  const pop = (s: number) => spring({frame: frame - Math.round(s * fps), fps, config: {damping: 11, stiffness: 160}});
  const ts = pop(thanks.at);
  return (
    <AbsoluteFill style={{opacity: exit}}>
      <AbsoluteFill style={{background: `rgba(10,12,20,${0.45 * enter})`}} />
      <div style={{position: 'absolute', top: 330, left: 70, right: 70, borderRadius: 48, padding: '46px 40px 50px', background: 'rgba(255,255,255,0.97)',
        boxShadow: shadow, transform: `translateY(${(1 - enter) * 300}px)`, textAlign: 'center', fontFamily: FONT, overflow: 'hidden'}}>
        <div style={{position: 'absolute', top: 0, left: 0, right: 0, height: 18, background: 'linear-gradient(90deg,#FF9933,#ffffff,#138808)'}} />
        <div style={{fontWeight: 900, fontSize: 76, color: '#111', marginTop: 10}}>📢 {head}</div>
        {lines.map((l, i) => <div key={i} style={{fontWeight: 800, fontSize: 60, color: '#222', marginTop: 24, transform: `scale(${pop(l.at)})`}}>{l.text}</div>)}
        <div style={{display: 'inline-flex', alignItems: 'center', gap: 16, marginTop: 40, padding: '20px 44px', borderRadius: 999,
          background: 'linear-gradient(135deg,#25D366,#128C7E)', color: '#fff', fontWeight: 900, fontSize: 54, transform: `scale(${pop(share.at)})`,
          boxShadow: '0 10px 30px rgba(18,140,126,.45)'}}>🔁 {share.text}</div>
      </div>
      <div style={{position: 'absolute', top: 1330, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 104,
        color: '#FFE14D', textShadow: outline, transform: `scale(${ts}) rotate(${Math.sin(t * 3) * 2}deg)`}}>{thanks.text}</div>
    </AbsoluteFill>
  );
};

// phone as puppeteer: a phone at the top, strings down to points on the person, swaying
const Puppet: React.FC<Extract<Overlay, {type: 'puppet'}>> = ({at, dur, points}) => {
  const {visible, enter, exit, t} = useLife(at, dur);
  if (!visible) return null;
  const px = 540 + Math.sin(t * 2.2) * 40, py = 150 - (1 - enter) * 400;
  return (
    <AbsoluteFill style={{opacity: exit}}>
      <svg width={1080} height={1920} style={{position: 'absolute'}}>
        {points.map(([x, y], i) => {
          const sway = Math.sin(t * 3 + i) * 14, ey = py + (y + sway - py) * Math.min(1, enter * 1.2);
          return <line key={i} x1={px - 120 + i * (240 / Math.max(1, points.length - 1))} y1={py + 120} x2={x + sway} y2={ey}
            stroke="rgba(255,255,255,.85)" strokeWidth={4} style={{filter: 'drop-shadow(0 0 6px rgba(255,255,255,.7))'}} />;
        })}
      </svg>
      <div style={{position: 'absolute', left: px - 140, top: py - 40, width: 280, height: 160, borderRadius: 30, background: 'linear-gradient(135deg,#222,#000)',
        border: '6px solid #555', boxShadow: '0 20px 50px rgba(0,0,0,.6)', transform: `rotate(${Math.sin(t * 2.2) * 6}deg)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80}}>😈</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: py + 150, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 52,
        color: '#FFE14D', textShadow: outline, opacity: enter}}>🎭 असली मालिक कौन?</div>
    </AbsoluteFill>
  );
};

const ScreenTime: React.FC<Extract<Overlay, {type: 'screentime'}>> = ({at, dur, keys}) => {
  const frame = useCurrentFrame(); const {visible, enter, exit, fps} = useLife(at, dur);
  if (!visible) return null;
  const now = frame / fps;
  let m = keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) if (now >= keys[i][0]) {
    const [t0, m0] = keys[i], [t1, m1] = keys[i + 1];
    m = now >= t1 ? m1 : m0 + (m1 - m0) * ((now - t0) / (t1 - t0));
  }
  const mins = Math.round(m), h = Math.floor(mins / 60), mm = mins % 60;
  const hot = Math.min(1, mins / 360);
  const col = `rgb(${120 + 135 * hot},${220 - 170 * hot},${120 - 70 * hot})`;
  return (
    <div style={{position: 'absolute', left: 40, top: 120, padding: '18px 30px', borderRadius: 28, background: 'rgba(15,15,20,.78)',
      border: `4px solid ${col}`, fontFamily: FONT, color: '#fff', transform: `translateX(${(1 - enter) * -500}px)`, opacity: exit,
      boxShadow: `0 0 ${20 + hot * 30}px ${col}`}}>
      <div style={{fontWeight: 800, fontSize: 34, opacity: 0.85}}>📱 स्क्रीन टाइम</div>
      <div style={{fontWeight: 900, fontSize: 66, color: col}}>{h > 0 ? `${h} घंटे ` : ''}{mm} मिनट</div>
    </div>
  );
};

const Chains: React.FC<{at: number; dur: number}> = ({at, dur}) => {
  const {visible, t, exit} = useLife(at, dur);
  if (!visible) return null;
  const k = Math.min(1, t / 0.45);
  const link = (i: number, n: number, row: number) => {
    const x = (i / n) * 1300 - 110, y = row + Math.sin(i * 0.6) * 20;
    return <div key={`${row}-${i}`} style={{position: 'absolute', left: x, top: y, width: 90, height: 54, borderRadius: 30,
      border: '14px solid #9a9a9a', boxShadow: 'inset 0 0 8px #000, 0 6px 12px rgba(0,0,0,.6)',
      transform: `rotate(${i % 2 ? 0 : 90}deg) translateY(${(1 - k) * (i % 2 ? -900 : 900)}px)`,
      background: 'transparent', borderColor: i % 2 ? '#b8b8b8' : '#8a8a8a'}} />;
  };
  return (
    <AbsoluteFill style={{opacity: exit}}>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, transparent 30%, rgba(160,0,0,.45))'}} />
      <div style={{position: 'absolute', inset: 0, transform: 'rotate(-18deg)'}}>{[...Array(18)].map((_, i) => link(i, 18, 980))}</div>
      <div style={{position: 'absolute', inset: 0, transform: 'rotate(16deg)'}}>{[...Array(18)].map((_, i) => link(i, 18, 1050))}</div>
    </AbsoluteFill>
  );
};

const Leak: React.FC<{at: number; dur: number; warm?: boolean}> = ({at, dur, warm = true}) => {
  const {visible, t} = useLife(at, dur);
  if (!visible) return null;
  const k = t / dur, a = Math.sin(Math.PI * k);
  const c = warm ? '255,170,60' : '120,180,255';
  return <AbsoluteFill style={{mixBlendMode: 'screen', opacity: a * 0.9,
    background: `radial-gradient(ellipse 900px 1400px at ${-200 + k * 1500}px 700px, rgba(${c},0.95), rgba(255,80,80,.35) 40%, transparent 70%)`}} />;
};


// real footage as a full-screen cutaway: soft 0.15 s fade in/out + slow zoom
const ClipFull: React.FC<Extract<Overlay, {type: 'clip'}>> = ({at, dur, src, from = 0, zoom = [1.02, 1.1], text, cut, half}) => {
  const {visible, t, fps} = useLife(at, dur);
  if (!visible) return null;
  const a = cut ? 1 : interpolate(t, [0, 0.15, dur - 0.15, dur], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{opacity: a, overflow: 'hidden', background: '#000', ...(half ? {height: half, bottom: 'auto', borderBottom: '6px solid #fff'} : {})}}>
      <Sequence from={Math.round(at * fps)} durationInFrames={Math.round(dur * fps) + 1}>
        <OffthreadVideo src={staticFile(src)} muted startFrom={Math.round(from * fps)}
          style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${zoom[0] + (zoom[1] - zoom[0]) * (t / dur)})`}} />
      </Sequence>
      {half ? null : <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,.35), transparent 25%, transparent 65%, rgba(0,0,0,.55))'}} />}
      {text ? <div style={{position: 'absolute', top: 190, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 64, color: '#fff',
        textShadow: '0 4px 18px rgba(0,0,0,.8)'}}>{text}</div> : null}
    </AbsoluteFill>
  );
};

// ---- split-screen B-roll panel (fills the top while the video slides down; never covers the face) ----
export type PanelProps = {type: 'panel'; at: number; dur: number; h?: number; bg?: [string, string]; title?: string; titleAt?: number;
  hero?: {e: string; motion?: 'pat' | 'shake' | 'float' | 'pulse' | 'swing' | 'buzz'; at?: number; y?: number; size?: number};
  items?: {at: number; e: string; t: string; hi?: number}[];   // hi: moment the card is talked about (it lights up)
  days?: {at: number; n: string; t: string; c?: string}[];
  meter?: {at: number; d: number; from: number; to: number; label: string; c: string; e0: string; e1: string};
  sky?: {at: number; d: number};                     // night -> morning
  strike?: {at: number; e: string; t: string};       // item crossed out (e.g. no alarm)
  scene?: SceneProps;                                // illustrated scene (Scenes.tsx)
  puppet?: boolean; off?: {at: number}; chains?: {at: number}; tag?: {at: number; t: string; c?: string}};
const Panel: React.FC<PanelProps & {splitK?: number}> = (o) => {
  const {local, fps, t, visible} = useLife(o.at, o.dur);
  if (!visible) return null;
  const H = o.h ?? 860;
  const inK = spring({frame: local, fps, config: {damping: 16, stiffness: 120}});
  // ride with the split: while the video slides back up, the panel's bottom stays below the video's top edge (no black gap)
  const y = Math.min(-H * (1 - inK), ((o.splitK ?? 1) - 1) * H);
  const T = (x: number) => x - o.at;      // absolute -> local seconds
  const pop = (at: number, damp = 11) => spring({frame: local - Math.round(T(at) * fps), fps, config: {damping: damp, stiffness: 170}});
  const [c1, c2] = o.bg ?? ['#1b2a4a', '#3a1c5c'];
  const skyK = o.sky ? interpolate(t, [T(o.sky.at), T(o.sky.at) + o.sky.d], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)}) : 0;
  const bg = o.sky ? `linear-gradient(180deg, ${mixc('#0b1030', '#ffb24d', skyK)}, ${mixc('#2a1f5c', '#ffe7a8', skyK)})` : `linear-gradient(165deg, ${c1}, ${c2})`;
  const hero = o.hero; let hx = 0, hy = 0, hr = 0, hs = 1;
  if (hero) {
    const m = hero.motion ?? 'float';
    if (m === 'float') { hy = Math.sin(t * 2.2) * 14; hr = Math.sin(t * 1.6) * 4; }
    if (m === 'pulse') hs = 1 + Math.sin(t * 6) * 0.05;
    if (m === 'shake') { hx = Math.sin(t * 40) * 9; hr = Math.sin(t * 33) * 5; }
    if (m === 'swing') hr = Math.sin(t * 2.4) * 10;
    if (m === 'buzz') { const b = (t % 0.9) < 0.35; hx = b ? Math.sin(t * 90) * 10 : 0; hr = b ? Math.sin(t * 70) * 6 : 0; }
    if (m === 'pat') { hy = Math.abs(Math.sin(t * 7)) * -26; }
  }
  const heroIn = hero ? pop(hero.at ?? o.at + 0.15) : 0;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: H, transform: `translateY(${y}px)`, overflow: 'hidden',
      background: bg, borderBottomLeftRadius: 46, borderBottomRightRadius: 46, boxShadow: '0 14px 40px rgba(0,0,0,.55)', fontFamily: FONT}}>
      {/* soft light + drifting dust */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse at 50% 40%, rgba(255,255,255,.16), rgba(255,255,255,0) 60%)'}} />
      {[...Array(18)].map((_, i) => {
        const px = random(`px${i}`) * 1080, py = (random(`py${i}`) * H - t * (12 + random(`pv${i}`) * 25)) % H;
        return <div key={i} style={{position: 'absolute', left: px, top: py < 0 ? py + H : py, width: 6, height: 6, borderRadius: 3,
          background: 'rgba(255,255,255,.35)', filter: 'blur(1px)'}} />;
      })}
      {o.sky ? <>
        <div style={{position: 'absolute', left: 140, top: 150 + skyK * 600, fontSize: 170, opacity: 1 - skyK}}>🌙</div>
        <div style={{position: 'absolute', right: 120, top: 760 - skyK * 560, fontSize: 210, filter: `drop-shadow(0 0 ${40 * skyK}px #ffd54f)`}}>☀️</div>
      </> : null}
      {o.scene ? <Scene s={o.scene} t={t} at0={o.at} H={H} /> : null}
      {o.title ? <div style={{position: 'absolute', top: H < 600 ? 40 : 70, left: 0, right: 0, textAlign: 'center', fontSize: H < 600 ? 50 : 66, fontWeight: 800, color: '#fff',
        textShadow: '0 4px 18px rgba(0,0,0,.5)', opacity: pop(o.titleAt ?? o.at + 0.1, 14), transform: `translateY(${(1 - pop(o.titleAt ?? o.at + 0.1, 14)) * -30}px)`}}>{o.title}</div> : null}
      {hero ? <div style={{position: 'absolute', left: 0, right: 0, top: (hero.y ?? 400) - (hero.size ?? 280) / 2, textAlign: 'center', fontSize: hero.size ?? 280, lineHeight: 1,
        transform: `translate(${hx}px, ${hy}px) rotate(${hr}deg) scale(${heroIn * hs})`, filter: 'drop-shadow(0 18px 30px rgba(0,0,0,.45))'}}>{hero.e}</div> : null}
      {hero?.motion === 'buzz' && (t % 0.9) < 0.35 ? <>
        <div style={{position: 'absolute', left: 300, top: (hero.y ?? 400) - 60, fontSize: 70, color: '#fff', opacity: .8}}>(</div>
        <div style={{position: 'absolute', right: 300, top: (hero.y ?? 400) - 60, fontSize: 70, color: '#fff', opacity: .8}}>)</div></> : null}
      {hero?.motion === 'pat' ? <div style={{position: 'absolute', left: 560, top: (hero.y ?? 400) - 40 + Math.abs(Math.sin(t * 7)) * -50, fontSize: 130,
        transform: `rotate(${-20 + Math.sin(t * 7) * 10}deg) scale(${heroIn})`}}>🫳</div> : null}
      {o.puppet ? <Strings t={t} /> : null}
      {o.off ? <PhoneOff k={interpolate(t, [T(o.off.at), T(o.off.at) + 0.5], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} t={t} /> : null}
      {o.chains ? <BreakChains k={interpolate(t, [T(o.chains.at), T(o.chains.at) + 0.6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})} /> : null}
      {o.days ? (() => {
        const cur = [...o.days].reverse().find((d) => t >= T(d.at)) ?? o.days[0];
        const k = pop(cur.at, 12);
        return <div style={{position: 'absolute', left: 340, top: 230, width: 400, height: 430, borderRadius: 34, background: '#fff', overflow: 'hidden',
          boxShadow: '0 24px 50px rgba(0,0,0,.45)', transform: `perspective(900px) rotateX(${(1 - k) * 80}deg)`, transformOrigin: '50% 0%'}}>
          <div style={{height: 110, background: cur.c ?? '#E53935', color: '#fff', fontSize: 58, fontWeight: 800, textAlign: 'center', lineHeight: '110px'}}>दिन</div>
          <div style={{fontSize: 210, fontWeight: 900, color: '#222', textAlign: 'center', lineHeight: '250px'}}>{cur.n}</div>
          <div style={{position: 'absolute', bottom: 0, left: 0, right: 0, height: 70, textAlign: 'center', fontSize: 46, fontWeight: 800, color: cur.c ?? '#E53935'}}>{cur.t}</div>
        </div>;
      })() : null}
      {o.meter ? (() => {
        const m = o.meter; const k = interpolate(t, [T(m.at), T(m.at) + m.d], [m.from, m.to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
        return <div style={{position: 'absolute', left: 110, right: 110, top: Math.min(720, H - 200), opacity: pop(m.at, 14)}}>
          <div style={{fontSize: 44, fontWeight: 800, color: '#fff', textAlign: 'center', marginBottom: 14, textShadow: '0 3px 10px rgba(0,0,0,.4)'}}>{m.label}</div>
          <div style={{display: 'flex', alignItems: 'center', gap: 18}}>
            <span style={{fontSize: 64}}>{m.e0}</span>
            <div style={{flex: 1, height: 38, borderRadius: 19, background: 'rgba(255,255,255,.25)', overflow: 'hidden'}}>
              <div style={{width: `${k * 100}%`, height: '100%', borderRadius: 19, background: m.c, boxShadow: `0 0 24px ${m.c}`}} /></div>
            <span style={{fontSize: 64}}>{m.e1}</span></div></div>;
      })() : null}
      {o.strike ? (() => {
        const k = interpolate(t, [T(o.strike.at), T(o.strike.at) + 0.35], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const a = pop(o.strike.at - 0.5);
        return <div style={{position: 'absolute', left: 90, top: 300, width: 300, textAlign: 'center', transform: `scale(${a})`}}>
          <div style={{fontSize: 170, position: 'relative'}}>{o.strike.e}
            <div style={{position: 'absolute', left: 20, top: 95, height: 16, width: 260 * k, background: '#FF3B3B', borderRadius: 8, transform: 'rotate(-30deg)', transformOrigin: '0 50%', boxShadow: '0 0 12px #f00'}} /></div>
          <div style={{fontSize: 44, fontWeight: 800, color: '#fff', textShadow: '0 3px 10px rgba(0,0,0,.5)'}}>{o.strike.t}</div></div>;
      })() : null}
      {o.items ? <div style={{position: 'absolute', left: 30, right: 30, top: H < 600 ? 128 : o.days || o.hero ? 640 : 300, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 22}}>
        {o.items.map((it, i) => { const k = pop(it.at);
          const lit = it.hi === undefined ? 1 : interpolate(t, [T(it.hi) - 0.1, T(it.hi) + 0.15], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
          const bump = it.hi === undefined ? 0 : Math.max(0, 1 - Math.abs(t - T(it.hi) - 0.15) / 0.35);
          return (
          <div key={i} style={{width: o.items!.length > 3 ? 238 : 300, padding: '26px 8px', borderRadius: 30, background: 'rgba(255,255,255,.95)', textAlign: 'center',
            boxShadow: lit > 0.5 && it.hi !== undefined ? '0 0 0 6px #FFE14D, 0 12px 28px rgba(0,0,0,.35)' : '0 12px 28px rgba(0,0,0,.35)',
            opacity: Math.min(1, k * 1.5) * (0.55 + 0.45 * lit), filter: `grayscale(${(1 - lit) * 0.7})`,
            transform: `translateY(${(1 - k) * 80}px) scale(${(0.6 + 0.4 * k) * (1 + bump * 0.12)})`}}>
            <div style={{fontSize: 120, lineHeight: 1.1, whiteSpace: 'nowrap', ...([...it.e].filter((c) => c.codePointAt(0)! > 0x1f000).length > 1 && !it.e.includes('\u200d') ? {fontSize: 92, lineHeight: '132px'} : {})}}>{it.e}</div>
            <div style={{fontSize: 40, fontWeight: 800, color: '#222', marginTop: 6}}>{it.t}</div></div>); })}
      </div> : null}
      {o.tag ? <div style={{position: 'absolute', left: 0, right: 0, top: H - 150, textAlign: 'center', opacity: pop(o.tag.at, 14)}}>
        <span style={{display: 'inline-block', padding: '10px 34px', borderRadius: 40, background: o.tag.c ?? '#FFE14D', color: '#1a1a1a', fontSize: 50, fontWeight: 800,
          transform: `scale(${pop(o.tag.at)})`, boxShadow: '0 8px 22px rgba(0,0,0,.35)'}}>{o.tag.t}</span></div> : null}
    </div>
  );
};
const mixc = (a: string, b: string, k: number) => { const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const x = h(a), y = h(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`; };
// phone pulling a little person on strings
const Strings: React.FC<{t: number}> = ({t}) => {
  const sw = Math.sin(t * 2.6) * 26, hand = [[-110, 0], [0, -20], [110, 0]];
  return <svg width={1080} height={900} style={{position: 'absolute', left: 0, top: 0}}>
    <g transform={`translate(${540 + sw * 0.3}, 250) rotate(${Math.sin(t * 2.6) * 6})`}>
      <rect x={-120} y={-80} width={240} height={150} rx={28} fill="#111" stroke="#fff" strokeWidth={6} />
      <rect x={-100} y={-62} width={200} height={114} rx={16} fill="#4f7cff" />
      <text x={0} y={18} textAnchor="middle" fontSize={56} fill="#fff" fontWeight={800}>📱</text>
    </g>
    {hand.map(([dx, dy], i) => <line key={i} x1={540 + dx * 0.9 + sw * 0.3} y1={330} x2={540 + dx + sw} y2={560 + dy + Math.sin(t * 5 + i) * 12}
      stroke="rgba(255,255,255,.85)" strokeWidth={4} />)}
    <text x={540 + sw} y={760} textAnchor="middle" fontSize={230} transform={`rotate(${sw * 0.25}, ${540 + sw}, 660)`}>🧍</text>
  </svg>;
};
const PhoneOff: React.FC<{k: number; t: number}> = ({k, t}) => (
  <div style={{position: 'absolute', left: 390, top: 200, width: 300, height: 560, borderRadius: 50, background: '#111', border: '8px solid #444',
    boxShadow: '0 24px 50px rgba(0,0,0,.5)', overflow: 'hidden'}}>
    <div style={{position: 'absolute', inset: 14, borderRadius: 36, background: 'linear-gradient(160deg,#ff6a88,#7b5cff)', transform: `scaleY(${Math.max(0.004, 1 - k)}) scaleX(${k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1})`,
      opacity: k >= 1 ? 0 : 1}} />
    <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 120, opacity: k >= 1 ? 1 : 0,
      transform: `scale(${k >= 1 ? 1 + Math.sin(t * 4) * 0.04 : 0.5})`}}>📵</div>
  </div>);
const BreakChains: React.FC<{k: number}> = ({k}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: 260, height: 300}}>
    <div style={{position: 'absolute', left: 60, top: 100, fontSize: 150, transform: `translateX(${-k * 160}px) rotate(${-k * 40}deg)`, opacity: 1 - k * 0.3}}>⛓️</div>
    <div style={{position: 'absolute', right: 60, top: 100, fontSize: 150, transform: `translateX(${k * 160}px) rotate(${k * 40}deg)`, opacity: 1 - k * 0.3}}>⛓️</div>
    <div style={{position: 'absolute', left: 0, right: 0, top: 60, textAlign: 'center', fontSize: 220, transform: `scale(${1 + k * 0.15})`,
      filter: `drop-shadow(0 0 ${k * 40}px #ffe14d)`}}>{k > 0.5 ? '🕊️' : '📱'}</div>
  </div>);

export const Overlays: React.FC<{items: Overlay[]; splitK?: number}> = ({items, splitK}) => (
  <>
    {items.map((o, i) => {
      switch (o.type) {
        case 'confetti': return <Confetti key={i} {...o} />;
        case 'calendar': return <Calendar key={i} {...o} />;
        case 'clock': return <Clock key={i} {...o} />;
        case 'hearts': return <Hearts key={i} {...o} />;
        case 'phone': return <Phone key={i} {...o} />;
        case 'notify': return <Notify key={i} {...o} />;
        case 'xlist': return <XList key={i} {...o} />;
        case 'dawa': return <Dawa key={i} {...o} />;
        case 'label': return <Label key={i} {...o} />;
        case 'flash': return <Flash key={i} at={o.at} dur={o.dur} color={o.color} />;
        case 'dip': return <Flash key={i} at={o.at} dur={o.dur} dip />;
        case 'feed': return <Feed key={i} {...o} />;
        case 'trophy': return <Trophy key={i} {...o} />;
        case 'vhs': return <VHS key={i} {...o} />;
        case 'sticker': return <Sticker key={i} {...o} />;
        case 'glow': return <Glow key={i} {...o} />;
        case 'endcard': return <EndCard key={i} {...o} />;
        case 'puppet': return <Puppet key={i} {...o} />;
        case 'screentime': return <ScreenTime key={i} {...o} />;
        case 'chains': return <Chains key={i} {...o} />;
        case 'leak': return <Leak key={i} {...o} />;
        case 'clip': return <ClipFull key={i} {...o} />;
        case 'panel': return <Panel key={i} {...o} splitK={splitK} />;
      }
    })}
  </>
);

// Video punch-ins / shakes: returns a CSS transform for the main video at the current time.
export type Punch = {at: number; dur: number; scale: number; shake?: number};
export type PushIn = {at: number; dur: number; from: number; to: number};   // slow continuous zoom over a shot
export const punchTransform = (punches: Punch[], t: number, pushins: PushIn[] = []) => {
  let s = 1, x = 0, y = 0;
  for (const p of pushins) {
    if (t < p.at || t > p.at + p.dur) continue;
    const k = (t - p.at) / p.dur; s *= p.from + (p.to - p.from) * (0.5 - 0.5 * Math.cos(Math.PI * k));
  }
  for (const p of punches) {
    if (t < p.at || t > p.at + p.dur) continue;
    const k = (t - p.at) / p.dur;
    const e = k < 0.15 ? k / 0.15 : 1 - Math.pow((k - 0.15) / 0.85, 2) * 0.6;   // snap in, ease part way back
    s *= 1 + (p.scale - 1) * e;
    if (p.shake) { const a = p.shake * (1 - k); x += Math.sin(t * 90) * a; y += Math.cos(t * 77) * a; }
  }
  return `translate(${x}px, ${y}px) scale(${s})`;
};
