// The basic values: all colours, distances and text sizes. Change one here, and it changes in the whole app.

/**
 * Our brand colours, the same as on kolaymarkt.de. sharedStyles.ts builds the design of the app from them.
 * Need a new one? Add it here, not directly in a style.
 */
export const colors = {
  background: '#FFFFFF',

  text: '#10201A',
  textMuted: '#5B6B62',

  /** Thin lines between things. We use them instead of shadows. */
  border: '#DDE6E0',
  /** Light green areas: department tiles, the current subcategory, and the space behind a photo. */
  fill: '#E7F1EC',

  /** The dark green of the header. */
  brand: '#013E2F',
  onBrand: '#FFFFFF',
  /** For things you can tap: buttons and links. */
  primary: '#0A6A4E',
  onPrimary: '#FFFFFF',
  /** Our yellow. We use it rarely, so it stands out: for the chosen language and free delivery. */
  accent: '#FDDE09',
  onAccent: '#013E2F',

  danger: '#B91C1C',
} as const;

/** Distances in points. We only use these, so all screens feel the same. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

/** How round the corners are. */
export const radius = {
  sm: 6,
  /** For larger areas, like the department tiles. */
  md: 12,
  /** Fully round ends, like on the subcategory buttons. */
  pill: 999,
} as const;

/** All text styles. Write `fontWeight` in quotes: a plain number causes an error on Android. */
export const textStyles = {
  title: { fontSize: 22, fontWeight: '700', lineHeight: 28 },
  heading: { fontSize: 17, fontWeight: '700', lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 22 },
  bodyStrong: { fontSize: 15, fontWeight: '600', lineHeight: 20 },
  caption: { fontSize: 13, fontWeight: '400', lineHeight: 18 },

  /** The price like on a supermarket shelf: big euros, small cents. */
  price: { fontSize: 22, fontWeight: '800', lineHeight: 26 },
  priceCents: { fontSize: 13, fontWeight: '800', lineHeight: 18 },
  /** The same price on the product page, where there's more room. */
  largePrice: { fontSize: 34, fontWeight: '800', lineHeight: 40 },
  largePriceCents: { fontSize: 18, fontWeight: '800', lineHeight: 26 },

  /** The signs − and + for changing how many. */
  plusMinus: { fontSize: 24, fontWeight: '600', lineHeight: 28 },
} as const;

/** The dark green header with a back button, for the product page and the departments. */
export const headerOptions = {
  headerStyle: { backgroundColor: colors.brand },
  headerTintColor: colors.onBrand,
  headerBackButtonDisplayMode: 'minimal',
  // On iPhones, the back button is like glass and changes with what's behind it. This keeps it white on dark.
  headerUserInterfaceStyle: 'dark',
  // White clock and battery. It has to be here, because <StatusBar> has no effect on these headers.
  statusBarStyle: 'light',
} as const;
