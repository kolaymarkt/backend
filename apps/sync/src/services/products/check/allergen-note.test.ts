import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allergenNote } from './allergen-note.ts';

test('one allergen', () => {
  assert.deepEqual(allergenNote({ allergens: ['crustaceans'], mayContain: [], allergensChecked: false }), {
    de: 'Enthält Krebstiere.', tr: 'Kabuklu deniz ürünleri içerir.', en: 'Contains crustaceans.',
  });
});

test('two allergens: only "und", no comma', () => {
  assert.deepEqual(allergenNote({ allergens: ['milk', 'gluten'], mayContain: [], allergensChecked: false }), {
    de: 'Enthält Gluten und Milch.', tr: 'Gluten ve süt içerir.', en: 'Contains gluten and milk.',
  });
});

test('three allergens: comma, then "und" before the last', () => {
  assert.deepEqual(allergenNote({ allergens: ['milk', 'crustaceans', 'gluten'], mayContain: [], allergensChecked: false }), {
    de: 'Enthält Gluten, Krebstiere und Milch.',
    tr: 'Gluten, kabuklu deniz ürünleri ve süt içerir.',
    en: 'Contains gluten, crustaceans and milk.',
  });
});

test('the order of the codes does not matter', () => {
  const a = allergenNote({ allergens: ['soy', 'egg', 'milk'], mayContain: [], allergensChecked: false });
  assert.deepEqual(allergenNote({ allergens: ['milk', 'soy', 'egg', 'egg'], mayContain: [], allergensChecked: false }), a);
});

test('traces use the German dative', () => {
  assert.deepEqual(allergenNote({ allergens: [], mayContain: ['nuts', 'peanut'], allergensChecked: false }), {
    de: 'Kann Spuren von Erdnüssen und Schalenfrüchten enthalten.',
    tr: 'Eser miktarda yer fıstığı ve sert kabuklu yemişler içerebilir.',
    en: 'May contain traces of peanuts and tree nuts.',
  });
});

test('contains and traces; a contained allergen is not repeated as a trace', () => {
  assert.equal(allergenNote({ allergens: ['gluten'], mayContain: ['gluten', 'milk'], allergensChecked: true })?.de,
    'Enthält Gluten. Kann Spuren von Milch enthalten.');
});

test('no allergens: silent until a person has checked the pack', () => {
  assert.equal(allergenNote({ allergens: [], mayContain: [], allergensChecked: false }), undefined);
  assert.equal(allergenNote({ allergens: [], mayContain: [], allergensChecked: true })?.de, 'Keine Allergene enthalten.');
});

test('traces only, checked: never claims "no allergens"', () => {
  assert.equal(allergenNote({ allergens: [], mayContain: ['mustard'], allergensChecked: true })?.en, 'May contain traces of mustard.');
});

test('an unknown code stops the sync', () => {
  assert.throws(() => allergenNote({ allergens: ['shrimp'], mayContain: [], allergensChecked: true }), /unknown allergen code: shrimp/);
});
