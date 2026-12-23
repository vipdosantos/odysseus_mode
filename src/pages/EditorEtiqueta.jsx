import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Pencil, Loader2 } from 'lucide-react';
import LabelEditor from '@/components/labels/LabelEditor';

export default function EditorEtiqueta() {
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);

  const loadSellers = () => {
    base44.entities.Seller.list({ sort: 'name' })
      .then((res) => setSellers(res?.items || res || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSellers();
  }, []);

  const openEditor = (seller) => {
    setSelected(seller);
    setOpen(true);
  };

  const handleClose = (v) => {
    setOpen(v);
    if (!v) loadSellers();
  };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Editor de Etiqueta</h1>
        <p className="text-sm text-muted-foreground">
          Configure a etiqueta de cada vendedor: adicione o logo e arraste os elementos. As alterações são salvas automaticamente.
        </p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" /> Carregando vendedores...
        </div>
      ) : sellers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum vendedor cadastrado. Cadastre vendedores em Cadastros › Vendedores.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {sellers.map((s) => (
            <Card key={s.id} className="p-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold truncate">{s.name}</p>
                <p className="text-xs text-muted-foreground truncate">{s.phone || 'sem telefone'}</p>
                <p className="text-[11px] mt-1">
                  {s.label_config && Object.keys(s.label_config).length ? (
                    <span className="text-green-600">Etiqueta personalizada</span>
                  ) : (
                    <span className="text-muted-foreground">Etiqueta padrão</span>
                  )}
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => openEditor(s)}>
                <Pencil className="w-3.5 h-3.5 mr-1" /> Editar
              </Button>
            </Card>
          ))}
        </div>
      )}

      <LabelEditor seller={selected} open={open} onOpenChange={handleClose} />
    </div>
  );
}