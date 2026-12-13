// An Erste Bank Österreich memo can contain a bank reference followed by
// the Judith invoice number and an invoice date. Keep the memo itself intact.
export function invoiceNumbersForPayment(name, detail) {
  const match = /^100\d{7}\s*\/\s*(12[56]\d{6})\s*\/\s*(\d{2})\.(\d{2})\.(20\d{2})$/.exec(detail.trim());
  if (/^Erste Bank (?:Oesterreich|Österreich)$/iu.test(name) && match) {
    const [, invoice, day, month, year] = match;
    const date = new Date(Date.UTC(+year, +month - 1, +day));
    if (date.getUTCFullYear() === +year && date.getUTCMonth() === +month - 1 && date.getUTCDate() === +day) {
      return [invoice];
    }
  }
  // Existing recognition for all other memos. Do not copy arbitrary numbers.
  const candidates = detail.match(/12[56][0-9 ]{6,12}/g) || [];
  return [...new Set(candidates.map(v => v.replaceAll(' ', '')).filter(v => /^12[56][0-9]{6,9}$/.test(v)))];
}
