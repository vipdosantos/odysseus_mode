import React from 'react';
import { renderLabelHtml } from '@/lib/labelConfig';

// The editor displays the very same markup that is sent to the printer.
export default function LabelPreview({ values, offsets, qrUrl, logoUrl, onDragStart }) {
  const handlePointerDown = (event) => {
    const element = event.target.closest('[data-key]');
    if (element && event.currentTarget.contains(element)) {
      onDragStart(event, element.dataset.key);
    }
  };

  return (
    <div
      className="lblpv"
      onPointerDown={handlePointerDown}
      dangerouslySetInnerHTML={{ __html: renderLabelHtml(values, offsets, qrUrl, logoUrl) }}
    />
  );
}