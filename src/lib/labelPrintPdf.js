import { jsPDF } from 'jspdf';

const PX_PER_MM = 96 / 25.4;
const DPI = 300;
const TEXT_HEIGHTS = { sellerName: 8, sellerPhone: 5, local: 18, spec: 12, adicionais: 10, size: 16, client: 10, qty: 5 };

function loadImage(src, name) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const finish = (error) => {
      clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      if (error) reject(error); else resolve(image);
    };
    const timer = setTimeout(() => finish(new Error(`O carregamento do ${name} demorou demais. Tente novamente.`)), 20000);
    if (/^https?:/i.test(src)) image.crossOrigin = 'anonymous';
    image.onload = () => finish();
    image.onerror = () => finish(new Error(`Não foi possível carregar o ${name} da etiqueta.`));
    image.src = src;
  });
}

function fitLabel(label) {
  Object.entries(TEXT_HEIGHTS).forEach(([key, height]) => {
    const element = label.querySelector(`[data-key="${key}"]`);
    if (!element?.textContent) return;
    let fontSize = parseFloat(getComputedStyle(element).fontSize);
    while (fontSize > 8 && (element.getBoundingClientRect().height > height * PX_PER_MM + 1 || element.scrollWidth > element.clientWidth + 1)) {
      fontSize = Math.max(8, fontSize * 0.94);
      element.style.fontSize = `${fontSize}px`;
    }
  });
  const footer = label.querySelector('.footer');
  const bottom = label.getBoundingClientRect().bottom - parseFloat(getComputedStyle(label).paddingBottom);
  const flexibleText = [...label.querySelectorAll('[data-key]:not([data-key="size"]):not([data-key="logo"]):not([data-key="qr"])')];
  for (let attempt = 0; attempt < 20 && footer.getBoundingClientRect().bottom > bottom + 1; attempt += 1) {
    flexibleText.forEach((element) => {
      const fontSize = parseFloat(getComputedStyle(element).fontSize);
      element.style.fontSize = `${Math.max(8, fontSize * 0.94)}px`;
    });
  }
}

// Browser ranges supply the real line breaks and positions, including seller offsets.
function getTextLines(element) {
  const lines = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let node;
  while ((node = walker.nextNode())) {
    for (let index = 0; index < node.length; index += 1) {
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const rect = range.getBoundingClientRect();
      if (!rect.height) continue;
      let line = lines.find((entry) => Math.abs(entry.top - rect.top) < 1);
      if (!line) {
        line = { text: '', left: rect.left, top: rect.top, height: rect.height };
        lines.push(line);
      }
      line.text += node.textContent[index];
    }
  }
  return lines;
}

function paintElement(context, element, origin, images) {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const x = rect.left - origin.left;
  const y = rect.top - origin.top;
  if (element.tagName === 'IMG') {
    const image = images.get(element.src);
    const ratio = Math.min(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
    const width = image.naturalWidth * ratio;
    const height = image.naturalHeight * ratio;
    context.drawImage(image, x + (rect.width - width) / 2, y + (rect.height - height) / 2, width, height);
    return;
  }
  context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  context.fillStyle = style.color;
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  getTextLines(element).forEach((line) => {
    const metrics = context.measureText(line.text);
    const ascent = metrics.fontBoundingBoxAscent ?? parseFloat(style.fontSize) * 0.8;
    const descent = metrics.fontBoundingBoxDescent ?? parseFloat(style.fontSize) * 0.2;
    const baseline = line.top - origin.top + (line.height - ascent - descent) / 2 + ascent;
    context.fillText(line.text, line.left - origin.left, baseline);
  });
  const border = parseFloat(style.borderBottomWidth);
  if (border > 0) {
    context.fillStyle = style.borderBottomColor;
    context.fillRect(x, y + rect.height - border, rect.width, border);
  }
}

function renderLabelCanvas(label, images) {
  fitLabel(label);
  const origin = label.getBoundingClientRect();
  const portrait = document.createElement('canvas');
  portrait.width = Math.round(48 * DPI / 25.4);
  portrait.height = Math.round(100 * DPI / 25.4);
  const context = portrait.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, portrait.width, portrait.height);
  context.scale(portrait.width / origin.width, portrait.height / origin.height);
  const header = label.querySelector('.top-section');
  const headerRect = header.getBoundingClientRect();
  const centerX = headerRect.left - origin.left + headerRect.width / 2;
  const centerY = headerRect.top - origin.top + headerRect.height / 2;
  const elements = [...label.querySelectorAll('[data-key]')];
  for (const element of elements) {
    context.save();
    if (header.contains(element)) {
      context.translate(centerX, centerY);
      context.rotate(Math.PI);
      context.translate(-centerX, -centerY);
    }
    const paintedElement = element.dataset.key === 'logo' ? element.querySelector('img') : element;
    if (paintedElement) paintElement(context, paintedElement, origin, images);
    context.restore();
  }
  // Rotate the finished bitmap, not a CSS box: its physical page is exactly 100 × 48 mm.
  const landscape = document.createElement('canvas');
  landscape.width = portrait.height;
  landscape.height = portrait.width;
  const landscapeContext = landscape.getContext('2d');
  landscapeContext.translate(landscape.width, 0);
  landscapeContext.rotate(Math.PI / 2);
  landscapeContext.drawImage(portrait, 0, 0);
  return landscape;
}

export async function printLabelsPdf(labelsHtml, scopedCss, printWindow) {
  if (!printWindow || printWindow.closed) throw new Error('Abra a janela de impressão para preparar as etiquetas.');
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;pointer-events:none;';
  // No app, dialog, A4, or theme styles can change the label measurements.
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `${scopedCss}
    .lblpv .page { width:48mm; height:100mm; }
    .lblpv .label { position:relative;top:0;left:0;transform:none; }
    .lblpv .top-section { transform:none; }
  `;
  const root = document.createElement('div');
  root.className = 'lblpv';
  root.innerHTML = labelsHtml;
  shadow.append(style, root);
  document.body.appendChild(host);
  try {
    const labels = [...root.querySelectorAll('.label')];
    if (!labels.length) throw new Error('Este pedido não possui unidades para imprimir.');
    // Resolve layout first so fonts used inside the isolated label are requested.
    labels[0].getBoundingClientRect();
    const sources = new Map([...root.querySelectorAll('img')].map((image) => [image.src, image.dataset.key === 'qr' ? 'QR Code' : 'logo do vendedor']));
    const [loadedImages] = await Promise.all([
      Promise.all([...sources].map(async ([src, name]) => [src, await loadImage(src, name)])),
      document.fonts.ready,
    ]);
    const images = new Map(loadedImages);
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [100, 48], compress: true });
    pdf.setProperties({ title: 'Etiquetas de produção - 100 x 48 mm' });
    pdf.viewerPreferences({ PrintScaling: 'None', PickTrayByPDFSize: true });
    for (let index = 0; index < labels.length; index += 1) {
      if (index > 0) pdf.addPage([100, 48], 'landscape');
      pdf.addImage(renderLabelCanvas(labels[index], images), 'PNG', 0, 0, 100, 48, undefined, 'FAST');
      // Keep the preparation indicator responsive for orders with many units.
      if (index % 10 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    if (printWindow.closed) throw new Error('A janela de impressão foi fechada. Clique em Imprimir Etiquetas novamente.');
    pdf.setDisplayMode('fullwidth');
    pdf.autoPrint();
    const url = URL.createObjectURL(pdf.output('blob'));
    printWindow.location.replace(url);
    setTimeout(() => URL.revokeObjectURL(url), 600000);
  } finally {
    host.remove();
  }
}