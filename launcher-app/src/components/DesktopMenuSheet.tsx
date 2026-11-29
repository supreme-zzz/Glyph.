import {
  Grid2x2,
  Home,
  Image,
  LayoutGrid,
  Plus,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { WidgetKind } from '../types';

interface DesktopMenuSheetProps {
  isOpen: boolean;
  canDeletePage: boolean;
  isNative: boolean;
  onClose: () => void;
  onAddWidget: (kind: WidgetKind) => void;
  onOpenAppDrawer: () => void;
  onAddPage: () => void;
  onDeletePage: () => void;
  onOpenSettings: (tab?: 'home' | 'look') => void;
  onSetDefaultHome: () => void;
}

export function DesktopMenuSheet({
  isOpen,
  canDeletePage,
  isNative,
  onClose,
  onAddWidget,
  onOpenAppDrawer,
  onAddPage,
  onDeletePage,
  onOpenSettings,
  onSetDefaultHome,
}: DesktopMenuSheetProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-40 flex items-end justify-center sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="relative z-10 w-full max-w-[420px] rounded-t-[28px] border border-white/[0.18] bg-[#0a0a0b]/95 p-5 shadow-[0_-20px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:rounded-[28px]"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[17px] font-bold text-white">Home screen</span>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAppDrawer();
                }}
                className="flex cursor-pointer flex-col items-center gap-2 rounded-[18px] border border-white/[0.14] bg-white/[0.05] py-3.5 text-white hover:bg-white/[0.1]"
              >
                <Grid2x2 className="h-5 w-5" />
                <span className="text-[12px] font-semibold">Add app</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings('look');
                }}
                className="flex cursor-pointer flex-col items-center gap-2 rounded-[18px] border border-white/[0.14] bg-white/[0.05] py-3.5 text-white hover:bg-white/[0.1]"
              >
                <Image className="h-5 w-5" />
                <span className="text-[12px] font-semibold">Wallpaper</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSettings('home');
                }}
                className="flex cursor-pointer flex-col items-center gap-2 rounded-[18px] border border-white/[0.14] bg-white/[0.05] py-3.5 text-white hover:bg-white/[0.1]"
              >
                <Settings className="h-5 w-5" />
                <span className="text-[12px] font-semibold">Settings</span>
              </button>
            </div>

            <div className="mt-4">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                Add glass widget
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['clock', 'battery', 'calendar', 'note'] as WidgetKind[]).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      onAddWidget(kind);
                      onClose();
                    }}
                    className="flex h-10 cursor-pointer items-center justify-center rounded-[12px] border border-white/[0.14] bg-white/[0.04] text-[12px] font-semibold capitalize text-zinc-200 hover:bg-white/[0.1]"
                  >
                    {kind}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  onAddPage();
                  onClose();
                }}
                className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-white/[0.12] bg-white/[0.04] text-[13px] font-semibold text-zinc-200 hover:bg-white/[0.09]"
              >
                <Plus className="h-4 w-4" />
                <span>New page</span>
              </button>

              {canDeletePage ? (
                <button
                  type="button"
                  onClick={() => {
                    onDeletePage();
                    onClose();
                  }}
                  className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-white/[0.12] bg-white/[0.04] text-[13px] font-semibold text-zinc-200 hover:bg-white/[0.09]"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete page</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings('home');
                  }}
                  className="flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-white/[0.12] bg-white/[0.04] text-[13px] font-semibold text-zinc-200 hover:bg-white/[0.09]"
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span>Desktop grid</span>
                </button>
              )}
            </div>

            {isNative && (
              <button
                type="button"
                onClick={() => {
                  onSetDefaultHome();
                  onClose();
                }}
                className="mt-3 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] bg-white text-[14px] font-bold text-black"
              >
                <Home className="h-4 w-4" />
                <span>Set as Default Launcher</span>
              </button>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
