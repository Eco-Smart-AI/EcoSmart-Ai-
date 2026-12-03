import React from 'react';
import { View, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme';

interface Props {
  height?: number;
}

/**
 * Brand wave: the soft bottom edge of the tinted header.
 * One long, gentle S-curve (instead of Figma's original six small bumps, which
 * looked busy on phones). viewBox 480 x 12; drawn at 10px tall by default.
 */
const BRAND_WAVE_PATH = 'M0 0H480V3C392 3 360 11 240 11C120 11 88 6 0 6V0Z';

export const TopGreenWave: React.FC<Props> = ({ height = 10 }) => {
  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      <Svg width="100%" height={height} viewBox="0 0 480 12" preserveAspectRatio="none">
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
