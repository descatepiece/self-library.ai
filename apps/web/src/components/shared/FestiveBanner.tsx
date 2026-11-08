import React, { useState } from 'react';
import { FESTIVE_CONFIG } from '../../config/festive';
import { Sparkles, Flame, Tag, X } from 'lucide-react';

interface FestiveBannerProps {
  onUpgradeClick?: () => void;
  className?: string;
  dismissible?: boolean;
}

export const FestiveBanner: React.FC<FestiveBannerProps> = ({
  onUpgradeClick,
  className = '',
  dismissible = true,
}) => {
  const [dismissed, setDismissed] = useState(false);

  if (!FESTIVE_CONFIG.enabled || dismissed) return null;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/40 via-yellow-950/25 to-orange-950/40 p-4 sm:p-5 shadow-lg backdrop-blur-md transition-all ${className}`}
    >
      {/* Decorative Warm Festive Ambient Glows */}
      <div className="absolute -top-12 -left-12 w-36 h-36 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-12 -right-12 w-36 h-36 bg-orange-500/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Left: Diya Icon & Text */}
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-amber-950 flex items-center justify-center font-bold shadow-md shrink-0 ring-2 ring-amber-400/40 animate-pulse">
            <span className="text-xl" role="img" aria-label="Diya">🪔</span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-300" />
                {FESTIVE_CONFIG.badgeText}
              </span>
              <span className="text-[11px] text-amber-200/70 font-mono">
                Code: <strong className="text-amber-200 font-bold">{FESTIVE_CONFIG.promoCode}</strong>
              </span>
            </div>

            <h3 className="text-sm sm:text-base font-bold text-amber-100 font-fraunces flex items-center gap-1.5">
              {FESTIVE_CONFIG.bannerTitle}
            </h3>
            <p className="text-xs text-amber-200/80 max-w-xl leading-relaxed">
              {FESTIVE_CONFIG.bannerSubtitle}
            </p>
          </div>
        </div>

        {/* Right: CTA Button & Dismiss */}
        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end shrink-0">
          {onUpgradeClick && (
            <button
              onClick={onUpgradeClick}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-amber-950 font-bold text-xs shadow-md transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Tag className="w-3.5 h-3.5 text-amber-950" />
              <span>Claim 50% Discount</span>
            </button>
          )}

          {dismissible && (
            <button
              onClick={() => setDismissed(true)}
              className="p-1.5 text-amber-300/60 hover:text-amber-200 transition-colors rounded-lg cursor-pointer"
              title="Close Banner"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

