// The nutrition table on the product page. The law says what's in it and in which order.

import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { InfoSection } from '../../components/InfoSection';
import { InfoTable } from '../../components/InfoTable';
import { formatNumber } from '../../i18n/format';
import type { Nutrition } from '../../medusa/medusaInterfaces';
import { shared } from '../../sharedStyles';

/**
 * The values are for 100 g or 100 ml. If we don't know one, its row is left out.
 * Used in: ProductInfo.tsx.
 */
export function NutritionSection({ nutrition }: { nutrition: Nutrition }) {
  const { t } = useTranslation();

  /**
   * 34.7 and "g" become "34,7 g". A 0 is a real value and is shown, only a missing one is left out.
   * Used in: the table below, for every value.
   */
  const withUnit = (value: number | undefined, unit: string) =>
    value === undefined ? undefined : `${formatNumber(value)} ${unit}`;

  const energyValues = [withUnit(nutrition.energyKj, 'kJ'), withUnit(nutrition.energyKcal, 'kcal')];

  return (
    <InfoSection title={t(`nutrition.title_${nutrition.basis}`)}>
      <InfoTable
        rows={[
          [t('nutrition.energy'), energyValues.filter(Boolean).join(' / ')],
          [t('nutrition.fat'), withUnit(nutrition.fat, 'g')],
          [t('nutrition.saturatedFat'), withUnit(nutrition.saturatedFat, 'g')],
          [t('nutrition.carbs'), withUnit(nutrition.carbs, 'g')],
          [t('nutrition.sugars'), withUnit(nutrition.sugars, 'g')],
          [t('nutrition.protein'), withUnit(nutrition.protein, 'g')],
          [t('nutrition.salt'), withUnit(nutrition.salt, 'g')],
        ]}
      />
      {nutrition.note ? <Text style={shared.smallText}>{nutrition.note}</Text> : null}
    </InfoSection>
  );
}
