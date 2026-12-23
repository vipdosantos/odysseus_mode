import { TRUSS_TYPE_LABEL, FERRO_LABEL } from '@/lib/trussTypes';
import { LOGO_URL } from '@/components/layout/ModelajesLogo';

// Etiqueta em paisagem: 100mm de largura x 48mm de altura
export const LABEL_W_MM = 100;
export const LABEL_H_MM = 48;

// Metadados de cada elemento (tamanho/estilo fixos; só a posição é configurável)
export const LABEL_ELEMENTS = [
  { key: 'logo', label: 'Logo do vendedor', w: 26, image: true },
  { key: 'qr', label: 'QR Code', w: 16, image: true },
  { key: 'local', label: 'Local (L#)', w: 16, fontSize: 9, align: 'center', weight: 800 },
  { key: 'sellerName', label: 'Nome do vendedor', w: 40, fontSize: 3.4, align: 'left', weight: 700 },
  { key: 'sellerPhone', label: 'Telefone', w: 40, fontSize: 3, align: 'left', weight: 600 },
  { key: 'spec', label: 'Especificação', w: 44, fontSize: 4.5, align: 'center', weight: 800, border: true },
  { key: 'adicionais', label: 'Adicionais', w: 44, fontSize: 2.8, align: 'center', weight: 600 },
  { key: 'size', label: 'Tamanho', w: 44, fontSize: 11, align: 'center', weight: 800 },
  { key: 'client', label: 'Cliente', w: 44, fontSize: 3.6, align: 'center', weight: 600, border: true },
  { key: 'qty', label: 'QTDE VIGOTA', w: 44, fontSize: 3.6, align: 'center', weight: 700 },
];

// Posições padrão em % (x = largura, y = altura)
export const DEFAULT_LABEL_CONFIG = {
  logo: { x: 3, y: 5 },
  qr: { x: 4, y: 36 },
  local: { x: 22, y: 38 },
  sellerName: { x: 3, y: 72 },
  sellerPhone: { x: 3, y: 84 },
  spec: { x: 52, y: 5 },
  adicionais: { x: 52, y: 20 },
  size: { x: 52, y: 30 },
  client: { x: 52, y: 62 },
  qty: { x: 52, y: 78 },
};

export const LABEL_ELEMENT_MAP = Object.fromEntries(LABEL_ELEMENTS.map((e) => [e.key, e]));

// Junta a config salva do vendedor com os padrões
export function getLabelConfig(seller) {
  const saved = (seller && seller.label_config) || {};
  const merged = {};
  LABEL_ELEMENTS.forEach((el) => {
    merged[el.key] = { ...(DEFAULT_LABEL_CONFIG[el.key] || { x: 0, y: 0 }), ...(saved[el.key] || {}) };
  });
  return merged;
}

export function getSellerLogo(seller) {
  return (seller && seller.logo_uri) || LOGO_URL;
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