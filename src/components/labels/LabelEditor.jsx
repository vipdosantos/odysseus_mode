import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload, Loader2, Check } from 'lucide-react';
import { LABEL_CSS_SCOPED, getOffsets, getElementValues } from '@/lib/labelConfig';
import LabelPreview from '@/components/labels/LabelPreview';
import { LOGO_URL } from '@/components/layout/ModelajesLogo';

const SAMPLE_ORDER = {
  seller_name: 'Vendedor Exemplo',
  seller_phone: '(00) 00000-0000',
  client_name: 'Cliente Exemplo',
  tipo_enchimento: 'EPS',
};
const SAMPLE_ITEM = { size: '3,00', truss_type: 'H8', local_montagem: '', adicionais: [] };
const PX_PER_MM = 96 / 25.4;

export default function LabelEditor({ seller, order, open, onOpenChange }) {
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
    const dx = d.dx0 + (e.clientX - d.sx) / PX_PER_MM;
    const dy = d.dy0 + (e.clientY - d.sy) / PX_PER_MM;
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
    dragRef.current = { key, sx: e.clientX, sy: e.clientY, dx0: cur.dx, dy0: cur.dy };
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

  const previewOrder = order || { ...SAMPLE_ORDER, seller_name: seller.name, seller_phone: seller.phone || '' };
  const previewItem = order?.items?.[0] || SAMPLE_ITEM;
  const values = getElementValues(previewOrder, previewItem, 0, 0, previewItem.quantity || 1);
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
            Arraste cada elemento para ajustar a posição. O padrão segue o layout anterior da imagem, em 10 × 4,8 cm.
          </p>

          <div className="rounded-lg border bg-muted/30 p-2 overflow-hidden flex justify-center">
            <LabelPreview values={values} offsets={offsets} qrUrl={qr} logoUrl={logo} onDragStart={start} />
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