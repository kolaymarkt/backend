// The drawings on the department tiles of the start screen. Each file has the same name as its department in Medusa.

/**
 * Finds the drawing by the department's handle, like "cheese".
 * A new department has none at first, so the space above its name stays empty.
 * To give it one, put a drawing into assets/departments and add a line here.
 * The app can only use pictures that are written out like this. It can't build the file name by itself.
 * Used in: DepartmentTile.tsx.
 */
export const departmentPictures: Record<string, number | undefined> = {
  'fruit-vegetables': require('../../../assets/departments/fruit-vegetables.svg'),
  'meat-poultry': require('../../../assets/departments/meat-poultry.svg'),
  'sausages-cold-cuts': require('../../../assets/departments/sausages-cold-cuts.svg'),
  'cheese': require('../../../assets/departments/cheese.svg'),
  'dairy-eggs': require('../../../assets/departments/dairy-eggs.svg'),
  'breakfast-spreads': require('../../../assets/departments/breakfast-spreads.svg'),
  'bread-yufka-borek': require('../../../assets/departments/bread-yufka-borek.svg'),
  'pantry': require('../../../assets/departments/pantry.svg'),
  'tea-coffee': require('../../../assets/departments/tea-coffee.svg'),
  'water-drinks': require('../../../assets/departments/water-drinks.svg'),
  'snacks-sweets': require('../../../assets/departments/snacks-sweets.svg'),
  'household-cleaning': require('../../../assets/departments/household-cleaning.svg'),
};
