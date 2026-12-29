// A department on the start screen: a drawing, like a wedge of cheese, with the name below. A tap opens it.

import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { Image } from 'expo-image';
import { ShrinkOnPress } from '../../components/ShrinkOnPress';
import { shared } from '../../sharedStyles';
import { spacing } from '../../theme';
import { departmentPictures } from './departmentPictures';
import type { Category } from './productInterfaces';

/**
 * Draws one tile, as wide as the place you put it in.
 * A single long word, like "Grundnahrungsmittel", stays on one line and gets a bit smaller.
 * On two lines, the phone would cut it somewhere in the middle.
 * Used in: (shop)/index.tsx, once for every department.
 */
export function DepartmentTile({ department }: { department: Category }) {
  const isOneWord = !department.name.includes(' ');
  return (
    <Link href={{ pathname: '/category/[handle]', params: { handle: department.handle } }} asChild>
      <ShrinkOnPress>
        <View style={[shared.departmentPicture, styles.pictureBox]}>
          <Image source={departmentPictures[department.handle]} style={styles.picture} />
        </View>
        <Text style={[shared.departmentName, styles.name]} numberOfLines={isOneWord ? 1 : 2} adjustsFontSizeToFit>
          {department.name}
        </Text>
      </ShrinkOnPress>
    </Link>
  );
}

const styles = StyleSheet.create({
  pictureBox: { aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  picture: { width: '70%', aspectRatio: 1 },
  name: { marginTop: spacing.xs },
});
