// apps/mobile/src/theme.ts
//
// Design tokens — the single source for colour, spacing and type.
//
// Why this file exists: React Native has no CSS, so no variables, no cascade and
// no stylesheet to inherit from. Every component styles itself in isolation.
// Without a shared token file that means "#666" gets retyped in twelve screens
// and drifts; changing the brand colour becomes a find-and-replace.
//
// Rule: screens and components import from here. A raw hex or a magic number in
// a StyleSheet is a bug — if a value is missing, add it here first.

/**
 * Placeholder palette. Kolay Markt has no brand guide yet, so these are sane
 * grocery defaults (fresh green + neutral greys), NOT approved brand colours.
 * When branding lands, this object changes and nothing else does.
 */
export const colors = {
  /** Screen background. */
  background: '#FFFFFF',
  /** Cards and rows that sit on the background. */
  surface: '#FFFFFF',

  /** Primary body text. */
  text: '#111827',
  /** Secondary text: units, captions, subtitles. */
  textMuted: '#6B7280',
  /** Disabled or placeholder text. */
  textSubtle: '#9CA3AF',

  /** Hairlines and dividers. */
  border: '#E5E7EB',
  /** Filled neutral surfaces: chips, skeletons, secondary buttons. */
  fill: '#F3F4F6',

  /** Brand — primary actions, active tab, price emphasis. */
  primary: '#15803D',
  /** Text/icons placed ON primary. */
  onPrimary: '#FFFFFF',

  /** Errors and destructive actions. */
  danger: '#B91C1C',
} as const;

/**
 * Spacing scale, in points (RN's density-independent unit — not pixels).
 *
 * A scale rather than free numbers: picking from six values keeps rhythm
 * consistent across screens built weeks apart. `md` is the default gap.
 */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/** Corner radii. `pill` is deliberately huge — RN clamps it to a half-height. */
export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

/**
 * Type scale. Sizes are unitless numbers in RN, never strings with "px".
 *
 * Font weights are STRINGS ('600'), not numbers — a numeric weight is a runtime
 * error on Android. That footgun is the main reason weights live here.
 */
export const type = {
  title: { fontSize: 24, fontWeight: '700' },
  heading: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 16, fontWeight: '400' },
  bodyStrong: { fontSize: 16, fontWeight: '500' },
  price: { fontSize: 16, fontWeight: '600' },
  caption: { fontSize: 13, fontWeight: '400' },
} as const;

export const theme = { colors, spacing, radius, type } as const;
