// A small, still drawing of a fridge in the Firefly style, for the fridge picker (decision 0022). Same doors,
// outline and handles as the Home fridge, without magnets or motion.
import { StyleSheet, View } from 'react-native';
import { doorPanels, type DoorStyle } from '@fresh/domain';
import { fridgeArt } from '@fresh/ui';

export function FridgeMini({ style, colour, width }: { style: DoorStyle; colour: string; width: number }) {
  const height = width * 1.55;
  const gap = 2;
  return (
    <View style={{ width, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {doorPanels(style).map((p, i) => {
        const left = p.x * width + (p.x > 0 ? gap / 2 : 0);
        const top = p.y * height + (p.y > 0 ? gap / 2 : 0);
        const w = p.w * width - (p.x > 0 ? gap / 2 : 0) - (p.x + p.w < 0.999 ? gap / 2 : 0);
        const h = p.h * height - (p.y > 0 ? gap / 2 : 0) - (p.y + p.h < 0.999 ? gap / 2 : 0);
        const handleH = Math.max(10, Math.min(h * 0.35, height * 0.22));
        const freezerAbove = p.kind === 'freezer' && p.y === 0 && p.h < 1;
        return (
          <View
            key={i}
            style={[styles.door, { left, top, width: w, height: h, backgroundColor: colour, borderRadius: width * 0.08 }]}
          >
            <View
              style={[
                styles.handle,
                { height: handleH, top: freezerAbove ? h - handleH - 6 : 6 },
                p.hinge === 'right' ? { left: 3 } : { right: 3 },
              ]}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  door: { position: 'absolute', borderWidth: 2, borderColor: fridgeArt.outline, overflow: 'hidden' },
  handle: {
    position: 'absolute',
    width: 5,
    borderRadius: 3,
    backgroundColor: fridgeArt.handle,
    borderWidth: 1.5,
    borderColor: fridgeArt.outline,
  },
});
