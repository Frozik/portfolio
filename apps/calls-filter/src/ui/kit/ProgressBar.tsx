import { StyleSheet, View } from 'react-native';

import { usePalette } from '../theme/AppTheme';
import { GUTTER, RADIUS } from './metrics';

const HEIGHT = 6;

/** How much of a job is done, `done` of `total`; Android reads it out as a progress bar. */
export function ProgressBar({
  done,
  total,
  testID,
}: {
  readonly done: number;
  readonly total: number;
  readonly testID?: string;
}) {
  const palette = usePalette();
  const share = total === 0 ? 0 : Math.min(done / total, 1);
  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: done }}
      style={[styles.track, { backgroundColor: palette.line }]}
    >
      <View style={[styles.fill, { backgroundColor: palette.accent, width: `${share * 100}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: HEIGHT, borderRadius: RADIUS, marginHorizontal: GUTTER, overflow: 'hidden' },
  fill: { height: HEIGHT, borderRadius: RADIUS },
});
