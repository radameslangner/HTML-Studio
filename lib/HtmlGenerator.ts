/**
 * Gera um documento HTML independente com o mesmo layout da impressão.
 */
export const generatePrintableHtml = async (
  pages: string[],
  metadata: {
    disciplina: string;
    assunto: string;
    titulo: string;
    subtitulo: string;
  }
) => {
  const { disciplina, assunto, titulo, subtitulo } = metadata;

  const escapeHtml = (value: string) =>
    value.replace(/[&<>"']/g, character => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return entities[character];
    });

  const toDataUrl = (blob: Blob) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Não foi possível converter uma imagem para o HTML.'));
        }
      };
      reader.onerror = () => reject(reader.error ?? new Error('Falha ao ler uma imagem.'));
      reader.readAsDataURL(blob);
    });

  const cleanPages = await Promise.all(pages.map(async html => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll(
      '.no-print, .box-drag-handle, .react-resizable-handle, .metadata-header'
    ).forEach(element => element.remove());

    await Promise.all(Array.from(doc.querySelectorAll('img[src]')).map(async image => {
      const src = image.getAttribute('src');
      if (!src || src.startsWith('data:') || src.startsWith('blob:')) return;

      const imageUrl = new URL(src, document.baseURI);
      if (imageUrl.origin !== window.location.origin) return;

      const response = await fetch(imageUrl);
      if (!response.ok) {
        throw new Error(`Não foi possível carregar a imagem ${imageUrl.pathname} para exportação.`);
      }

      image.setAttribute('src', await toDataUrl(await response.blob()));
    }));

    return doc.body.innerHTML;
  }));

  const pageMarkup = cleanPages.map((html, index) => `
    <div class="print-page">
      <div class="print-header">
        <div class="header-group">
          <span class="header-disciplina">${escapeHtml(disciplina)}</span>
          <span class="header-separator">|</span>
          <span class="header-assunto">${escapeHtml(assunto)}</span>
          <span class="header-separator">|</span>
          <span class="header-titulo">${escapeHtml(titulo)}</span>
          ${subtitulo ? `<span class="header-separator">|</span><span class="header-subtitulo">${escapeHtml(subtitulo)}</span>` : ''}
        </div>
        <div class="header-page">PÁGINA ${(index + 1).toString().padStart(2, '0')}</div>
      </div>
      <div class="print-content">
        <div class="ProseMirror">${html}</div>
      </div>
    </div>`);

  const sheetMarkup = pageMarkup.reduce<string[]>((result, page, index) => {
    if (index % 2 === 0) {
      result.push(`<div class="print-sheet">${page}${pageMarkup[index + 1] ?? ''}</div>`);
    }
    return result;
  }, []).join('');

  return `<!DOCTYPE html>
<html lang="pt-br">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(titulo)} - Export</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700;800;900&display=swap');
    :root { --paper-width: 210mm; --paper-height: 148.5mm; --header-height: 10mm; --canvas-padding: 6mm; }
    html, body { margin: 0; padding: 0; background: #fff; font-family: Inter, system-ui, sans-serif; }
    .print-container { width: 210mm; margin: 0 auto; }
    .print-sheet { width: 210mm; height: 297mm; box-sizing: border-box; overflow: hidden; page-break-after: always; break-after: page; background: #fff; }
    .print-sheet:last-child { page-break-after: auto; break-after: auto; }
    .print-page { width: 210mm; height: 148.5mm; box-sizing: border-box; position: relative; overflow: hidden; display: flex; flex-direction: column; background: #fff; page-break-inside: avoid; break-inside: avoid; }
    .print-header { height: var(--header-height); flex-shrink: 0; box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: .75rem; padding: 0 var(--canvas-padding); border-bottom: 2px solid #0f172a; }
    .header-group { display: flex; align-items: center; flex-wrap: wrap; gap: .5rem; min-width: 0; }
    .header-disciplina, .header-assunto, .header-titulo, .header-subtitulo { text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
    .header-disciplina { font-size: 9px; font-weight: 900; color: #64748b; line-height: 1; }
    .header-assunto { font-size: 11px; font-weight: 700; color: #475569; }
    .header-titulo { font-size: 12px; font-weight: 900; color: #000; line-height: 1.1; }
    .header-subtitulo { font-size: 11px; font-weight: 600; color: #64748b; }
    .header-separator { color: #94a3b8; font-size: 10px; }
    .header-page { color: #0f172a; font-size: 11px; font-weight: 900; text-transform: uppercase; white-space: nowrap; }
    .print-content { position: relative; flex: 1; height: calc(100% - var(--header-height)); overflow: visible; }
    .ProseMirror { position: relative; width: 100%; height: 100%; box-sizing: border-box; padding: 0 var(--canvas-padding); outline: none; white-space: break-spaces; }
    .ProseMirror h1 { margin: 0; color: #0f172a; font-size: 28px; font-weight: 900; line-height: 1; }
    .ProseMirror h2 { margin: 0; color: #1e293b; font-size: 24px; font-weight: 800; line-height: 1; }
    .ProseMirror h3 { margin: 0; color: #334155; font-size: 20px; font-weight: 700; line-height: 1.1; }
    .ProseMirror p { margin: 0; color: #475569; font-size: 1rem; line-height: 1.25; }
    .ProseMirror p:empty::before { content: "\\00a0"; }
    .ProseMirror img { display: block; max-width: 100%; height: auto; }
    .ProseMirror ol, .ProseMirror ul { margin: 0; padding-left: 18px; }
    .ProseMirror li { margin: 0; padding: 0; }
    .ProseMirror table { width: 100%; margin: 1rem 0; border-collapse: collapse; table-layout: fixed; }
    .ProseMirror td, .ProseMirror th { min-width: 1em; border: 1px solid #e2e8f0; padding: 6px 10px; vertical-align: top; }
    .ProseMirror th { background: #f8fafc; font-weight: bold; text-align: left; }
    .canvas-box { position: absolute; background: transparent; page-break-inside: avoid; }
    .drawing-layer { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 10; }
    .fraction { display: inline-flex; flex-direction: column; align-items: center; justify-content: center; vertical-align: middle; margin: 0 .1em; line-height: 1; font-size: .85em; }
    .fraction-top { position: relative; padding: 0 .15em; }
    .fraction-top::after { content: ''; display: block; width: 100%; height: 1px; margin-top: .1em; background: currentColor; }
    .fraction-bottom { padding: 0 .15em; }
    .math-root { display: inline-flex; align-items: center; vertical-align: middle; margin: 0 .15em; font-size: .95em; }
    .math-root .root-index { align-self: flex-start; margin-right: .05em; font-size: .6em; line-height: 1; transform: translateY(.1em); }
    .math-root .root-symbol { margin-right: 0; font-size: 1.3em; line-height: 1; }
    .math-root .root-radicand { display: inline-flex; align-items: center; min-width: .5em; border-top: 1.5px solid currentColor; padding: 0 .2em 0 .1em; line-height: 1.3; }
    .math-root .root-radicand .fraction { font-size: .85em; }
    @page { size: A4 portrait; margin: 0; }
    @media print { html, body { width: 210mm; background: #fff; } .print-container { width: 210mm; } .print-sheet { margin: 0; } }
  </style>
</head>
<body>
  <div class="print-container">${sheetMarkup}</div>
</body>
</html>`;
};

export const downloadHtmlFile = (filename: string, content: string) => {
  const element = document.createElement('a');
  const file = new Blob([content], { type: 'text/html' });
  element.href = URL.createObjectURL(file);
  element.download = filename;
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
};
