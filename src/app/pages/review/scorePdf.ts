const A4 = { width: 210, height: 297 };

export async function scorePdf(musicXml: string, credit?: string): Promise<Blob> {
  const [{ OpenSheetMusicDisplay }, { jsPDF }] = await Promise.all([
    import('opensheetmusicdisplay'),
    import('jspdf'),
    import('svg2pdf.js'),
  ]);
  const sheet = document.createElement('div');
  Object.assign(sheet.style, { position: 'absolute', left: '-10000px', width: '900px' });
  document.body.append(sheet);
  try {
    const osmd = new OpenSheetMusicDisplay(sheet, {
      autoResize: false,
      autoBeam: true,
      backend: 'svg',
      drawPartNames: false,
      pageFormat: 'A4_P',
      pageBackgroundColor: '#FFFFFF',
    });
    await osmd.load(musicXml);
    osmd.zoom = 0.8;
    osmd.render();
    const pdf = new jsPDF({ format: 'a4', unit: 'mm' });
    for (const [i, page] of [...sheet.querySelectorAll('svg')].entries()) {
      if (i) pdf.addPage();
      await pdf.svg(page, { x: 0, y: 0, ...A4 });
    }
    if (credit) pdf.setFontSize(8).text(credit, A4.width / 2, A4.height - 8, { align: 'center', maxWidth: 180 });
    return pdf.output('blob');
  } finally {
    sheet.remove();
  }
}
