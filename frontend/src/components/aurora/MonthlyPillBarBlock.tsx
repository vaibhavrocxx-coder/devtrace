import React, { useMemo, useState } from 'react';
import './MonthlyPillBarBlock.css';

export interface MonthlyPillBarDatum {
  month: string;
  actual: number;
  target: number;
}

export interface MonthlyPillBarBlockProps {
  title?: string;
  subtitle?: string;
  unitPrefix?: string;
  unitSuffix?: string;
  data?: MonthlyPillBarDatum[];
}

const DEFAULT_DATA: MonthlyPillBarDatum[] = [
  { month: 'Jan', actual: 32, target: 38 },
  { month: 'Feb', actual: 41, target: 40 },
  { month: 'Mar', actual: 36, target: 42 },
  { month: 'Apr', actual: 48, target: 44 },
  { month: 'May', actual: 52, target: 48 },
  { month: 'Jun', actual: 45, target: 50 },
  { month: 'Jul', actual: 58, target: 52 },
  { month: 'Aug', actual: 54, target: 54 },
  { month: 'Sep', actual: 63, target: 56 },
  { month: 'Oct', actual: 68, target: 60 },
  { month: 'Nov', actual: 74, target: 64 },
  { month: 'Dec', actual: 66, target: 62 },
];

export const MonthlyPillBarBlock: React.FC<MonthlyPillBarBlockProps> = ({
  title = 'Monthly Delivery Velocity',
  subtitle = 'Completed story points against planned sprint targets',
  unitPrefix = '',
  unitSuffix = ' pts',
  data = DEFAULT_DATA,
}) => {
  const [range, setRange] = useState<'12M' | '6M'>('12M');
  const visibleData = useMemo(
    () => (range === '6M' ? data.slice(-6) : data),
    [data, range]
  );

  const defaultActiveIndex = Math.max(0, visibleData.length - 2);
  const [activeIndex, setActiveIndex] = useState<number>(defaultActiveIndex);

  const safeIndex = Math.min(activeIndex, Math.max(0, visibleData.length - 1));
  const activeDatum = visibleData[safeIndex] ?? visibleData[0];

  const maxValue = useMemo(() => {
    const rawMax = visibleData.reduce(
      (acc, d) => Math.max(acc, d.actual, d.target),
      10
    );
    return Math.ceil(rawMax / 20) * 20;
  }, [visibleData]);

  const yTicks = useMemo(
    () => [maxValue, Math.round(maxValue * 0.66), Math.round(maxValue * 0.33), 0],
    [maxValue]
  );

  const totals = useMemo(() => {
    const actualSum = visibleData.reduce((acc, d) => acc + d.actual, 0);
    const targetSum = visibleData.reduce((acc, d) => acc + d.target, 0);
    const deltaPct =
      targetSum > 0 ? Math.round(((actualSum - targetSum) / targetSum) * 1000) / 10 : 0;
    return { actualSum, targetSum, deltaPct };
  }, [visibleData]);

  const activeDeltaPct =
    activeDatum && activeDatum.target > 0
      ? Math.round(((activeDatum.actual - activeDatum.target) / activeDatum.target) * 1000) / 10
      : 0;

  // Keep floating tooltip clamped within safe horizontal bounds on desktop & 375px mobile
  const tooltipStyle = useMemo<React.CSSProperties>(() => {
    const count = Math.max(1, visibleData.length);
    const ratio = (safeIndex + 0.5) / count;
    if (ratio < 0.24) {
      return { left: '0%', transform: 'translateX(0)' };
    }
    if (ratio > 0.76) {
      return { left: '100%', transform: 'translateX(-100%)' };
    }
    return {
      left: `${ratio * 100}%`,
      transform: 'translateX(-50%)',
    };
  }, [safeIndex, visibleData.length]);

  const handleRangeChange = (next: '12M' | '6M') => {
    setRange(next);
    const nextLen = next === '6M' ? Math.min(6, data.length) : data.length;
    setActiveIndex(Math.max(0, nextLen - 2));
  };

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveIndex(Math.min(visibleData.length - 1, idx + 1));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveIndex(Math.max(0, idx - 1));
    }
  };

  const formatValue = (n: number) => `${unitPrefix}${n.toLocaleString()}${unitSuffix}`;

  return (
    <div className="agb-canvas">
      <section className="agb-block" aria-label={title}>
        <header className="agb-header">
          <div className="agb-title-group">
            <h3 className="agb-title">{title}</h3>
            <p className="agb-subtitle">{subtitle}</p>
          </div>
          <div className="agb-legend" aria-hidden="true">
            <span className="agb-legend-item">
              <span className="agb-dot agb-dot-primary" />
              Actual
            </span>
            <span className="agb-legend-item">
              <span className="agb-dot agb-dot-muted" />
              Target
            </span>
          </div>
        </header>

        <div className="agb-kpi-row">
          <div className="agb-kpi-left">
            <p className="agb-kpi-value">{formatValue(totals.actualSum)}</p>
            <span
              className={`agb-delta ${totals.deltaPct >= 0 ? 'agb-delta-pos' : 'agb-delta-neg'}`}
            >
              {totals.deltaPct >= 0 ? `+${totals.deltaPct}%` : `${totals.deltaPct}%`} vs target
            </span>
          </div>

          <div className="agb-range-switch" role="group" aria-label="Time range">
            <button
              type="button"
              className={`agb-range-btn ${range === '6M' ? 'agb-range-btn-active' : ''}`}
              aria-pressed={range === '6M'}
              onClick={() => handleRangeChange('6M')}
            >
              6M
            </button>
            <button
              type="button"
              className={`agb-range-btn ${range === '12M' ? 'agb-range-btn-active' : ''}`}
              aria-pressed={range === '12M'}
              onClick={() => handleRangeChange('12M')}
            >
              12M
            </button>
          </div>
        </div>

        <div className="agb-chart-wrap">
          <div className="agb-y-axis" aria-hidden="true">
            {yTicks.map((tick) => (
              <span key={tick}>{tick}</span>
            ))}
          </div>

          <div className="agb-plot-area">
            {activeDatum && (
              <div className="agb-tooltip" role="status" aria-live="polite" style={tooltipStyle}>
                <div className="agb-tooltip-head">
                  <span className="agb-tooltip-month">{activeDatum.month}</span>
                  <span
                    className={`agb-delta ${activeDeltaPct >= 0 ? 'agb-delta-pos' : 'agb-delta-neg'}`}
                  >
                    {activeDeltaPct >= 0 ? `+${activeDeltaPct}%` : `${activeDeltaPct}%`}
                  </span>
                </div>
                <div className="agb-tooltip-row">
                  <span className="agb-tooltip-label">
                    <span className="agb-dot agb-dot-primary" />
                    Actual
                  </span>
                  <span className="agb-tooltip-val">{formatValue(activeDatum.actual)}</span>
                </div>
                <div className="agb-tooltip-row">
                  <span className="agb-tooltip-label">
                    <span className="agb-dot agb-dot-muted" />
                    Target
                  </span>
                  <span className="agb-tooltip-val">{formatValue(activeDatum.target)}</span>
                </div>
              </div>
            )}

            <div className="agb-gridlines" aria-hidden="true">
              {yTicks.map((tick) => (
                <div key={tick} className="agb-gridline" />
              ))}
            </div>

            <div
              className="agb-columns"
              style={{ gridTemplateColumns: `repeat(${visibleData.length}, minmax(0, 1fr))` }}
            >
              {visibleData.map((datum, idx) => {
                const isActive = idx === safeIndex;
                const actualPct = Math.max(4, Math.min(100, (datum.actual / maxValue) * 100));
                const targetPct = Math.max(4, Math.min(100, (datum.target / maxValue) * 100));

                return (
                  <button
                    key={datum.month}
                    type="button"
                    className={`agb-col ${isActive ? 'agb-col-active' : ''}`}
                    aria-label={`${datum.month}: actual ${formatValue(datum.actual)}, target ${formatValue(datum.target)}`}
                    aria-pressed={isActive}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onFocus={() => setActiveIndex(idx)}
                    onClick={() => setActiveIndex(idx)}
                    onKeyDown={(e) => handleKeyDown(e, idx)}
                  >
                    <span className="agb-bar-pair" aria-hidden="true">
                      <span
                        className="agb-bar agb-bar-target"
                        style={{ height: `${targetPct}%` }}
                      />
                      <span
                        className="agb-bar agb-bar-actual"
                        style={{ height: `${actualPct}%` }}
                      />
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              className="agb-x-axis"
              style={{ gridTemplateColumns: `repeat(${visibleData.length}, minmax(0, 1fr))` }}
              aria-hidden="true"
            >
              {visibleData.map((datum, idx) => (
                <span
                  key={datum.month}
                  className={`agb-x-label ${idx === safeIndex ? 'agb-x-label-active' : ''}`}
                >
                  {datum.month}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default MonthlyPillBarBlock;
