// Stroke icons for the bottom bar (DESIGN.md: stroke SVGs, no emoji).
import { View } from 'react-native';
import Svg, { Path, Circle, Rect } from 'react-native-svg';

export type IconName = 'home' | 'fridge' | 'scan' | 'recipes' | 'savings';

type Props = { name: IconName; color: string; size?: number };

export function Icon({ name, color, size = 24 }: Props) {
  const common = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const;
  return (
    // Decorative: the parent control carries the accessible label, so hide the drawing from screen readers.
    <View aria-hidden>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {name === 'home' && <Path {...common} d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />}
        {name === 'fridge' && (
          <>
            <Rect {...common} x={5} y={2} width={14} height={20} rx={2} />
            <Path {...common} d="M5 10h14M9 5v2M9 13v3" />
          </>
        )}
        {name === 'scan' && (
          <>
            <Path
              {...common}
              d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"
            />
            <Circle {...common} cx={12} cy={12} r={3} />
          </>
        )}
        {name === 'recipes' && (
          <Path
            {...common}
            d="M4 11h16v2a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7zM8 7c0-1 1-1.5 1-3M12 7c0-1 1-1.5 1-3M16 7c0-1 1-1.5 1-3"
          />
        )}
        {name === 'savings' && (
          <>
            <Path {...common} d="M5 20c0-9 5-15 15-16-1 10-7 15-16 16" />
            <Path {...common} d="M5 20l7-7" />
          </>
        )}
      </Svg>
    </View>
  );
}
