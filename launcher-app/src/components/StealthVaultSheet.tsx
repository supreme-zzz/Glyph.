import { Eye, EyeOff, Fingerprint, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, useState } from 'react';
import { InstalledApp } from '../types';
import {
  FluixPrefs,
  HomeItem,
  STEALTH_BIOMETRIC_TOKEN,
  STEALTH_PASSWORD,
} from '../utils/fluixDefaults';
import { LauncherAccent } from '../utils/launcherThemes';
import { AppIconTile } from './AppIconTile';

interface StealthVaultSheetProps {
  isOpen: boolean;
  isUnlocked: boolean;
  apps: InstalledApp[];
  prefs: FluixPrefs;
  accent: LauncherAccent;
  onUnlock: () => void;
  onLock: () => void;
  onTogglePrivate: (packageName: string) => void;
  onLaunchApp: (app: InstalledApp) => void;
  onClose: () => void;
}

export function StealthVaultSheet({
  isOpen,
  isUnlocked,
  apps,
  prefs,
  accent,
  onUnlock,
  onLock,
  onTogglePrivate,
  onLaunchApp,
  onClose,
}: StealthVaultSheetProps) {
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [manageMode, setManageMode] = useState(false);

  const privateApps = apps.filter((a) => prefs.privatePackages.includes(a.packageName));

  const submitPassword = (e: FormEvent) => {
    e.preventDefault();
    if (password.trim() === STEALTH_PASSWORD) {
      setPassword('');
      setErrorMsg('');
      onUnlock();
    } else {
      setErrorMsg('Incorrect Stealth password (hint: "Script")');
    }
  };

  const triggerBiometric = () => {
    const bridge = (
      window as unknown as {
        FluixLauncher?: { verifyStealthPrint?: () => boolean };
      }
    ).FluixLauncher;

    if (typeof bridge?.verifyStealthPrint === 'function') {
      if (!bridge.verifyStealthPrint()) {
        setErrorMsg('Print verification failed.');
        return;
      }
    }

    if (STEALTH_BIOMETRIC_TOKEN === 'Print') {
      setErrorMsg('');
      setPassword('');
      onUnlock();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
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
            className="relative z-10 flex max-h-[86dvh] w-full max-w-[440px] flex-col rounded-t-[28px] border border-white/[0.16] bg-[#0b0b0e]/95 p-5 shadow-[0_-20px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:rounded-[28px]"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  style={{ borderColor: `${accent.hex}55`, color: accent.hex }}
                  className="flex h-10 w-10 items-center justify-center rounded-[14px] border bg-white/[0.05]"
                >
                  {isUnlocked ? <ShieldCheck className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
                </div>
                <div>
                  <h2 className="text-[18px] font-bold text-white">Stealth</h2>
                  <p className="text-[12px] text-zinc-400">
                    {isUnlocked
                      ? `${privateApps.length} hidden apps`
                      : 'Enter password "Script" or verify with Print'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.06] text-zinc-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!isUnlocked ? (
              <div className="space-y-3">
                <form onSubmit={submitPassword} className="space-y-3">
                  <div className="flex h-12 items-center gap-2.5 rounded-[16px] border border-white/[0.14] bg-white/[0.04] px-3.5">
                    <KeyRound className="h-4 w-4 text-zinc-400" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder='Password ("Script")'
                      className="w-full bg-transparent text-[14px] font-medium text-white placeholder:text-zinc-500 outline-none"
                    />
                  </div>
                  {errorMsg && <p className="text-[12px] text-rose-400">{errorMsg}</p>}
                  <button
                    type="submit"
                    style={{ backgroundColor: accent.hex, color: accent.onAccentHex }}
                    className="flex h-12 w-full cursor-pointer items-center justify-center rounded-[16px] text-[14px] font-bold"
                  >
                    Unlock with Script
                  </button>
                </form>

                <button
                  type="button"
                  onClick={triggerBiometric}
                  className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] border border-white/[0.14] bg-white/[0.05] text-[14px] font-semibold text-white hover:bg-white/[0.1]"
                >
                  <Fingerprint className="h-4 w-4" style={{ color: accent.hex }} />
                  <span>Print (Biometric Unlock)</span>
                </button>
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setManageMode((v) => !v)}
                    className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-white/[0.05] px-3.5 text-[12px] font-semibold text-zinc-200"
                  >
                    {manageMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    <span>{manageMode ? 'View Stealth apps' : 'Manage hidden apps'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onLock}
                    className="flex h-10 cursor-pointer items-center gap-1.5 rounded-[12px] border border-white/[0.12] bg-white/[0.05] px-3.5 text-[12px] font-semibold text-zinc-300"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Lock</span>
                  </button>
                </div>

                <div className="no-scrollbar flex-1 overflow-y-auto pr-0.5">
                  {manageMode ? (
                    <div className="space-y-1.5">
                      {apps.map((app) => {
                        const isHidden = prefs.privatePackages.includes(app.packageName);
                        return (
                          <button
                            key={app.packageName}
                            type="button"
                            onClick={() => onTogglePrivate(app.packageName)}
                            className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-[14px] border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-left"
                          >
                            <div className="min-w-0 pr-3">
                              <div className="truncate text-[13px] font-semibold text-white">{app.name}</div>
                              <div className="truncate font-mono text-[10px] text-zinc-500">
                                {app.packageName}
                              </div>
                            </div>
                            <span
                              style={
                                isHidden
                                  ? { backgroundColor: accent.hex, color: accent.onAccentHex }
                                  : undefined
                              }
                              className={`shrink-0 rounded-[8px] px-2.5 py-1 text-[11px] font-bold ${
                                isHidden
                                  ? ''
                                  : 'border border-white/[0.12] bg-white/[0.04] text-zinc-400'
                              }`}
                            >
                              {isHidden ? 'Stealth' : 'Visible'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : privateApps.length === 0 ? (
                    <div className="rounded-[18px] border border-dashed border-white/[0.14] py-10 text-center text-[13px] text-zinc-400">
                      No hidden apps yet. Tap Manage hidden apps above.
                    </div>
                  ) : (
                    <div className="grid grid-cols-4 gap-2.5 py-1">
                      {privateApps.map((app) => {
                        const item: HomeItem = {
                          id: `stealth-${app.packageName}`,
                          type: 'app',
                          packageName: app.packageName,
                          label: app.name,
                          iconKey: 'sparkles',
                          customTint: '',
                          page: 0,
                          row: 0,
                          col: 0,
                          colSpan: 1,
                          rowSpan: 1,
                          isDock: false,
                          iconDataUrl: app.iconDataUrl,
                        };
                        return (
                          <div key={app.packageName} className="h-[78px]">
                            <AppIconTile
                              item={item}
                              resolvedApp={app}
                              appSizePercent={Math.min(115, prefs.appSizePercent)}
                              defaultShape={prefs.iconShape}
                              monoIcons={prefs.monoIcons}
                              glassIcons={prefs.glassIcons}
                              showLabel
                              accent={accent}
                              onTap={() => onLaunchApp(app)}
                              onStartDrag={() => {}}
                              onLongPressAction={() => onTogglePrivate(app.packageName)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
