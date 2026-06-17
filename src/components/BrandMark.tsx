import React from 'react';
import { cn } from '../lib/utils';

interface BrandMarkProps {
  className?: string;
  compact?: boolean;
  useLogoImage?: boolean;
  hideWordmark?: boolean;
}

const BRAND_LOGO_URL = 'https://i.postimg.cc/Qx0vj8Lx/LOGO-A-FULL-COLOR.png';

export function BrandMark({
  className,
  compact = false,
  useLogoImage = false,
  hideWordmark = false,
}: BrandMarkProps) {
  const [imageError, setImageError] = React.useState(false);
  const showImage = useLogoImage && !imageError;

  return (
    <div className={cn('flex items-center justify-center', className)}>
      <div className="flex flex-col items-center gap-2">
        {showImage ? (
          <img
            src={BRAND_LOGO_URL}
            alt="Arjé Pastelería"
            className={cn(
              'h-auto object-contain',
              compact ? 'w-28' : 'w-44'
            )}
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-primary/20 bg-primary/10 text-primary shadow-sm">
            <span className="text-2xl font-black tracking-tighter">A</span>
          </div>
        )}
        {!compact && !hideWordmark && (
          <div className="text-center leading-tight">
            <p className="text-sm font-black uppercase tracking-[0.35em] text-primary">
              Arje
            </p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
              Pasteleria
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
