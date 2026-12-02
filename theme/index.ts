/**
 * EcoSmart AI design tokens — taken from the Figma file
 * "Ecosmart Ai And Innovation Ltd" → 🎨 Design system → 01 · Foundations.
 *
 * Use these instead of hard-coded values. If a value changes in Figma,
 * change it here and every screen follows.
 */
import { Platform, TextStyle, ViewStyle } from 'react-native';

/* ───────────── Colour (light mode) ───────────── */
export const colors = {
  brand: '#599432',
  action: '#3F7A22', // one main green action per screen
  actionHover: '#336419',
  brandDeep: '#1A6739',
  brandTint: '#E6F4D7',
  brandWash: '#F1F8ED',
  accent: '#F8CB72', // gold: money on hold, only on deep green

  canvas: '#F3F4F6',
  surface: '#FFFFFF',
  surfaceSunken: '#F9FAFB',
  border: '#E5E7EB',

  ink: '#111827',
  inkMuted: '#5B6370',
  onAction: '#FFFFFF',
  onDeep: '#FFFFFF',

  pendingText: '#B45309',
  pendingBg: '#FEF3C7',
  successText: '#3F7A22',
  successBg: '#E6F4D7',
  neutralText: '#374151',
  neutralBg: '#F3F4F6',
  errorText: '#C62828',
  errorBg: '#FEE2E2',

  focus: '#2563EB', // also "cash out = blue"
  rating: '#E0A526',

  // Not named tokens in Figma, but used for disabled / placeholder states.
  disabled: '#9CA3AF',
} as const;

/** Dark-mode values from Figma, ready for when dark mode is built. */
export const darkColors = {
  brand: '#8FD15F',
  action: '#8FD15F',
  actionHover: '#A6DD7E',
  brandDeep: '#1F5E36',
  brandTint: '#1E3320',
  brandWash: '#17261B',
  accent: '#F8CB72',
  canvas: '#0E1511',
  surface: '#16201A',
  surfaceSunken: '#1B2620',
  border: '#2A3830',
  ink: '#EEF2EC',
  inkMuted: '#A3AEA6',
  onAction: '#0E1511',
  onDeep: '#FFFFFF',
  pendingText: '#F8CB72',
  pendingBg: '#3A2E12',
  successText: '#8FD15F',
  successBg: '#1E3320',
  neutralText: '#C9D1CC',
  neutralBg: '#22302A',
  errorText: '#F28B82',
  errorBg: '#3A1C1C',
  focus: '#60A5FA',
  rating: '#F2B94B',
  disabled: '#6B7280',
} as const;

/* ───────────── Fonts ─────────────
 * Manrope for titles and money, Inter for body and buttons.
 * Family names match the files loaded in app/_layout.tsx.
 */
// Manrope has no Naira sign (₦). On web, list Inter after Manrope so "₦" uses Inter
// instead of falling back to a serif system font. Native keeps a single family name.
const withNairaFallback = (family: string, fallback: string) =>
  Platform.OS === 'web' ? `${family}, ${fallback}, sans-serif` : family;

export const fonts = {
  manropeBold: withNairaFallback('Manrope_700Bold', 'Inter_700Bold'),
  manropeExtraBold: withNairaFallback('Manrope_800ExtraBold', 'Inter_700Bold'),
  interRegular: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interSemiBold: 'Inter_600SemiBold',
  interBold: 'Inter_700Bold',
} as const;

/* ───────────── Type styles (12, from Figma) ───────────── */
export const type = {
  amountXl: { fontFamily: fonts.manropeExtraBold, fontSize: 40, lineHeight: 44 },
  title1: { fontFamily: fonts.manropeBold, fontSize: 28, lineHeight: 34, letterSpacing: -0.5 },
  title2: { fontFamily: fonts.manropeBold, fontSize: 22, lineHeight: 28 },
  title3: { fontFamily: fonts.manropeBold, fontSize: 18, lineHeight: 24 },
  amount: { fontFamily: fonts.manropeBold, fontSize: 17, lineHeight: 22 },
  bodyLg: { fontFamily: fonts.interRegular, fontSize: 16, lineHeight: 24 },
  button: { fontFamily: fonts.interSemiBold, fontSize: 16, lineHeight: 24 },
  body: { fontFamily: fonts.interRegular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.interSemiBold, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.interRegular, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.interSemiBold, fontSize: 12, lineHeight: 16 },
  overline: { fontFamily: fonts.interSemiBold, fontSize: 11, lineHeight: 14, letterSpacing: 0.5 },
} satisfies Record<string, TextStyle>;

/* ───────────── Spacing, radius, sizes ───────────── */
export const space = { 4: 4, 8: 8, 12: 12, 16: 16, 20: 20, 24: 24, 32: 32, 48: 48 } as const;

export const radius = { tile: 8, input: 12, card: 16, sheet: 24, full: 999 } as const;

export const layout = {
  /** Mobile frames in Figma are 480px wide with 20px side padding. */
  appMaxWidth: 480,
  screenPadding: 20,
  buttonHeight: 52, // mobile
  adminButtonHeight: 40,
} as const;

/* ───────────── Elevation ───────────── */
const shadow = (y: number, blur: number, opacity: number): ViewStyle =>
  Platform.select<ViewStyle>({
    web: { boxShadow: `0px ${y}px ${blur}px rgba(18, 23, 38, ${opacity})` } as ViewStyle,
    default: {
      shadowColor: '#121726',
      shadowOffset: { width: 0, height: y },
      shadowOpacity: opacity,
      shadowRadius: blur / 2,
      elevation: Math.round(y * 1.5),
    },
  })!;

export const shadows = {
  card: shadow(2, 8, 0.06),
  raised: shadow(8, 24, 0.12),
} as const;

const theme = { colors, darkColors, fonts, type, space, radius, layout, shadows };
export default theme;
