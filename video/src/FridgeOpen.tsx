// Fresh opening video (owner request 2026-12-10): the fridge door swings open and the food sections inside
// light up, then the camera moves into the fridge and hands over to the app's chalk background.
// Timeline at 30 fps: 0-0.5 s fridge arrives · 0.8-2 s door opens, light on · 1.2-3.3 s sections fill ·
// 3.5-5.1 s hold with the name · 5.2-6 s push into the fridge, fade to the app background.
import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont as loadDisplay } from '@remotion/google-fonts/SpaceGrotesk';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';
import { foodIconSvg } from '../../apps/mobile/src/features/stock/food-icons.generated';
import { foodColourFor } from '../../packages/domain/src/food-colours';
import { theme } from './theme';

loadDisplay('normal', { weights: ['700'], subsets: ['latin'] });
loadMono('normal', { weights: ['600'], subsets: ['latin'] });

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

// Fridge size and the moments, in seconds (converted with fps so nothing is a magic frame number).
const W = 700;
const H = 1220;
const T = {
  arrive: 0,
  doorOpen: 0.8,
  sections: 1.25,
  name: 2.6,
  exit: 5.2,
};

type Section = { label: string; items: string[]; badge?: { item: string; text: string } };
// Sections match the app's food categories; every picture is the app's own Food Icon Pack drawing.
const SHELVES: Section[] = [
  { label: 'Dairy', items: ['milk', 'cheddar', 'eggs', 'yogurt'], badge: { item: 'yogurt', text: '1d left' } },
  { label: 'Meat & fish', items: ['steak_beef', 'chicken', 'salmon'] },
  { label: 'Produce', items: ['carrot', 'tomato', 'lettuce', 'broccoli', 'apple'] },
];
const DOOR_BINS: Section[] = [
  { label: 'Drinks', items: ['orange_juice', 'sparkling_water'] },
  { label: 'Sauces', items: ['ketchup', 'mustard'] },
];

const useSec = () => {
  const { fps } = useVideoConfig();
  return (s: number) => Math.round(s * fps);
};

// ---------- layers ----------

const BgMesh: React.FC = () => {
  const frame = useCurrentFrame();
  const d1 = Math.sin(frame / 55) * 40;
  const d2 = Math.cos(frame / 70) * 36;
  return (
    <AbsoluteFill style={{ background: theme.colors.bg }}>
      <div
        style={{
          position: 'absolute', width: 1300, height: 1300, borderRadius: '50%', top: -520, left: -380 + d1,
          filter: 'blur(60px)', background: `radial-gradient(circle, ${theme.tints.green}, transparent 62%)`,
        }}
      />
      <div
        style={{
          position: 'absolute', width: 1100, height: 1100, borderRadius: '50%', bottom: -460, right: -360 - d2,
          filter: 'blur(70px)', background: `radial-gradient(circle, ${theme.tints.yellow}, transparent 64%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const Grade: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <AbsoluteFill style={{ backgroundColor: theme.colors.ink, mixBlendMode: 'soft-light', opacity: 0.06 }} />
    <AbsoluteFill
      style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.05), transparent 25%, transparent 75%, rgba(0,0,0,0.08))' }}
    />
  </AbsoluteFill>
);

const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const noise = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E")`;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none', backgroundImage: noise, backgroundSize: '220px',
        backgroundPosition: `${(frame * 7) % 220}px ${(frame * 13) % 220}px`, opacity: 0.045, mixBlendMode: 'multiply',
      }}
    />
  );
};

const Vignette: React.FC = () => (
  <AbsoluteFill
    style={{ pointerEvents: 'none', background: 'radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,0.12) 100%)' }}
  />
);

// ---------- pieces ----------

/** A food picture on its colour tile, popping in at `delay` frames. */
const FoodTile: React.FC<{ icon: string; delay: number; size: number; badge?: string }> = ({ icon, delay, size, badge }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.snappy });
  const b = spring({ frame: frame - delay - 10, fps, config: theme.spring.snappy });
  const svg = (foodIconSvg as Record<string, string>)[icon];
  return (
    <div
      style={{
        position: 'relative', width: size, height: size, borderRadius: size * 0.28,
        background: theme.tints[foodColourFor(icon)], color: theme.colors.ink,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        opacity: p, transform: `translateY(${interpolate(p, [0, 1], [26, 0])}px) scale(${interpolate(p, [0, 1], [0.6, 1])})`,
        boxShadow: '0 6px 14px -8px rgba(0,0,0,0.25)',
      }}
    >
      <div style={{ width: size * 0.78, height: size * 0.78 }} dangerouslySetInnerHTML={{ __html: svg.replace('<svg ', '<svg width="100%" height="100%" ') }} />
      {badge ? (
        <div
          style={{
            position: 'absolute', top: -12, right: -18, padding: '4px 10px', borderRadius: 999,
            background: theme.colors.amberTint, color: theme.colors.amber, fontFamily: theme.fonts.mono, fontSize: 18,
            whiteSpace: 'nowrap', opacity: b, transform: `scale(${interpolate(b, [0, 1], [0.7, 1])})`,
          }}
        >
          {badge}
        </div>
      ) : null}
    </div>
  );
};

const SectionLabel: React.FC<{ text: string; delay: number; color: string }> = ({ text, delay, color }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - delay, fps, config: theme.spring.smooth });
  return (
    <div
      style={{
        fontFamily: theme.fonts.mono, fontSize: 22, letterSpacing: 2, textTransform: 'uppercase', color,
        opacity: p, transform: `translateX(${interpolate(p, [0, 1], [-24, 0])}px)`,
      }}
    >
      {text}
    </div>
  );
};

/** The lit inside of the fridge: three shelves and a crisper drawer. */
const Interior: React.FC<{ light: number }> = ({ light }) => {
  const sec = useSec();
  const start = sec(T.sections);
  const inset = 30;
  return (
    <div
      style={{
        position: 'absolute', inset, borderRadius: 40, overflow: 'hidden', background: theme.colors.interior,
        display: 'flex', flexDirection: 'column',
      }}
    >
      {/* The fridge light: the one hero-coloured thing once the door is open. */}
      <div
        style={{
          position: 'absolute', top: -260, left: '50%', width: 760, height: 560, marginLeft: -380, borderRadius: '50%',
          background: `radial-gradient(circle, ${theme.colors.hero}, transparent 66%)`, opacity: 0.55 * light,
        }}
      />
      <div style={{ position: 'absolute', top: 14, left: '50%', width: 120, height: 10, marginLeft: -60, borderRadius: 6, background: theme.colors.hero, opacity: light }} />
      {SHELVES.map((s, i) => {
        const delay = start + i * 7;
        const crisper = i === SHELVES.length - 1;
        return (
          <div
            key={s.label}
            style={{
              position: 'relative', flex: 1, padding: crisper ? '26px 24px' : '30px 30px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 22,
              borderBottom: crisper ? 'none' : `10px solid ${theme.colors.shelf}`,
              background: crisper ? theme.colors.tile : 'transparent',
              borderTopLeftRadius: crisper ? 28 : 0, borderTopRightRadius: crisper ? 28 : 0,
              margin: crisper ? '18px 18px 18px' : 0,
            }}
          >
            <SectionLabel text={s.label} delay={delay} color={theme.colors.muted} />
            <div style={{ display: 'flex', gap: crisper ? 14 : 20 }}>
              {s.items.map((icon, j) => (
                <FoodTile key={icon} icon={icon} delay={delay + 4 + j * 4} size={crisper ? 100 : 124} badge={s.badge?.item === icon ? s.badge.text : undefined} />
              ))}
            </div>
          </div>
        );
      })}
      {/* Darkness before the light comes on. */}
      <AbsoluteFill style={{ background: theme.colors.panel, opacity: 1 - light }} />
    </div>
  );
};

/** Front of the door: ink, a long handle and the name. */
const DoorFront: React.FC = () => (
  <div
    style={{
      position: 'absolute', inset: 0, borderRadius: 56, background: theme.colors.ink, backfaceVisibility: 'hidden',
      boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.06)',
    }}
  >
    <div style={{ position: 'absolute', right: 44, top: 140, width: 22, height: 420, borderRadius: 12, background: theme.colors.panelRaised }} />
    <div style={{ position: 'absolute', left: 64, top: 80, display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ width: 18, height: 18, borderRadius: 9, background: theme.colors.hero }} />
      <div style={{ fontFamily: theme.fonts.display, fontWeight: 700, fontSize: 40, letterSpacing: 4, color: theme.colors.onInk }}>FRESH</div>
    </div>
  </div>
);

/** Inside of the door: bins for drinks and sauces. Seen once the door passes 90 degrees. */
const DoorBack: React.FC = () => {
  const sec = useSec();
  const start = sec(T.sections) + 6;
  return (
    <div
      style={{
        position: 'absolute', inset: 0, borderRadius: 56, background: theme.colors.panel, backfaceVisibility: 'hidden',
        transform: 'rotateY(180deg)', padding: '90px 40px', display: 'flex', flexDirection: 'column', gap: 70,
      }}
    >
      {DOOR_BINS.map((bin, i) => (
        <div key={bin.label} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ height: 110, borderBottom: `14px solid ${theme.colors.panelRaised}` }}>
                      </div>
        </div>
      ))}
    </div>
  );
};

const Title: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = useSec();
  const p = spring({ frame: frame - sec(T.name), fps, config: theme.spring.smooth });
  const q = spring({ frame: frame - sec(T.name) - 5, fps, config: theme.spring.smooth });
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1560, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div
        style={{
          fontFamily: theme.fonts.display, fontWeight: 700, fontSize: 96, letterSpacing: -2, lineHeight: 1.05, color: theme.colors.ink,
          opacity: p, transform: `translateY(${interpolate(p, [0, 1], [30, 0])}px) scale(${interpolate(p, [0, 1], [0.96, 1])})`,
        }}
      >
        Fresh
      </div>
      <div
        style={{
          fontFamily: theme.fonts.mono, fontSize: 28, letterSpacing: 2, textTransform: 'uppercase', color: theme.colors.muted,
          opacity: q, transform: `translateY(${interpolate(q, [0, 1], [20, 0])}px)`,
        }}
      >
        Eat what you buy
      </div>
    </div>
  );
};

// ---------- composition ----------

export const FridgeOpen: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, durationInFrames } = useVideoConfig();
  const sec = useSec();

  // Arrive: rise, scale and fade together.
  const arrive = spring({ frame: frame - sec(T.arrive), fps, config: theme.spring.smooth });
  // Door: a heavy spring to about 100 degrees, with a small settle.
  const door = spring({ frame: frame - sec(T.doorOpen), fps, config: theme.spring.door });
  const angle = interpolate(door, [0, 1], [0, -100]);
  const light = interpolate(door, [0.08, 0.35], [0, 1], clamp);
  // Camera: drifts right and back a little so the open door stays in frame.
  const pan = interpolate(door, [0, 1], [0, 150]);
  const pull = interpolate(door, [0, 1], [1, 0.86]);
  // Idle: a slow float while it holds.
  const float = Math.sin(frame / 30) * 4;
  // Exit: push into the fridge, then the app's chalk background washes over (faster than the entrance).
  const exitStart = sec(T.exit);
  const push = interpolate(frame, [exitStart, durationInFrames], [1, 3.2], { ...clamp, easing: theme.ease.inOut });
  const wash = interpolate(frame, [durationInFrames - sec(0.3), durationInFrames - 1], [0, 1], clamp);
  const titleOut = interpolate(frame, [exitStart, exitStart + sec(0.25)], [1, 0], clamp);

  const left = (width - W) / 2;
  const top = 250;

  return (
    <AbsoluteFill>
      <BgMesh />
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: `${width / 2 + pan}px ${top + H / 2}px` }}>
        <div
          style={{
            position: 'absolute', left, top, width: W, height: H, perspective: 4800,
            opacity: arrive,
            transform: `translateX(${pan}px) translateY(${interpolate(arrive, [0, 1], [70, 0]) + float}px) scale(${interpolate(arrive, [0, 1], [0.9, 1]) * pull})`,
          }}
        >
          {/* Shadow on the floor. */}
          <div style={{ position: 'absolute', left: 40, right: 40, bottom: -40, height: 60, borderRadius: '50%', background: 'rgba(0,0,0,0.18)', filter: 'blur(22px)' }} />
          {/* Body and lit inside. */}
          <div style={{ position: 'absolute', inset: 0, borderRadius: 56, background: theme.colors.ink }}>
            <Interior light={light} />
          </div>
          {/* Door, hinged on the left. */}
          <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: 'left center', transform: `rotateY(${angle}deg)` }}>
            <DoorFront />
            <DoorBack />
          </div>
        </div>
        <div style={{ opacity: titleOut }}>
          <Title />
        </div>
      </AbsoluteFill>
      <Grade />
      <Grain />
      <Vignette />
      <AbsoluteFill style={{ background: theme.colors.bg, opacity: wash }} />
    </AbsoluteFill>
  );
};
