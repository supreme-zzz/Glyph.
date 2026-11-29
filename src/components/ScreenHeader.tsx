import { ArrowLeft } from 'lucide-react';
import { ReactNode } from 'react';
import { triggerHaptic } from '../utils/haptics';

interface ScreenHeaderProps {
  title: string;
  onBack: () => void;
  rightAction?: ReactNode;
}

export function ScreenHeader({ title, onBack, rightAction }: ScreenHeaderProps) {
  return (
    <header className="sticky top-0 z-30 -mx-5 flex h-[60px] shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#0b0b0c]/92 px-5">
      <div className="flex min-w-0 items-center gap-3.5">
        <button
          type="button"
          aria-label="Go back"
          onClick={() => {
            triggerHaptic('light');
            onBack();
          }}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.1] bg-[#161618] text-white transition-transform duration-150 ease-out hover:bg-[#222226] active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
        >
          <ArrowLeft className="h-[19px] w-[19px]" strokeWidth={2.2} />
        </button>

        <h1 className="truncate text-[20px] font-bold tracking-[-0.02em] text-white">
          {title}
        </h1>
      </div>

      {rightAction && <div className="shrink-0">{rightAction}</div>}
    </header>
  );
}
