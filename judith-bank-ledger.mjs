import {hashText} from './friedrich-bank-pdf.mjs';

export const JUDITH_BANK_LEDGER = 'gp_judith_bank_ledger';
const accountNames = new Map([['Volksbank', 'volksbank'], ['Raika', 'raika']]);
const isoDate = /^20\d{2}-\d{2}-\d{2}$/;
const fingerprintPattern = /^[0-9a-f]{64}$/;
const normalize = value => String(value ?? '').normalize('NFKC').replace(/\s+/gu, ' ').trim().toLowerCase();
const validDate = date => isoDate.test(date) && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
const validAmount = cents => Number.isSafeInteger(cents) && cents !== 0 && Math.abs(cents) <= 100000000000;
const dayAmount = (date, amount) => JSON.stringify([date, amount]);

// Never export bank memos or use invoice-like strings to mark a customer payment.
function safeCounterparty(value) {
  return String(value ?? '').normalize('NFKC').replace(/\bAT\d{2}(?:[\s-]*\d){16}(?!\d)/giu, '[Kontonummer entfernt]').replace(/\s+/gu, ' ').trim().slice(0, 160);
}

export async function planJudithBankLedger(statement, {ledger, legacy} = {}) {
  const account_code = accountNames.get(statement?.account);
  // Both comparisons are required. A failed fetch must never be treated as an empty history.
  if (!account_code || !Array.isArray(statement?.rows) || !statement.rows.length || !Array.isArray(ledger) || !Array.isArray(legacy)) {
    throw Error('Auszug oder Vergleichsbestand nicht vollständig geprüft.');
  }

  const storedHashes = new Set(), storedBankKeys = new Set(), legacyKeys = new Set();
  for (const row of ledger) {
    if (row.account_code !== account_code) continue;
    if (!fingerprintPattern.test(row.fingerprint) || !validDate(row.booking_date) || !validAmount(row.amount_cents)) {
      throw Error('Bankübernahme kann nicht sicher mit vorhandenen Zeilen verglichen werden.');
    }
    storedHashes.add(row.fingerprint);
    storedBankKeys.add(dayAmount(row.booking_date, row.amount_cents));
  }
  for (const row of legacy) {
    const cents = Math.round(Number(row.amount)*100);
    if (!validDate(row.booking_date) || !validAmount(cents)) {
      throw Error('Frühere Bankzeilen konnten nicht vollständig geprüft werden.');
    }
    // The old Judith importer used a common account label for both banks.
    legacyKeys.add(dayAmount(row.booking_date, cents));
  }

  const candidates = [], occurrences = new Map(), sameCounterparty = new Map();
  for (const row of statement.rows) {
    const {booking_date, value_date, amount_cents} = row;
    const counterparty = safeCounterparty(row.payee);
    const memo = normalize(row.description);
    if (!validDate(booking_date) || !validDate(value_date) || !validAmount(amount_cents) || !counterparty) {
      throw Error('Mindestens eine Buchungszeile ist nicht eindeutig lesbar.');
    }
    const fingerprint = await hashText(JSON.stringify(['judith-bank-ledger-v1', account_code, booking_date, value_date, amount_cents, normalize(counterparty), memo]));
    const candidate = {account_code, booking_date, value_date, amount_cents, counterparty, fingerprint};
    candidates.push(candidate);
    occurrences.set(fingerprint, (occurrences.get(fingerprint) || 0) + 1);
    const similarKey = JSON.stringify([booking_date, amount_cents, normalize(counterparty)]);
    sameCounterparty.set(similarKey, (sameCounterparty.get(similarKey) || 0) + 1);
  }

  const fresh = [], review = [];
  let duplicates = 0;
  for (const row of candidates) {
    const key = dayAmount(row.booking_date, row.amount_cents);
    let reason;
    if (occurrences.get(row.fingerprint) > 1) reason = 'identical_rows_in_statement';
    else if (storedHashes.has(row.fingerprint)) { duplicates++; continue; }
    else if (sameCounterparty.get(JSON.stringify([row.booking_date, row.amount_cents, normalize(row.counterparty)])) > 1) reason = 'repeated_counterparty_in_statement';
    else if (legacyKeys.has(key)) reason = 'possibly_in_existing_accounts';
    else if (storedBankKeys.has(key)) reason = 'possibly_in_bank_ledger';
    if (reason) { review.push({booking_date:row.booking_date, amount_cents:row.amount_cents, counterparty:row.counterparty, reason}); continue; }
    fresh.push(row);
  }
  return {fresh, review, duplicates};
}
