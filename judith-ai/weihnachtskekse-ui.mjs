import { COOKIE_CATALOG, cookieProduction, parseCookieOrderText, summarizeCookieOrder } from './weihnachtskekse.mjs';

const statusLabels = { confirmed: 'Bestätigt', ready: 'Fertig', collected: 'Übergeben', cancelled: 'Storniert' };
const sourceLabels = { manual: 'Manuell', photo: 'Foto', email: 'E-Mail' };
const money = new Intl.NumberFormat('de-AT', { style: 'currency', currency: 'EUR' });
const number = new Intl.NumberFormat('de-AT');
const euro = cents => money.format(cents / 100);
const weight = grams => `${number.format(grams)} g`;
const dateLabel = iso => iso.split('-').reverse().join('.');
const localDate = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const productLabel = p => `${p.name} (${weight(p.grams)})`;
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
const button = (label, action) => Object.assign(el('button', label), { type: 'button', onclick: action });

export function cookieMailSuggestion(id, text, name) {
  if (!uuid.test(id)) return null;
  const lines = parseCookieOrderText(text.slice(0, 12000).split('\n').filter(line => !/^\s*>/.test(line)).join('\n'));
  return lines.length ? { lines, id, name } : null;
}

export function mountCookieOrders(panel, { endpoint, getHeaders, extractPhoto }) {
  panel.innerHTML = `
    <h2 tabindex="-1">🍪 Weihnachtskekse</h2>
    <p>Packungen erfassen und prüfen. Erst die Bestätigung legt eine Bestellung an.</p>
    <form id="jck-form">
      <fieldset id="jck-fields" class="jck-fields">
        <legend>Bestellung erfassen</legend>
        <div class="jck-grid">
          <label>Kundenname<input name="customer_name" required maxlength="180" autocomplete="off"></label>
          <label>Abhol-/Lieferdatum<input name="due_date" type="date" required min="0001-01-01" max="9999-12-31"></label>
        </div>
        <p><label>Foto auslesen (freiwillig)<input id="jck-photo" type="file" accept="image/jpeg,image/png,image/webp"></label></p>
        <p>Fotoauswertung nutzt das bestehende KI-Budget. Ohne KI ist die manuelle Erfassung jederzeit möglich.</p>
        <div id="jck-lines" class="jck-grid"></div>
        <p id="jck-total" aria-live="polite"></p>
        <button type="submit">Bestellung bestätigen</button>
        <button type="button" id="jck-clear">Eingabe leeren</button>
      </fieldset>
    </form>
    <p id="jck-notice" role="status"></p>
    <h3>Bestellübersicht</h3>
    <form id="jck-filter" class="jck-grid">
      <label>Von<input type="date" name="from" required min="0001-01-01" max="9999-12-31"></label>
      <label>Bis<input type="date" name="until" required min="0001-01-01" max="9999-12-31"></label>
      <button type="submit">Übersicht aktualisieren</button>
    </form>
    <p id="jck-status" role="status"></p>
    <div id="jck-orders"></div>
    <h3>Produktion · noch nicht fertig</h3>
    <ul id="jck-production"></ul>`;
  const get = id => panel.querySelector('#jck-' + id);
  const form = get('form'), fieldset = get('fields'), filter = get('filter');
  const customer = form.elements.namedItem('customer_name'), due = form.elements.namedItem('due_date');
  const from = filter.elements.namedItem('from'), until = filter.elements.namedItem('until');
  const notice = get('notice'), overviewStatus = get('status');
  const today = new Date(), qtyInputs = new Map();
  from.value = localDate(new Date(today.getFullYear(), today.getMonth(), 1));
  until.value = localDate(new Date(today.getFullYear(), today.getMonth() + 1, 0));
  let draftId, mailRef = null, source = 'manual', revision = 0;
  for (const product of COOKIE_CATALOG) {
    const label = el('label', `${productLabel(product)} · ${euro(product.cents)} pro Packung`);
    const input = Object.assign(document.createElement('input'), {
      type: 'number', name: product.id, min: 0, max: 100000, step: 1, inputMode: 'numeric', placeholder: '0',
    });
    label.append(input);
    get('lines').append(label);
    qtyInputs.set(product.id, input);
  }
  function readLines() {
    return [...qtyInputs].filter(([, input]) => input.value && Number(input.value) !== 0)
      .map(([id, input]) => ({ id, quantity: Number(input.value) }));
  }
  function updateTotal() {
    const lines = readLines();
    try {
      const totals = lines.length ? summarizeCookieOrder(lines) : { totalCents: 0, totalGrams: 0 };
      get('total').textContent = `Vorschau brutto: ${euro(totals.totalCents)} · ${weight(totals.totalGrams)}`;
    } catch { get('total').textContent = 'Bitte ganze Packungsmengen eingeben.'; }
  }
  function reset() {
    form.reset();
    draftId = undefined;
    mailRef = null;
    source = 'manual';
    notice.textContent = '';
    updateTotal();
  }
  function replaceDraftAllowed() {
    return !fieldset.disabled && (!(mailRef || customer.value || due.value || readLines().length) || confirm('Die aktuelle Eingabe durch den neuen Vorschlag ersetzen?'));
  }
  function setSuggestion(lines, name = '', date = '') {
    customer.value = name.trim().slice(0, 180);
    due.value = date;
    for (const { id, quantity } of lines) qtyInputs.get(id).value = quantity;
    updateTotal();
  }
  async function rest(params, method = 'GET', body) {
    const headers = await getHeaders();
    if (!headers) throw new Error('Bitte neu anmelden.');
    const url = new URL(endpoint);
    url.search = params;
    const response = await fetch(url, { method, cache: 'no-store', headers: body ? {
      ...headers, 'Content-Type': 'application/json', Prefer: 'return=representation',
    } : headers, body: body && JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) {
      if (data.code === '23505') throw new Error('Bestellung bereits vorhanden. Bitte die Übersicht prüfen.');
      if (response.status === 401 || response.status === 403) throw new Error('Kein Zugriff. Bitte Judith-Anmeldung prüfen.');
      throw new Error(method === 'GET' ? 'Übersicht derzeit nicht verfügbar.' : 'Bestellung konnte nicht gespeichert werden.');
    }
    if (!Array.isArray(data)) throw new Error('Unerwartete Antwort. Bitte Übersicht aktualisieren.');
    return data;
  }
  async function changeStatus(order, status, control) {
    if (!confirm(`Bestellung auf „${statusLabels[status]}“ setzen?`)) return;
    const controls = [...control.parentElement.querySelectorAll('button')];
    controls.forEach(b => b.disabled = true);
    try {
      const rows = await rest(new URLSearchParams({ id: `eq.${order.id}`, status: `eq.${order.status}`, select: 'id,status' }), 'PATCH', { status });
      await load();
      if (!rows.length) overviewStatus.textContent += ' Status wurde zwischenzeitlich geändert; bitte prüfen.';
    } catch (e) {
      overviewStatus.textContent = e.message;
      controls.forEach(b => b.disabled = false);
    }
  }
  function renderOrders(orders) {
    const cards = orders.map(order => {
      const card = el('article', '');
      card.className = 'tile';
      card.append(el('strong', `${dateLabel(order.due_date)} · ${order.customer_name}`));
      card.append(el('p', `${statusLabels[order.status]} · ${sourceLabels[order.source]} · ${euro(order.total_cents)} brutto · ${weight(order.total_grams)}`));
      const list = el('ul', '');
      list.append(...order.items.map(p => el('li', `${number.format(p.quantity)} × ${productLabel(p)} · ${euro(p.quantity * p.cents)}`)));
      card.append(list);
      const actions = el('div', '');
      actions.className = 'jck-actions';
      function add(label, status) {
        const control = button(label, () => void changeStatus(order, status, control));
        actions.append(control);
      }
      if (order.status === 'confirmed') add('Als fertig markieren', 'ready');
      if (order.status === 'ready') add('Als übergeben markieren', 'collected');
      if (order.status === 'confirmed' || order.status === 'ready') add('Stornieren', 'cancelled');
      card.append(actions);
      return card;
    });
    get('orders').replaceChildren(...(cards.length ? cards : [el('p', 'Keine Bestellungen im Zeitraum.')]));
    const rows = cookieProduction(orders).map(p => el('li', `${dateLabel(p.date)} · ${productLabel(p)} · ${number.format(p.quantity)} Packungen · ${weight(p.totalGrams)}`));
    get('production').replaceChildren(...(rows.length ? rows : [el('li', 'Keine offenen Produktionsmengen im Zeitraum.')]));
  }
  async function load() {
    const current = ++revision;
    get('orders').replaceChildren();
    get('production').replaceChildren();
    if (!from.value || !until.value || from.value > until.value || !filter.checkValidity()) {
      overviewStatus.textContent = 'Bitte einen gültigen Zeitraum auswählen.';
      return;
    }
    overviewStatus.textContent = 'Bestellungen werden geladen …';
    const params = new URLSearchParams({ select: 'id,customer_name,due_date,items,total_cents,total_grams,status,source', order: 'id.asc', limit: '100' });
    params.append('due_date', 'gte.' + from.value);
    params.append('due_date', 'lte.' + until.value);
    try {
      const orders = [];
      // Keyset paging: do not silently truncate the production totals at the REST row cap.
      while (current === revision) {
        const rows = await rest(params);
        if (current !== revision) return;
        orders.push(...rows);
        if (rows.length < 100) break;
        params.set('id', 'gt.' + rows.at(-1).id);
      }
      if (current !== revision) return;
      orders.sort((a, b) => a.due_date.localeCompare(b.due_date) || a.customer_name.localeCompare(b.customer_name, 'de-AT'));
      renderOrders(orders);
      overviewStatus.textContent = `${orders.length} ${orders.length === 1 ? 'Bestellung' : 'Bestellungen'}`;
    } catch (e) { if (current === revision) overviewStatus.textContent = e.message; }
  }
  form.addEventListener('input', updateTotal);
  get('clear').addEventListener('click', reset);
  filter.addEventListener('submit', event => { event.preventDefault(); void load(); });
  filter.addEventListener('change', () => void load());
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const lines = readLines(), name = customer.value.trim(), date = due.value;
    if (fieldset.disabled) return;
    if (!name || !lines.length) { notice.textContent = 'Bitte Kundenname und mindestens eine Packung angeben.'; return; }
    try { summarizeCookieOrder(lines); } catch (e) { notice.textContent = e.message; return; }
    if (!confirm(`Weihnachtskeksbestellung für ${name} am ${dateLabel(date)} bestätigen?`)) return;
    fieldset.disabled = true;
    notice.textContent = 'Bestellung wird gespeichert …';
    try {
      const rows = await rest(new URLSearchParams({ select: 'id' }), 'POST', {
        id: draftId ||= crypto.randomUUID(), customer_name: name, due_date: date, source, mail_ref: mailRef,
        quantities: Object.fromEntries(lines.map(({ id, quantity }) => [id, quantity])),
      });
      if (rows[0]?.id !== draftId) throw new Error('Speicherung nicht bestätigt. Bitte Übersicht prüfen.');
      reset();
      notice.textContent = 'Bestellung bestätigt.';
      if (date < from.value) from.value = date;
      if (date > until.value) until.value = date;
      await load();
    } catch (e) { notice.textContent = e.message; }
    finally { fieldset.disabled = false; }
  });
  const photo = get('photo');
  photo.addEventListener('change', async () => {
    const file = photo.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !file.size || file.size > 5000000) {
      notice.textContent = 'Bitte ein JPEG-, PNG- oder WebP-Foto bis 5 MB wählen.';
      photo.value = '';
      return;
    }
    if (!replaceDraftAllowed()) { photo.value = ''; return; }
    fieldset.disabled = true;
    notice.textContent = 'Foto wird ausgelesen …';
    try {
      const image = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = () => reject(new Error('Datei konnte nicht gelesen werden.'));
        reader.readAsDataURL(file);
      });
      const data = await extractPhoto({ action: 'extract_cookie', mime: file.type, image });
      const { cookieText, name, date } = data.fields || {};
      const lines = parseCookieOrderText(cookieText);
      reset();
      source = 'photo';
      setSuggestion(lines, name, date);
      notice.textContent = lines.length ? 'Fotovorschlag übernommen. Bitte mit dem Original abgleichen und fehlende Positionen ergänzen.'
        : 'Keine eindeutigen Positionen erkannt. Bitte Packungen manuell ergänzen.';
    } catch (e) { notice.textContent = `${e.message} Die manuelle Erfassung bleibt verfügbar.`; }
    finally { photo.value = ''; fieldset.disabled = false; }
  });
  updateTotal();
  return {
    load,
    useMail(suggestion) {
      if (!replaceDraftAllowed()) return false;
      reset();
      source = 'email';
      mailRef = suggestion.id;
      setSuggestion(suggestion.lines, suggestion.name);
      notice.textContent = 'E-Mail-Vorschlag übernommen. Bitte Inhalt prüfen und fehlende Daten oder Positionen ergänzen.';
      return true;
    },
  };
}
