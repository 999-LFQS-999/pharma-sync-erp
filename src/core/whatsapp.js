export function formatCurrency(amount, symbol = 'Bs.') {
  const num = Number(amount || 0);
  return `${symbol} ${num.toFixed(2)}`;
}

export function sanitizePhoneNumber(phone) {
  return String(phone || '').replace(/\D+/g, '');
}

export function buildWhatsAppOrderMessage({
  items,
  pharmacyName = 'Farmacia PharmaSync Central',
  customerName = '',
  customerNote = '',
  currencySymbol = 'Bs.',
}) {
  if (!Array.isArray(items) || items.length === 0) {
    return `Hola ${pharmacyName}, quiero consultar disponibilidad de medicamentos.`;
  }

  const lines = [
    `Hola *${pharmacyName}*, deseo confirmar el siguiente pedido:`,
    '',
  ];

  let total = 0;
  let hasPrescriptionItem = false;

  items.forEach((item, index) => {
    const qty = Number(item.qty || 1);
    const price = Number(item.salePrice || item.price || 0);
    const subtotal = qty * price;
    total += subtotal;
    if (item.requiresPrescription) hasPrescriptionItem = true;
    const rxTag = item.requiresPrescription ? ' [Requiere Receta]' : '';
    lines.push(
      `${index + 1}. *${item.name}* (${item.sku || item.id}) x${qty} — ${formatCurrency(subtotal, currencySymbol)}${rxTag}`
    );
  });

  lines.push('');
  lines.push(`*Total estimado:* ${formatCurrency(total, currencySymbol)}`);

  if (customerName && customerName.trim()) {
    lines.push(`*Cliente:* ${customerName.trim()}`);
  }
  if (customerNote && customerNote.trim()) {
    lines.push(`*Nota / Entrega:* ${customerNote.trim()}`);
  }
  if (hasPrescriptionItem) {
    lines.push('');
    lines.push('Nota: Incluyo producto(s) bajo receta médica. Adjuntaré foto de la receta en este chat.');
  }

  return lines.join('\n');
}

export function buildWhatsAppUrl(phone, message) {
  const cleanPhone = sanitizePhoneNumber(phone);
  const encoded = encodeURIComponent(message || '');
  return cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
