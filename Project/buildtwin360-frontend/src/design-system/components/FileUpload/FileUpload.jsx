import React, { useRef, useState } from 'react';
import { UploadCloud, X, FileText, AlertCircle } from 'lucide-react';
import { cn } from '@/design-system/utils/cn';
import { isSafeFile, sanitizeFilename, ALLOWED_DOCUMENT_EXTENSIONS } from '@/utils/security';

/**
 * Hardened file upload component with client-side extension whitelisting,
 * executable blacklist blocking, filename sanitization, and safe drag-and-drop.
 */
export function FileUpload({
  label = 'Upload evidence',
  accept = 'image/*,.pdf,.dwg,.dxf,.xlsx,.docx',
  multiple = true,
  maxSizeMb = 10,
  allowedExtensions = ALLOWED_DOCUMENT_EXTENSIONS,
  onFilesSelected,
  className,
}) {
  const inputRef = useRef(null);
  const [selected, setSelected] = useState([]);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleFiles(fileList) {
    if (!fileList || fileList.length === 0) return;
    const rawList = Array.from(fileList);
    const validList = [];

    for (const file of rawList) {
      // 1. Comprehensive security check (size + extension whitelist + blacklist)
      const check = isSafeFile(file, { maxSizeMb, allowedExtensions });
      if (!check.safe) {
        setError(check.error);
        return;
      }

      // 2. Sanitize filename against path traversal & control characters
      const sanitizedName = sanitizeFilename(file.name);
      Object.defineProperty(file, 'name', {
        value: sanitizedName,
        writable: false,
      });

      validList.push(file);
    }

    setError(null);
    setSelected(validList);
    if (onFilesSelected) {
      onFilesSelected(validList);
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer && e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {label && <span className="text-sm font-semibold text-ink-700">{label}</span>}

      <div
        role="button"
        tabIndex={0}
        aria-label="File upload dropzone"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={cn(
          'flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed py-7 px-4 text-center cursor-pointer transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 select-none',
          isDragging
            ? 'border-brand-500 bg-brand-50/60 text-brand-700'
            : 'border-surface-border bg-surface-subtle text-ink-500 hover:border-brand-400 hover:text-brand-600'
        )}
      >
        <UploadCloud className="h-7 w-7 text-brand-600 mb-0.5" />
        <span className="text-sm font-medium">Click to browse or drag &amp; drop files here</span>
        <span className="text-xs text-ink-400">
          Supported: PDF, CAD, Images, Office &bull; Up to {maxSizeMb}MB each
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          // Reset input value so re-selecting same file triggers onChange
          e.target.value = '';
        }}
      />

      {error && (
        <div className="flex items-center gap-1.5 p-2 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {selected.length > 0 && (
        <ul className="flex flex-col gap-1.5 mt-1">
          {selected.map((f, i) => (
            <li
              key={`${f.name}-${i}`}
              className="flex items-center justify-between rounded-lg border border-surface-border bg-white px-3 py-2 text-xs text-ink-700 shadow-2xs"
            >
              <span className="flex items-center gap-2 truncate font-medium">
                <FileText className="h-4 w-4 text-brand-600 shrink-0" />
                <span className="truncate">{f.name}</span>
                <span className="text-[10px] text-ink-400 font-mono shrink-0">
                  ({(f.size / 1024).toFixed(0)} KB)
                </span>
              </span>
              <button
                type="button"
                aria-label={`Remove file ${f.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelected((prev) => {
                    const next = prev.filter((_, idx) => idx !== i);
                    if (onFilesSelected) onFilesSelected(next);
                    return next;
                  });
                }}
                className="text-ink-400 hover:text-rose-600 transition-colors p-1"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default FileUpload;
