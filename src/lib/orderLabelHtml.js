import { base44 } from '@/api/base44Client';
import { getElementValues, renderLabelHtml } from '@/lib/labelConfig';

// Generate bounded batches, not one external image request for every label.
export async function buildOrderLabelHtml(order, offsets, logoUrl) {
  const entries = (order.items || []).flatMap((item, idx) => {
    const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
    return Array.from({ length: qty }, (_, index) => ({
      values: getElementValues(order, item, idx, index, qty),
      code: {
        pedido: String(order.order_number), item_idx: idx, tamanho: String(item.size || ''),
        unidade: index + 1, total: qty,
        id: `${order.order_number}-I${idx}-${item.size}-UN${index + 1}`,
      },
    }));
  });
  const html = [];
  for (let start = 0; start < entries.length; start += 100) {
    const batch = entries.slice(start, start + 100);
    const { data } = await base44.functions.invoke('gerarQrEtiquetas', { codes: batch.map((entry) => entry.code) });
    if (!Array.isArray(data?.images) || data.images.length !== batch.length
      || data.images.some((image) => typeof image !== 'string' || !image.startsWith('data:image/png;base64,'))) {
      throw new Error(data?.error || 'Não foi possível gerar todos os QR Codes das etiquetas.');
    }
    batch.forEach((entry, index) => html.push(renderLabelHtml(entry.values, offsets, data.images[index], logoUrl)));
  }
  return html.join('');
}