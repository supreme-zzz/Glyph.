import { useEffect, useState } from 'react';
import { readNativeBatteryInfo } from '../utils/androidBridge';

interface BatteryManagerLike extends EventTarget {
  level: number;
  charging: boolean;
}

interface NavigatorWithBattery extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
}

export interface WidgetLiveState {
  now: Date;
  batteryLevel: number;
  isCharging: boolean;
  isBatteryLive: boolean;
}

export function useWidgetLiveState(): WidgetLiveState {
  const [now, setNow] = useState<Date>(() => new Date());
  const [battery, setBattery] = useState<{
    level: number;
    charging: boolean;
    live: boolean;
  }>(() => {
    const nativeInfo = readNativeBatteryInfo();
    if (nativeInfo) {
      return { level: nativeInfo.level, charging: nativeInfo.charging, live: true };
    }
    return { level: 84, charging: false, live: false };
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
      const nativeInfo = readNativeBatteryInfo();
      if (nativeInfo) {
        setBattery({ level: nativeInfo.level, charging: nativeInfo.charging, live: true });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let mounted = true;
    let manager: BatteryManagerLike | null = null;
    const nav = navigator as NavigatorWithBattery;

    const updateFromManager = () => {
      if (!mounted || !manager) return;
      setBattery({
        level: Math.round(manager.level * 100),
        charging: Boolean(manager.charging),
        live: true,
      });
    };

    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((bm) => {
          if (!mounted) return;
          manager = bm;
          updateFromManager();
          bm.addEventListener('levelchange', updateFromManager);
          bm.addEventListener('chargingchange', updateFromManager);
        })
        .catch(() => {
          // Graceful fallback when Battery API is unavailable
        });
    }

    return () => {
      mounted = false;
      if (manager) {
        manager.removeEventListener('levelchange', updateFromManager);
        manager.removeEventListener('chargingchange', updateFromManager);
      }
    };
  }, []);

  return {
    now,
    batteryLevel: battery.level,
    isCharging: battery.charging,
    isBatteryLive: battery.live,
  };
}
