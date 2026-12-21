const integer = new Intl.NumberFormat('de-AT', { maximumFractionDigits: 0 });
const euro = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' });
const percent = new Intl.NumberFormat('de-AT', { style: 'percent', maximumFractionDigits: 1 });
const shortDate = new Intl.DateTimeFormat('de-AT', { dateStyle: 'medium', timeZone: 'UTC' });

export function weekForVienna(offset = 0, now = new Date()) {
  if (!Number.isInteger(offset) || offset > 0) throw new RangeError('Ungültige Kalenderwoche');
  const components = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vienna', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const component = key => Number(components.find(part => part.type === key).value);
  const date = new Date(Date.UTC(component('year'), component('month') - 1, component('day')));
  const start = new Date(date);
  start.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7 + offset * 7);
  const sunday = new Date(start);
  sunday.setUTCDate(start.getUTCDate() + 6);
  const range = shortDate.formatRange(start, sunday);
  const iso = d => d.toISOString().slice(0, 10);
  return { start: iso(start), label: range, isCurrent: offset === 0, asOf: iso(date) };
}

const format = (value, formatter) => Number.isFinite(value) ? formatter.format(value) : '–';

export function metricTiles(kind, model) {
  if (kind === 'judith') return [
    ['Erfasste Tortenanfragen', format(model.inquiries, integer)],
    ['Davon bestätigt oder abgeholt', format(model.confirmed, integer)],
    ['Abschlussquote dieser Anfragen', format(model.conversion, percent)]
  ];
  if (kind === 'friedrich') return [
    ['Kassenumsatz brutto', format(model.grossRevenue, euro)],
    ['Bons aus Tagesabschlüssen', format(model.receiptCount, integer)],
    ['Bruttoumsatz pro Bon', format(model.averageReceipt, euro)]
  ];
  return [];
}

export function mountWeeklyChef({ root, load }) {
  const section = root.getElementById('weeklyChef');
  const period = root.getElementById('weeklyChefPeriod');
  const grid = root.getElementById('weeklyChefMetrics');
  const status = root.getElementById('weeklyChefStatus');
  const prev = root.getElementById('weeklyChefPrev');
  const next = root.getElementById('weeklyChefNext');
  let kind;
  let member;
  let offset = 0;
  let request = 0;

  async function render() {
    const currentRequest = ++request;
    grid.replaceChildren();
    section.hidden = !kind;
    if (!kind) {
      status.textContent = '';
      return;
    }
    const week = weekForVienna(offset);
    period.textContent = week.label + (offset === 0 ? ' · laufende Woche' : '');
    next.disabled = offset === 0;
    prev.disabled = offset <= -12;
    status.textContent = 'Wochendaten werden geladen …';
    let data;
    try {
      data = await load(kind, { member, offset, week });
    } catch {
      data = { status: 'unavailable' };
    }
    if (currentRequest !== request) return;
    if (data?.status !== 'ok') {
      status.textContent = data?.status === 'no_data'
        ? 'Für diese Woche sind keine Daten vorhanden.'
        : 'Wochendaten derzeit nicht verfügbar.';
      return;
    }
    for (const [label, value] of metricTiles(kind, data)) {
      const tile = root.createElement('div');
      tile.className = 'metric';
      const small = root.createElement('small');
      small.textContent = label;
      const strong = root.createElement('strong');
      strong.textContent = value;
      tile.append(small, strong);
      grid.append(tile);
    }
    status.textContent = kind === 'judith'
      ? 'In Judith AI in dieser Woche erfasst (inkl. Archiv). Der Auftragsstatus kann sich später ändern.'
      : (data.recordedDays == null ? 'Basis: erfasste Kassenabschlüsse.' : data.recordedDays + ' Tage mit erfasstem Kassenabschluss.') +
        ' Fehlende Tage können Ruhetage oder fehlende Importe sein.';
  }

  prev.addEventListener('click', () => { if (kind && offset > -12) { offset--; void render(); } });
  next.addEventListener('click', () => { if (kind && offset < 0) { offset++; void render(); } });
  return {
    select(selectedMember) {
      member = selectedMember;
      const name = selectedMember?.businesses?.name;
      kind = selectedMember?.role === 'owner' && typeof name === 'string'
        ? (/judith/i.test(name) ? 'judith' : /friedrich/i.test(name) && !/park/i.test(name) ? 'friedrich' : null)
        : null;
      offset = 0;
      void render();
    }
  };
}

function readNumber(value) {
  if (typeof value !== 'number' && (typeof value !== 'string' || value.trim() === '')) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export async function fetchWeeklyChef(db, kind, week) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week?.start || '')) return { status: 'unavailable' };
  const last = new Date(week.start + 'T12:00:00Z');
  last.setUTCDate(last.getUTCDate() + 7);
  const end = last.toISOString().slice(0, 10);
  const args = { p_start: week.start };
  const rpc = kind === 'judith' ? 'judith_week_scorecard' : kind === 'friedrich' ? 'friedrich_week_scorecard' : null;
  if (!rpc) return { status: 'unavailable' };
  if (kind === 'friedrich') args.p_end = end;
  const { data, error } = await db.rpc(rpc, args);
  if (error || !Array.isArray(data) || data.length !== 1) return { status: 'unavailable' };
  const row = data[0];
  if (kind === 'judith') {
    const inquiries = readNumber(row.inquiries), confirmed = readNumber(row.confirmed);
    if (!Number.isSafeInteger(inquiries) || !Number.isSafeInteger(confirmed) || confirmed < 0 || inquiries < confirmed) return { status: 'unavailable' };
    return { status: 'ok', inquiries, confirmed, conversion: inquiries > 0 ? confirmed / inquiries : null };
  }
  const closingCount = readNumber(row.closing_count);
  if (closingCount === 0) return { status: 'no_data' };
  if (!Number.isSafeInteger(closingCount) || closingCount < 1) return { status: 'unavailable' };
  return {
    status: 'ok', closingCount, recordedDays: readNumber(row.recorded_days), grossRevenue: readNumber(row.gross_revenue),
    receiptCount: readNumber(row.receipt_count), averageReceipt: readNumber(row.average_receipt),
  };
}
