import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme';

interface Props {
  height?: number;
}

/**
 * Figma: Design system → 03 · Navigation → "BrandWave" (480 × 26).
 * The path is copied from the Figma export so the curve matches exactly.
 */
const BRAND_WAVE_PATH =
  'M0 0H480V25.004C480 25.004 457.453 21.103 441.5 20.219C412.25 18.599 396.717 25.016 367 25.004' +
  'C346.483 24.996 315 22.689 315 22.689C294.068 22.661 282.923 20.414 262 20.219' +
  'C226.736 19.891 208.134 25.994 173 25.004C146.422 24.255 134.081 19.723 107.5 18.985' +
  'C70.465 17.956 46.555 30.088 14 24.541C8.118 23.539 0 21.454 0 21.454V0Z';

export const TopGreenWave: React.FC<Props> = ({ height = 16 }) => {
  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      <Svg width="100%" height={height} viewBox="0 0 480 26" preserveAspectRatio="none">
        <Path d={BRAND_WAVE_PATH} fill={colors.brandTint} />
      </Svg>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: 'transparent',
  },
});

export default TopGreenWave;
