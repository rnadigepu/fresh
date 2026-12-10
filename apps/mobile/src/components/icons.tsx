// Stroke icons for the app (no emoji). Decorative: the parent control carries the accessible label.
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const PATHS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  fridge: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM5 10h14M9 5v2M9 13v3',
  recipes: 'M3 11h13v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM16 13l5-2M7 7c0-1 1-1.5 1-3M11 7c0-1 1-1.5 1-3',
  list: 'M5 8h14l1 13H4zM8.5 8V6a3.5 3.5 0 0 1 7 0v2',
  bell: 'M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',
  camera:
    'M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM12 9.5a3.75 3.75 0 1 1 0 7.5 3.75 3.75 0 0 1 0-7.5z',
  receipt: 'M5 2l2 1.5L9 2l3 1.5L15 2l2 1.5L19 2v20l-2-1.5L15 22l-3-1.5L9 22l-2-1.5L5 22zM9 8h6M9 12h6M9 16h3',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  back: 'M19 12H5M11 6l-6 6 6 6',
  forward: 'M5 12h14M13 6l6 6-6 6',
  edit: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  tablet: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 19h2',
  shield: 'M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5zM8.5 12l2.5 2.5 4.5-5',
  link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  personAdd: 'M10 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM3 20c0-4 3-6 7-6 1.5 0 3 .3 4 1M18 14v6M15 17h6',
  sync: 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5',
  flash: 'M13 2L5 13h6l-1 9 8-12h-6z',
  photos:
    'M7 3h13a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM3 7v13a1 1 0 0 0 1 1h13M7 15l4-5 3 3 2-2 4 4',
  retry: 'M4 12a8 8 0 1 0 3-6.2L4 8M4 3v5h5',
  play: 'M7 4l12 8-12 8z',
  pause: 'M8 5v14M16 5v14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  utensils: 'M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 4-3 7h3zM17 10v11',
  tune: 'M4 7h9M17 7h3M15 5v4M4 12h3M11 12h9M9 10v4M4 17h11M19 17h1M17 15v4',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2',
  cart: 'M3 4h2l3 11h10l3-8H7M9 19.5h.01M17 19.5h.01M14 9v4M12 11h4',
  info: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 11v5M12 8h.01',
  sparkle: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  settings:
    'M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  steps: 'M10 6h10M10 12h10M10 18h10M4 5l1-1v4M4 12h2l-2 3h2M4 17h2v3H4',
  circle: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16z',
  checkCircle: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM8.5 12l2.5 2.5 4.5-5',
  search: 'M10.5 3a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15zM16 16l5 5',
  barcode: 'M4 5v14M7.5 5v14M10.5 5v10M13.5 5v14M17 5v10M20 5v14',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, color, size = 24 }: { name: IconName; color: string; size?: number }) {
  return (
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={PATHS[name]} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}
