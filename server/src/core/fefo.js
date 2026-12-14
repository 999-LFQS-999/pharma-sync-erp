export function allocateFefoFromRows(rows, requestedQty, now = Date.now()) {
  const qty = Number(requestedQty);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('Cantidad solicitada inválida.');
  }

  const valid = rows
    .filter((r) => Number(r.qty_available) > 0 && Date.parse(String(r.expires_at)) >= now)
    .sort((a, b) => Date.parse(String(a.expires_at)) - Date.parse(String(b.expires_at)));

  const total = valid.reduce((s, r) => s + Number(r.qty_available), 0);
  if (total < qty) {
    throw new Error(`Stock vigente insuficiente: disponible ${total}, requerido ${qty}.`);
  }

  let rem = qty;
  const allocations = [];
  for (const row of valid) {
    if (rem <= 0) break;
    const take = Math.min(Number(row.qty_available), rem);
    allocations.push({
      batchId: row.id,
      lotCode: row.lot_code,
      quantity: take,
      unitCost: Number(row.unit_cost),
    });
    rem -= take;
  }
  return allocations;
}
