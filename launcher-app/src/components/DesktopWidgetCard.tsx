import { BatteryCharging, CalendarDays, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { WidgetKind } from '../types';
import { readBatteryInfo } from '../utils/launcherBridge';

interface DesktopWidgetCardProps {
  kind: WidgetKind;
  noteText?: string;
  onUpdateNote?: (nextText: string) => void;
  onRemove?: () => void;
}

export function DesktopWidgetCard({
  kind,
  noteText = 'Pure focus.',
  onUpdateNote,
  onRemove,
}: DesktopWidgetCardProps) {
  const [now, setNow] = useState(() => new Date());
  const [battery, setBattery] = useState(() => readBatteryInfo());
  const [editingNote, setEditingNote] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNow(new Date());
      if (kind === 'battery') setBattery(readBatteryInfo());
    }, 15000);
    return () => window.clearInterval(id);
  }, [kind]);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div className="group relative flex h-full w-full flex-col justify-between rounded-[24px] border border-white/[0.18] bg-white/[0.045] p-4 shadow-[0_18px_40px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-xl">
      {onRemove && (
        <button
          type="button"
          aria-label="Remove widget"
          onClick={onRemove}
          className="absolute top-2.5 right-2.5 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/[0.14] bg-black/70 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100 hover:text-white"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}

      {kind === 'clock' && (
        <div className="flex items-end justify-between">
          <div>
            <div className="font-mono text-[38px] font-bold leading-none tracking-[-0.04em] text-white tabular-nums">
              {timeStr}
            </div>
            <div className="mt-1.5 text-[12px] font-medium text-zinc-400">{dateStr}</div>
          </div>
          <div className="text-right font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
            Fluix
          </div>
        </div>
      )}

      {kind === 'battery' && (
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
              Power
            </div>
            <div className="mt-1 font-mono text-[30px] font-bold leading-none text-white tabular-nums">
              {battery.level}%
            </div>
          </div>
          <div className="flex h-11 w-11 items-center justify-center rounded-[14px] border border-white/[0.18] bg-white/[0.06] text-white">
            <BatteryCharging className="h-5 w-5" strokeWidth={1.8} />
          </div>
        </div>
      )}

      {kind === 'calendar' && (
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
              Today
            </div>
            <div className="mt-1 text-[20px] font-bold tracking-tight text-white">{dateStr}</div>
          </div>
          <CalendarDays className="h-6 w-6 text-zinc-300" strokeWidth={1.7} />
        </div>
      )}

      {kind === 'note' && (
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
            Note
          </div>
          {editingNote ? (
            <input
              type="text"
              autoFocus
              defaultValue={noteText}
              maxLength={48}
              onBlur={(e) => {
                onUpdateNote?.(e.target.value.trim() || 'Pure focus.');
                setEditingNote(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onUpdateNote?.((e.target as HTMLInputElement).value.trim() || 'Pure focus.');
                  setEditingNote(false);
                }
              }}
              className="mt-1 w-full rounded-lg border border-white/20 bg-black/50 px-2 py-1 text-[14px] font-semibold text-white outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingNote(true)}
              className="mt-1 block w-full cursor-pointer text-left text-[15px] font-semibold text-zinc-100"
            >
              {noteText}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
