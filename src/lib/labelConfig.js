import { TRUSS_TYPE_LABEL, FERRO_LABEL } from '@/lib/trussTypes';
import { LOGO_URL } from '@/components/layout/ModelajesLogo';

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
    merged[k] = { dx: 0, dy: 0, ...(saved[k] || {}) };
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

// CSS original da etiqueta (100mm x 48mm, etiqueta girada 90°)
export const LABEL_CSS = `
@page { size: 100mm 48mm; margin: 0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Inter', Arial, Helvetica, sans-serif; background: #fff; color: #000; }
.page { width: 100mm; height: 48mm; position: relative; overflow: hidden; page-break-after: always; break-after: page; background: #fff; }
.page:last-child { page-break-after: auto; break-after: auto; }
.label {
  width: 48mm; height: 100mm;
  position: absolute; top: 50%; left: 50%;
  transform: translate(-50%, -50%) rotate(90deg);
  transform-origin: center center;
  overflow: hidden; background: #fff;
  display: flex; flex-direction: column;
  align-items: center;
  padding: 3mm 2mm;
}
.top-section { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; width: 100%; transform: rotate(180deg); margin-bottom: 2mm; }
.logo-section { width: 100%; display: flex; justify-content: center; margin-bottom: 1mm; }
.brand-logo { height: 6mm; width: auto; }
.seller-info { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.5mm; margin-bottom: 1mm; }
.seller-name { font-size: 4mm; font-weight: 700; text-align: center; line-height: 1; }
.seller-phone { font-size: 3.5mm; font-weight: 600; text-align: center; line-height: 1; }
.qr-row { display: flex; align-items: center; justify-content: center; gap: 2mm; width: 100%; }
.local-mont { font-size: 10mm; font-weight: 800; line-height: 1; text-align: center; }
.qr { width: 18mm; height: 18mm; display: block; }
.spacer { flex: 1; }
.footer { flex: 0 0 auto; width: 100%; }
.spec-title { width: 100%; font-size: 5mm; font-weight: 800; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.5mm; margin-bottom: 1mm; }
.adicionais { width: 100%; font-size: 2.8mm; font-weight: 600; text-align: center; margin-bottom: 1mm; word-break: break-word; line-height: 1.1; }
.size { font-size: 14mm; font-weight: 800; line-height: 1; text-align: center; margin-bottom: 2mm; }
.client { font-size: 4mm; font-weight: 600; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.5mm; margin-bottom: 1mm; }
.qty-vigota { font-size: 4mm; font-weight: 700; text-align: center; }
`;

// Versão escopada da mesma CSS, para o preview dentro do app (não vaza estilos)
export const LABEL_CSS_SCOPED = `
.lblpv * { box-sizing: border-box; }
.lblpv .page { width: 100mm; height: 48mm; position: relative; overflow: hidden; background: #fff; }
.lblpv .label {
  width: 48mm; height: 100mm;
  position: absolute; top: 50%; left: 50%;
  transform: translate(-50%, -50%) rotate(90deg);
  transform-origin: center center;
  overflow: hidden; background: #fff;
  display: flex; flex-direction: column;
  align-items: center;
  padding: 3mm 2mm;
  color: #000;
}
.lblpv .top-section { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; width: 100%; transform: rotate(180deg); margin-bottom: 2mm; }
.lblpv .logo-section { width: 100%; display: flex; justify-content: center; margin-bottom: 1mm; }
.lblpv .brand-logo { height: 6mm; width: auto; }
.lblpv .seller-info { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.5mm; margin-bottom: 1mm; }
.lblpv .seller-name { font-size: 4mm; font-weight: 700; text-align: center; line-height: 1; }
.lblpv .seller-phone { font-size: 3.5mm; font-weight: 600; text-align: center; line-height: 1; }
.lblpv .qr-row { display: flex; align-items: center; justify-content: center; gap: 2mm; width: 100%; }
.lblpv .local-mont { font-size: 10mm; font-weight: 800; line-height: 1; text-align: center; }
.lblpv .qr { width: 18mm; height: 18mm; display: block; }
.lblpv .spacer { flex: 1; }
.lblpv .footer { flex: 0 0 auto; width: 100%; }
.lblpv .spec-title { width: 100%; font-size: 5mm; font-weight: 800; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.5mm; margin-bottom: 1mm; }
.lblpv .adicionais { width: 100%; font-size: 2.8mm; font-weight: 600; text-align: center; margin-bottom: 1mm; word-break: break-word; line-height: 1.1; }
.lblpv .size { font-size: 14mm; font-weight: 800; line-height: 1; text-align: center; margin-bottom: 2mm; }
.lblpv .client { font-size: 4mm; font-weight: 600; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.5mm; margin-bottom: 1mm; }
.lblpv .qty-vigota { font-size: 4mm; font-weight: 700; text-align: center; }
.lblpv [style*="cursor: move"]:hover { outline: 1px dashed #f59e0b; outline-offset: 2px; }
`;

function tf(offsets, k) {
  const o = offsets[k] || { dx: 0, dy: 0 };
  const dx = o.dx || 0;
  const dy = o.dy || 0;
  // Sem deslocamento: não aplica transform (mantém o layout original intacto)
  if (dx === 0 && dy === 0) return '';
  return `transform:translate(${dx}mm,${dy}mm);`;
}

// Monta o HTML de uma etiqueta (mesmo layout original, com deslocamentos aplicados)
export function renderLabelHtml(values, offsets, qrUrl, logoUrl) {
  return `<div class="page"><div class="label">
    <div class="top-section">
      <div class="logo-section" data-key="logo" style="${tf(offsets, 'logo')}"><img src="${logoUrl}" class="brand-logo" /></div>
      <div class="seller-info">
        <div class="seller-name" data-key="sellerName" style="${tf(offsets, 'sellerName')}">${values.sellerName}</div>
        <div class="seller-phone" data-key="sellerPhone" style="${tf(offsets, 'sellerPhone')}">${values.sellerPhone}</div>
      </div>
      <div class="qr-row">
        <span class="local-mont" data-key="local" style="${tf(offsets, 'local')}">${values.local}</span>
        <img src="${qrUrl}" class="qr" data-key="qr" style="${tf(offsets, 'qr')}" />
      </div>
    </div>
    <div class="spacer"></div>
    <div class="footer">
      <div class="spec-title" data-key="spec" style="${tf(offsets, 'spec')}">${values.spec}</div>
      <div class="adicionais" data-key="adicionais" style="${tf(offsets, 'adicionais')}">${values.adicionais}</div>
      <div class="size" data-key="size" style="${tf(offsets, 'size')}">${values.size}</div>
      <div class="client" data-key="client" style="${tf(offsets, 'client')}">${values.client}</div>
      <div class="qty-vigota" data-key="qty" style="${tf(offsets, 'qty')}">${values.qty}</div>
    </div>
  </div></div>`;
}

// Imprime as etiquetas na janela principal com @page próprio (100x48mm).
// Recebe apenas os <div class="page">...</div> já montados.
export function printLabelHtml(labelsHtml) {
  document.getElementById('etq-print')?.remove();
  document.getElementById('etq-print-style')?.remove();

  const root = document.createElement('div');
  root.id = 'etq-print';
  root.innerHTML = labelsHtml;
  document.body.appendChild(root);

  const style = document.createElement('style');
  style.id = 'etq-print-style';
  style.textContent = `
@media print {
  @page { size: 100mm 48mm; margin: 0; }
  html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
  body > *:not(#etq-print) { display: none !important; }
  body * { visibility: hidden !important; }
  #etq-print, #etq-print * { visibility: visible !important; }
  #etq-print { display: block !important; width: 100mm; margin: 0; padding: 0; }
  #etq-print * { box-sizing: border-box; }
  #etq-print .page { width: 100mm; height: 48mm; position: relative; overflow: hidden; page-break-after: always; break-after: page; background: #fff; }
  #etq-print .page:last-child { page-break-after: auto; break-after: auto; }
  #etq-print .label { width: 48mm; height: 100mm; position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(90deg); transform-origin: center center; overflow: hidden; background: #fff; display: flex; flex-direction: column; align-items: center; padding: 3mm 2mm; }
  #etq-print .top-section { flex: 0 0 auto; display: flex; flex-direction: column; align-items: center; width: 100%; transform: rotate(180deg); margin-bottom: 2mm; }
  #etq-print .logo-section { width: 100%; display: flex; justify-content: center; margin-bottom: 1mm; }
  #etq-print .brand-logo { height: 6mm !important; width: auto !important; max-width: none !important; }
  #etq-print .seller-info { width: 100%; display: flex; flex-direction: column; align-items: center; gap: 0.5mm; margin-bottom: 1mm; }
  #etq-print .seller-name { font-size: 4mm; font-weight: 700; text-align: center; line-height: 1; }
  #etq-print .seller-phone { font-size: 3.5mm; font-weight: 600; text-align: center; line-height: 1; }
  #etq-print .qr-row { display: flex; align-items: center; justify-content: center; gap: 2mm; width: 100%; }
  #etq-print .local-mont { font-size: 10mm; font-weight: 800; line-height: 1; text-align: center; }
  #etq-print .qr { width: 18mm !important; height: 18mm !important; display: block !important; max-width: none !important; }
  #etq-print .spacer { flex: 1; }
  #etq-print .footer { flex: 0 0 auto; width: 100%; }
  #etq-print .spec-title { width: 100%; font-size: 5mm; font-weight: 800; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.5mm; margin-bottom: 1mm; }
  #etq-print .adicionais { width: 100%; font-size: 2.8mm; font-weight: 600; text-align: center; margin-bottom: 1mm; word-break: break-word; line-height: 1.1; }
  #etq-print .size { font-size: 14mm; font-weight: 800; line-height: 1; text-align: center; margin-bottom: 2mm; }
  #etq-print .client { font-size: 4mm; font-weight: 600; text-align: center; border-bottom: 0.3mm solid #000; padding-bottom: 0.5mm; margin-bottom: 1mm; }
  #etq-print .qty-vigota { font-size: 4mm; font-weight: 700; text-align: center; }
}
`;
  document.head.appendChild(style);

  const cleanup = () => {
    try { root.remove(); } catch (e) { /* ignore */ }
    try { style.remove(); } catch (e) { /* ignore */ }
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup, { once: true });
  window.print();
  setTimeout(cleanup, 120000);
}