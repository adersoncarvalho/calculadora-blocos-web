'use client';

import React, { useMemo, useState } from 'react';
import { BodePoint, dbToLinear } from './bodeEngine';

export interface BodeSeries {
  id: string;
  label: React.ReactNode;
  color: string;
  dashed?: boolean;
  strokeWidth?: number;
  points: { w: number; magDb?: number; phaseDeg?: number }[];
}

export interface BodeVerticalMarker {
  w: number;
  label: string;
  color?: string;
}

interface BodeChartSvgProps {
  title?: React.ReactNode;
  ariaLabel?: string;
  series: BodeSeries[];
  wMin: number;
  wMax: number;
  mode?: 'both' | 'magnitude' | 'phase';
  markers?: BodeVerticalMarker[];
  magRange?: [number, number];
  phaseRange?: [number, number];
  highlightW?: number | null;
  height?: number;
}

function niceMagBounds(series: BodeSeries[]): [number, number] {
  let minV = Infinity;
  let maxV = -Infinity;
  for (const s of series) {
    for (const p of s.points) {
      if (p.magDb !== undefined && Number.isFinite(p.magDb)) {
        if (p.magDb < minV) minV = p.magDb;
        if (p.magDb > maxV) maxV = p.magDb;
      }
    }
  }
  if (!Number.isFinite(minV) || !Number.isFinite(maxV)) return [-60, 40];
  if (Math.abs(maxV - minV) < 6) {
    const mid = Math.round(minV / 10) * 10;
    return [mid - 20, mid + 20];
  }
  const lo = Math.floor((minV - 5) / 20) * 20;
  const hi = Math.ceil((maxV + 5) / 20) * 20;
  return [Math.max(lo, -140), Math.min(hi, 120)];
}

function nicePhaseBounds(series: BodeSeries[]): [number, number] {
  let minV = Infinity;
  let maxV = -Infinity;
  for (const s of series) {
    for (const p of s.points) {
      if (p.phaseDeg !== undefined && Number.isFinite(p.phaseDeg)) {
        if (p.phaseDeg < minV) minV = p.phaseDeg;
        if (p.phaseDeg > maxV) maxV = p.phaseDeg;
      }
    }
  }
  if (!Number.isFinite(minV) || !Number.isFinite(maxV)) return [-180, 0];
  const lo = Math.floor((minV - 5) / 45) * 45;
  const hi = Math.ceil((maxV + 5) / 45) * 45;
  if (hi - lo < 90) return [lo - 45, hi + 45];
  return [Math.max(lo, -360), Math.min(hi, 180)];
}

function formatFreqLabel(w: number): string {
  if (w >= 1) return Number.isInteger(w) ? String(w) : w.toFixed(1);
  return String(Number(w.toPrecision(2))).replace('.', ',');
}

function interpolateAtW(
  points: { w: number; magDb?: number; phaseDeg?: number }[],
  targetW: number
): { magDb?: number; phaseDeg?: number } | null {
  if (points.length === 0) return null;
  if (targetW <= points[0].w) return points[0];
  if (targetW >= points[points.length - 1].w) return points[points.length - 1];
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid].w <= targetW) lo = mid;
    else hi = mid;
  }
  const p0 = points[lo];
  const p1 = points[hi];
  const log0 = Math.log10(p0.w);
  const log1 = Math.log10(p1.w);
  const t = log1 !== log0 ? (Math.log10(targetW) - log0) / (log1 - log0) : 0;
  return {
    magDb:
      p0.magDb !== undefined && p1.magDb !== undefined
        ? p0.magDb + t * (p1.magDb - p0.magDb)
        : undefined,
    phaseDeg:
      p0.phaseDeg !== undefined && p1.phaseDeg !== undefined
        ? p0.phaseDeg + t * (p1.phaseDeg - p0.phaseDeg)
        : undefined
  };
}

export const BodeChartSvg: React.FC<BodeChartSvgProps> = ({
  title,
  ariaLabel,
  series,
  wMin,
  wMax,
  mode = 'both',
  markers = [],
  magRange,
  phaseRange,
  highlightW = null,
  height
}) => {
  const [hoverW, setHoverW] = useState<number | null>(null);

  const W = 720;
  const padL = 60;
  const padR = 22;
  const padT = 16;
  const padB = 34;
  const gap = 24;

  const showMag = mode === 'both' || mode === 'magnitude';
  const showPhase = mode === 'both' || mode === 'phase';

  const panelH = height ?? (mode === 'both' ? 168 : 220);
  const totalH =
    mode === 'both'
      ? padT + panelH + gap + panelH + padB
      : padT + panelH + padB;

  const plotW = W - padL - padR;
  const logMin = Math.log10(Math.max(1e-4, wMin));
  const logMax = Math.log10(Math.max(wMin * 10, wMax));

  const xOf = (w: number) => {
    const lw = Math.log10(Math.max(1e-5, w));
    return padL + ((lw - logMin) / (logMax - logMin)) * plotW;
  };

  const [magLo, magHi] = useMemo(
    () => magRange ?? niceMagBounds(series),
    [magRange, series]
  );
  const [phLo, phHi] = useMemo(
    () => phaseRange ?? nicePhaseBounds(series),
    [phaseRange, series]
  );

  const magTop = padT;
  const phaseTop = showMag ? padT + panelH + gap : padT;

  const yMag = (db: number) => {
    const clamped = Math.max(magLo, Math.min(magHi, db));
    return magTop + ((magHi - clamped) / (magHi - magLo)) * panelH;
  };

  const yPhase = (deg: number) => {
    const clamped = Math.max(phLo, Math.min(phHi, deg));
    return phaseTop + ((phHi - clamped) / (phHi - phLo)) * panelH;
  };

  // Décadas principais e sub-linhas logarítmicas
  const decades = useMemo(() => {
    const dMin = Math.ceil(logMin - 1e-6);
    const dMax = Math.floor(logMax + 1e-6);
    const majors: number[] = [];
    const minors: number[] = [];
    for (let d = dMin - 1; d <= dMax; d++) {
      const base = Math.pow(10, d);
      if (d >= dMin && d <= dMax) majors.push(base);
      for (let m = 2; m <= 9; m++) {
        const val = base * m;
        if (val > wMin && val < wMax) minors.push(val);
      }
    }
    return { majors, minors };
  }, [logMin, logMax, wMin, wMax]);

  const magTicks = useMemo(() => {
    const step = magHi - magLo > 120 ? 40 : 20;
    const arr: number[] = [];
    for (let v = magLo; v <= magHi + 1e-6; v += step) arr.push(v);
    return arr;
  }, [magLo, magHi]);

  const phaseTicks = useMemo(() => {
    const span = phHi - phLo;
    const step = span > 270 ? 90 : span > 135 ? 45 : 30;
    const arr: number[] = [];
    for (let v = phLo; v <= phHi + 1e-6; v += step) arr.push(v);
    return arr;
  }, [phLo, phHi]);

  const buildPath = (
    pts: { w: number; magDb?: number; phaseDeg?: number }[],
    kind: 'mag' | 'phase'
  ) => {
    let d = '';
    let prevVal: number | null = null;
    for (const p of pts) {
      const val = kind === 'mag' ? p.magDb : p.phaseDeg;
      if (val === undefined || !Number.isFinite(val)) {
        prevVal = null;
        continue;
      }
      // Quebrar caminho se houver salto artificial (ex.: curva da armadilha atan)
      if (kind === 'phase' && prevVal !== null && Math.abs(val - prevVal) > 120) {
        prevVal = null;
      }
      const x = xOf(p.w);
      const y = kind === 'mag' ? yMag(val) : yPhase(val);
      d += `${prevVal === null ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)} `;
      prevVal = val;
    }
    return d.trim();
  };

  const activeW = hoverW ?? highlightW;

  const hoverReadouts = useMemo(() => {
    if (activeW === null) return [];
    return series.map(s => ({
      id: s.id,
      label: s.label,
      color: s.color,
      val: interpolateAtW(s.points, activeW)
    }));
  }, [activeW, series]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    if (svgX < padL || svgX > W - padR) {
      setHoverW(null);
      return;
    }
    const frac = (svgX - padL) / plotW;
    const w = Math.pow(10, logMin + frac * (logMax - logMin));
    setHoverW(w);
  };

  return (
    <div
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        borderRadius: '8px',
        padding: '12px 14px'
      }}
    >
      {/* Cabeçalho + Legenda */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '8px'
        }}
      >
        {title && (
          <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)' }}>
            {title}
          </div>
        )}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '0.76rem' }}>
          {series.map(s => (
            <span key={s.id} style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: 'var(--text-muted)' }}>
              <span
                style={{
                  width: '18px',
                  height: '0',
                  borderTop: `2.5px ${s.dashed ? 'dashed' : 'solid'} ${s.color}`
                }}
              />
              {s.label}
            </span>
          ))}
        </div>
      </div>

      {/* Barra de leitura dinâmica do cursor */}
      <div
        style={{
          minHeight: '28px',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          padding: '4px 10px',
          marginBottom: '6px',
          borderRadius: '5px',
          background: 'var(--code-bg)',
          border: '1px solid var(--card-border)',
          fontSize: '0.77rem',
          color: 'var(--text)'
        }}
      >
        {activeW !== null ? (
          <>
            <strong>ω = {activeW >= 10 ? activeW.toFixed(1) : activeW.toFixed(2)} rad/s</strong>
            {hoverReadouts.map(r => (
              <span key={r.id} style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: r.color }} />
                {r.val?.magDb !== undefined && (
                  <span>
                    {r.val.magDb.toFixed(1)} dB (×{dbToLinear(r.val.magDb).toFixed(3)})
                  </span>
                )}
                {r.val?.phaseDeg !== undefined && (
                  <span>∠ {r.val.phaseDeg.toFixed(1)}°</span>
                )}
              </span>
            ))}
          </>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>
            Passe o mouse sobre o diagrama para ler módulo (dB / linear) e fase (°) em qualquer frequência ω.
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${totalH}`}
        style={{ width: '100%', height: 'auto', display: 'block', cursor: 'crosshair' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverW(null)}
        role="img"
        aria-label={ariaLabel || (typeof title === 'string' ? title : 'Diagrama de Bode')}
      >
        {/* PAINEL DE MÓDULO (dB) */}
        {showMag && (
          <g>
            <rect
              x={padL}
              y={magTop}
              width={plotW}
              height={panelH}
              fill="transparent"
              stroke="var(--card-border)"
              strokeWidth="1"
            />
            {decades.minors.map((w, i) => (
              <line
                key={`mm-${i}`}
                x1={xOf(w)}
                y1={magTop}
                x2={xOf(w)}
                y2={magTop + panelH}
                stroke="var(--card-border)"
                strokeOpacity="0.35"
                strokeWidth="0.7"
              />
            ))}
            {decades.majors.map((w, i) => (
              <line
                key={`mM-${i}`}
                x1={xOf(w)}
                y1={magTop}
                x2={xOf(w)}
                y2={magTop + panelH}
                stroke="var(--card-border)"
                strokeOpacity="0.85"
                strokeWidth="1"
              />
            ))}
            {magTicks.map(v => {
              const y = yMag(v);
              const isZero = Math.abs(v) < 1e-6;
              return (
                <g key={`mt-${v}`}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + plotW}
                    y2={y}
                    stroke={isZero ? 'var(--text-muted)' : 'var(--card-border)'}
                    strokeOpacity={isZero ? 0.75 : 0.6}
                    strokeWidth={isZero ? 1.2 : 0.8}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--text-muted)"
                  >
                    {v}
                  </text>
                </g>
              );
            })}
            <text
              x={14}
              y={magTop + panelH / 2}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill="var(--text)"
              transform={`rotate(-90 14 ${magTop + panelH / 2})`}
            >
              Módulo (dB)
            </text>

            {/* Curvas de módulo */}
            {series.map(s => {
              const d = buildPath(s.points, 'mag');
              if (!d) return null;
              return (
                <path
                  key={`mag-${s.id}`}
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.strokeWidth ?? 2.2}
                  strokeDasharray={s.dashed ? '6 4' : undefined}
                />
              );
            })}
          </g>
        )}

        {/* PAINEL DE FASE (°) */}
        {showPhase && (
          <g>
            <rect
              x={padL}
              y={phaseTop}
              width={plotW}
              height={panelH}
              fill="transparent"
              stroke="var(--card-border)"
              strokeWidth="1"
            />
            {decades.minors.map((w, i) => (
              <line
                key={`pm-${i}`}
                x1={xOf(w)}
                y1={phaseTop}
                x2={xOf(w)}
                y2={phaseTop + panelH}
                stroke="var(--card-border)"
                strokeOpacity="0.35"
                strokeWidth="0.7"
              />
            ))}
            {decades.majors.map((w, i) => (
              <line
                key={`pM-${i}`}
                x1={xOf(w)}
                y1={phaseTop}
                x2={xOf(w)}
                y2={phaseTop + panelH}
                stroke="var(--card-border)"
                strokeOpacity="0.85"
                strokeWidth="1"
              />
            ))}
            {phaseTicks.map(v => {
              const y = yPhase(v);
              const isCrit = Math.abs(v + 180) < 1e-6;
              return (
                <g key={`pt-${v}`}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + plotW}
                    y2={y}
                    stroke={isCrit ? '#ef4444' : 'var(--card-border)'}
                    strokeOpacity={isCrit ? 0.65 : 0.6}
                    strokeDasharray={isCrit ? '4 3' : undefined}
                    strokeWidth={isCrit ? 1.2 : 0.8}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--text-muted)"
                  >
                    {v}°
                  </text>
                </g>
              );
            })}
            <text
              x={14}
              y={phaseTop + panelH / 2}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill="var(--text)"
              transform={`rotate(-90 14 ${phaseTop + panelH / 2})`}
            >
              Fase (°)
            </text>

            {/* Curvas de fase */}
            {series.map(s => {
              const d = buildPath(s.points, 'phase');
              if (!d) return null;
              return (
                <path
                  key={`ph-${s.id}`}
                  d={d}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={s.strokeWidth ?? 2.2}
                  strokeDasharray={s.dashed ? '6 4' : undefined}
                />
              );
            })}
          </g>
        )}

        {/* MARCADORES VERTICAIS FIXOS */}
        {markers.map((m, idx) => {
          if (m.w < wMin || m.w > wMax) return null;
          const x = xOf(m.w);
          const col = m.color || 'var(--text-muted)';
          return (
            <g key={`mk-${idx}`}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={totalH - padB}
                stroke={col}
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />
              <text
                x={Math.min(x + 4, W - padR - 50)}
                y={padT + 12}
                fontSize="9.5"
                fontWeight="700"
                fill={col}
              >
                {m.label}
              </text>
            </g>
          );
        })}

        {/* CURSOR INTERATIVO */}
        {activeW !== null && activeW >= wMin && activeW <= wMax && (
          <g>
            <line
              x1={xOf(activeW)}
              y1={padT}
              x2={xOf(activeW)}
              y2={totalH - padB}
              stroke="var(--primary)"
              strokeWidth="1.3"
              strokeDasharray="3 2"
            />
            {hoverReadouts.map(r => (
              <g key={`dot-${r.id}`}>
                {showMag && r.val?.magDb !== undefined && (
                  <circle
                    cx={xOf(activeW)}
                    cy={yMag(r.val.magDb)}
                    r="4"
                    fill={r.color}
                    stroke="var(--card-bg)"
                    strokeWidth="1.5"
                  />
                )}
                {showPhase && r.val?.phaseDeg !== undefined && (
                  <circle
                    cx={xOf(activeW)}
                    cy={yPhase(r.val.phaseDeg)}
                    r="4"
                    fill={r.color}
                    stroke="var(--card-bg)"
                    strokeWidth="1.5"
                  />
                )}
              </g>
            ))}
          </g>
        )}

        {/* EIXO X (ω em rad/s) */}
        {decades.majors.map((w, i) => (
          <text
            key={`xl-${i}`}
            x={xOf(w)}
            y={totalH - padB + 15}
            textAnchor="middle"
            fontSize="10"
            fill="var(--text-muted)"
          >
            {formatFreqLabel(w)}
          </text>
        ))}
        <text
          x={padL + plotW / 2}
          y={totalH - 4}
          textAnchor="middle"
          fontSize="10.5"
          fontWeight="600"
          fill="var(--text)"
        >
          ω (rad/s)
        </text>
      </svg>
    </div>
  );
};
