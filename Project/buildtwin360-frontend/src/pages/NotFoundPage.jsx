import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft, Sparkles } from 'lucide-react';
import { Button } from '@/design-system/components/Button/Button';

export function NotFoundPage() {
  const navigate = useNavigate();
  const [blueprintMode, setBlueprintMode] = useState(false);

  return (
    <div
      className={`relative min-h-[90vh] flex flex-col items-center justify-center p-4 sm:p-6 transition-all duration-500 overflow-hidden ${
        blueprintMode
          ? 'bg-slate-950 text-cyan-400 font-mono'
          : 'bg-surface-subtle text-ink-900'
      }`}
    >
      {/* Background Architectural Grid Pattern */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${
          blueprintMode ? 'opacity-30' : 'opacity-10'
        }`}
        style={{
          backgroundImage: blueprintMode
            ? 'linear-gradient(to right, #06b6d4 1px, transparent 1px), linear-gradient(to bottom, #06b6d4 1px, transparent 1px)'
            : 'linear-gradient(to right, #2f6fed 1px, transparent 1px), linear-gradient(to bottom, #2f6fed 1px, transparent 1px)',
          backgroundSize: blueprintMode ? '24px 24px' : '40px 40px',
        }}
      />

      {/* Main Interactive Card */}
      <div
        className={`relative z-10 w-full max-w-lg rounded-2xl p-6 sm:p-8 transition-all duration-300 shadow-2xl ${
          blueprintMode
            ? 'bg-slate-900/90 border-2 border-cyan-500/60 shadow-cyan-900/30 backdrop-blur-xl'
            : 'surface-panel bg-white/95 border border-surface-border backdrop-blur-xl shadow-brand-950/10'
        }`}
      >
        {/* Top CAD Meta Bar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 pb-4 mb-6 border-b text-[11px] font-mono tracking-wider ${
            blueprintMode ? 'border-cyan-500/30 text-cyan-300/80' : 'border-surface-border text-ink-500'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
            </span>
            <span>BUILDTWIN // ERROR_LOG_404</span>
          </div>

          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setBlueprintMode(!blueprintMode)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase transition-all duration-200 cursor-pointer ${
                blueprintMode
                  ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                  : 'bg-brand-50 text-brand-700 hover:bg-brand-100 border border-brand-200'
              }`}
              title="Toggle architectural CAD blueprint wireframe view"
            >
              <Sparkles className="h-3 w-3" />
              <span>{blueprintMode ? 'Standard View' : 'CAD Blueprint View'}</span>
            </button>
          </div>
        </div>

        {/* Center 404 Headline */}
        <div className="text-center mb-8 pt-2">
          <h1
            className={`text-7xl sm:text-8xl font-black tracking-tight mb-3 font-mono ${
              blueprintMode ? 'text-cyan-400 drop-shadow-[0_0_15px_rgba(6,182,212,0.4)]' : 'text-brand-900'
            }`}
          >
            404
          </h1>

          <h2
            className={`text-xl sm:text-2xl font-bold mb-2 tracking-tight ${
              blueprintMode ? 'text-white' : 'text-ink-900'
            }`}
          >
            Zone Not Found in Blueprint
          </h2>

          <p
            className={`text-xs sm:text-sm max-w-sm mx-auto leading-relaxed ${
              blueprintMode ? 'text-cyan-200/80 font-sans' : 'text-ink-500'
            }`}
          >
            The construction coordinate or page you requested does not exist in this project sector. It may have been moved, decommissioned, or mistyped.
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-5 border-t border-surface-border/70">
          <Button
            variant="outline"
            size="md"
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto flex items-center justify-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Go Back</span>
          </Button>

          <Button
            variant="primary"
            size="md"
            onClick={() => navigate('/dashboard')}
            className="w-full sm:w-auto flex items-center justify-center gap-2 font-semibold shadow-md"
          >
            <Home className="h-4 w-4" />
            <span>Return to Dashboard</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default NotFoundPage;
