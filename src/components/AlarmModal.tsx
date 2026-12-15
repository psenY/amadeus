import React, { useState } from 'react';
import { AlarmClock, BellRing, Plus, Trash2, X } from 'lucide-react';
import type { AlarmItem, SupportedLanguage } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { amadeusSfx } from '../audio/amadeusSfx';

interface AlarmModalProps {
  open: boolean;
  lang: SupportedLanguage;
  alarms: AlarmItem[];
  onClose: () => void;
  onSaveAlarm: (alarm: Omit<AlarmItem, 'id' | 'createdAt'>) => Promise<void>;
  onToggleAlarm: (id: string, enabled: boolean) => Promise<void>;
  onDeleteAlarm: (id: string) => Promise<void>;
  onTriggerTestAlarm: (alarmId?: string) => Promise<void>;
}

export const AlarmModal: React.FC<AlarmModalProps> = ({
  open,
  lang,
  alarms,
  onClose,
  onSaveAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onTriggerTestAlarm,
}) => {
  const t = getUiText(lang).alarm;
  const [time, setTime] = useState('07:30');
  const [label, setLabel] = useState('');
  const [repeatDays, setRepeatDays] = useState<number[]>([]);
  const [customJpLine, setCustomJpLine] = useState('');
  const [customDisplayLine, setCustomDisplayLine] = useState('');

  if (!open) return null;

  const toggleDay = (d: number) => {
    setRepeatDays((prev) =>
      prev.includes(d) ? prev.filter((v) => v !== d) : [...prev, d].sort((a, b) => a - b),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    amadeusSfx.playClick();
    await onSaveAlarm({
      time,
      label: label.trim() || 'AMADEUS WAKE-UP CALL',
      enabled: true,
      repeatDays,
      customJpLine: customJpLine.trim(),
      customDisplayLine: customDisplayLine.trim() || undefined,
    });
    setLabel('');
    setCustomJpLine('');
    setCustomDisplayLine('');
    setRepeatDays([]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-2.5 backdrop-blur-sm sm:p-4"
      data-testid="alarm-modal"
    >
      <div className="amadeus-panel amadeus-brackets flex max-h-[88vh] w-full max-w-[600px] flex-col overflow-hidden rounded-sm">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[rgba(232,168,56,0.22)] bg-[#140d0c] px-4 py-3">
          <div className="flex items-center gap-2 font-display text-xs font-bold tracking-[0.18em] text-[#F4CC7A]">
            <AlarmClock size={15} className="text-[#E8A838]" />
            <span>{t.title}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="alarm-close-btn"
            className="rounded p-1 text-[#9E9288] hover:bg-white/5 hover:text-[#F0EBE5]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {/* Quick Native Alarm Test Button */}
          <div className="flex items-center justify-between rounded-sm border border-[rgba(54,179,143,0.38)] bg-[rgba(54,179,143,0.1)] px-3.5 py-2.5">
            <span className="font-mono text-[11px] text-[#c7ffec]">
              AMADEUS ALARM DAEMON // ACTIVE
            </span>
            <button
              type="button"
              data-testid="alarm-test-now-btn"
              onClick={() => {
                amadeusSfx.playClick();
                onClose();
                void onTriggerTestAlarm();
              }}
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#36B38F] bg-[#36B38F] px-3 py-1 font-display text-[10px] font-bold tracking-wider text-[#051a14] transition hover:brightness-110"
            >
              <BellRing size={12} />
              <span>{t.testNow}</span>
            </button>
          </div>

          {/* Create Alarm Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-3 rounded-sm border border-[rgba(232,168,56,0.2)] bg-[#0f0908] p-3.5"
          >
            <div className="font-display text-[10px] font-bold tracking-[0.16em] text-[#F4CC7A]">
              {t.addNew}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] text-[#9E9288]">{t.timeLabel}</label>
                <input
                  type="time"
                  data-testid="alarm-time-input"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full rounded-sm border border-[rgba(232,168,56,0.28)] bg-[#090707] px-2.5 py-1.5 font-mono text-sm text-[#F4CC7A] focus:border-[#E8A838] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[10px] text-[#9E9288]">LABEL</label>
                <input
                  type="text"
                  data-testid="alarm-label-input"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={t.labelPlaceholder}
                  className="w-full rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-2.5 py-2 text-xs text-[#F0EBE5] placeholder-[#6f645d] focus:border-[#E8A838] focus:outline-none"
                />
              </div>
            </div>

            {/* Repeat days */}
            <div className="flex flex-wrap items-center gap-1.5">
              {t.days.map((dayName, idx) => {
                const selected = repeatDays.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleDay(idx)}
                    className={`h-7 w-8 rounded-sm border text-[11px] font-semibold transition ${
                      selected
                        ? 'border-[#E8A838] bg-[rgba(232,168,56,0.24)] text-[#FFF4DE]'
                        : 'border-[rgba(232,168,56,0.2)] bg-[#090707] text-[#9E9288]'
                    }`}
                  >
                    {dayName}
                  </button>
                );
              })}
              <span className="ml-1 text-[10px] text-[#9E9288]">
                {repeatDays.length === 0 ? `(${t.everyDay})` : ''}
              </span>
            </div>

            <input
              type="text"
              value={customJpLine}
              onChange={(e) => setCustomJpLine(e.target.value)}
              placeholder={t.jpLinePlaceholder}
              className="w-full rounded-sm border border-[rgba(232,168,56,0.24)] bg-[#090707] px-2.5 py-2 font-dialogue text-xs text-[#F0EBE5] placeholder-[#6f645d] focus:border-[#E8A838] focus:outline-none"
            />
            <input
              type="text"
              value={customDisplayLine}
              onChange={(e) => setCustomDisplayLine(e.target.value)}
              placeholder={t.displayLinePlaceholder}
              className="w-full rounded-sm border border-[rgba(232,168,56,0.24)] bg-[#090707] px-2.5 py-2 font-dialogue text-xs text-[#F0EBE5] placeholder-[#6f645d] focus:border-[#E8A838] focus:outline-none"
            />

            <button
              type="submit"
              data-testid="alarm-save-btn"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[#E8A838] bg-gradient-to-r from-[#8f1d22] to-[#B8292F] px-4 py-1.5 font-display text-[11px] font-bold tracking-wider text-[#FFF4DE] hover:brightness-115"
            >
              <Plus size={13} />
              <span>{t.saveAlarm}</span>
            </button>
          </form>

          {/* Alarm List */}
          {alarms.length === 0 ? (
            <div className="rounded border border-dashed border-[rgba(232,168,56,0.2)] p-5 text-center text-[#9E9288]">
              {t.emptyAlarms}
            </div>
          ) : (
            <div className="space-y-2">
              {alarms.map((alarm) => (
                <div
                  key={alarm.id}
                  className="flex items-center justify-between gap-3 rounded-sm border border-[rgba(232,168,56,0.2)] bg-[#120b0a] px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-display text-lg font-bold tabular-nums text-[#F4CC7A]">
                        {alarm.time}
                      </span>
                      <span className="truncate font-semibold text-[#F0EBE5]">{alarm.label}</span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#9E9288]">
                      {alarm.repeatDays.length === 0
                        ? t.everyDay
                        : alarm.repeatDays.map((d) => t.days[d]).join(' / ')}
                      {alarm.customJpLine ? ` · ${alarm.customJpLine}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void onToggleAlarm(alarm.id, !alarm.enabled)}
                      className={`h-5 w-9 rounded-full border transition ${
                        alarm.enabled
                          ? 'border-[#36B38F] bg-[#36B38F]/35'
                          : 'border-white/15 bg-black/50'
                      }`}
                      aria-label="Toggle alarm"
                    >
                      <span
                        className={`block h-3.5 w-3.5 rounded-full transition-transform ${
                          alarm.enabled
                            ? 'translate-x-4 bg-[#36B38F]'
                            : 'translate-x-0.5 bg-[#9E9288]'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => void onDeleteAlarm(alarm.id)}
                      className="p-1 text-[#9E9288] hover:text-[#E03C42]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
