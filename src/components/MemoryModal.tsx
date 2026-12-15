import React, { useState } from 'react';
import { Brain, Download, History, Plus, Trash2, X } from 'lucide-react';
import type { CallRecord, MemoryFragment, SupportedLanguage } from '../types/amadeus';
import { getUiText } from '../i18n/uiText';
import { amadeusSfx } from '../audio/amadeusSfx';

interface MemoryModalProps {
  open: boolean;
  lang: SupportedLanguage;
  memories: MemoryFragment[];
  callHistory: CallRecord[];
  injectMemories: boolean;
  autoSaveMemoryNotes: boolean;
  onClose: () => void;
  onAddMemory: (content: string) => Promise<void>;
  onDeleteMemory: (id: string) => Promise<void>;
  onClearMemories: () => Promise<void>;
  onDeleteCallRecord: (id: string) => Promise<void>;
  onClearCallHistory: () => Promise<void>;
  onToggleMemoryFlags: (patch: { injectMemories?: boolean; autoSaveMemoryNotes?: boolean }) => void;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({
  open,
  lang,
  memories,
  callHistory,
  injectMemories,
  autoSaveMemoryNotes,
  onClose,
  onAddMemory,
  onDeleteMemory,
  onClearMemories,
  onDeleteCallRecord,
  onClearCallHistory,
  onToggleMemoryFlags,
}) => {
  const t = getUiText(lang).memory;
  const [tab, setTab] = useState<'memories' | 'history'>('memories');
  const [newContent, setNewContent] = useState('');
  const [expandedCallId, setExpandedCallId] = useState<string | null>(null);

  if (!open) return null;

  const exportHistoryJson = () => {
    const blob = new Blob([JSON.stringify(callHistory, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `amadeus-call-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-2.5 backdrop-blur-sm sm:p-4"
      data-testid="memory-modal"
    >
      <div className="amadeus-panel amadeus-brackets flex max-h-[88vh] w-full max-w-[660px] flex-col overflow-hidden rounded-sm">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[rgba(232,168,56,0.22)] bg-[#140d0c] px-4 py-3">
          <div className="font-display text-xs font-bold tracking-[0.18em] text-[#F4CC7A]">
            {t.title}
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="memory-close-btn"
            className="rounded p-1 text-[#9E9288] hover:bg-white/5 hover:text-[#F0EBE5]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex shrink-0 border-b border-[rgba(232,168,56,0.18)] bg-[#0f0908] px-2">
          <button
            type="button"
            onClick={() => {
              amadeusSfx.playClick();
              setTab('memories');
            }}
            className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-bold ${
              tab === 'memories'
                ? 'border-[#E8A838] text-[#F4CC7A]'
                : 'border-transparent text-[#9E9288] hover:text-[#F0EBE5]'
            }`}
          >
            <Brain size={14} />
            <span>
              {t.tabMemories} ({memories.length})
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              amadeusSfx.playClick();
              setTab('history');
            }}
            className={`flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-bold ${
              tab === 'history'
                ? 'border-[#E8A838] text-[#F4CC7A]'
                : 'border-transparent text-[#9E9288] hover:text-[#F0EBE5]'
            }`}
          >
            <History size={14} />
            <span>
              {t.tabHistory} ({callHistory.length})
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 text-xs">
          {tab === 'memories' && (
            <div className="space-y-3.5">
              <div className="grid gap-2 rounded-sm border border-[rgba(232,168,56,0.18)] bg-[#0e0908] p-3 sm:grid-cols-2">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={injectMemories}
                    onChange={(e) => onToggleMemoryFlags({ injectMemories: e.target.checked })}
                    className="accent-[#E8A838]"
                  />
                  <span>{t.injectToggle}</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={autoSaveMemoryNotes}
                    onChange={(e) =>
                      onToggleMemoryFlags({ autoSaveMemoryNotes: e.target.checked })
                    }
                    className="accent-[#E8A838]"
                  />
                  <span>{t.autoSaveToggle}</span>
                </label>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newContent.trim()) return;
                  amadeusSfx.playClick();
                  await onAddMemory(newContent.trim());
                  setNewContent('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  data-testid="memory-add-input"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder={t.addPlaceholder}
                  className="flex-1 rounded-sm border border-[rgba(232,168,56,0.26)] bg-[#090707] px-3 py-2 text-xs text-[#F0EBE5] placeholder-[#6f645d] focus:border-[#E8A838] focus:outline-none"
                />
                <button
                  type="submit"
                  data-testid="memory-add-btn"
                  className="inline-flex items-center gap-1 rounded-sm border border-[#E8A838] bg-[rgba(232,168,56,0.18)] px-3 py-2 font-semibold text-[#F4CC7A] hover:bg-[rgba(232,168,56,0.28)]"
                >
                  <Plus size={14} />
                  <span>{t.addBtn}</span>
                </button>
              </form>

              {memories.length === 0 ? (
                <div className="rounded border border-dashed border-[rgba(232,168,56,0.2)] p-6 text-center text-[#9E9288]">
                  {t.emptyMemories}
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {memories.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-start justify-between gap-2 rounded-sm border border-[rgba(232,168,56,0.18)] bg-[#110b0a] p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-dialogue leading-relaxed text-[#F0EBE5]">
                            {m.content}
                          </p>
                          <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-[#9E9288]">
                            <span className="rounded bg-[rgba(232,168,56,0.14)] px-1.5 py-0.5 text-[#F4CC7A]">
                              {m.source === 'auto' ? t.sourceAuto : t.sourceManual}
                            </span>
                            <span>{new Date(m.createdAt).toLocaleString()}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void onDeleteMemory(m.id)}
                          className="rounded p-1 text-[#9E9288] transition hover:bg-[#B8292F]/25 hover:text-[#E03C42]"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => void onClearMemories()}
                      className="text-[11px] text-[#e68a8e] underline hover:text-white"
                    >
                      {t.clearAll}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-3">
              {callHistory.length > 0 && (
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={exportHistoryJson}
                    className="inline-flex items-center gap-1 rounded border border-[rgba(232,168,56,0.34)] bg-[rgba(232,168,56,0.1)] px-2.5 py-1 text-[11px] text-[#F4CC7A]"
                  >
                    <Download size={12} />
                    <span>{t.exportJson}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onClearCallHistory()}
                    className="rounded border border-[rgba(184,41,47,0.45)] px-2.5 py-1 text-[11px] text-[#f3b6b9] hover:bg-[#B8292F]"
                  >
                    {t.clearAll}
                  </button>
                </div>
              )}

              {callHistory.length === 0 ? (
                <div className="rounded border border-dashed border-[rgba(232,168,56,0.2)] p-6 text-center text-[#9E9288]">
                  {t.emptyHistory}
                </div>
              ) : (
                <div className="space-y-2">
                  {callHistory.map((call) => {
                    const expanded = expandedCallId === call.id;
                    return (
                      <div
                        key={call.id}
                        className="rounded-sm border border-[rgba(232,168,56,0.2)] bg-[#110b0a] p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedCallId(expanded ? null : call.id)}
                            className="flex flex-1 flex-wrap items-center gap-2 text-left"
                          >
                            <span className="rounded bg-[rgba(232,168,56,0.16)] px-1.5 py-0.5 font-display text-[9px] text-[#F4CC7A] uppercase">
                              {call.direction}
                            </span>
                            <span className="font-mono text-[#F0EBE5]">
                              {new Date(call.startedAt).toLocaleString()}
                            </span>
                            <span className="font-mono text-[#9E9288]">
                              {Math.floor(call.durationSec / 60)}m {call.durationSec % 60}s ·{' '}
                              {call.entries.length} {t.entriesUnit}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteCallRecord(call.id)}
                            className="text-[#9E9288] hover:text-[#E03C42]"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>

                        {expanded && (
                          <div className="mt-2.5 max-h-52 space-y-1.5 overflow-y-auto border-t border-[rgba(232,168,56,0.14)] pt-2">
                            {call.entries.map((entry) => (
                              <div key={entry.id} className="text-[11px]">
                                <span
                                  className={`mr-1.5 font-display text-[10px] font-bold ${
                                    entry.role === 'assistant'
                                      ? 'text-[#F4CC7A]'
                                      : 'text-[#36B38F]'
                                  }`}
                                >
                                  {entry.role === 'assistant' ? '[紅莉栖]' : 'OKABE'}:
                                </span>
                                <span className="font-dialogue text-[#F0EBE5]">
                                  {entry.displayText}
                                </span>
                                {entry.jpSpeech && entry.jpSpeech !== entry.displayText && (
                                  <div className="pl-4 font-dialogue text-[10px] text-[#F4CC7A]/75">
                                    {entry.jpSpeech}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
