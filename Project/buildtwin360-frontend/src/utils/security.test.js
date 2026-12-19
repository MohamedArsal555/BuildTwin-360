import { describe, it, expect } from 'vitest';
import {
  isSafeUrl,
  sanitizeUrl,
  sanitizeFilename,
  isSafeFile,
  maskSensitiveData,
} from './security';

describe('Frontend Security Utilities', () => {
  describe('isSafeUrl', () => {
    it('accepts valid HTTPS and HTTP URLs', () => {
      expect(isSafeUrl('https://example.com/drawing.pdf')).toBe(true);
      expect(isSafeUrl('http://localhost:8080/api/v1')).toBe(true);
    });

    it('accepts valid relative paths', () => {
      expect(isSafeUrl('/dashboard')).toBe(true);
      expect(isSafeUrl('/api/v1/documents/1')).toBe(true);
    });

    it('accepts blob URLs', () => {
      expect(isSafeUrl('blob:http://localhost:5174/12345')).toBe(true);
    });

    it('strictly rejects malicious XSS javascript: URLs', () => {
      expect(isSafeUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeUrl('  javascript:alert(document.cookie)')).toBe(false);
      expect(isSafeUrl('JAVASCRIPT:void(0)')).toBe(false);
    });

    it('rejects data: URLs and vbscript:', () => {
      expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
      expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false);
    });

    it('rejects protocol-relative and invalid URLs', () => {
      expect(isSafeUrl('//malicious-site.com/exploit')).toBe(false);
      expect(isSafeUrl('')).toBe(false);
      expect(isSafeUrl(null)).toBe(false);
      expect(isSafeUrl(undefined)).toBe(false);
    });
  });

  describe('sanitizeUrl', () => {
    it('returns safe URL as is', () => {
      expect(sanitizeUrl('https://buildtwin360.com')).toBe('https://buildtwin360.com');
    });

    it('returns fallback for dangerous URLs', () => {
      expect(sanitizeUrl('javascript:alert(1)')).toBe('#');
      expect(sanitizeUrl('data:text/html,abc', '/safe')).toBe('/safe');
    });
  });

  describe('sanitizeFilename', () => {
    it('removes directory traversal sequences', () => {
      expect(sanitizeFilename('../../../etc/passwd')).toBe('passwd');
      expect(sanitizeFilename('..\\..\\windows\\system32\\cmd.exe')).toBe('cmd.exe');
    });

    it('removes null bytes and control characters', () => {
      expect(sanitizeFilename('report\x00.pdf')).toBe('report.pdf');
    });

    it('handles clean filenames properly', () => {
      expect(sanitizeFilename('Ashok_Grandeur_Blueprint_v2.dwg')).toBe('Ashok_Grandeur_Blueprint_v2.dwg');
    });
  });

  describe('isSafeFile', () => {
    it('approves legitimate construction documents', () => {
      const pdf = { name: 'floor_plan.pdf', size: 1024 * 1024 };
      expect(isSafeFile(pdf).safe).toBe(true);

      const cad = { name: 'site_layout.dwg', size: 2 * 1024 * 1024 };
      expect(isSafeFile(cad).safe).toBe(true);
    });

    it('blocks dangerous executable files', () => {
      const exe = { name: 'trojan.exe', size: 1024 };
      const res = isSafeFile(exe);
      expect(res.safe).toBe(false);
      expect(res.error).toContain('.exe');

      const sh = { name: 'deploy.sh', size: 500 };
      expect(isSafeFile(sh).safe).toBe(false);

      const html = { name: 'xss.html', size: 500 };
      expect(isSafeFile(html).safe).toBe(false);
    });

    it('enforces maximum file size limit', () => {
      const bigFile = { name: 'huge_file.pdf', size: 30 * 1024 * 1024 };
      const res = isSafeFile(bigFile, { maxSizeMb: 20 });
      expect(res.safe).toBe(false);
      expect(res.error).toContain('20MB');
    });
  });

  describe('maskSensitiveData', () => {
    it('redacts Bearer tokens', () => {
      const log = 'Request with Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIn0.signature';
      const masked = maskSensitiveData(log);
      expect(masked).toContain('Bearer [REDACTED_TOKEN]');
      expect(masked).not.toContain('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9');
    });
  });
});

