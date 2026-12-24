// Imprime as etiquetas direto na caixa de impressão do navegador, sem visualizador de PDF.
const REMOVE_DELAY_MS = 60000;

function waitForAssets(doc) {
  const images = Promise.all([...doc.images].map((image) => (image.complete
    ? Promise.resolve()
    : new Promise((resolve) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
    }))));
  return Promise.all([images, doc.fonts ? doc.fonts.ready : Promise.resolve()]);
}

export async function printLabels(labelsHtml, css) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc) {
    frame.remove();
    throw new Error('Não foi possível preparar a impressão das etiquetas.');
  }
  const loaded = new Promise((resolve) => frame.addEventListener('load', resolve, { once: true }));
  doc.open();
  doc.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiquetas de produção</title><style>${css}</style></head><body>${labelsHtml}</body></html>`);
  doc.close();
  try {
    await loaded;
    await waitForAssets(doc);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    frame.contentWindow.focus();
    frame.contentWindow.print();
  } finally {
    setTimeout(() => frame.remove(), REMOVE_DELAY_MS);
  }
}