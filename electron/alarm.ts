import type { AlarmItem, IncomingCallEvent } from '../src/types/amadeus';

export interface AlarmStoreAdapter {
  getAlarms: () => AlarmItem[];
  markAlarmTriggered: (id: string, dateKey: string) => AlarmItem | null;
}

export function formatLocalDateKey(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatLocalTimeHHMM(now: Date): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function shouldAlarmTrigger(
  alarm: AlarmItem,
  now: Date = new Date(),
): { due: boolean; dateKey: string; timeKey: string } {
  const dateKey = formatLocalDateKey(now);
  const timeKey = formatLocalTimeHHMM(now);

  if (!alarm.enabled) {
    return { due: false, dateKey, timeKey };
  }
  if (alarm.time !== timeKey) {
    return { due: false, dateKey, timeKey };
  }
  if (alarm.lastTriggeredDate === dateKey) {
    return { due: false, dateKey, timeKey };
  }
  if (alarm.repeatDays.length > 0 && !alarm.repeatDays.includes(now.getDay())) {
    return { due: false, dateKey, timeKey };
  }

  return { due: true, dateKey, timeKey };
}

export class AlarmScheduler {
  private timer: NodeJS.Timeout | null = null;
  private readonly store: AlarmStoreAdapter;
  private readonly onTrigger: (event: IncomingCallEvent, alarm?: AlarmItem) => void;

  constructor(
    store: AlarmStoreAdapter,
    onTrigger: (event: IncomingCallEvent, alarm?: AlarmItem) => void,
  ) {
    this.store = store;
    this.onTrigger = onTrigger;
  }

  public start(intervalMs = 10_000): void {
    this.stop();
    this.checkNow();
    this.timer = setInterval(() => {
      this.checkNow();
    }, intervalMs);
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public checkNow(now: Date = new Date()): AlarmItem[] {
    const alarms = this.store.getAlarms();
    const fired: AlarmItem[] = [];

    for (const alarm of alarms) {
      const check = shouldAlarmTrigger(alarm, now);
      if (check.due) {
        this.store.markAlarmTriggered(alarm.id, check.dateKey);
        const event: IncomingCallEvent = {
          source: 'alarm',
          alarmId: alarm.id,
          label: alarm.label,
          customJpLine: alarm.customJpLine || undefined,
          customDisplayLine: alarm.customDisplayLine || undefined,
          timestamp: now.getTime(),
        };
        fired.push(alarm);
        this.onTrigger(event, alarm);
      }
    }

    return fired;
  }

  public triggerNow(alarmId?: string, source: 'alarm' | 'tray' | 'manual' = 'alarm'): IncomingCallEvent {
    const alarm = alarmId ? this.store.getAlarms().find((a) => a.id === alarmId) : undefined;
    const event: IncomingCallEvent = {
      source,
      alarmId: alarm?.id,
      label: alarm?.label ?? 'Amadeus [紅莉栖] Incoming Call',
      customJpLine: alarm?.customJpLine || undefined,
      customDisplayLine: alarm?.customDisplayLine || undefined,
      timestamp: Date.now(),
    };
    this.onTrigger(event, alarm);
    return event;
  }
}
