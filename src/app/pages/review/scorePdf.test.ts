import { beforeEach, expect, test, vi } from 'vitest';
import { scorePdf } from './scorePdf';

const pdf = vi.hoisted(() => ({
  addPage: vi.fn(),
  svg: vi.fn(),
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
  sheet.load.mockReset();
});

test('puts each page of the score on its own page', async () => {
  expect(await scorePdf('<xml/>')).toBe('the pdf');
  expect(sheet.load).toHaveBeenCalledWith('<xml/>');
  expect(pdf.svg).toHaveBeenCalledTimes(2);
  expect(pdf.addPage).toHaveBeenCalledTimes(1);
  expect(document.body).toBeEmptyDOMElement();
});

test('cleans up after a failure', async () => {
  sheet.load.mockRejectedValue(new Error('bad score'));
  await expect(scorePdf('<xml/>')).rejects.toThrow('bad score');
  expect(document.body).toBeEmptyDOMElement();
});
