/**
 * Read-only plan for messages fetched from the dedicated Friedrich inbox.
 * The collector must provide a trusted envelope, never values parsed from quoted mail.
 * This module performs no I/O, persists no content, and cannot send mail or book orders.
 */
const mailbox = 'pilot-eingang@dasfriedrich.at';
const normalize = x => typeof x === 'string' ? x.normalize('NFKC').trim() : '';
const dateText = value => normalize(value).slice(0, 40);
const messageKey = (folder, validity, uid) => [folder, validity, uid].join(':');
const isUid = x => Number.isSafeInteger(x) && x > 0;
const result = (type, key, details={}) => ({type,key,...details});

export function planFriedrichMail(message, {seen=new Set()}={}) {
  if (message?.mailbox !== mailbox || message?.folder !== 'INBOX') return {type:'ignored'};
  if (!isUid(message.uidValidity) || !isUid(message.uid)) return {type:'review', reason:'Quelle nicht eindeutig'};
  const key=messageKey(message.folder,message.uidValidity,message.uid);
  if (seen.has(key)) return result('duplicate',key);
  const subject=normalize(message.subject);
  const date=dateText(message.receivedAt);
  if (!subject || /^(?:(?:re|aw|wg|fw|fwd)\s*:\s*)/i.test(subject)) {
    return result('review',key,{date,reason:'Fehlender Betreff oder Antwort/Weiterleitung'});
  }
  // The number is only a lookup hint. No product details are taken from the email.
  const order=subject.match(/^\[Das Friedrich(?: Baden)?\]:\s*(?:Du hast eine neue Bestellung:\s*Nr\.|Neue Bestellung(?:\s*Nr\.)?)\s*#?\s*(\d{1,12})\s*$/i);
  if (order) return result('order_lookup',key,{date,orderNumber:order[1]});
  const docs = Array.isArray(message.attachments) && message.attachments.some(a =>
     normalize(a?.mimeType).toLowerCase()==='application/pdf' && /\.pdf$/i.test(normalize(a?.filename)));
  if (docs && /\b(?:rechnung|gebührenbeleg|honorarnote)\b/i.test(subject)) return result('invoice_review',key,{date});
  // A subject is a routing hint, never a confirmation, cancellation handling, or booking.
  if (/\b(?:tischreservierung|reservierungsanfrage|reservierung|tischanfrage)\b/i.test(subject)) {
    return result('reservation_review',key,{date});
  }
  return result('review',key,{date,reason:'Art nicht eindeutig'});
}
