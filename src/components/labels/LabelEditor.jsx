import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload, Loader2, Check } from 'lucide-react';
import { LABEL_CSS_SCOPED, HEADER_KEYS, getOffsets, getElementValues } from '@/lib/labelConfig';
import { LOGO_URL } from '@/components/layout/ModelajesLogo';

const SAMPLE_ORDER = {
  seller_name: 'Vendedor Exemplo',
  seller_phone: '(00) 00000-0000',
  client_name: 'Cliente Exemplo',
  tipo_enchimento: 'EPS',
};
const SAMPLE_ITEM = { size: '3,00', truss_type: 'H8', local_montagem: '', adicionais: [] };
const PX_PER_MM = 96 / 25.4;

export default function LabelEditor({ seller, open, onOpenChange }) {
  const [offsets, setOffsets] = useState(getOffsets(null));
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const offsetsRef = useRef(getOffsets(null));
  const logoUriRef = useRef('');
  const sellerRef = useRef(null);
  const dragRef = useRef(null);
  const saveTimer = useRef(null);
  const skipFirstSave = useRef(true);

  useEffect(() => { sellerRef.current = seller; }, [seller]);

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
      setOffsets(offs);
      offsetsRef.current = offs;
      logoUriRef.current = seller.logo_uri || '';
      setLogoPreview('');
      if (seller.logo_uri) {
        base44.integrations.Core.CreateFileSignedUrl({ file_uri: seller.logo_uri })
          .then(({ signed_url }) => setLogoPreview(signed_url))
          .catch(() => setLogoPreview(''));
      }
      skipFirstSave.current = true;
    }
  }, [open, seller]);

  useEffect(() => { offsetsRef.current = offsets; }, [offsets]);

  useEffect(() => {
    if (!open) return;
    if (skipFirstSave.current) { skipFirstSave.current = false; return; }
    doSave();
  }, [offsets, open, doSave]);

  const move = useCallback((e) => {
    const d = dragRef.current;
    if (!d) return;
    const sdx = e.clientX - d.sx;
    const sdy = e.clientY - d.sy;
    let lpx, lpy;
    if (d.header) { lpx = -sdy; lpy = sdx; } else { lpx = sdy; lpy = -sdx; }
    const dx = d.dx0 + lpx / PX_PER_MM;
    const dy = d.dy0 + lpy / PX_PER_MM;
    setOffsets((prev) => ({ ...prev, [d.key]: { dx, dy } }));
  }, []);

  const up = useCallback(() => {
    dragRef.current = null;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
  }, [move]);

  const start = (e, key) => {
    e.preventDefault();
    const cur = offsets[key] || { dx: 0, dy: 0 };
    dragRef.current = { key, header: HEADER_KEYS.includes(key), sx: e.clientX, sy: e.clientY, dx0: cur.dx, dy0: cur.dy };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const handleLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri });
    logoUriRef.current = file_uri;
    setLogoPreview(signed_url);
    setUploading(false);
    doSave();
  };

  if (!seller) return null;

  const values = getElementValues(SAMPLE_ORDER, SAMPLE_ITEM, 0, 0, 1);
  const st = (k) => ({
    transform: `translate(${offsets[k]?.dx || 0}mm,${offsets[k]?.dy || 0}mm)`,
    cursor: 'move',
    touchAction: 'none',
  });
  const logo = logoPreview || LOGO_URL;
  const qr = 'https://api.qrserver.com/v1/create-qr-code/?size=180x180&margin=0&data=preview';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editor de Etiqueta — {seller.name}</DialogTitle>
        </DialogHeader>
        <style>{LABEL_CSS_SCOPED}</style>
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

          <div className="rounded-lg border bg-muted/30 p-2 overflow-hidden flex justify-center">
            <div className="lblpv">
              <div className="page">
                <div className="label">
                  <div className="top-section">
                    <div className="logo-section" style={st('logo')} onPointerDown={(e) => start(e, 'logo')}>
                      <img src={logo} className="brand-logo" draggable={false} alt="" />
                    </div>
                    <div className="seller-info">
                      <div className="seller-name" style={st('sellerName')} onPointerDown={(e) => start(e, 'sellerName')}>{values.sellerName}</div>
                      <div className="seller-phone" style={st('sellerPhone')} onPointerDown={(e) => start(e, 'sellerPhone')}>{values.sellerPhone}</div>
                    </div>
                    <div className="qr-row">
                      <span className="local-mont" style={st('local')} onPointerDown={(e) => start(e, 'local')}>{values.local}</span>
                      <img src={qr} className="qr" style={st('qr')} onPointerDown={(e) => start(e, 'qr')} draggable={false} alt="" />
                    </div>
                  </div>
                  <div className="spacer" />
                  <div className="footer">
                    <div className="spec-title" style={st('spec')} onPointerDown={(e) => start(e, 'spec')}>{values.spec}</div>
                    <div className="adicionais" style={st('adicionais')} onPointerDown={(e) => start(e, 'adicionais')}>{values.adicionais}</div>
                    <div className="size" style={st('size')} onPointerDown={(e) => start(e, 'size')}>{values.size}</div>
                    <div className="client" style={st('client')} onPointerDown={(e) => start(e, 'client')}>{values.client}</div>
                    <div className="qty-vigota" style={st('qty')} onPointerDown={(e) => start(e, 'qty')}>{values.qty}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-between">
            <Button variant="outline" size="sm" onClick={() => setOffsets(getOffsets(null))}>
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