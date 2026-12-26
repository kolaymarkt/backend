import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ProductLabel } from './label.ts';

/** Builds a label from texts: { LMIV_DE: "Salz" }. */
const labelWith = (texts: Record<string, string>) => new ProductLabel(
  Object.entries(texts).map(([attributeCode, text]) => ({ id: 1, attribute: { id: 1, attributeCode }, text })));

test('the importer is named when the manufacturer is outside the EU', () => {
  const importer = 'Import GmbH, Köln';
  const companyFor = (manufacturer: string) =>
    labelWith({ FBO_HERSTELLER: manufacturer, FBO_IMPORTEUR: importer }).responsibleCompany();

  assert.equal(companyFor('ETI Gıda Sanayi ve Ticaret A.Ş., 26110 Eskişehir'), importer);
  assert.equal(companyFor('The Coca-Cola Company'), importer);
  assert.equal(companyFor('Gazi GmbH, Stuttgart'), 'Gazi GmbH, Stuttgart');
  assert.equal(companyFor('Atlantic Grupa d.d., Zagreb, Kroatien'), 'Atlantic Grupa d.d., Zagreb, Kroatien');
});

test('if only one company is known, it is named', () => {
  assert.equal(labelWith({ FBO_HERSTELLER: 'The Coca-Cola Company' }).responsibleCompany(), 'The Coca-Cola Company');
  assert.equal(labelWith({ FBO_IMPORTEUR: 'Import GmbH, Köln' }).responsibleCompany(), 'Import GmbH, Köln');
  assert.equal(labelWith({}).responsibleCompany(), undefined);
});

test('without the German text there is no text at all', () => {
  assert.equal(labelWith({ LMIV_TR: 'Tuz' }).foodText('LMIV'), undefined);
});

test('nutrition values without "per 100 g" are left out', () => {
  assert.equal(labelWith({ NUT_NOTE: 'Zucker <0,5 g' }).nutrition(), undefined);
});
