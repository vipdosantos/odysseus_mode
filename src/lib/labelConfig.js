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

// A composição original é vertical (48 × 100 mm) e gira inteira no papel de 100 × 48 mm.
// Assim, o rodapé fica à esquerda e o cabeçalho invertido fica à direita, como na referência.
const LABEL_RULES = `
.page { width: 100mm; height: 48mm; position: relative; overflow: hidden; background: #fff; }
.label { width: 48mm; height: 100mm; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(90deg); transform-origin: center; overflow: hidden; background: #fff; color: #000; font-family: Inter, Arial, Helvetica, sans-serif; line-height: 1.1; display: flex; flex-direction: column; align-items: center; padding: 3mm 2mm; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
.top-section { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; width: 100%; transform: rotate(180deg); margin-bottom: 2mm; }
.logo-section { width: 100%; display: flex; justify-content: center; margin-bottom: 1mm; }
.brand-logo { display: block; height: 6mm; width: auto; max-width: 100%; object-fit: contain; }
.seller-info { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.5mm; margin-bottom: 1mm; }
.seller-name { width: 100%; font-size: 4mm; font-weight: 700; text-align: center; line-height: 1; overflow-wrap: anywhere; }
.seller-phone { width: 100%; font-size: 3.5mm; font-weight: 600; text-align: center; line-height: 1; white-space: nowrap; }
.qr-row { display: flex; align-items: center; justify-content: center; gap: 2mm; width: 100%; }
.local-mont { max-width: calc(100% - 20mm); min-width: 0; font-size: 10mm; font-weight: 800; line-height: 1; text-align: center; overflow-wrap: anywhere; }
.qr { flex: 0 0 18mm; width: 18mm; height: 18mm; max-width: none; display: block; }
.spacer { flex: 1; min-height: 0; }
.footer { flex: 0 0 auto; width: 100%; }
.spec-title { width: 100%; font-size: 5mm; font-weight: 800; line-height: 1.1; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.5mm; margin-bottom: 1mm; overflow-wrap: anywhere; }
.adicionais { width: 100%; font-size: 2.8mm; font-weight: 600; text-align: center; margin-bottom: 1mm; word-break: break-word; line-height: 1.1; }
.size { width: 100%; font-size: 14mm; font-weight: 800; line-height: 1; text-align: center; margin-bottom: 2mm; white-space: nowrap; }
.client { width: 100%; font-size: 4mm; font-weight: 600; line-height: 1.1; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.5mm; margin-bottom: 1mm; overflow-wrap: anywhere; }
.qty-vigota { width: 100%; font-size: 4mm; font-weight: 700; line-height: 1.1; text-align: center; white-space: nowrap; }
`;

export const LABEL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@600;700;800&display=swap');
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
.lblpv [data-key] { cursor: move; touch-action: none; }
.lblpv [data-key]:hover { outline: 1px dashed hsl(var(--primary)); outline-offset: 2px; }
`;

// Os deslocamentos são salvos nas coordenadas visuais do papel.
// Converte para o eixo local após a rotação de 90° (rodapé) ou 270° (cabeçalho).
export function offsetTranslate(offsets, key) {
  const { dx = 0, dy = 0 } = offsets[key] || {};
  const header = HEADER_KEYS.includes(key);
  return `translate(${header ? -dy : dy}mm,${header ? dx : -dx}mm)`;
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