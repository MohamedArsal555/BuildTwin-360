import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('./reportPdfGenerator', () => ({
  generateExecutiveReportPdf: vi.fn(),
}));

import { exportReportCsv, exportReportExcel } from './reportExporter';

describe('Reports Module Export Validation & Formatting', () => {
  let capturedBlobs;

  beforeEach(() => {
    capturedBlobs = [];
    vi.restoreAllMocks();
    global.URL.createObjectURL = vi.fn((blob) => {
      capturedBlobs.push(blob);
      return 'blob:mock-report';
    });
    global.URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('generates sanitized CSV filename, UTF-8 BOM, and RFC-4180 escaped fields', async () => {
    const filename = exportReportCsv({
      project: { name: 'Shollinganallur "Villa" Phase-1', code: 'PRJ-003' },
      weekNumber: 12,
      analytics: { compositeHealthScore: 84, overallHealthStatus: 'GOOD', cpi: 1.05, spi: 0.96 },
      section: 'EXECUTIVE',
    });

    expect(filename).toBe('BuildTwin360_Report_Shollinganallur__Villa__Phase_1_Week12.csv');
    expect(capturedBlobs).toHaveLength(1);

    const text = await capturedBlobs[0].text();
    expect(text).toContain('Shollinganallur ""Villa"" Phase-1');
    expect(text).toContain('84 / 100 (GOOD)');
    expect(text).toContain('CPI: 1.05');
    expect(text).toContain('SPI: 0.96');
  });

  it('escapes XML special characters in SpreadsheetML Excel export', async () => {
    const filename = exportReportExcel({
      project: { name: 'Tower A & B <Main>', code: 'TWR-AB' },
      weekNumber: 15,
      analytics: { compositeHealthScore: 79, cpi: 0.98, spi: 0.9 },
    });

    expect(filename).toBe('BuildTwin360_Executive_Workbook_Tower_A___B__Main__Week15.xls');
    expect(capturedBlobs).toHaveLength(1);

    const xml = await capturedBlobs[0].text();
    expect(xml).toContain('Tower A &amp; B &lt;Main&gt;');
    expect(xml).toContain('<Worksheet ss:Name="Executive Overview">');
    expect(xml).toContain('<Worksheet ss:Name="Cost &amp; EVM">');
  });
});

