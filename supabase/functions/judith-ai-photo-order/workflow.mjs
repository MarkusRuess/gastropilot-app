export function photoOrderDecision(body) {
  const name = String(body?.name || "").trim().slice(0, 180);
  const rawDate = String(body?.date || "").trim();
  const details = String(body?.details || "").trim().slice(0, 4000);
  const confirmed = body?.confirmed === true;

  if (!name || !details) {
    return { ok: false, error: "Name und Tortenbeschreibung sind erforderlich" };
  }
  if (rawDate) {
    const match = rawDate.match(/^([0-9]{4})-([0-9]{2})-([0-9]{2})$/);
    if (!match) return { ok: false, error: "Ungültiges Abhol- oder Lieferdatum" };
    const [, year, month, day] = match;
    const normalized = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
      .toISOString().slice(0, 10);
    if (normalized !== rawDate) {
      return { ok: false, error: "Ungültiges Abhol- oder Lieferdatum" };
    }
  }
  if (confirmed && !rawDate) {
    return { ok: false, error: "Für einen bestätigten Auftrag ist ein Abhol- oder Lieferdatum erforderlich" };
  }
  return {
    ok: true,
    name,
    date: rawDate || null,
    details,
    status: confirmed ? "confirmed" : "inquiry",
  };
}
