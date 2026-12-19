import { useEffect, useState, useMemo } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Download, Plus, Trash2, Camera, Layers, Building } from 'lucide-react';
import { Button, Input, Modal, Select, Textarea } from '@/design-system';
import { useToastStore } from '@/design-system/components/Toast/Toast';
import { DprPhotoUploadSection } from './DprPhotoUploadSection';

const UNITS = [
  { value: 'm3', label: 'm3' },
  { value: 'm2', label: 'm2' },
  { value: 'm', label: 'm' },
  { value: 'Nos', label: 'Nos' },
  { value: 'kg', label: 'kg' },
  { value: '%', label: '%' },
  { value: 'Rmt', label: 'Rmt' },
  { value: 'MT', label: 'MT' },
  { value: 'Sqft', label: 'Sqft' },
];

const emptyQuantity = () => ({ workDescription: '', completedQuantity: '', unit: 'm3' });

const initialValues = () => ({
  reportDate: new Date().toISOString().slice(0, 10),
  siteName: '',
  activity: '',
  remarks: '',
  quantities: [emptyQuantity()],
});

function isFiniteQuantity(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function toPayload(values, status, submittedBy, photos = [], targetProjectId = 1, activeProject = null) {
  const quantities = (values.quantities ?? [])
    .filter((quantity) => quantity.workDescription?.trim() || isFiniteQuantity(quantity.completedQuantity))
    .map((quantity) => ({
      workDescription: quantity.workDescription?.trim() ?? '',
      completedQuantity: isFiniteQuantity(quantity.completedQuantity) ? quantity.completedQuantity : null,
      unit: quantity.unit,
    }));

  return {
    projectId: Number(targetProjectId || 1),
    projectName: activeProject?.name || values.siteName?.trim() || 'Active Project',
    reportDate: values.reportDate,
    siteName: values.siteName.trim(),
    activity: values.activity.trim(),
    quantities,
    photos: (photos || []).map((p) => ({
      id: p.id,
      name: p.name,
      size: p.size,
      type: p.type,
      previewUrl: p.previewUrl || p.photoUrl || p.dataUrl || p.url,
      dataUrl: p.dataUrl || p.previewUrl || p.photoUrl || p.url,
      photoUrl: p.photoUrl || p.dataUrl || p.previewUrl || p.url,
      activityTag: p.activityTag || 'General Progress',
      caption: p.caption || '',
      locationTag: p.locationTag || '',
      uploadedAt: p.uploadedAt || new Date().toISOString(),
    })),
    remarks: values.remarks?.trim() ?? '',
    status,
    submittedBy,
  };
}

export function DprEntryFormModal({
  open,
  onClose,
  onSave,
  isSaving,
  submittedBy,
  initialData = null,
  activeProject = null,
  projectId = 1,
  projects = [],
}) {
  const isEdit = Boolean(initialData && initialData.id);
  const form = useForm({ mode: 'onBlur', defaultValues: initialValues() });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: 'quantities' });
  const [photos, setPhotos] = useState([]);
  const pushToast = useToastStore((s) => s.push);

  const [selectedModalProjectId, setSelectedModalProjectId] = useState(
    Number(initialData?.projectId || projectId || activeProject?.id || 1)
  );

  useEffect(() => {
    if (open) {
      const targetId = Number(initialData?.projectId || projectId || activeProject?.id || 1);
      setSelectedModalProjectId(targetId);
    }
  }, [open, projectId, initialData, activeProject]);

  const currentModalProject = useMemo(() => {
    if (Array.isArray(projects) && projects.length > 0) {
      return (
        projects.find((p) => Number(p.id) === Number(selectedModalProjectId)) ||
        activeProject ||
        projects[0]
      );
    }
    return activeProject;
  }, [projects, selectedModalProjectId, activeProject]);

  // Dynamically extract work item names for live activity tagging
  const watchedQuantities = form.watch('quantities') || [];
  const watchedActivity = form.watch('activity') || '';
  const liveActivities = Array.from(
    new Set([
      watchedActivity.trim(),
      ...watchedQuantities.map((q) => q.workDescription?.trim()).filter(Boolean),
    ].filter(Boolean))
  );

  useEffect(() => {
    if (open) {
      if (initialData) {
        form.reset({
          reportDate: initialData.reportDate || initialData.date || new Date().toISOString().slice(0, 10),
          siteName: initialData.siteName || initialData.project || currentModalProject?.name || '',
          activity: initialData.activity || '',
          remarks: initialData.remarks || '',
          quantities:
            Array.isArray(initialData.quantities) && initialData.quantities.length > 0
              ? initialData.quantities.map((q) => ({
                  workDescription: q.workDescription || '',
                  completedQuantity: q.completedQuantity ?? '',
                  unit: q.unit || 'm3',
                }))
              : [emptyQuantity()],
        });
        setPhotos(initialData.photos || []);
      } else {
        const defaultSiteName = currentModalProject?.name
          ? `${currentModalProject.name}${currentModalProject.code ? ` (${currentModalProject.code})` : ''}`
          : 'Ashok Grandeur - Padur, Chennai';
        form.reset({
          reportDate: new Date().toISOString().slice(0, 10),
          siteName: defaultSiteName,
          activity: '',
          remarks: '',
          quantities: [emptyQuantity()],
        });
        setPhotos([]);
      }
    }
  }, [open, initialData, currentModalProject, form]);

  const [actionLoading, setActionLoading] = useState(null); // 'draft' | 'download' | 'submit' | null

  // Determine logical submission target status & label based on current report lifecycle
  const submitTargetStatus = isEdit
    ? initialData?.status === 'DRAFT'
      ? 'SUBMITTED'
      : (initialData?.status || 'SUBMITTED')
    : 'SUBMITTED';

  const submitButtonLabel = isEdit
    ? initialData?.status === 'DRAFT'
      ? 'Submit for Approval'
      : initialData?.status === 'REJECTED'
      ? 'Resubmit DPR'
      : 'Update DPR'
    : 'Submit DPR';

  const targetStatusForPdf = isEdit ? (initialData?.status || 'DRAFT') : 'DRAFT';

  async function save(targetStatus, downloadAfter = false) {
    const actionKey = downloadAfter ? 'download' : targetStatus === 'DRAFT' ? 'draft' : 'submit';
    setActionLoading(actionKey);

    try {
      const values = form.getValues();

      // Ensure siteName has a reasonable fallback if blank
      if (!values.siteName?.trim()) {
        const fallbackSite = initialData?.siteName || initialData?.projectName || activeProject?.name || 'Ashok Grandeur - Padur, Chennai';
        form.setValue('siteName', fallbackSite);
        values.siteName = fallbackSite;
      }

      // Ensure reportDate has fallback
      if (!values.reportDate) {
        const fallbackDate = initialData?.reportDate || new Date().toISOString().slice(0, 10);
        form.setValue('reportDate', fallbackDate);
        values.reportDate = fallbackDate;
      }

      // Check basic date and site validation
      const baseValid = await form.trigger(['reportDate', 'siteName']);
      if (!baseValid) {
        setActionLoading(null);
        return;
      }

      form.clearErrors(['activity', 'quantities']);

      // Clean quantities: filter out rows that are completely empty
      const rawQuantities = values.quantities || [];
      const cleanedQuantities = rawQuantities.filter(
        (q) =>
          q.workDescription?.trim() ||
          (q.completedQuantity !== '' && q.completedQuantity != null && !isNaN(Number(q.completedQuantity)))
      );

      // Auto-derive work summary if blank from photo tags, quantities, remarks, or site
      let activitySummary = values.activity?.trim() || '';
      if (!activitySummary) {
        const taggedPhoto = photos.find((p) => p.activityTag && p.activityTag !== 'General Progress');
        const qtyItem = cleanedQuantities.find((q) => q.workDescription?.trim());
        if (qtyItem) {
          activitySummary = cleanedQuantities
            .map((q) => q.workDescription?.trim())
            .filter(Boolean)
            .join(', ');
        } else if (taggedPhoto) {
          activitySummary = taggedPhoto.activityTag;
        } else if (values.remarks?.trim()) {
          activitySummary = values.remarks.trim().slice(0, 80);
        } else {
          activitySummary = values.siteName ? `${values.siteName} Shift Progress` : 'Site Work Shift Progress';
        }
        form.setValue('activity', activitySummary);
        values.activity = activitySummary;
      }

      // Strict validation only when submitting for review (targetStatus === 'SUBMITTED')
      if (targetStatus === 'SUBMITTED') {
        let hasQuantityErrors = false;

        // Validate any filled quantity row
        rawQuantities.forEach((quantity, index) => {
          const hasDesc = Boolean(quantity.workDescription?.trim());
          const hasQty =
            quantity.completedQuantity !== '' &&
            quantity.completedQuantity != null &&
            !isNaN(Number(quantity.completedQuantity));

          if (hasDesc || hasQty) {
            if (!hasDesc) {
              form.setError(`quantities.${index}.workDescription`, {
                type: 'required',
                message: 'Work item name is required.',
              });
              hasQuantityErrors = true;
            }
            if (!hasQty || Number(quantity.completedQuantity) <= 0) {
              form.setError(`quantities.${index}.completedQuantity`, {
                type: 'min',
                message: 'Enter a quantity greater than zero.',
              });
              hasQuantityErrors = true;
            }
            if (!quantity.unit) {
              form.setError(`quantities.${index}.unit`, {
                type: 'required',
                message: 'Unit is required.',
              });
              hasQuantityErrors = true;
            }
          }
        });

        if (hasQuantityErrors) {
          pushToast('Please check completed quantities and enter valid positive numbers.', 'warning');
          setActionLoading(null);
          return;
        }
      }

      const targetProjId = Number(selectedModalProjectId || initialData?.projectId || projectId || 1);
      const payload = toPayload(values, targetStatus, submittedBy, photos, targetProjId, currentModalProject);
      if (isEdit) {
        payload.id = initialData.id;
        payload.projectId = initialData.projectId || targetProjId;
        payload.reportCode = initialData.reportCode;
      }

      await onSave(payload, downloadAfter);
    } catch (_err) {
      // The parent component handles error toast
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!isSaving && !actionLoading) onClose();
      }}
      size="xl"
      title={isEdit ? `Edit Daily Progress Report: ${initialData?.siteName || initialData?.id}` : 'New Daily Progress Report (DPR)'}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={Boolean(actionLoading) || isSaving}
          >
            Cancel
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {/* Button 1: Save as Draft */}
            <Button
              type="button"
              variant="outline"
              onClick={() => save('DRAFT', false)}
              isLoading={actionLoading === 'draft'}
              disabled={Boolean(actionLoading) || isSaving}
              title="Save current progress as draft without submitting for managerial review"
            >
              {isEdit ? 'Save as Draft' : 'Save Draft'}
            </Button>

            {/* Button 2: Save & Download PDF */}
            <Button
              type="button"
              variant="outline"
              className="flex items-center gap-1.5 border-brand-500 text-brand-600 hover:bg-brand-50"
              onClick={() => save(targetStatusForPdf, true)}
              isLoading={actionLoading === 'download'}
              disabled={Boolean(actionLoading) || isSaving}
              title="Save current changes and immediately download PDF Daily Progress Report"
            >
              <Download className="h-4 w-4" />
              <span>Save & Download PDF</span>
            </Button>

            {/* Button 3: Update DPR / Submit DPR */}
            <Button
              type="button"
              onClick={() => save(submitTargetStatus, false)}
              isLoading={actionLoading === 'submit'}
              disabled={Boolean(actionLoading) || isSaving}
              title={
                isEdit
                  ? initialData?.status === 'DRAFT'
                    ? 'Submit draft DPR for managerial approval'
                    : 'Save and update this DPR'
                  : 'Submit DPR for managerial review'
              }
            >
              {submitButtonLabel}
            </Button>
          </div>
        </div>
      }
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          save('SUBMITTED');
        }}
      >
        {/* Target Project Lock / Selector Indicator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 sm:p-3.5 rounded-xl border border-brand-200 bg-brand-50/70 dark:bg-brand-950/30 dark:border-brand-900/50">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-white shadow-xs">
              <Building className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-brand-900 dark:text-brand-300">
                  Target Project:
                </span>
                {currentModalProject?.code && (
                  <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-100 text-brand-900 dark:bg-brand-900/60 dark:text-brand-200">
                    {currentModalProject.code}
                  </span>
                )}
              </div>
              {projects && projects.length > 1 && !isEdit ? (
                <select
                  value={selectedModalProjectId}
                  onChange={(e) => {
                    const newId = Number(e.target.value);
                    setSelectedModalProjectId(newId);
                    const found = projects.find((p) => Number(p.id) === newId);
                    if (found) {
                      form.setValue('siteName', `${found.name}${found.code ? ` (${found.code})` : ''}`);
                    }
                  }}
                  className="mt-1 w-full max-w-sm rounded-lg border border-brand-300 bg-white px-2.5 py-1 text-xs sm:text-sm font-bold text-ink-900 shadow-2xs focus:border-brand-500 focus:outline-none dark:border-brand-700 dark:bg-slate-900 dark:text-ink-100 cursor-pointer"
                  title="Assign DPR to this project"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.code ? `(${p.code})` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-xs sm:text-sm font-bold text-ink-900 dark:text-ink-100 truncate">
                  {currentModalProject?.name || `Project #${selectedModalProjectId}`}
                </p>
              )}
            </div>
          </div>
          <span className="self-start sm:self-center shrink-0 text-[10px] sm:text-xs font-semibold text-brand-700 dark:text-brand-300 bg-white dark:bg-slate-900 px-2.5 py-1 rounded-md border border-brand-200 dark:border-brand-800 shadow-2xs">
            Saving exclusively to this project
          </span>
        </div>

        {/* Basic Details */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Report date *"
            type="date"
            disabled={isSaving}
            error={form.formState.errors.reportDate?.message}
            {...form.register('reportDate', { required: 'Report date is required.' })}
          />
          <Input
            label="Site location / specific zone *"
            placeholder="e.g. Block A, Tower 02, Level 03"
            hint={`Specific zone or work area within ${activeProject?.name || 'active project'}.`}
            disabled={isSaving}
            error={form.formState.errors.siteName?.message}
            {...form.register('siteName', {
              required: 'Project or site location is required.',
              validate: (value) => value.trim().length > 1 || 'Enter a project or site location.',
            })}
          />
        </div>

        <Input
          label="Work summary"
          placeholder="e.g. Slab concreting at Level 03"
          hint="Required when submitting; a draft can be completed later."
          disabled={isSaving}
          error={form.formState.errors.activity?.message}
          {...form.register('activity')}
        />

        {/* Quantities Section */}
        <section className="rounded-xl border border-surface-border p-4 bg-surface-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-semibold text-ink-900 text-sm">Completed quantities</h4>
              <p className="text-xs text-ink-500">Record each activity completed during this reporting period.</p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => append(emptyQuantity())} disabled={isSaving}>
              <Plus className="h-4 w-4" />
              Add quantity
            </Button>
          </div>

          <div className="flex flex-col gap-3">
            {fields.map((field, index) => (
              <div key={field.id} className="grid grid-cols-1 items-start gap-3 rounded-lg bg-surface-subtle p-3 sm:grid-cols-[minmax(0,1fr)_9rem_7rem_auto]">
                <Input
                  label={index === 0 ? 'Work item' : undefined}
                  placeholder="e.g. Concrete placement"
                  disabled={isSaving}
                  error={form.formState.errors.quantities?.[index]?.workDescription?.message}
                  {...form.register(`quantities.${index}.workDescription`)}
                />
                <Input
                  label={index === 0 ? 'Completed qty.' : undefined}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  disabled={isSaving}
                  error={form.formState.errors.quantities?.[index]?.completedQuantity?.message}
                  {...form.register(`quantities.${index}.completedQuantity`, { valueAsNumber: true })}
                />
                <Select
                  label={index === 0 ? 'Unit' : undefined}
                  options={UNITS}
                  disabled={isSaving}
                  error={form.formState.errors.quantities?.[index]?.unit?.message}
                  {...form.register(`quantities.${index}.unit`)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-0 sm:mt-7"
                  onClick={() => remove(index)}
                  disabled={isSaving || fields.length === 1}
                  aria-label={`Remove quantity ${index + 1}`}
                  title={fields.length === 1 ? 'Keep one row available for entry' : 'Remove quantity'}
                >
                  <Trash2 className="h-4 w-4 text-status-danger" />
                </Button>
              </div>
            ))}
          </div>
        </section>

        {/* Photo Upload & Activity Tagging Feature */}
        <DprPhotoUploadSection
          photos={photos}
          onChange={setPhotos}
          disabled={isSaving}
          availableActivities={liveActivities}
        />

        <Textarea
          label="Remarks / Site observations"
          rows={3}
          placeholder="Mention site conditions, weather, delays, safety observations, manpower notes, or follow-up items."
          disabled={isSaving}
          error={form.formState.errors.remarks?.message}
          {...form.register('remarks', { maxLength: { value: 1000, message: 'Remarks cannot exceed 1,000 characters.' } })}
        />
      </form>
    </Modal>
  );
}
