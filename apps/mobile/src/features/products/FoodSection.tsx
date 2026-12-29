// One food text on the product page: allergens, ingredients, storage or notes.

import { Text } from 'react-native';
import { InfoSection } from '../../components/InfoSection';
import { useLocale } from '../../i18n/useLocale';
import type { FoodText } from '../../medusa/medusaInterfaces';
import { shared } from '../../sharedStyles';

interface Props {
  title: string;
  text?: FoodText;
  /** Shown if we have no text. Without it, the whole part is left out. */
  ifMissing?: string;
}

/**
 * Shows the text in the customer's language, or in German if it isn't translated. Allergens are in bold.
 * Used in: ProductInfo.tsx, for allergens, ingredients, storage and notes.
 */
export function FoodSection({ title, text, ifMissing }: Props) {
  const locale = useLocale();
  const shownText = text?.[locale] || text?.de || ifMissing;
  if (!shownText) return null;

  return (
    <InfoSection title={title}>
      <Text style={shared.body}>
        {/* The law wants allergens to stand out.
            Our data has them in capitals ("WEIZENMEHL, Zucker"), so we make words in capitals bold.
            split() returns ["", "WEIZENMEHL", ", Zucker"]: every second piece is one of those words. */}
        {shownText.split(/(\p{Lu}{3,})/u).map((piece, index) =>
          index % 2 ? (
            <Text key={index} style={shared.allergen}>
              {piece}
            </Text>
          ) : (
            piece
          )
        )}
      </Text>
    </InfoSection>
  );
}
