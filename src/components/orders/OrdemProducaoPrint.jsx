import React, { useRef, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer } from 'lucide-react';
import { LOGO_URL } from '@/components/layout/ModelajesLogo';
import { TRUSS_TYPE_LABEL, FERRO_LABEL } from '@/lib/trussTypes';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const ROWS_PER_COL = 14;

function fmtDate(d) {
  if (!d) return '';
  try { return format(parseISO(d), "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR }); } catch { return d; }
}

export default function OrdemProducaoPrint({ order, onClose }) {
  const docRef = useRef(null);
  // Preenchimento automático: TELA se o pedido tem telas, EPS/LAJOTA conforme tipo_enchimento
  const autoMat = useMemo(() => {
    const telasQty = (order?.telas || []).reduce((a, t) => a + (Number(t.quantity) || 0), 0);
    const ench = order?.tipo_enchimento;
    return {
      tela: { on: telasQty > 0, qty: telasQty > 0 ? String(telasQty) : '' },
      eps: { on: ench === 'EPS', qty: '' },
      lajota: { on: ench === 'Lajota', qty: '' },
    };
  }, [order]);

  const [qtdeA, setQtdeA] = useState('');
  const [qtdeB, setQtdeB] = useState('');
  const [matA, setMatA] = useState(autoMat);
  const [matB, setMatB] = useState(autoMat);

  if (!order) return null;

  const handlePrint = () => {
    // Usa window.print() direto — o @media print do index.css já isola .ordem-producao-print
    // e mantém os estilos Tailwind intactos (iframe isolado perde o Tailwind e quebra o layout).
    window.print();
  };

  const items = order.items || [];
  const half = Math.ceil(items.length / 2);
  const colA = items.slice(0, half);
  const colB = items.slice(half);

  const padCol = (col) => {
    const padded = [...col];
    while (padded.length < ROWS_PER_COL) padded.push(null);
    return padded.slice(0, ROWS_PER_COL);
  };

  const colARows = padCol(colA);
  const colBRows = padCol(colB);

  const totalQty = items.reduce((a, it) => a + (Number(it.quantity) || 0), 0);

  const renderRow = (item, idx) => {
    if (!item) {
      return (
        <tr key={idx}>
          <td className="border border-black h-5"></td>
          <td className="border border-black"></td>
          <td className="border border-black"></td>
          <td className="border border-black"></td>
          <td className="border border-black"></td>
          <td className="border border-black"></td>
          <td className="border border-black"></td>
        </tr>
      );
    }
    const ad = item.adicionais || [];
    return (
      <tr key={idx}>
        <td className="border border-black text-center h-5 font-semibold">{item.quantity || ''}</td>
        <td className="border border-black text-center">{item.truss_type ? TRUSS_TYPE_LABEL(item.truss_type) : ''}</td>
        <td className="border border-black text-center">{item.size || ''}</td>
        <td className="border border-black text-center">{ad[0]?.quantity > 0 ? ad[0].quantity : ''}</td>
        <td className="border border-black text-center">{ad[0]?.diametro ? FERRO_LABEL(ad[0].diametro) : ''}</td>
        <td className="border border-black text-center">{ad[1]?.quantity > 0 ? ad[1].quantity : ''}</td>
        <td className="border border-black text-center">{ad[1]?.diametro ? FERRO_LABEL(ad[1].diametro) : ''}</td>
      </tr>
    );
  };

  // Cada material tem a sua própria quantidade, marcada de forma independente
  const renderMaterial = (mat, setMat, key, label) => (
    <div className="flex items-center gap-1">
      <span className="font-semibold">{label}:</span>
      <input
        type="checkbox"
        checked={mat[key].on}
        onChange={(e) => setMat({ ...mat, [key]: { ...mat[key], on: e.target.checked } })}
        className="w-3.5 h-3.5 accent-black print:accent-black"
      />
      <input
        type="number"
        value={mat[key].qty}
        onChange={(e) => setMat({ ...mat, [key]: { ...mat[key], qty: e.target.value } })}
        onWheel={(e) => {
          const dir = e.deltaY < 0 ? 1 : -1;
          const cur = parseInt(mat[key].qty) || 0;
          setMat({ ...mat, [key]: { ...mat[key], qty: String(Math.max(0, cur + dir)) } });
        }}
        placeholder="qtde"
        className="border-b border-black bg-transparent text-center font-semibold w-12 outline-none focus:bg-yellow-50 print:bg-transparent"
        style={{ WebkitAppearance: 'none', margin: 0 }}
      />
    </div>
  );

  const renderColumn = (rows, qtde, setQtde, mat, setMat) => (
    <div className="flex-1">
      <table className="w-full border-collapse text-[9px]">
        <thead>
          <tr className="bg-gray-100">
            <th className="border border-black px-1 py-1 w-12">Quant.<br/>Viga</th>
            <th className="border border-black px-1 py-1 w-14">Treliça</th>
            <th className="border border-black px-1 py-1 w-20">Comp.<br/>Vigota</th>
            <th className="border border-black px-1 py-1 w-12">Quant.<br/>Ø</th>
            <th className="border border-black px-1 py-1 w-14">Reforço<br/>Ø</th>
            <th className="border border-black px-1 py-1 w-12">Quant.<br/>Ø</th>
            <th className="border border-black px-1 py-1 w-14">Reforço<br/>Ø</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item, idx) => renderRow(item, idx))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-[10px]">
        <div className="flex items-center gap-1">
          <span className="font-semibold">QTDE:</span>
          <input
            type="number"
            value={qtde}
            onChange={(e) => setQtde(e.target.value)}
            onWheel={(e) => {
              const dir = e.deltaY < 0 ? 1 : -1;
              const cur = parseInt(qtde) || 0;
              setQtde(String(Math.max(0, cur + dir)));
            }}
            className="border-b border-black bg-transparent text-center font-semibold w-12 outline-none focus:bg-yellow-50 print:bg-transparent"
            style={{ WebkitAppearance: 'none', margin: 0 }}
          />
        </div>
        {renderMaterial(mat, setMat, 'tela', 'TELA')}
        {renderMaterial(mat, setMat, 'eps', 'EPS')}
        {renderMaterial(mat, setMat, 'lajota', 'LAJOTA')}
      </div>
      <div className="flex items-center gap-3 mt-1 text-[10px]">
        <span className="font-semibold">CARREGAR:</span>
        <label className="flex items-center gap-1">SIM: <span className="inline-block w-3 h-3 border border-black"></span></label>
        <label className="flex items-center gap-1">NÃO: <span className="inline-block w-3 h-3 border border-black"></span></label>
      </div>
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-[200] bg-black/50 overflow-y-auto p-4" style={{ pointerEvents: 'auto' }} onClick={onClose}>
      <div className="max-w-[210mm] mx-auto" onClick={(e) => e.stopPropagation()}>
        <div className="no-print sticky top-0 z-10 flex items-center justify-between p-3 bg-white rounded-t-lg shadow-lg border-b">
          <h2 className="font-bold text-lg">Ordem de Produção — #{order.order_number}</h2>
          <div className="flex gap-2">
            <button onClick={handlePrint} className="flex items-center gap-2 text-sm px-3 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90">
              <Printer className="w-4 h-4" /> Imprimir
            </button>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted border"><X className="w-5 h-5" /></button>
          </div>
        </div>

        <div ref={docRef} className="ordem-producao-print bg-white rounded-b-lg shadow-2xl p-6">
          <div className="border-2 border-black p-4 text-black" style={{ fontFamily: 'Arial, Helvetica, sans-serif' }}>
            <div className="flex items-center gap-3 border-b-2 border-black pb-2 mb-3">
              <img src={LOGO_URL} alt="Modelajes" className="h-10 w-auto object-contain" />
              <div className="flex-1 text-center font-bold text-base">ORDEM DE PRODUÇÃO</div>
              <div className="text-right text-xs font-semibold">Nº {order.order_number}</div>
            </div>

            <div className="space-y-1 mb-3 text-[11px]">
              <div className="flex gap-4">
                <div className="flex-1">
                  <span className="font-semibold">CLIENTE: </span>
                  <span className="border-b border-black inline-block min-w-[150px]">{order.client_name || ''}</span>
                </div>
                <div className="flex-1">
                  <span className="font-semibold">VENDEDOR: </span>
                  <span className="border-b border-black inline-block min-w-[130px]">{order.seller_name || ''}</span>
                </div>
              </div>
              <div>
                <span className="font-semibold">END. DA ENTREGA: </span>
                <span className="border-b border-black inline-block min-w-[330px]">{order.delivery_address || ''}</span>
              </div>
              <div className="flex gap-4">
                <div className="flex-1">
                  <span className="font-semibold">DATA DO PEDIDO: </span>
                  <span className="border-b border-black inline-block min-w-[150px]">{fmtDate(order.created_date?.slice(0, 10))}</span>
                </div>
                <div className="flex-1">
                  <span className="font-semibold">DATA DA ENTREGA: </span>
                  <span className="border-b border-black inline-block min-w-[130px]">{fmtDate(order.delivery_date)}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-4 mb-3">
              {renderColumn(colARows, qtdeA, setQtdeA, matA, setMatA)}
              {renderColumn(colBRows, qtdeB, setQtdeB, matB, setMatB)}
            </div>

            <div className="flex justify-end mb-3 text-[11px]">
              <div className="flex items-center gap-2">
                <span className="font-semibold">QTDE TOTAL DE VIGAS:</span>
                <span className="border-2 border-black px-3 py-0.5 font-bold min-w-[60px] text-center">{totalQty}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-3 border-t-2 border-black text-[10px]">
              <div className="space-y-2">
                <div>
                  <span className="font-semibold">Ordem de Produção:</span>
                  <div className="border-b border-black mt-1 h-5"></div>
                </div>
                <div>
                  <span className="font-semibold">Etiqueta:</span>
                  <div className="border-b border-black mt-1 h-5"></div>
                </div>
                <div>
                  <span className="font-semibold">Entregue por:</span>
                  <div className="border-b border-black mt-1 h-5"></div>
                </div>
              </div>
              <div className="space-y-2">
                <div>
                  <span className="font-semibold">Recebido por:</span>
                  <div className="border-b border-black mt-1 h-5"></div>
                </div>
                <div>
                  <span className="font-semibold">RG / CPF:</span>
                  <div className="border-b border-black mt-1 h-5"></div>
                </div>
                <div>
                  <span className="font-semibold">Data de Recebimento:</span>
                  <div className="border-b border-black mt-1 h-5"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  , document.body);
}