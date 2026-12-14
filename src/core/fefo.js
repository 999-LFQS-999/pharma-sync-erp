const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseIsoDate(iso) {
  if (!iso) return null;
  const normalized = iso.length === 10 ? `${iso}T23:59:59Z` : iso;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
}

export function classifyExpiry(expiresAt, now = Date.now()) {
  const expMs = parseIsoDate(expiresAt);
  if (expMs === null) {
    return { status: 'unknown', label: 'Sin fecha', daysRemaining: null, sellable: false };
  }
  const nowMs = typeof now === 'number' ? now : now.getTime();
  const daysRemaining = Math.ceil((expMs - nowMs) / MS_PER_DAY);

  if (daysRemaining < 0) {
    return { status: 'expired', label: 'Vencido', daysRemaining, sellable: false };
  }
  if (daysRemaining <= 30) {
    return { status: 'critical', label: `< 30d (${daysRemaining}d)`, daysRemaining, sellable: true };
  }
  if (daysRemaining <= 90) {
    return { status: 'warning', label: `< 90d (${daysRemaining}d)`, daysRemaining, sellable: true };
  }
  return { status: 'healthy', label: `${daysRemaining}d vigentes`, daysRemaining, sellable: true };
}

/**
 * Allocates requested quantity using FEFO (First Expired, First Out).
 * Strictly ignores expired lots or lots with qty <= 0.
 * Returns { allocations: [{ batchId, lotCode, expiresAt, quantity, unitCost }], updatedBatches }
 */
export function allocateFefoBatches(batches, productId, requestedQty, now = Date.now()) {
  const qty = Number(requestedQty);
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new Error('La cantidad solicitada debe ser un entero positivo.');
  }

  const eligible = batches
    .filter((b) => b.productId === productId && Number(b.qtyAvailable) > 0)
    .map((b) => ({ batch: b, expiry: classifyExpiry(b.expiresAt, now) }))
    .filter((entry) => entry.expiry.sellable)
    .sort((a, b) => {
      const aTime = parseIsoDate(a.batch.expiresAt) ?? Number.MAX_SAFE_INTEGER;
      const bTime = parseIsoDate(b.batch.expiresAt) ?? Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });

  const totalSellable = eligible.reduce((acc, entry) => acc + Number(entry.batch.qtyAvailable), 0);
  if (totalSellable < qty) {
    throw new Error(`Stock vigente insuficiente para ${productId}: disponible ${totalSellable}, requerido ${qty}.`);
  }

  let remaining = qty;
  const allocations = [];
  const deductedById = new Map();

  for (const { batch } of eligible) {
    if (remaining <= 0) break;
    const take = Math.min(Number(batch.qtyAvailable), remaining);
    allocations.push({
      batchId: batch.id,
      lotCode: batch.lotCode,
      expiresAt: batch.expiresAt,
      quantity: take,
      unitCost: Number(batch.unitCost || 0),
    });
    deductedById.set(batch.id, take);
    remaining -= take;
  }

  const updatedBatches = batches.map((b) => {
    const deduct = deductedById.get(b.id);
    if (!deduct) return b;
    return { ...b, qtyAvailable: Number(b.qtyAvailable) - deduct };
  });

  return { allocations, updatedBatches };
}

export function computeProductSummary(product, batches, now = Date.now()) {
  const productBatches = batches.filter((b) => b.productId === product.id);
  let validStock = 0;
  let expiredStock = 0;
  let nearestSellableExpiry = null;
  let nearestStatus = 'out';
  let weightedCostSum = 0;

  const sortedSellable = [];

  for (const batch of productBatches) {
    const qty = Number(batch.qtyAvailable || 0);
    if (qty <= 0) continue;
    const cls = classifyExpiry(batch.expiresAt, now);
    if (!cls.sellable) {
      expiredStock += qty;
    } else {
      validStock += qty;
      weightedCostSum += qty * Number(batch.unitCost || 0);
      sortedSellable.push({ batch, cls });
    }
  }

  sortedSellable.sort((a, b) => (a.cls.daysRemaining ?? 99999) - (b.cls.daysRemaining ?? 99999));

  if (sortedSellable.length > 0) {
    nearestSellableExpiry = sortedSellable[0].batch.expiresAt;
    nearestStatus = sortedSellable[0].cls.status;
  } else if (expiredStock > 0) {
    nearestStatus = 'expired';
  }

  const avgUnitCost = validStock > 0 ? weightedCostSum / validStock : 0;
  const isLowStock = validStock <= Number(product.minStock || 0);

  return {
    ...product,
    validStock,
    expiredStock,
    nearestSellableExpiry,
    expiryStatus: nearestStatus,
    avgUnitCost,
    isLowStock,
    batches: productBatches,
  };
}
