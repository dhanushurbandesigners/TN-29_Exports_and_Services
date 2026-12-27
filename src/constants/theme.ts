/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const ThemeColors = {
  dark: '#12143A',
  primary: '#2552E8',
  pressed: '#1C40C5',
  cyan: '#3FE0F5',
  lime: '#C6F45D',
  coral: '#FF6B8A',
  tint: '#E5E9FF',
  accentGradientStart: '#12143A',
  accentGradientEnd: '#2552E8',
  background: '#E9ECFF',
  card: '#F7F8FF',
  text: '#12143A',
  secondaryText: '#626987',
  present: '#176B45',
  absent: '#B42342',
  late: '#815500',
  leave: '#17599E',
  holiday: '#59617A',
  border: '#D9DDF4',
  neutralTint: '#F0F1FA',
  presentTint: '#E5F4EB',
  absentTint: '#FFE8ED',
  lateTint: '#FFF2D8',
  leaveTint: '#E6F0FF',
  submittedTint: '#E9EDFF',
  scrim: 'rgba(18, 20, 58, 0.48)',
  whiteOverlayStrong: 'rgba(255, 255, 255, 0.78)',
  whiteOverlayMedium: 'rgba(255, 255, 255, 0.72)',
  whiteOverlaySubtle: 'rgba(255, 255, 255, 0.12)',
  whiteOverlayLight: 'rgba(255, 255, 255, 0.18)',
  whiteOverlayBorder: 'rgba(255, 255, 255, 0.2)',
  whiteOverlayDivider: 'rgba(255, 255, 255, 0.22)',
  whiteOverlayMuted: 'rgba(255, 255, 255, 0.22)',
  backgroundOverlay: 'rgba(233, 236, 255, 0.12)',
  backgroundOverlayLight: 'rgba(233, 236, 255, 0.18)',
  backgroundOverlayMedium: 'rgba(233, 236, 255, 0.72)',
  backgroundOverlayStrong: 'rgba(233, 236, 255, 0.86)',
} as const;

export const Colors = {
  light: {
    text: ThemeColors.text,
    background: ThemeColors.background,
    backgroundElement: ThemeColors.card,
    backgroundSelected: ThemeColors.tint,
    textSecondary: ThemeColors.secondaryText,
  },
  dark: {
    text: ThemeColors.background,
    background: ThemeColors.dark,
    backgroundElement: '#20234A',
    backgroundSelected: '#30345F',
    textSecondary: '#B8BDD8',
  },
} as const;

export const AttendancePalette = {
  primary: ThemeColors.primary,
  pressed: ThemeColors.pressed,
  dark: ThemeColors.dark,
  cyan: ThemeColors.cyan,
  lime: ThemeColors.lime,
  coral: ThemeColors.coral,
  tint: ThemeColors.tint,
  accentGradientStart: ThemeColors.accentGradientStart,
  accentGradientEnd: ThemeColors.accentGradientEnd,
  background: ThemeColors.background,
  card: ThemeColors.card,
  text: ThemeColors.text,
  secondaryText: ThemeColors.secondaryText,
  present: ThemeColors.present,
  absent: ThemeColors.absent,
  late: ThemeColors.late,
  leave: ThemeColors.leave,
  holiday: ThemeColors.holiday,
  border: ThemeColors.border,
  neutralTint: ThemeColors.neutralTint,
  presentTint: ThemeColors.presentTint,
  absentTint: ThemeColors.absentTint,
  lateTint: ThemeColors.lateTint,
  leaveTint: ThemeColors.leaveTint,
  submittedTint: ThemeColors.submittedTint,
  scrim: ThemeColors.scrim,
  whiteOverlayStrong: ThemeColors.whiteOverlayStrong,
  whiteOverlayMedium: ThemeColors.whiteOverlayMedium,
  whiteOverlaySubtle: ThemeColors.whiteOverlaySubtle,
  whiteOverlayLight: ThemeColors.whiteOverlayLight,
  whiteOverlayBorder: ThemeColors.whiteOverlayBorder,
  whiteOverlayDivider: ThemeColors.whiteOverlayDivider,
  whiteOverlayMuted: ThemeColors.whiteOverlayMuted,
  backgroundOverlay: ThemeColors.backgroundOverlay,
  backgroundOverlayLight: ThemeColors.backgroundOverlayLight,
  backgroundOverlayMedium: ThemeColors.backgroundOverlayMedium,
  backgroundOverlayStrong: ThemeColors.backgroundOverlayStrong,
  errorTint: ThemeColors.absentTint,
  successTint: ThemeColors.presentTint,
  warningTint: ThemeColors.lateTint,
  dangerBorder: '#FECACA',
  neutralText: ThemeColors.secondaryText,
  submitted: ThemeColors.leave,
  mediumPriority: ThemeColors.late,
  dangerText: ThemeColors.absent,

  deepTeal: ThemeColors.primary,
  darkTeal: ThemeColors.dark,
  champagneGold: ThemeColors.lime,
  softGold: ThemeColors.cyan,
  ivory: ThemeColors.background,
  whiteSurface: ThemeColors.card,
  primaryText: ThemeColors.text,
  error: ThemeColors.absent,
  success: ThemeColors.present,
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
