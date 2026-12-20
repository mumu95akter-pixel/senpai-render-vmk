// GTA 6 / violent media: one muted pre-baked clip per slot + word-synced text overlays + one premixed audio.
// Accent #FF7A3D on #0E0F12, white text, science cards blue #5AA9FF, never neon.
// Fonts: Inter + Playfair Display from @remotion/google-fonts only.
import React from 'react';
import { AbsoluteFill, Audio, Easing, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadSerif } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as loadSans } from '@remotion/google-fonts/Inter';

const { fontFamily: serif } = loadSerif('italic', { weights: ['400', '500'], subsets: ['latin'] });
const { fontFamily: sans } = loadSans('normal', { weights: ['400', '600', '800'], subsets: ['latin'] });

const BG = '#0E0F12';
const ACC = '#FF7A3D';
const SCI = '#5AA9FF';
const INK = '#FFFFFF';
const DIM = 'rgba(255,255,255,0.62)';
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const expoOut = Easing.out(Easing.exp);
const power3Out = Easing.out(Easing.cubic);
const prog = (f, a, b, e = power3Out) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: e });
const fadeOut = (f, d, n = 8) => 1 - prog(f, d - n, d, Easing.in(Easing.quad));
const money = (v) => Math.round(v).toLocaleString('en-US');

// ---------------------------------------------------------------- grounds -------------------------------------------
const CardBg = ({ kind, durF }) => {
  const f = useCurrentFrame();
  if (kind === 'black') return <AbsoluteFill style={{ background: '#000' }} />;
  const p = durF > 1 ? f / durF : 0;
  return <AbsoluteFill style={{ background: `radial-gradient(ellipse 65% 75% at ${42 + 16 * p}% 46%, #1C1D22 0%, ${BG} 62%, #08090B 100%)` }} />;
};

const Slot = ({ s }) => s.file
  ? <OffthreadVideo src={staticFile(s.file)} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  : <CardBg kind={s.card} durF={s.len} />;

// ---------------------------------------------------------------- text pieces ---------------------------------------
const T = ({ children, size = 96, color = INK, weight = 800, ls = '0.02em', style }) => (
  <div style={{ fontFamily: sans, fontWeight: weight, fontSize: size, color, letterSpacing: ls, lineHeight: 1.08,
    textTransform: 'uppercase', textShadow: '0 4px 30px rgba(0,0,0,0.55)', ...style }}>{children}</div>
);
const Center = ({ children, style }) => <AbsoluteFill style={{ justifyContent: 'center', alignItems: 'center', textAlign: 'center', ...style }}>{children}</AbsoluteFill>;
const Scrim = ({ o = 0.45 }) => <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 52%, rgba(0,0,0,${o}) 0%, rgba(0,0,0,0) 75%)` }} />;
const Low = () => <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(0,0,0,0.6) 0%, rgba(0,0,0,0) 34%)' }} />;
const High = () => <AbsoluteFill style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0) 26%)' }} />;

const Slam = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 9, expoOut);
  return <><Scrim /><Center style={{ opacity: p * fadeOut(f, d) }}>
    <T size={o.text.length > 14 ? 120 : 170} style={{ transform: `scale(${1.3 - 0.3 * p})` }}>{o.text}</T>
  </Center></>;
};
const Fade = ({ o, d }) => {
  const f = useCurrentFrame();
  return <><Scrim o={0.4} /><Center style={{ opacity: prog(f, 0, 8) * fadeOut(f, d), padding: '0 140px' }}>
    <T size={o.text.length > 22 ? 96 : 140}>{o.text}</T></Center></>;
};
const backOut = Easing.out(Easing.back(1.7));
const Big = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 10, expoOut);
  const sc = o.snap ? 0.6 + 0.4 * prog(f, 0, 12, backOut) : 1.1 - 0.1 * p;
  return <Center style={{ opacity: (o.snap ? Math.min(1, f / 3) : p) * fadeOut(f, d) }}>
    <T size={o.small ? 170 : 300} style={{ transform: `scale(${sc})`, letterSpacing: '0.04em' }}>{o.text}</T>
    <div style={{ width: 120 * p, height: 5, background: ACC, marginTop: 26 }} />
  </Center>;
};
const Small = ({ o, d }) => {
  const f = useCurrentFrame();
  return <Center style={{ opacity: prog(f, 0, 6) * fadeOut(f, d) }}><T size={44} weight={600} ls="0.38em" color={DIM}>{o.text}</T></Center>;
};
const Typing = ({ o, d }) => {
  const f = useCurrentFrame(); const n = Math.min(o.text.length, Math.floor(f / 1.3));
  return <><Scrim o={0.4} /><Center style={{ opacity: fadeOut(f, d), padding: '0 120px' }}>
    <T size={o.text.length > 24 ? 80 : 104} ls="0.05em">{o.text.slice(0, n)}<span style={{ color: ACC, opacity: Math.floor(f / 8) % 2 ? 0 : 1 }}>|</span></T>
  </Center></>;
};
const Lower = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 10);
  return <><Low /><AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'flex-start', padding: '0 120px 110px' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, opacity: p * fadeOut(f, d), transform: `translateX(${(1 - p) * -40}px)` }}>
      <div style={{ width: 8, height: 64, background: ACC }} />
      <T size={56}>{o.text}</T>
    </div>
  </AbsoluteFill></>;
};
const Top = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 10);
  return <><High /><AbsoluteFill style={{ justifyContent: 'flex-start', alignItems: 'center', paddingTop: 80, opacity: p * fadeOut(f, d) }}>
    <T size={48} weight={600} ls="0.22em">{o.text}</T>
    <div style={{ width: 80 * p, height: 4, background: ACC, marginTop: 18 }} />
  </AbsoluteFill></>;
};
const StrikeBig = ({ o, d }) => {
  const f = useCurrentFrame(); const s = prog(f, Math.min(14, d / 3), Math.min(26, d - 6));
  return <Center style={{ opacity: prog(f, 0, 8) * fadeOut(f, d) }}>
    <div style={{ position: 'relative' }}>
      <T size={150}>{o.text}</T>
      <div style={{ position: 'absolute', left: -10, top: '48%', height: 12, width: `${s * 104}%`, background: ACC }} />
    </div>
  </Center>;
};
const Wordmark = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 12, expoOut);
  return <><Scrim o={0.6} /><Center style={{ opacity: p * fadeOut(f, d, 10), paddingBottom: o.end ? 180 : 0 }}>
    <T size={o.end ? 110 : 150} ls={`${0.5 - 0.2 * p}em`}>{o.text}</T>
    <div style={{ width: 260 * p, height: 5, background: ACC, marginTop: 24 }} />
  </Center></>;
};
const Chapter = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 12);
  return <AbsoluteFill style={{ background: `rgba(14,15,18,${0.74 * p * fadeOut(f, d, 12)})` }}>
    <Center style={{ opacity: p * fadeOut(f, d, 12) }}>
      <div style={{ width: 70, height: 4, background: ACC, marginBottom: 30 }} />
      <T size={84} ls={`${0.16 - 0.04 * p}em`}>{o.text}</T>
    </Center>
  </AbsoluteFill>;
};
const Name = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 12);
  return <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 90, opacity: p * fadeOut(f, d) }}>
    <T size={84} ls="0.06em" style={{ background: 'rgba(14,15,18,0.72)', padding: '20px 50px', borderBottom: `5px solid ${ACC}` }}>{o.text}</T>
  </AbsoluteFill>;
};
const Words = ({ o, d }) => {
  const f = useCurrentFrame();
  const row = o.dots;
  return <><Scrim o={0.5} /><Center style={{ flexDirection: row ? 'row' : 'column', gap: row ? 0 : 20, opacity: fadeOut(f, d), paddingTop: o.low ? 560 : 0 }}>
    {o.words.map(([w, at], i) => {
      const p = prog(f, at - o.f0, at - o.f0 + 8, expoOut);
      return <React.Fragment key={i}>
        {row && i > 0 && <T size={100} color={ACC} style={{ opacity: p, margin: '0 30px' }}>·</T>}
        <T size={row ? 96 : 92} style={{ opacity: p, transform: `translateY(${(1 - p) * 22}px)` }}>{w}</T>
      </React.Fragment>;
    })}
  </Center></>;
};
const Count = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 36, Easing.out(Easing.quad));
  const v = o.value * p;
  const txt = o.decimals ? v.toFixed(o.decimals) : money(v);
  return <><Scrim o={0.55} /><Center style={{ opacity: prog(f, 0, 6) * fadeOut(f, d) }}>
    <T size={200} style={{ fontVariantNumeric: 'tabular-nums' }}>{o.prefix || ''}{txt}{o.suffix || ''}</T>
    <T size={46} weight={600} color={DIM} ls="0.14em" style={{ marginTop: 18 }}>{o.label}</T>
    <div style={{ width: 120, height: 5, background: o.sci ? SCI : ACC, marginTop: 22 }} />
  </Center></>;
};
// $3,000,000 -> $1,260,000
const Countdown = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 14, 70, Easing.inOut(Easing.cubic));
  const v = o.a + (o.b - o.a) * p;
  return <Center style={{ opacity: prog(f, 0, 6) * fadeOut(f, d) }}>
    <T size={56} weight={600} color={DIM} ls="0.1em" style={{ textDecoration: o.strike && p > 0.98 ? 'line-through' : 'none' }}>{o.head}</T>
    <T size={210} style={{ fontVariantNumeric: 'tabular-nums', marginTop: 20 }}>${money(v)}</T>
    <T size={44} weight={600} color={ACC} ls="0.14em" style={{ marginTop: 16, opacity: prog(f, 60, 72) }}>{o.label}</T>
  </Center>;
};
const Vs = ({ o, d }) => {
  const f = useCurrentFrame(); const k = o.at_b ? o.at_b - o.f0 : 10;
  const pa = prog(f, 0, 10), pb = prog(f, k, k + 10);
  const col = (left, big, small, p) => <div style={{ position: 'absolute', left, top: 0, width: 960, height: 1080, opacity: p,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
    <T size={124} color={INK} style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{big}</T>
    <T size={36} weight={600} color={DIM} ls="0.16em" style={{ marginTop: 16, whiteSpace: 'nowrap' }}>{small}</T>
  </div>;
  return <AbsoluteFill style={{ opacity: fadeOut(f, d) }}>
    {col(0, o.a, o.la, pa)}
    <div style={{ position: 'absolute', left: 958, top: 300, width: 4, height: 480 * pb, background: ACC }} />
    {col(960, o.b, o.lb, pb)}
  </AbsoluteFill>;
};
const Stamp = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 8, expoOut);
  return <Center style={{ opacity: Math.min(1, f / 3) * fadeOut(f, d) }}>
    <div style={{ border: `8px solid ${ACC}`, padding: '18px 46px', transform: `rotate(-8deg) scale(${1.6 - 0.6 * p})`,
      background: 'rgba(14,15,18,0.55)' }}>
      <T size={96} color={ACC} ls="0.08em">{o.text}</T>
    </div>
  </Center>;
};
const Quote = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 14);
  return <><Scrim o={0.6} /><Center style={{ opacity: p * fadeOut(f, d, 10), padding: '0 220px' }}>
    <div style={{ fontFamily: serif, fontStyle: 'italic', fontSize: o.big ? 140 : 84, color: INK, lineHeight: 1.2,
      transform: `translateY(${(1 - p) * 16}px)` }}>{o.text}</div>
    {o.source && <div style={{ fontFamily: sans, fontSize: 30, letterSpacing: '0.16em', color: o.sci ? SCI : DIM, marginTop: 44 }}>{o.source}</div>}
  </Center></>;
};
const Show = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 12);
  return <><Scrim o={0.55} /><Center style={{ opacity: p * fadeOut(f, d) }}>
    <div style={{ border: `3px solid ${ACC}`, padding: '40px 70px', background: 'rgba(14,15,18,0.72)', transform: `scale(${0.95 + 0.05 * p})` }}>
      <T size={o.text.length > 16 ? 76 : 110} ls="0.05em">{o.text}</T>
      {o.sub && <T size={34} weight={600} color={DIM} ls="0.3em" style={{ marginTop: 16 }}>{o.sub}</T>}
    </div>
  </Center></>;
};
const Era = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 8, expoOut);
  const [yr, ...rest] = o.text.split(' ');
  return <Center style={{ opacity: p * fadeOut(f, d, 4) }}>
    <T size={130} style={{ transform: `translateY(${(1 - p) * 20}px)` }}><span style={{ color: ACC }}>{yr}</span> {rest.join(' ')}</T>
  </Center>;
};
// comparison bars: [label, value, display, at]; widths relative to the largest value
const Cmp = ({ o, d }) => {
  const f = useCurrentFrame(); const col = o.sci ? SCI : ACC;
  const mx = Math.max(...o.bars.map((b) => b[1]));
  return <><Scrim o={0.6} /><Center style={{ opacity: prog(f, 0, 8) * fadeOut(f, d) }}>
    {o.title && <T size={50} weight={600} ls="0.16em" color={DIM} style={{ marginBottom: 40 }}>{o.title}</T>}
    {o.bars.map(([label, v, shown, at], i) => {
      const k = at - o.f0; const p = prog(f, k, k + 24);
      return <div key={i} style={{ display: 'flex', alignItems: 'center', width: 1640, marginTop: 34, opacity: prog(f, k, k + 6) }}>
        <T size={40} weight={600} style={{ width: 520, textAlign: 'right', paddingRight: 34 }}>{label}</T>
        <div style={{ height: 84, width: 820 * (v / mx) * p, background: i === o.hi ? col : '#5A5C64' }} />
        <T size={68} style={{ marginLeft: 26, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{shown}</T>
      </div>;
    })}
    {o.note && <T size={30} weight={600} color={DIM} ls="0.14em" style={{ marginTop: 50 }}>{o.note}</T>}
  </Center></>;
};
// columns that light up one by one: [big, small, at]
const Cols = ({ o, d }) => {
  const f = useCurrentFrame(); const col = o.sci ? SCI : ACC; const n = o.items.length;
  return <><Scrim o={0.6} /><AbsoluteFill style={{ opacity: fadeOut(f, d), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 60 }}>
    {o.items.map(([big, small, at], i) => {
      const k = at - o.f0; const p = prog(f, k, k + 10);
      return <div key={i} style={{ width: Math.min(520, 1600 / n), opacity: p, transform: `translateY(${(1 - p) * 24}px)`, textAlign: 'center',
        borderTop: `6px solid ${i === o.hi ? col : '#5A5C64'}`, paddingTop: 34 }}>
        <T size={o.size || 78}>{big}</T>
        {small && <T size={32} weight={600} color={DIM} ls="0.14em" style={{ marginTop: 18 }}>{small}</T>}
      </div>;
    })}
  </AbsoluteFill></>;
};
// name card for people we do not show: name + one line, b/w-safe, no photo
const NameCard = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 14);
  if (o.compact) return <AbsoluteFill style={{ justifyContent: o.pos === 'top' ? 'flex-start' : 'flex-end', alignItems: 'center', padding: '46px 0', opacity: p * fadeOut(f, d, 10) }}>
    <div style={{ background: 'rgba(14,15,18,0.82)', padding: '14px 46px 16px', borderBottom: `4px solid ${o.mute ? '#8A8C94' : ACC}`, textAlign: 'center' }}>
      <div style={{ fontFamily: serif, fontSize: 58, color: INK, lineHeight: 1.1 }}>{o.text}</div>
      {o.sub && <T size={22} weight={600} color={DIM} ls="0.3em" style={{ marginTop: 8 }}>{o.sub}</T>}
    </div>
  </AbsoluteFill>;
  return <Center style={{ opacity: p * fadeOut(f, d, 10) }}>
    <div style={{ width: 70 * p, height: 4, background: o.mute ? '#8A8C94' : ACC, marginBottom: 34 }} />
    <div style={{ fontFamily: serif, fontSize: o.text.length > 16 ? 110 : 140, color: INK, letterSpacing: '0.01em' }}>{o.text}</div>
    {o.sub && <T size={38} weight={600} color={DIM} ls="0.3em" style={{ marginTop: 30 }}>{o.sub}</T>}
  </Center>;
};
const Headline = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 12);
  return <><Scrim o={0.65} /><Center style={{ opacity: p * fadeOut(f, d) }}>
    <div style={{ background: '#F2F0EA', padding: '50px 80px', width: 1400, transform: `translateY(${(1 - p) * 30}px) rotate(-1deg)`,
      boxShadow: '0 30px 80px rgba(0,0,0,0.6)', textAlign: 'left' }}>
      {o.kicker && <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 28, letterSpacing: '0.2em', color: '#B0442A', marginBottom: 20 }}>{o.kicker}</div>}
      <div style={{ fontFamily: serif, fontWeight: 500, fontSize: o.text.length > 50 ? 62 : 78, color: '#141414', lineHeight: 1.15 }}>{o.text}</div>
      {o.source && <div style={{ fontFamily: sans, fontWeight: 600, fontSize: 26, letterSpacing: '0.14em', color: '#666', marginTop: 28 }}>{o.source}</div>}
    </div>
  </Center></>;
};
const Post = ({ o, d }) => {
  const f = useCurrentFrame(); const p = prog(f, 0, 12, expoOut);
  return <><Scrim o={0.65} /><Center style={{ opacity: p * fadeOut(f, d) }}>
    <div style={{ background: '#16181D', border: '2px solid #2A2D35', borderRadius: 24, padding: '46px 64px', width: 1300, textAlign: 'left',
      transform: `scale(${0.94 + 0.06 * p})` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22, marginBottom: 30 }}>
        <div style={{ width: 70, height: 70, borderRadius: 35, background: '#2E3440' }} />
        <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 34, color: DIM }}>{o.who}</div>
      </div>
      <div style={{ fontFamily: sans, fontWeight: 700, fontSize: 64, color: INK, lineHeight: 1.2 }}>{o.text}</div>
    </div>
  </Center></>;
};
const KIND = {
  slam: Slam, fade: Fade, big: Big, small: Small, typing: Typing, lower: Lower, top: Top, strikebig: StrikeBig,
  wordmark: Wordmark, chapter: Chapter, name: Name, words: Words, count: Count, countdown: Countdown, vs: Vs,
  stamp: Stamp, quote: Quote, show: Show, era: Era, cmp: Cmp, cols: Cols, namecard: NameCard, headline: Headline, post: Post,
};

// v2: text over real footage is drawn smaller and lower: [scale, transform origin]
const COMPACT = {
  lower: [0.72, '0% 100%'], namecard: [1, '50% 50%'], big: [0.42, '50% 94%'], show: [0.55, '50% 95%'], post: [0.6, '50% 96%'],
  era: [0.55, '50% 94%'], count: [0.5, '50% 95%'], cols: [0.55, '50% 96%'], words: [0.55, '50% 96%'], top: [0.8, '50% 0%'],
};

export const ViolentMediaKids = ({ slots, overlays, audio }) => (
  <AbsoluteFill style={{ background: '#000' }}>
    {slots.map((s) => (
      <Sequence key={s.slot} from={s.f0} durationInFrames={s.len} premountFor={30} name={s.slot}><Slot s={s} /></Sequence>
    ))}
    {overlays.map((o, i) => {
      const C = KIND[o.kind];
      const d = o.f1 - o.f0;
      const k = o.compact && COMPACT[o.kind];
      return <Sequence key={i} from={o.f0} durationInFrames={d} name={`${o.kind} ${o.slot}`}>
        {k ? <AbsoluteFill style={{ transform: `scale(${k[0]})`, transformOrigin: k[1] }}><C o={o} d={d} /></AbsoluteFill> : <C o={o} d={d} />}
      </Sequence>;
    })}
    {audio && <Audio src={staticFile(audio)} />}
  </AbsoluteFill>
);
