// How the app looks: every text, button, tile and box with its colours. All components take their design from here.

import { StyleSheet } from 'react-native';
import { colors, radius, textStyles } from './theme';

/**
 * Use it like a class in CSS. If something also needs its own size or position, the component adds it:
 *
 *   <Text style={shared.heading}>Käse</Text>
 *   <Image style={[shared.photo, styles.photo]} />
 *
 * Colours, corners, lines and texts belong here. Size and position belong in the component.
 * The values themselves, like the green or the text sizes, are in theme.ts.
 * Used in: nearly every component.
 */
export const shared = StyleSheet.create({
  // ---- Texts ----

  /** The largest text: the name on the product page, the total in the cart. */
  title: { ...textStyles.title, color: colors.text },
  /** Above a group of things, like "Weißkäse" or "Allergene". */
  heading: { ...textStyles.heading, color: colors.text },
  body: { ...textStyles.body, color: colors.text },
  bodyStrong: { ...textStyles.bodyStrong, color: colors.text },
  /** Grey, for texts that shouldn't stand out, like the labels in a table. */
  mutedText: { ...textStyles.body, color: colors.textMuted },
  /** Small and grey, like "500 g" or "inkl. MwSt.". */
  smallText: { ...textStyles.caption, color: colors.textMuted },
  errorText: { ...textStyles.body, color: colors.danger },
  /** A text you can tap, like "Alle". */
  link: { ...textStyles.bodyStrong, color: colors.primary },

  // ---- Areas ----

  /** Fills the whole screen. Every page starts with it. */
  screen: { flex: 1, backgroundColor: colors.background },
  lineAbove: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  lineBelow: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  /** The light green behind a photo. You see it until the photo has loaded. */
  photo: { borderRadius: radius.sm, backgroundColor: colors.fill },
  /** Holds the place of a text while it's loading. */
  loadingLine: { borderRadius: radius.sm, backgroundColor: colors.fill },
  /** For things you can't tap, and for a total that is just being worked out again. */
  pale: { opacity: 0.4 },

  // ---- Buttons ----

  /** The green of the main button, and of the box with − 2 +. */
  button: { borderRadius: radius.sm, backgroundColor: colors.primary },
  buttonText: { ...textStyles.bodyStrong, color: colors.onPrimary },
  plusMinus: { ...textStyles.plusMinus, color: colors.onPrimary },

  // ---- Header with the languages ----

  header: { backgroundColor: colors.brand },
  headerTitle: { ...textStyles.title, color: colors.onBrand },
  language: { borderRadius: radius.sm },
  languageText: { ...textStyles.caption, fontWeight: '700', color: colors.onBrand },
  currentLanguage: { backgroundColor: colors.accent },
  currentLanguageText: { color: colors.onAccent },

  // ---- Departments and subcategories ----

  /** The light green tile behind the drawing. */
  departmentPicture: { borderRadius: radius.md, backgroundColor: colors.fill },
  departmentName: { ...textStyles.caption, fontWeight: '600', color: colors.text },
  subcategoryButton: { borderWidth: 1, borderRadius: radius.pill, borderColor: colors.border },
  currentSubcategoryButton: { borderColor: colors.fill, backgroundColor: colors.fill },
  currentSubcategoryName: { color: colors.primary },
  /** The number behind the name, like "(16)". */
  subcategoryCount: { fontWeight: '400' },

  // ---- Products ----

  productName: { ...textStyles.caption, color: colors.text },
  price: { ...textStyles.price, color: colors.text },
  priceCents: { ...textStyles.priceCents, color: colors.text },
  largePrice: { ...textStyles.largePrice, color: colors.text },
  largePriceCents: { ...textStyles.largePriceCents, color: colors.text },
  /** Its frame is always 2 wide, also when it isn't selected. Otherwise the boxes would jump with every tap. */
  sizeBox: { borderWidth: 2, borderRadius: radius.md, borderColor: colors.border },
  selectedSizeBox: { borderColor: colors.primary, backgroundColor: colors.fill },
  /** The law wants allergens to stand out among the ingredients. */
  allergen: { fontWeight: '700' },

  // ---- Cart ----

  /** The bar that shows how much is missing to the minimum order: first the empty one, then the green part. */
  minimumOrderTrack: { borderRadius: radius.pill, backgroundColor: colors.fill },
  minimumOrderBar: { borderRadius: radius.pill, backgroundColor: colors.primary },
  freeDeliveryBox: { borderRadius: radius.sm, backgroundColor: colors.accent },
  freeDeliveryText: { ...textStyles.title, color: colors.onAccent },
});
