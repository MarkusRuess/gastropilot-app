import { readBankPages } from './friedrich-bank-pdf.mjs';

const clean = value => String(value ?? '').normalize('NFKC').replace(/\s+/gu, ' ').trim();
const amount = String.raw`(?:\d{1,3}(?:[. ]\d{3})+|\d+),\d{2}`;
const totals = new RegExp(`^(Gesamt|Total) EUR (${amount}) (${amount}) (${amount})$`, 'i');
const cents = value => Number(value.replace(/[., ]/g, ''));
const stop = message => { throw new Error(message + ' Nichts gespeichert oder gebucht.'); };

export function isHobexPdfName(name) {
  return /(?:\bhobex\b|(?:^|[^a-z0-9])DIS\d{4}[-_ ]\d{3})/i.test(String(name))
      && /\.pdf$/i.test(String(name));
}

function one(values, label) {
  const unique = [...new Set(values)];
  if (unique.length !== 1) stop(label + ' nicht eindeutig erkannt.');
  return unique[0];
}

export function parseHobexInvoice(pages) {
  // Supported format: the one-page Austrian DIS fee invoice, not a payout list.
  if (!Array.isArray(pages) || pages.length !== 1) stop('Noch nicht unterstütztes Hobex-PDF-Format.');
  const lines = pages[0].map(clean).filter(Boolean);
  if (!lines.some(line => /\bBrot\s*&\s*Wasser\s+RA\s+GmbH\b/i.test(line))) stop('Empfänger ist nicht eindeutig Das Friedrich.');
  const header = lines.join(' ');
  if (!/\bDisagio\b/i.test(header) || !/\bRechnungsbetrag\b/i.test(header) || !/\bVerarbeitungszeitraum\b/i.test(header)) {
    stop('Kein eindeutiger Hobex-Gebührenbeleg.');
  }
  const number = one(lines.flatMap(line => {
    const m = line.match(/^Rechnung\s+Nr\.?\s*:?\s*(DIS\d{4})\s*[-–]\s*(\d{3})[\s-]*(\d{3})$/i);
    return m ? [m[1].toUpperCase() + '-' + m[2] + ' ' + m[3]] : [];
  }), 'Rechnungsnummer');
  const date = one(lines.flatMap(line => {
    const match = line.match(/^Datum\s*:\s*(\d{2})\.(\d{2})\.(20\d{2})$/i);
    return match ? [match[3] + '-' + match[2] + '-' + match[1]] : [];
  }), 'Rechnungsdatum');
  const timestamp = Date.parse(date);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date) stop('Ungültiges Rechnungsdatum.');
  const summary = lines.filter(line => /^Gesamt EUR\b/i.test(line));
  const subtotal = lines.filter(line => /^Total EUR\b/i.test(line));
  if (summary.length !== 1 || subtotal.length !== 1) stop('Gebührensummen fehlen oder sind nicht eindeutig.');
  const read = line => {
    const match = line.match(totals);
    if (!match) stop('Gebührensummen können nicht sicher gelesen werden.');
    return match.slice(2).map(cents);
  };
  const [netCents, vatCents, grossCents] = read(summary[0]);
  if (![netCents, vatCents, grossCents].every(Number.isSafeInteger) || grossCents !== netCents + vatCents
      || read(subtotal[0]).some((value, i) => value !== [netCents, vatCents, grossCents][i])) {
    stop('Netto, Steuer und Brutto stimmen nicht überein.');
  }
  // These are fee totals, never card sales, payouts or payment-status instructions.
  return { number, date, netCents, vatCents, grossCents };
}

export async function inspectHobexPdf(blob, pdfjs) {
  if (!blob?.size || blob.size > 20 * 1024 * 1024) stop('PDF fehlt oder ist größer als 20 MB.');
  const task = pdfjs.getDocument({data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false});
  try {
    const document = await task.promise;
    if (document.numPages !== 1) stop('Noch nicht unterstütztes Hobex-PDF-Format.');
    return parseHobexInvoice(await readBankPages(document));
  } finally {
    await task.destroy();
  }
}
