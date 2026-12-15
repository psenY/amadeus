import React, { useEffect, useState } from 'react';

interface DivergenceMeterProps {
  value?: string;
  triggerKey?: number;
  size?: 'sm' | 'md';
  label?: string;
}

const DEFAULT_DIVERGENCE = '1.048596';

function randomDivergenceDigit(ch: string): string {
  if (ch === '.') return '.';
  return String(Math.floor(Math.random() * 10));
}

export const DivergenceMeter: React.FC<DivergenceMeterProps> = ({
  value = DEFAULT_DIVERGENCE,
  triggerKey = 0,
  size = 'md',
  label,
}) => {
  const [displayed, setDisplayed] = useState(value);
  const [flickering, setFlickering] = useState(false);

  useEffect(() => {
    setDisplayed(value);
  }, [value]);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setFlickering(true);
    let step = 0;
    const target = value || DEFAULT_DIVERGENCE;

    const timer = window.setInterval(() => {
      step += 1;
      if (step < 10) {
        setDisplayed(
          target
            .split('')
            .map((ch) => randomDivergenceDigit(ch))
            .join(''),
        );
      } else {
        setDisplayed(target);
        setFlickering(false);
        window.clearInterval(timer);
      }
    }, 55);

    return () => {
      window.clearInterval(timer);
    };
  }, [triggerKey, value]);

  const chars = displayed.split('');
  const tubeClass =
    size === 'sm'
      ? 'h-6 w-[15px] text-xs rounded-[3px]'
      : 'h-11 w-7 text-[22px] rounded-[4px]';

  return (
    <div className="inline-flex flex-col items-center gap-1" data-testid="divergence-meter">
      {label && (
        <span className="font-display text-[9px] tracking-[0.24em] text-[#9E9288] uppercase">
          {label}
        </span>
      )}
      <div
        className={`inline-flex items-center gap-[3px] rounded border border-[rgba(232,168,56,0.22)] bg-[#0b0706]/90 px-1.5 py-1 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)] ${
          flickering ? 'animate-nixie-flicker' : ''
        }`}
      >
        {chars.map((ch, idx) => (
          <div
            key={`${idx}-${ch === '.' ? 'dot' : 'num'}`}
            className={`nixie-tube relative flex items-center justify-center overflow-hidden font-display font-bold tabular-nums ${tubeClass}`}
          >
            {ch !== '.' && (
              <span
                aria-hidden="true"
                className="nixie-ghost pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                8
              </span>
            )}
            <span className="nixie-digit relative z-10 leading-none">{ch}</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/10 to-transparent"
            />
          </div>
        ))}
      </div>
    </div>
  );
};
