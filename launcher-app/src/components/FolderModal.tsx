import { Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CustomAppOverride, InstalledApp, LauncherSettings } from '../types';
import { AppIconTile } from './AppIconTile';

interface FolderModalProps {
  folder: { id: string; name: string; packageNames: string[] } | null;
  appsByPkg: Record<string, InstalledApp>;
  overrides: Record<string, CustomAppOverride>;
  settings: LauncherSettings;
  onClose: () => void;
  onRename: (nextName: string) => void;
  onLaunchApp: (app: InstalledApp) => void;
  onRemoveApp: (packageName: string) => void;
  onDeleteFolder: () => void;
}

export function FolderModal({
  folder,
  appsByPkg,
  overrides,
  settings,
  onClose,
  onRename,
  onLaunchApp,
  onRemoveApp,
  onDeleteFolder,
}: FolderModalProps) {
  if (!folder) return null;

  const folderApps = folder.packageNames
    .map((pkg) => appsByPkg[pkg])
    .filter((a): a is InstalledApp => Boolean(a));

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-40 flex items-center justify-center p-5">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        />

        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 30 }}
          className="relative z-10 w-full max-w-[340px] rounded-[28px] border border-white/[0.22] bg-[#09090a]/92 p-5 shadow-[0_28px_70px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.18)] backdrop-blur-2xl"
        >
          <div className="mb-4 flex items-center gap-2">
            <input
              type="text"
              value={folder.name}
              maxLength={24}
              onChange={(e) => onRename(e.target.value)}
              className="flex-1 bg-transparent text-[18px] font-bold tracking-tight text-white outline-none"
            />
            <button
              type="button"
              aria-label="Delete folder"
              onClick={() => {
                onDeleteFolder();
                onClose();
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-zinc-400 hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Close folder"
              onClick={onClose}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] text-zinc-400 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {folderApps.length === 0 ? (
            <p className="py-8 text-center text-[13px] text-zinc-500">
              Empty folder. Long-press any app to add it here.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {folderApps.map((app) => (
                <AppIconTile
                  key={app.packageName}
                  app={app}
                  override={overrides[app.packageName]}
                  sizePx={52}
                  defaultShape={settings.iconShape}
                  monoIcons={settings.monoIcons}
                  glassIcons={settings.glassIcons}
                  showLabel
                  onTap={() => {
                    onLaunchApp(app);
                    onClose();
                  }}
                  onLongPress={() => onRemoveApp(app.packageName)}
                />
              ))}
            </div>
          )}
          <p className="mt-4 text-center text-[11px] text-zinc-500">
            Long-press an app inside to remove it from this folder
          </p>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
