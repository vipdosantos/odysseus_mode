import { TRUSS_TYPE_LABEL, FERRO_LABEL } from '@/lib/trussTypes';
import { printLabels } from '@/lib/labelPrint';

// Chaves dos elementos editáveis da etiqueta
export const LABEL_KEYS = ['logo', 'sellerName', 'sellerPhone', 'qr', 'local', 'spec', 'adicionais', 'size', 'client', 'qty'];
// Elementos do cabeçalho (dentro do .top-section, que é girado 180°)
export const HEADER_KEYS = ['logo', 'sellerName', 'sellerPhone', 'qr', 'local'];

// Deslocamentos padrão (0 = layout original intacto)
export const DEFAULT_OFFSETS = Object.fromEntries(LABEL_KEYS.map((k) => [k, { dx: 0, dy: 0 }]));

// Junta os deslocamentos salvos do vendedor com os padrões
export function getOffsets(seller) {
  const saved = (seller && seller.label_config) || {};
  const merged = {};
  LABEL_KEYS.forEach((k) => {
    const offset = saved[k] || {};
    merged[k] = {
      dx: Number.isFinite(Number(offset.dx)) ? Number(offset.dx) : 0,
      dy: Number.isFinite(Number(offset.dy)) ? Number(offset.dy) : 0,
    };
  });
  return merged;
}

// Valores exibidos em cada elemento da etiqueta
export function getElementValues(order, item, idx, i, qty) {
  const enchLabel = order.tipo_enchimento && order.tipo_enchimento !== 'Nenhum' ? ` - ${order.tipo_enchimento}` : '';
  const trussLabel = item.truss_type ? TRUSS_TYPE_LABEL(item.truss_type) : '';
  const adics = (item.adicionais || [])
    .filter((a) => a.quantity > 0)
    .map((a) => `${a.quantity}${FERRO_LABEL(a.diametro)}/ `)
    .join('');
  return {
    local: item.local_montagem ? `L${item.local_montagem}` : `L${i + 1}`,
    sellerName: order.seller_name || '',
    sellerPhone: order.seller_phone || '',
    spec: `Laje ${trussLabel}${enchLabel}`,
    adicionais: adics,
    size: item.size || '',
    client: order.client_name || '',
    qty: `QTDE VIGOTA: ${i + 1}/${qty}`,
  };
}

// One layout for the editor and the fixed-size print document.
const LABEL_RULES = `
.page { width: 100mm; height: 48mm; position: relative; overflow: hidden; background: #fff; }
.label { width: 100mm; height: 48mm; position: relative; overflow: hidden; background: #fff; color: #000; font-family: Inter, Arial, Helvetica, sans-serif; line-height: 1.1; display: flex; flex-direction: column; padding: 1.5mm 2mm; }
.top-section { order: 1; flex: 0 0 12mm; display: flex; align-items: center; justify-content: space-between; gap: 1.5mm; border-bottom: 0.3mm solid #000; transform: rotate(180deg); }
.spacer { order: 2; flex: 1 1 auto; }
.footer { order: 3; flex: 0 0 auto; display: flex; flex-direction: column; justify-content: flex-end; }
.logo-section { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; }
.brand-logo { display: block; height: 5mm; width: auto; max-width: 26mm; object-fit: contain; }
.seller-info { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.4mm; }
.seller-name { font-size: 3.8mm; font-weight: 700; line-height: 1; text-align: center; overflow-wrap: anywhere; }
.seller-phone { font-size: 3.2mm; font-weight: 600; line-height: 1; text-align: center; white-space: nowrap; }
.qr-row { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; gap: 1.2mm; }
.local-mont { font-size: 8mm; font-weight: 800; line-height: 1; text-align: center; }
.qr { flex: 0 0 11mm; width: 11mm; height: 11mm; max-width: none; display: block; }
.spec-title { width: 100%; font-size: 4.5mm; font-weight: 800; line-height: 1.05; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.4mm; margin-bottom: 0.6mm; overflow-wrap: anywhere; }
.adicionais { width: 100%; font-size: 2.8mm; font-weight: 600; text-align: center; margin-bottom: 0.6mm; word-break: break-word; line-height: 1.05; }
.size { width: 100%; font-size: 11mm; font-weight: 800; line-height: 1; text-align: center; margin-bottom: 1mm; white-space: nowrap; }
.client { width: 100%; font-size: 3.8mm; font-weight: 600; line-height: 1.05; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.4mm; margin-bottom: 0.6mm; overflow-wrap: anywhere; }
.qty-vigota { width: 100%; font-size: 3.8mm; font-weight: 700; line-height: 1.05; text-align: center; white-space: nowrap; }
`;

export const LABEL_CSS = `
@page { size: 100mm 48mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { background: #fff; color: #000; }
${LABEL_RULES}
.page { break-after: page; }
.page:last-child { break-after: auto; }
`;

export const LABEL_CSS_SCOPED = `
.lblpv, .lblpv * { box-sizing: border-box; margin: 0; padding: 0; }
${LABEL_RULES.replace(/(^|\n)(\.[^{]+)\{/g, '$1.lblpv $2{')}
.lblpv [style*="cursor: move"]:hover { outline: 1px dashed #f59e0b; outline-offset: 2px; }
`;

// O cabeçalho é girado 180°, então o deslocamento é invertido para seguir o arrasto
export function offsetTranslate(offsets, key) {
  const o = offsets[key] || { dx: 0, dy: 0 };
  const sign = HEADER_KEYS.includes(key) ? -1 : 1;
  return `translate(${(o.dx || 0) * sign}mm,${(o.dy || 0) * sign}mm)`;
}

function tf(offsets, k) {
  const o = offsets[k] || { dx: 0, dy: 0 };
  // Sem deslocamento: não aplica transform (mantém o layout original intacto)
  if (!o.dx && !o.dy) return '';
  return `transform:${offsetTranslate(offsets, k)};`;
}

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));

// Preserve literal order text and seller offsets in both renderers.
export function renderLabelHtml(values, offsets, qrUrl, logoUrl) {
  const text = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, escapeHtml(value)]));
  return `<div class="page"><div class="label">
    <div class="top-section">
      <div class="logo-section" data-key="logo" style="${tf(offsets, 'logo')}"><img src="${escapeHtml(logoUrl)}" class="brand-logo" alt="Logo" /></div>
      <div class="seller-info">
        <div class="seller-name" data-key="sellerName" style="${tf(offsets, 'sellerName')}">${text.sellerName}</div>
        <div class="seller-phone" data-key="sellerPhone" style="${tf(offsets, 'sellerPhone')}">${text.sellerPhone}</div>
      </div>
      <div class="qr-row">
        <span class="local-mont" data-key="local" style="${tf(offsets, 'local')}">${text.local}</span>
        <img src="${escapeHtml(qrUrl)}" class="qr" data-key="qr" style="${tf(offsets, 'qr')}" alt="QR Code" />
      </div>
    </div>
    <div class="spacer"></div>
    <div class="footer">
      <div class="spec-title" data-key="spec" style="${tf(offsets, 'spec')}">${text.spec}</div>
      <div class="adicionais" data-key="adicionais" style="${tf(offsets, 'adicionais')}">${text.adicionais}</div>
      <div class="size" data-key="size" style="${tf(offsets, 'size')}">${text.size}</div>
      <div class="client" data-key="client" style="${tf(offsets, 'client')}">${text.client}</div>
      <div class="qty-vigota" data-key="qty" style="${tf(offsets, 'qty')}">${text.qty}</div>
    </div>
  </div></div>`;
}

// Each label is one 100 × 48 mm landscape page, with no application A4 rules.
export function printLabelHtml(labelsHtml) {
  return printLabels(labelsHtml, LABEL_CSS);
}