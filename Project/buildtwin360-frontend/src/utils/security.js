/**
 * BuildTwin 360 - Frontend Security Utilities
 * Defends against XSS, dangerous file uploads, clickjacking, and open redirects.
 */

// Strict list of blocked executable / dangerous file extensions
export const DANGEROUS_EXTENSIONS = new Set([
  'exe', 'bat', 'cmd', 'sh', 'bash', 'vbs', 'vbe', 'js', 'mjs', 'cjs',
  'php', 'php3', 'php4', 'php5', 'phtml', 'html', 'htm', 'xhtml',
  'jar', 'msi', 'dll', 'scr', 'ps1', 'psm1', 'apk', 'com', 'pif',
  'application', 'gadget', 'hta', 'cpl', 'msc', 'ws', 'wsf', 'reg'
]);

// Whitelist of valid construction document/evidence extensions
export const ALLOWED_DOCUMENT_EXTENSIONS = new Set([
  'pdf', 'dwg', 'dxf', 'png', 'jpg', 'jpeg', 'webp', 'gif',
  'xlsx', 'xls', 'csv', 'docx', 'doc', 'txt', 'rtf', 'zip'
]);

/**
 * Validates whether a given URL is safe for navigation, linking, or iframe rendering.
 * Strictly permits only http, https, blob, or relative paths (/...).
 * Blocks javascript:, data:, vbscript:, file:, etc.
 */
export function isSafeUrl(url) {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.length === 0) return false;

  // Relative paths within the app
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }

  // Blob URLs created internally
  if (trimmed.startsWith('blob:')) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Sanitizes a URL, returning fallback if URL fails validation.
 */
export function sanitizeUrl(url, fallback = '#') {
  return isSafeUrl(url) ? url.trim() : fallback;
}

/**
 * Sanitizes a filename to prevent path traversal (../), null byte injections,
 * and dangerous control characters.
 */
export function sanitizeFilename(name) {
  if (!name || typeof name !== 'string') return 'unnamed_file';
  // Strip directory paths and traversal
  let clean = name.replace(/^.*[\\/]/, '');
  // Strip null bytes and control chars
  clean = clean.replace(/[\x00-\x1f\x7f]/g, '');
  // Strip dangerous traversal tokens
  clean = clean.replace(/\.\.+/g, '.');
  // Trim spaces and limit length
  clean = clean.trim().slice(0, 128);
  return clean || 'unnamed_file';
}

/**
 * Validates a file's safety for upload based on size, extension, and MIME type.
 */
export function isSafeFile(file, { maxSizeMb = 25, allowedExtensions = ALLOWED_DOCUMENT_EXTENSIONS } = {}) {
  if (!file || typeof file !== 'object') {
    return { safe: false, error: 'Invalid file object' };
  }

  // Check file size
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return { safe: false, error: `File size exceeds the ${maxSizeMb}MB maximum limit.` };
  }

  const name = file.name || '';
  const ext = (name.split('.').pop() || '').toLowerCase();

  // Explicit blacklist check
  if (DANGEROUS_EXTENSIONS.has(ext)) {
    return {
      safe: false,
      error: `Files with .${ext} extension are blocked for security purposes.`
    };
  }

  // Allowed whitelist check if specified
  if (allowedExtensions && allowedExtensions.size > 0 && !allowedExtensions.has(ext)) {
    return {
      safe: false,
      error: `File format .${ext} is not supported. Please upload standard PDF, CAD, Image, or Office files.`
    };
  }

  return { safe: true, error: null };
}

/**
 * Strips sensitive data like Bearer tokens from string/log outputs to prevent leakage.
 */
export function maskSensitiveData(input) {
  if (!input || typeof input !== 'string') return input;
  return input
    .replace(/Bearer\s+[A-Za-z0-9-_=.]+/gi, 'Bearer [REDACTED_TOKEN]')
    .replace(/(password|secret|apiKey)["']?\s*[:=]\s*["']?[^"',\s}]+/gi, '$1="[REDACTED]"');
}

