import React, { useState, useEffect, useRef, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload, Loader2, Check } from 'lucide-react';
import { LABEL_ELEMENTS, DEFAULT_LABEL_CONFIG, getLabelConfig, getElementValues } from '@/lib/labelConfig';
import { LOGO_URL } from '@/components/layout/ModelajesLogo';

const SAMPLE_ORDER = {
  seller_name: 'Vendedor Exemplo',
  seller_phone: '(00) 00000-0000',
  client_name: 'Cliente Exemplo',
  tipo_enchimento: 'EPS',
};
const SAMPLE_ITEM = { size: '3,00', truss_type: 'H8', local_montagem: '', adicionais: [] };

export default function LabelEditor({ seller, open, onOpenChange }) {
  const [config, setConfig] = useState(DEFAULT_LABEL_CONFIG);
  const [logoUri, setLogoUri] = useState('');
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cw, setCw] = useState(600);
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const skipFirstSave = useRef(true);

  useEffect(() => {
    if (open && seller) {
      setConfig(getLabelConfig(seller));
      setLogoUri(seller.logo_uri || '');
      setLogoPreview('');
      if (seller.logo_uri) {
        base44.integrations.Core.CreateFileSignedUrl({ file_uri: seller.logo_uri })
          .then(({ signed_url }) => setLogoPreview(signed_url))
          .catch(() => setLogoPreview(''));
      }
      skipFirstSave.current = true;
    }
  }, [open, seller]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !open) return;
    const ro = new ResizeObserver(() => setCw(el.clientWidth));
    ro.observe(el);
    setCw(el.clientWidth);
    return () => ro.disconnect();
  }, [open]);

  useEffect(() => {
    if (!open || !seller) return;
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    setSaving(true);
    const t = setTimeout(async () => {
      await base44.entities.Seller.update(seller.id, { label_config: config, logo_uri: logoUri });
      setSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 1500);
    }, 700);
    return () => clearTimeout(t);
  }, [config, logoUri, open, seller]);

  const onMove = useCallback((e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = ((e.clientX - d.startX) / d.rect.width) * 100;
    const dy = ((e.clientY - d.startY) / d.rect.height) * 100;
    const nx = Math.max(0, Math.min(100, d.startPos.x + dx));
    const ny = Math.max(0, Math.min(100, d.startPos.y + dy));
    setConfig((prev) => ({ ...prev, [d.key]: { x: Math.round(nx * 10) / 10, y: Math.round(ny * 10) / 10 } }));
  }, []);

  const onUp = useCallback(() => {
    dragRef.current = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
  }, [onMove]);

  const startDrag = (e, key) => {
    e.preventDefault();
    const rect = canvasRef.current.getBoundingClientRect();
    dragRef.current = { key, startX: e.clientX, startY: e.clientY, startPos: { ...config[key] }, rect };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleLogo = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
    const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({ file_uri });
    setLogoUri(file_uri);
    setLogoPreview(signed_url);
    setUploading(false);
  };

  if (!seller) return null;

  const values = getElementValues(SAMPLE_ORDER, SAMPLE_ITEM, 0, 0, 1);
  const imgSrc = {
    logo: logoPreview || LOGO_URL,
    qr: 'https://api.qrserver.com/v1/create-qr-code/?size=120x120&margin=0&data=preview',
  };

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
            Arraste cada elemento para posicionar na etiqueta (10 × 4,8 cm).
          </p>

          <div
            ref={canvasRef}
            className="relative bg-white border-2 border-dashed rounded-lg overflow-hidden touch-none select-none mx-auto"
            style={{ width: '100%', aspectRatio: '100 / 48' }}
          >
            {LABEL_ELEMENTS.map((meta) => {
              const pos = config[meta.key] || { x: 0, y: 0 };
              return (
                <div
                  key={meta.key}
                  onPointerDown={(e) => startDrag(e, meta.key)}
                  className="absolute cursor-move group"
                  style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${meta.w}%` }}
                  title={meta.label}
                >
                  <div className="ring-1 ring-transparent group-hover:ring-primary/60 rounded">
                    {meta.image ? (
                      <img src={imgSrc[meta.key]} className="w-full h-auto block pointer-events-none" alt={meta.label} />
                    ) : (
                      <div
                        style={{
                          fontSize: `${(meta.fontSize * cw) / 100}px`,
                          fontWeight: meta.weight || 600,
                          textAlign: meta.align || 'center',
                          lineHeight: 1.05,
                          borderBottom: meta.border ? '1px solid #000' : 'none',
                          paddingBottom: meta.border ? 1 : 0,
                        }}
                      >
                        {values[meta.key]}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between">
            <Button variant="outline" size="sm" onClick={() => setConfig({ ...DEFAULT_LABEL_CONFIG })}>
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