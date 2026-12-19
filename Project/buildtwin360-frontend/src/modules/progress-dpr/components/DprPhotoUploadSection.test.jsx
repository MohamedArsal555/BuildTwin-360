import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import {
  DprPhotoUploadSection,
  MAX_FILE_SIZE_BYTES,
  MAX_PHOTO_SIZE_MB,
} from './DprPhotoUploadSection';

describe('DprPhotoUploadSection 50MB Photo Size Limit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays "Photo Uploading Size Must Be 50MB" notice inside the upload zone', () => {
    render(<DprPhotoUploadSection photos={[]} onChange={vi.fn()} />);

    expect(MAX_PHOTO_SIZE_MB).toBe(50);
    expect(MAX_FILE_SIZE_BYTES).toBe(50 * 1024 * 1024);
    expect(screen.getByText('Photo Uploading Size Must Be 50MB')).toBeInTheDocument();
  });

  it('rejects photos larger than 50MB and displays the size validation notice', async () => {
    const onChange = vi.fn();
    const { container } = render(<DprPhotoUploadSection photos={[]} onChange={onChange} />);

    const input = container.querySelector('input[type="file"]');
    const oversizedPhoto = new File(['binary'], 'oversized-site-photo.jpg', { type: 'image/jpeg' });
    Object.defineProperty(oversizedPhoto, 'size', { value: MAX_FILE_SIZE_BYTES + 1 });

    fireEvent.change(input, { target: { files: [oversizedPhoto] } });

    expect(
      await screen.findByText(
        /Photo Uploading Size Must Be 50MB\. The following file\(s\) exceed 50MB: oversized-site-photo\.jpg/i
      )
    ).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('accepts a valid photo within the 50MB limit', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <DprPhotoUploadSection
        photos={[]}
        onChange={onChange}
        availableActivities={['Slab Concreting']}
      />
    );

    const input = container.querySelector('input[type="file"]');
    const validPhoto = new File(['<svg xmlns="http://www.w3.org/2000/svg"></svg>'], 'site-grid.svg', {
      type: 'image/svg+xml',
    });
    Object.defineProperty(validPhoto, 'size', { value: MAX_FILE_SIZE_BYTES });

    fireEvent.change(input, { target: { files: [validPhoto] } });

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    const uploaded = onChange.mock.calls[0][0];
    expect(uploaded).toHaveLength(1);
    expect(uploaded[0]).toMatchObject({
      name: 'site-grid.svg',
      size: MAX_FILE_SIZE_BYTES,
      activityTag: 'Slab Concreting',
    });
  });
});
