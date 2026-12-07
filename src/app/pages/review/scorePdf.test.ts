import { beforeEach, expect, test, vi } from 'vitest';
import { scorePdf } from './scorePdf';

const pdf = vi.hoisted(() => ({
  addPage: vi.fn(),
  svg: vi.fn(),
  text: vi.fn(),
  setFontSize: vi.fn(),
  output: vi.fn(() => 'the pdf'),
}));
const sheet = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock('svg2pdf.js', () => ({}));
vi.mock('jspdf', () => ({
  jsPDF: function JsPdf() {
    return pdf;
  },
}));
vi.mock('opensheetmusicdisplay', () => ({
  OpenSheetMusicDisplay: class {
    zoom = 1;
    load = sheet.load;
    constructor(private host: HTMLElement) {}
    render() {
      this.host.innerHTML = '<svg></svg><svg></svg>';
    }
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  pdf.setFontSize.mockReturnValue(pdf);
  sheet.load.mockReset();
});

test('puts each page of the score on its own page, with the credit', async () => {
  expect(await scorePdf('<xml/>', 'Song by Vitne')).toBe('the pdf');
  expect(sheet.load).toHaveBeenCalledWith('<xml/>');
  expect(pdf.svg).toHaveBeenCalledTimes(2);
  expect(pdf.addPage).toHaveBeenCalledTimes(1);
  expect(pdf.text.mock.calls[0][0]).toBe('Song by Vitne');
  expect(document.body).toBeEmptyDOMElement();
});

test('leaves the credit out for a song of your own', async () => {
  await scorePdf('<xml/>');
  expect(pdf.text).not.toHaveBeenCalled();
});

test('cleans up after a failure', async () => {
  sheet.load.mockRejectedValue(new Error('bad score'));
  await expect(scorePdf('<xml/>')).rejects.toThrow('bad score');
  expect(document.body).toBeEmptyDOMElement();
});
