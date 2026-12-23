import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload, Loader2, Check } from 'lucide-react';
import { LABEL_CSS, DEFAULT_OFFSETS, getOffsets, getElementValues, renderLabelHtml } from '@/lib/labelConfig';
import { LOGO_URL } from '@/components/layout/ModelajesLogo';

const SAMPLE_ORDER = {
  seller_name: 'Vendedor Exemplo',
  seller_phone: '(00) 00000-0000',
  client_name: 'Cliente Exemplo',
  tipo_enchimento: 'EPS',
};
const SAMPLE_ITEM = { size: '3,00', truss_type: 'H8', local_montagem: '', adicionais: [] };

// Script injetado no preview: arrasta cada elemento e envia o deslocamento ao app.
// Converte o movimento da tela para o espaço local do elemento (considerando a rotação da etiqueta).
const DRAG_SCRIPT = `
(function(){
  var PX = 96/25.4;
  var HEADER = {logo:1,sellerName:1,sellerPhone:1,qr:1,local:1};
  var drag = null;
  function parse(el){
    var m = (el.getAttribute('style')||'').match(/translate\\(([-0-9.]+)mm,\\s*([-0-9.]+)mm\\)/);
    return m ? [parseFloat(m[1]), parseFloat(m[2])] : [0,0];
  }
  function move(e){
    if(!drag) return;
    var sdx = e.clientX - drag.sx, sdy = e.clientY - drag.sy;
    var lpx, lpy;
    if(drag.header){ lpx = -sdy; lpy = sdx; } else { lpx = sdy; lpy = -sdx; }
    var dx = drag.dx0 + lpx/PX, dy = drag.dy0 + lpy/PX;
    drag.el.style.transform = 'translate('+dx.toFixed(2)+'mm,'+dy.toFixed(2)+'mm)';
    parent.postMessage({type:'label-offset', key: drag.key, dx: dx, dy: dy}, '*');
  }
  function up(){
    drag = null;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
  }
  document.querySelectorAll('[data-key]').forEach(function(el){
    el.style.cursor = 'move';
    el.addEventListener('pointerdown', function(e){
      e.preventDefault();
      var p = parse(el);
      drag = { el: el, key: el.getAttribute('data-key'), sx: e.clientX, sy: e.clientY, dx0: p[0], dy0: p[1], header: !!HEADER[el.getAttribute('data-key')] };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
  });
})();
`;

export default function LabelEditor({ seller, open, onOpenChange }) {
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [doc, setDoc] = useState('');
  const offsetsRef = useRef({});
  const logoUriRef = useRef('');
  const sellerRef = useRef(null);
  const saveTimer = useRef(null);

  useEffect(() => { sellerRef.current = seller; }, [seller]);

  const buildDoc = useCallback((offsets, logo) => {
    const values = getElementValues(SAMPLE_ORDER, SAMPLE_ITEM, 0, 0, 1);
    const inner = renderLabelHtml(
      values,
      offsets,
      'https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=0&data=preview',
      logo || LOGO_URL
    );
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${LABEL_CSS}
      html,body{margin:0;height:100%;}
      body{display:flex;align-items:center;justify-content:center;background:#f3f4f6;}
    </style></head><body>${inner}<script>${DRAG_SCRIPT}</script></body></html>`;
  }, []);

  const doSave = useCallback(() => {
    const s = sellerRef.current;
    if (!s) return;
    setSaving(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      await base44.entities.Seller.update(s.id, { label_config: offsetsRef.current, logo_uri: logoUriRef.current });
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    }, 700);
  }, []);

  useEffect(() => {
    if (open && seller) {
      const offs = getOffsets(seller);
      offsetsRef.current = offs;
      logoUriRef.current = seller.logo_uri || '';
      setLogoPreview('');
      if (seller.logo_uri) {
        base44.integrations.Core.CreateFileSignedUrl({ file_uri: seller.logo_uri })
          .then(({ signed_url }) => { setLogoPreview(signed_url); setDoc(buildDoc(offs, signed_url)); })
          .catch(() => setDoc(buildDoc(offs, LOGO_URL)));
      } else {
        setDoc(buildDoc(offs, LOGO_URL));
      }
    }
  }, [open, seller, buildDoc]);

  useEffect(() => {
    const onMsg = (e) => {
      const d = e.data;
      if (!d || d.type !== 'label-offset') return;
      offsetsRef.current = { ...offsetsRef.current, [d.key]: { dx: d.dx, dy: d.dy } };
      doSave();
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [doSave]);

  const handleLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri });
    logoUriRef.current = file_uri;
    setLogoPreview(signed_url);
    setDoc(buildDoc(offsetsRef.current, signed_url));
    setUploading(false);
    doSave();
  };

  const resetDefault = () => {
    offsetsRef.current = JSON.parse(JSON.stringify(DEFAULT_OFFSETS));
    setDoc(buildDoc(offsetsRef.current, logoPreview || LOGO_URL));
    doSave();
  };

  if (!seller) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editor de Etiqueta — {seller.name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="inline-flex items-center gap-2 px-3 py-2 border rounded-md cursor-pointer text-sm hover:bg-muted">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>Logo do vendedor</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleLogo} />
            </label>
            {logoPreview && <img src={logoPreview} className="h-8 object-contain" alt="logo" />}
            <span className="text-xs text-muted-foreground ml-auto">
              {saving ? (
                'Salvando...'
              ) : saved ? (
                <span className="inline-flex items-center gap-1 text-green-600">
                  <Check className="w-3 h-3" /> Salvo
                </span>
              ) : (
                'Salva automaticamente'
              )}
            </span>
          </div>

          <p className="text-xs text-muted-foreground">
            Arraste cada elemento para ajustar a posição. O layout padrão é o mesmo da etiqueta atual.
          </p>

          <div className="rounded-lg overflow-hidden border bg-muted/30">
            <iframe
              title="Pré-visualização da etiqueta"
              srcDoc={doc}
              style={{ width: '100%', height: 220, border: 0, display: 'block' }}
            />
          </div>

          <div className="flex justify-between">
            <Button variant="outline" size="sm" onClick={resetDefault}>
              Restaurar padrão
            </Button>
            <Button size="sm" onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}