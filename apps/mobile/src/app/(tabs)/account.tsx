// The Account tab. It's still empty: signing in and past orders come later.

import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { EmptyState } from '../../components/ScreenState';
import { TabHeader } from '../../components/TabHeader';
import { shared } from '../../sharedStyles';

/**
 * Shows a short text that this part comes later.
 * Top-level page, no other file imports it. Expo Router opens it with the Account tab.
 */
export default function AccountScreen() {
  const { t } = useTranslation();
  return (
    <View style={shared.screen}>
      <TabHeader title={t('nav.account')} />
      <EmptyState message={t('account.placeholder')} />
    </View>
  );
}
