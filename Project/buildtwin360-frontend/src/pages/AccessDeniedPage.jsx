import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Home, ArrowLeft, Lock, UserCheck } from 'lucide-react';
import { Button } from '@/design-system/components/Button/Button';
import { useAuthStore, ROLE_LABELS } from '@/context/authStore';
import { normalizeRole } from '@/constants/roles';

export function AccessDeniedPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const primaryRole = normalizeRole(user?.roles?.[0]);
  const roleName = ROLE_LABELS[primaryRole] || user?.roles?.[0] || 'Authenticated User';

  return (
    <div className="min-h-[85vh] flex flex-col items-center justify-center p-4 sm:p-6 bg-surface-subtle">
      <div className="surface-panel w-full max-w-lg rounded-2xl p-6 sm:p-8 text-center bg-white border border-surface-border shadow-xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 mb-4 shadow-sm">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-rose-100 text-rose-800 mb-2">
          <Lock className="h-3 w-3" />
          HTTP 403 Forbidden
        </span>

        <h1 className="text-2xl font-bold text-brand-950 mb-2">Access Restricted</h1>
        <p className="text-xs sm:text-sm text-ink-600 mb-6 leading-relaxed">
          Your current account does not have sufficient role permissions to view or execute operations in this domain sector.
        </p>

        {user && (
          <div className="p-3 mb-6 rounded-xl bg-surface-subtle border border-surface-border text-xs flex items-center justify-between text-left">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Current Profile</div>
              <div className="font-semibold text-ink-900">{user.name || user.username}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-ink-400">Assigned Role</div>
              <div className="font-semibold text-brand-700 flex items-center gap-1 justify-end">
                <UserCheck className="h-3.5 w-3.5" />
                {roleName}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row items-center justify-center gap-3">
          <Button variant="outline" size="md" onClick={() => navigate(-1)} className="w-full sm:w-auto">
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Go Back
          </Button>
          <Button variant="primary" size="md" onClick={() => navigate('/dashboard')} className="w-full sm:w-auto">
            <Home className="h-4 w-4 mr-1.5" />
            Return to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}

export default AccessDeniedPage;

