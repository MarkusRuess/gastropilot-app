import { test } from 'node:test';
import assert from 'node:assert/strict';
import { invoiceNumbersForPayment } from '../supabase/functions/judith-ai-payment-inflows/invoice-numbers.mjs';

test('Erste memo returns the invoice in position two, not the bank reference or date', () => {
  assert.deepEqual(invoiceNumbersForPayment('Erste Bank Oesterreich','1000123456 / 126012345 / 01.12.2026'), ['126012345']);
  assert.deepEqual(invoiceNumbersForPayment('Erste Bank Österreich','1000123456/125012345/01.12.2026'), ['125012345']);
});
test('unclassified references are not treated as an invoice', () => {
  assert.deepEqual(invoiceNumbersForPayment('Erste Bank Oesterreich','1000123456 / 829012345 / 01.12.2026'), []);
});
test('other valid customer references stay supported and deduplicated', () => {
  assert.deepEqual(invoiceNumbersForPayment('Testfirma','Rechnung 125012345 / 126012345 / 125012345'), ['125012345','126012345']);
});
