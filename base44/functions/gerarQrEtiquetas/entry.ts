import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import QRCode from 'npm:qrcode@1.5.4';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((error) => error.status === 401 ? null : Promise.reject(error));
    if (!user) return Response.json({ error: 'Entre no sistema para gerar as etiquetas.' }, { status: 401 });
    const { codes } = await req.json().catch(() => ({}));
    if (!Array.isArray(codes) || codes.length < 1 || codes.length > 100) {
      return Response.json({ error: 'Envie de 1 a 100 códigos por lote.' }, { status: 400 });
    }
    const validText = (value, max) => typeof value === 'string' && value.length > 0 && value.length <= max;
    const validCodes = codes.every((code) => code && validText(code.pedido, 120)
      && typeof code.tamanho === 'string' && code.tamanho.length <= 200
      && validText(code.id, 600) && Number.isSafeInteger(code.item_idx) && code.item_idx >= 0
      && Number.isSafeInteger(code.total) && code.total > 0
      && Number.isSafeInteger(code.unidade) && code.unidade > 0 && code.unidade <= code.total);
    if (!validCodes) return Response.json({ error: 'Dados inválidos para o QR Code da etiqueta.' }, { status: 400 });
    const images = [];
    for (const code of codes) {
      // Keep the existing scanner payload and unique identity of every unit.
      const text = JSON.stringify({ pedido: code.pedido, item_idx: code.item_idx, tamanho: code.tamanho,
        unidade: code.unidade, total: code.total, id: code.id });
      images.push(await QRCode.toDataURL(text, { errorCorrectionLevel: 'M', margin: 4, scale: 6, type: 'image/png' }));
    }
    return Response.json({ images }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Falha na geração dos QR Codes das etiquetas:', error.message);
    return Response.json({ error: 'Não foi possível gerar os QR Codes das etiquetas.' }, { status: 500 });
  }
}