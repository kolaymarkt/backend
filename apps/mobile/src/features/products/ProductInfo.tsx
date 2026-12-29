// Everything below the price on the product page: description, food information and product details.

import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { InfoSection } from '../../components/InfoSection';
import { InfoTable } from '../../components/InfoTable';
import { useLocale } from '../../i18n/useLocale';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';
import { FoodSection } from './FoodSection';
import { NutritionSection } from './NutritionSection';
import type { CatalogProductDetail } from './productInterfaces';
import { catalogQuery } from './productQueries';

/** The only department without food. Nobody expects allergens on a detergent. */
const NON_FOOD_DEPARTMENT = 'household-cleaning';

/**
 * Leaves out whatever we don't know, except for allergens in food: there we say so.
 * Otherwise customers could think that there aren't any.
 * Used in: product/[id].tsx, below the price.
 */
export function ProductInfo({ product }: { product: CatalogProductDetail }) {
  const { t } = useTranslation();
  const { data: departments } = useQuery(catalogQuery(useLocale()));
  const { food, originCountry, variants } = product;

  const isFood = !departments?.some(
    ({ handle, products }) => handle === NON_FOOD_DEPARTMENT && products.some(({ id }) => id === product.id)
  );

  return (
    <View>
      {product.description ? <Text style={[shared.body, styles.description]}>{product.description}</Text> : null}

      <FoodSection
        title={t('productPage.allergens')}
        text={food?.allergenNote}
        ifMissing={isFood ? t('productPage.allergensUnknown') : undefined}
      />
      <FoodSection
        title={t(isFood ? 'productPage.ingredients' : 'productPage.contents')}
        text={food?.ingredients}
      />
      {food?.nutrition ? <NutritionSection nutrition={food.nutrition} /> : null}
      <FoodSection title={t('productPage.storage')} text={food?.storage} />
      <FoodSection title={t('productPage.notes')} text={food?.notes} />

      <InfoSection title={t('productPage.details')}>
        <InfoTable
          rows={[
            [t('productPage.brand'), product.brand],
            // If we don't have a name for the country yet, we show its code, like "PL".
            [
              t('productPage.origin'),
              originCountry &&
                t(`country.${originCountry as 'de'}`, { defaultValue: originCountry.toUpperCase() }),
            ],
            [t('productPage.manufacturer'), food?.manufacturer],
            [t('productPage.barcode'), variants[0]?.ean],
          ]}
        />
      </InfoSection>
    </View>
  );
}

const styles = StyleSheet.create({
  description: { paddingBottom: spacing.lg },
});
