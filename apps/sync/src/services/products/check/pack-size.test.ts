import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packSize } from './pack-size.ts';

const sizeOf = (capacityUnit: number | null, unit: string) =>
  packSize({ id: 1, capacityUnit, basePriceUnit: { id: 1, code: unit } });

test('small packs are shown in g and ml, big ones in kg and l', () => {
  assert.deepEqual(sizeOf(400, 'GR'), { label: '400 g', content: { amount: 400, unit: 'g' } });
  assert.deepEqual(sizeOf(1080, 'GR'), { label: '1,08 kg', content: { amount: 1080, unit: 'g' } });
  assert.deepEqual(sizeOf(250, 'ML'), { label: '250 ml', content: { amount: 250, unit: 'ml' } });
  assert.deepEqual(sizeOf(1500, 'ML'), { label: '1,5 l', content: { amount: 1500, unit: 'ml' } });
});

test('pieces and metres', () => {
  assert.deepEqual(sizeOf(10, 'ST'), { label: '10 Stück', content: { amount: 10, unit: 'piece' } });
  assert.deepEqual(sizeOf(30, 'M'), { label: '30 m', content: { amount: 30, unit: 'm' } });
});

test('KG and L, typed in by hand, are converted to the small unit', () => {
  assert.deepEqual(sizeOf(0.4, 'KG'), { label: '400 g', content: { amount: 400, unit: 'g' } });
  assert.deepEqual(sizeOf(1, 'L'), { label: '1 l', content: { amount: 1000, unit: 'ml' } });
});

test('without an amount or with an unknown unit there is no pack size', () => {
  assert.equal(sizeOf(null, 'GR'), undefined);
  assert.equal(sizeOf(0, 'GR'), undefined);
  assert.equal(sizeOf(500, 'XY'), undefined);
});
