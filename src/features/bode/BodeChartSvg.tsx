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

export interface BodeScilabMargins {
  wc?: number | null;
  w180?: number | null;
  mfDeg?: number | null;
  mgDb?: number | null;
  magAtW180Db?: number | null;
  phaseAtWcDeg?: number | null;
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
  freqUnit?: 'rad/s' | 'Hz';
  scilabMargins?: BodeScilabMargins | null;
  phaseTargetDeg?: number | null;
  headerExtra?: React.ReactNode;
}

const TWO_PI = 2 * Math.PI;
const SUPERSCRIPT_DIGITS: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹'
};

function toSuperscript(n: number): string {
  return String(n)
    .split('')
    .map(ch => SUPERSCRIPT_DIGITS[ch] ?? ch)
    .join('');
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
  return [Math.max(lo, -220), Math.min(hi, 120)];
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
  height,
  freqUnit = 'rad/s',
  scilabMargins = null,
  phaseTargetDeg = null,
  headerExtra
}) => {
  const [hoverW, setHoverW] = useState<number | null>(null);
  const [pinnedW, setPinnedW] = useState<number | null>(null);
  const [hideValues, setHideValues] = useState<boolean>(false);
  const [showOnlyMg, setShowOnlyMg] = useState<boolean>(false);
  const isHz = freqUnit === 'Hz';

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
  const fMinDisp = isHz ? wMin / TWO_PI : wMin;
  const fMaxDisp = isHz ? wMax / TWO_PI : wMax;
  const logMin = Math.log10(Math.max(1e-5, fMinDisp));
  const logMax = Math.log10(Math.max(fMinDisp * 10, fMaxDisp));

  const xOfDisplay = (fDisp: number) => {
    const lf = Math.log10(Math.max(1e-6, fDisp));
    return padL + ((lf - logMin) / (logMax - logMin)) * plotW;
  };

  const xOf = (w: number) => xOfDisplay(isHz ? w / TWO_PI : w);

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

  // Décadas principais e sub-linhas logarítmicas (na unidade exibida no eixo X)
  const decades = useMemo(() => {
    const dMin = Math.ceil(logMin - 1e-6);
    const dMax = Math.floor(logMax + 1e-6);
    const majors: { val: number; exp: number }[] = [];
    const minors: number[] = [];
    for (let d = dMin - 1; d <= dMax; d++) {
      const base = Math.pow(10, d);
      if (d >= dMin && d <= dMax) majors.push({ val: base, exp: d });
      for (let m = 2; m <= 9; m++) {
        const val = base * m;
        if (val > fMinDisp && val < fMaxDisp) minors.push(val);
      }
    }
    return { majors, minors };
  }, [logMin, logMax, fMinDisp, fMaxDisp]);

  const magTicks = useMemo(() => {
    const span = magHi - magLo;
    const step = span >= 200 ? 50 : span > 120 ? 40 : 20;
    const arr: number[] = [];
    for (let v = magLo; v <= magHi + 1e-6; v += step) arr.push(v);
    return arr;
  }, [magLo, magHi]);

  const phaseTicks = useMemo(() => {
    const span = phHi - phLo;
    if (isHz && scilabMargins) {
      const arr: number[] = [];
      const first = Math.ceil(phLo / 50) * 50;
      for (let v = first; v <= phHi + 1e-6; v += 50) arr.push(v);
      return arr;
    }
    const step = span > 270 ? 90 : span > 135 ? 45 : 30;
    const arr: number[] = [];
    for (let v = phLo; v <= phHi + 1e-6; v += step) arr.push(v);
    return arr;
  }, [phLo, phHi, isHz, scilabMargins]);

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

  const effectiveHighlightW = hideValues ? null : highlightW;
  const activeW = hoverW ?? pinnedW ?? effectiveHighlightW;

  const hoverReadouts = useMemo(() => {
    if (activeW === null) return [];
    return series.map(s => ({
      id: s.id,
      label: s.label,
      color: s.color,
      val: interpolateAtW(s.points, activeW)
    }));
  }, [activeW, series]);

  const pinnedReadouts = useMemo(() => {
    if (pinnedW === null) return [];
    return series.map(s => ({
      id: s.id,
      label: s.label,
      color: s.color,
      val: interpolateAtW(s.points, pinnedW)
    }));
  }, [pinnedW, series]);

  const freqFromEvent = (e: React.MouseEvent<SVGSVGElement>): number | null => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    if (svgX < padL || svgX > W - padR) return null;
    const frac = (svgX - padL) / plotW;
    const fDisp = Math.pow(10, logMin + frac * (logMax - logMin));
    return isHz ? fDisp * TWO_PI : fDisp;
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    setHoverW(freqFromEvent(e));
  };

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const w = freqFromEvent(e);
    if (w !== null) setPinnedW(w);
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
      {/* Cabeçalho + Legenda + Botão Omitir Valores */}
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
            {hideValues ? 'Diagrama de Bode — Modo Treino (clique no gráfico para marcar ponto x, y)' : title}
          </div>
        )}
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap', fontSize: '0.76rem' }}>
          {!hideValues &&
            series.map(s => (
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
          {headerExtra}
          {scilabMargins?.w180 != null && scilabMargins.mgDb != null && Number.isFinite(scilabMargins.mgDb) && (
            <button
              type="button"
              onClick={() => {
                setShowOnlyMg(prev => {
                  const next = !prev;
                  if (next && scilabMargins.w180 != null) {
                    setPinnedW(scilabMargins.w180);
                  } else if (!next && pinnedW === scilabMargins.w180) {
                    setPinnedW(null);
                  }
                  return next;
                });
              }}
              title="Marca no gráfico apenas o ponto da Margem de Ganho (MG em ω₁₈₀ / f₁₈₀), sem mostrar a MF"
              style={{
                padding: '2px 8px',
                fontSize: '0.7rem',
                fontWeight: 700,
                borderRadius: '4px',
                cursor: 'pointer',
                background: showOnlyMg ? 'rgba(239, 68, 68, 0.22)' : 'var(--code-bg)',
                color: showOnlyMg ? '#f87171' : 'var(--text-muted)',
                border: `1px solid ${showOnlyMg ? 'rgba(239, 68, 68, 0.55)' : 'var(--card-border)'}`
              }}
            >
              {showOnlyMg ? 'Ocultar MG' : 'Mostrar MG'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setHideValues(prev => !prev)}
            title="Oculta marcadores e respostas do gráfico para você treinar a leitura clicando nos pontos"
            style={{
              padding: '2px 8px',
              fontSize: '0.7rem',
              fontWeight: 700,
              borderRadius: '4px',
              cursor: 'pointer',
              background: hideValues ? 'rgba(245, 158, 11, 0.2)' : 'var(--code-bg)',
              color: hideValues ? '#fbbf24' : 'var(--text-muted)',
              border: `1px solid ${hideValues ? 'rgba(245, 158, 11, 0.5)' : 'var(--card-border)'}`
            }}
          >
            {hideValues ? 'Mostrar valores' : 'Ocultar valores'}
          </button>
        </div>
      </div>

      {/* Barra de leitura dinâmica / ponto clicado (x, y) */}
      <div
        style={{
          minHeight: '28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          padding: '4px 10px',
          marginBottom: '6px',
          borderRadius: '5px',
          background: pinnedW !== null ? 'rgba(16, 185, 129, 0.10)' : 'var(--code-bg)',
          border: `1px solid ${pinnedW !== null ? 'rgba(16, 185, 129, 0.45)' : 'var(--card-border)'}`,
          fontSize: '0.77rem',
          color: 'var(--text)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          {activeW !== null ? (
            <>
              {pinnedW !== null && activeW === pinnedW && (
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    padding: '1px 6px',
                    borderRadius: '3px',
                    background: 'rgba(16, 185, 129, 0.22)',
                    color: '#34d399'
                  }}
                >
                  Ponto (x, y)
                </span>
              )}
              {isHz ? (
                <strong>
                  x: f = {(activeW / TWO_PI) >= 10 ? (activeW / TWO_PI).toFixed(1) : (activeW / TWO_PI).toFixed(3)} Hz{' '}
                  <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>
                    (ω = {activeW >= 10 ? activeW.toFixed(1) : activeW.toFixed(2)} rad/s)
                  </span>
                </strong>
              ) : (
                <strong>
                  x: ω = {activeW >= 10 ? activeW.toFixed(1) : activeW.toFixed(2)} rad/s{' '}
                  <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>
                    (f = {(activeW / TWO_PI).toFixed(3)} Hz)
                  </span>
                </strong>
              )}
              {showOnlyMg && scilabMargins?.mgDb != null && Number.isFinite(scilabMargins.mgDb) && (
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    padding: '1px 7px',
                    borderRadius: '4px',
                    background: 'rgba(239, 68, 68, 0.18)',
                    color: '#f87171',
                    border: '1px solid rgba(239, 68, 68, 0.45)'
                  }}
                >
                  MG = {scilabMargins.mgDb.toFixed(1)} dB
                </span>
              )}
              {hoverReadouts.map(r => (
                <span key={r.id} style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: r.color }} />
                  {r.val?.magDb !== undefined && (
                    <span>
                      y₁ = {r.val.magDb.toFixed(1)} dB (×{dbToLinear(r.val.magDb).toFixed(3)})
                    </span>
                  )}
                  {r.val?.phaseDeg !== undefined && (
                    <span>y₂ = {r.val.phaseDeg.toFixed(1)}°</span>
                  )}
                </span>
              ))}
            </>
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>
              {hideValues
                ? 'Modo treino ativo: clique em qualquer ponto do gráfico para marcar e ler suas coordenadas (x, y).'
                : 'Passe o mouse ou clique em qualquer ponto do diagrama para marcar (x, y) e ler módulo e fase.'}
            </span>
          )}
        </div>
        {pinnedW !== null && (
          <button
            type="button"
            onClick={() => {
              setPinnedW(null);
              setShowOnlyMg(false);
            }}
            style={{
              padding: '1px 7px',
              fontSize: '0.69rem',
              fontWeight: 700,
              borderRadius: '4px',
              cursor: 'pointer',
              background: 'transparent',
              color: '#34d399',
              border: '1px solid rgba(16, 185, 129, 0.45)'
            }}
          >
            Limpar ponto
          </button>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${totalH}`}
        style={{ width: '100%', height: 'auto', display: 'block', cursor: 'crosshair' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverW(null)}
        onClick={handleClick}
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
            {decades.minors.map((f, i) => (
              <line
                key={`mm-${i}`}
                x1={xOfDisplay(f)}
                y1={magTop}
                x2={xOfDisplay(f)}
                y2={magTop + panelH}
                stroke="var(--card-border)"
                strokeOpacity="0.35"
                strokeWidth="0.7"
                strokeDasharray={isHz ? '2 2' : undefined}
              />
            ))}
            {decades.majors.map((m, i) => (
              <line
                key={`mM-${i}`}
                x1={xOfDisplay(m.val)}
                y1={magTop}
                x2={xOfDisplay(m.val)}
                y2={magTop + panelH}
                stroke="var(--card-border)"
                strokeOpacity="0.85"
                strokeWidth="1"
                strokeDasharray={isHz ? '3 2' : undefined}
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
                    stroke={isZero ? (scilabMargins ? '#3b82f6' : 'var(--text-muted)') : 'var(--card-border)'}
                    strokeOpacity={isZero ? 0.85 : 0.6}
                    strokeWidth={isZero ? 1.2 : 0.8}
                    strokeDasharray={isZero && scilabMargins ? '6 3 1.5 3' : isHz ? '2 2' : undefined}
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
            {/* Linha 0 dB explícita no estilo Scilab show_margins */}
            {scilabMargins && magLo <= 0 && magHi >= 0 && !magTicks.some(v => Math.abs(v) < 1e-6) && (
              <line
                x1={padL}
                y1={yMag(0)}
                x2={padL + plotW}
                y2={yMag(0)}
                stroke="#3b82f6"
                strokeOpacity="0.85"
                strokeWidth="1.2"
                strokeDasharray="6 3 1.5 3"
              />
            )}
            <text
              x={14}
              y={magTop + panelH / 2}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill="var(--text)"
              transform={`rotate(-90 14 ${magTop + panelH / 2})`}
            >
              {isHz ? 'Magnitude (dB)' : 'Módulo (dB)'}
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

            {/* Overlay Scilab show_margins no painel de Magnitude */}
            {scilabMargins && (!hideValues || showOnlyMg) && (
              <g>
                {!hideValues && scilabMargins.wc != null && scilabMargins.wc >= wMin && scilabMargins.wc <= wMax && (
                  <line
                    x1={xOf(scilabMargins.wc)}
                    y1={magTop}
                    x2={xOf(scilabMargins.wc)}
                    y2={magTop + panelH}
                    stroke="#3b82f6"
                    strokeWidth="1.2"
                    strokeDasharray="6 3 1.5 3"
                  />
                )}
                {scilabMargins.w180 != null && scilabMargins.w180 >= wMin && scilabMargins.w180 <= wMax && (
                  <>
                    <line
                      x1={xOf(scilabMargins.w180)}
                      y1={magTop}
                      x2={xOf(scilabMargins.w180)}
                      y2={magTop + panelH}
                      stroke="#ef4444"
                      strokeWidth="1.2"
                      strokeDasharray="6 3 1.5 3"
                    />
                    {scilabMargins.magAtW180Db != null && Number.isFinite(scilabMargins.magAtW180Db) && (
                      <>
                        <line
                          x1={xOf(scilabMargins.w180)}
                          y1={yMag(0)}
                          x2={xOf(scilabMargins.w180)}
                          y2={yMag(scilabMargins.magAtW180Db)}
                          stroke="#ef4444"
                          strokeWidth="3.2"
                        />
                        {scilabMargins.mgDb != null && Number.isFinite(scilabMargins.mgDb) && (
                          <text
                            x={Math.min(xOf(scilabMargins.w180) + 6, W - padR - 72)}
                            y={(yMag(0) + yMag(scilabMargins.magAtW180Db)) / 2 + 3}
                            fontSize="9.5"
                            fontWeight="700"
                            fill="#ef4444"
                          >
                            MG = {scilabMargins.mgDb.toFixed(1)} dB
                          </text>
                        )}
                      </>
                    )}
                  </>
                )}
              </g>
            )}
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
            {decades.minors.map((f, i) => (
              <line
                key={`pm-${i}`}
                x1={xOfDisplay(f)}
                y1={phaseTop}
                x2={xOfDisplay(f)}
                y2={phaseTop + panelH}
                stroke="var(--card-border)"
                strokeOpacity="0.35"
                strokeWidth="0.7"
                strokeDasharray={isHz ? '2 2' : undefined}
              />
            ))}
            {decades.majors.map((m, i) => (
              <line
                key={`pM-${i}`}
                x1={xOfDisplay(m.val)}
                y1={phaseTop}
                x2={xOfDisplay(m.val)}
                y2={phaseTop + panelH}
                stroke="var(--card-border)"
                strokeOpacity="0.85"
                strokeWidth="1"
                strokeDasharray={isHz ? '3 2' : undefined}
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
                    strokeOpacity={isCrit ? 0.8 : 0.6}
                    strokeDasharray={isCrit ? (scilabMargins ? '6 3 1.5 3' : '4 3') : isHz ? '2 2' : undefined}
                    strokeWidth={isCrit ? 1.2 : 0.8}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--text-muted)"
                  >
                    {isHz ? v : `${v}°`}
                  </text>
                </g>
              );
            })}
            {/* Linha -180° explícita quando não coincide com tick (ex.: ticks de 50 em 50 do Scilab) */}
            {phLo <= -180 && phHi >= -180 && !phaseTicks.some(v => Math.abs(v + 180) < 1e-6) && (
              <line
                x1={padL}
                y1={yPhase(-180)}
                x2={padL + plotW}
                y2={yPhase(-180)}
                stroke="#ef4444"
                strokeOpacity="0.85"
                strokeWidth="1.2"
                strokeDasharray="6 3 1.5 3"
              />
            )}
            {/* Linha horizontal de fase alvo (ex.: -121,4° no 1º Bode do Slide 18) */}
            {!hideValues && phaseTargetDeg != null && phaseTargetDeg >= phLo && phaseTargetDeg <= phHi && (
              <g>
                <line
                  x1={padL}
                  y1={yPhase(phaseTargetDeg)}
                  x2={padL + plotW}
                  y2={yPhase(phaseTargetDeg)}
                  stroke="#d97706"
                  strokeOpacity="0.85"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                />
                <text
                  x={padL + plotW - 6}
                  y={yPhase(phaseTargetDeg) - 5}
                  textAnchor="end"
                  fontSize="9.5"
                  fontWeight="700"
                  fill="#d97706"
                >
                  Fase alvo: {phaseTargetDeg.toFixed(1)}°
                </text>
              </g>
            )}
            <text
              x={14}
              y={phaseTop + panelH / 2}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="600"
              fill="var(--text)"
              transform={`rotate(-90 14 ${phaseTop + panelH / 2})`}
            >
              {isHz ? 'Fase (grau)' : 'Fase (°)'}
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

            {/* Overlay Scilab show_margins no painel de Fase */}
            {scilabMargins && (!hideValues || showOnlyMg) && (
              <g>
                {!hideValues && scilabMargins.wc != null && scilabMargins.wc >= wMin && scilabMargins.wc <= wMax && (
                  <>
                    <line
                      x1={xOf(scilabMargins.wc)}
                      y1={phaseTop}
                      x2={xOf(scilabMargins.wc)}
                      y2={phaseTop + panelH}
                      stroke="#3b82f6"
                      strokeWidth="1.2"
                      strokeDasharray="6 3 1.5 3"
                    />
                    {scilabMargins.phaseAtWcDeg != null && Number.isFinite(scilabMargins.phaseAtWcDeg) && (
                      <>
                        <line
                          x1={xOf(scilabMargins.wc)}
                          y1={yPhase(-180)}
                          x2={xOf(scilabMargins.wc)}
                          y2={yPhase(scilabMargins.phaseAtWcDeg)}
                          stroke="#94a3b8"
                          strokeWidth="3.2"
                        />
                        {scilabMargins.mfDeg != null && Number.isFinite(scilabMargins.mfDeg) && (
                          <text
                            x={Math.max(padL + 6, xOf(scilabMargins.wc) - 6)}
                            y={(yPhase(-180) + yPhase(scilabMargins.phaseAtWcDeg)) / 2 + 3}
                            textAnchor="end"
                            fontSize="9.5"
                            fontWeight="700"
                            fill="#cbd5e1"
                          >
                            MF = {scilabMargins.mfDeg.toFixed(1)}°
                          </text>
                        )}
                      </>
                    )}
                  </>
                )}
                {scilabMargins.w180 != null && scilabMargins.w180 >= wMin && scilabMargins.w180 <= wMax && (
                  <line
                    x1={xOf(scilabMargins.w180)}
                    y1={phaseTop}
                    x2={xOf(scilabMargins.w180)}
                    y2={phaseTop + panelH}
                    stroke="#ef4444"
                    strokeWidth="1.2"
                    strokeDasharray="6 3 1.5 3"
                  />
                )}
              </g>
            )}
          </g>
        )}

        {/* MARCADORES VERTICAIS FIXOS */}
        {!hideValues &&
          markers.map((m, idx) => {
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

        {/* PONTO CLICADO / PINADO (x, y) COM PROJEÇÕES NOS EIXOS */}
        {pinnedW !== null && pinnedW >= wMin && pinnedW <= wMax && (
          <g>
            <line
              x1={xOf(pinnedW)}
              y1={padT}
              x2={xOf(pinnedW)}
              y2={totalH - padB}
              stroke="#10b981"
              strokeWidth="1.6"
              strokeDasharray="4 2"
            />
            {pinnedReadouts.map((r, idx) => {
              const px = xOf(pinnedW);
              const isPrimary = idx === pinnedReadouts.length - 1;
              return (
                <g key={`pin-${r.id}`}>
                  {showMag && r.val?.magDb !== undefined && (
                    <>
                      {isPrimary && (
                        <>
                          <line
                            x1={padL}
                            y1={yMag(r.val.magDb)}
                            x2={px}
                            y2={yMag(r.val.magDb)}
                            stroke="#10b981"
                            strokeWidth="1.2"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={Math.min(px + 6, W - padR - 62)}
                            y={Math.max(magTop + 12, yMag(r.val.magDb) - 6)}
                            fontSize="9.5"
                            fontWeight="700"
                            fill="#34d399"
                          >
                            {r.val.magDb.toFixed(1)} dB
                          </text>
                        </>
                      )}
                      <circle
                        cx={px}
                        cy={yMag(r.val.magDb)}
                        r="5"
                        fill="#10b981"
                        stroke="#0f172a"
                        strokeWidth="1.8"
                      />
                    </>
                  )}
                  {showPhase && r.val?.phaseDeg !== undefined && (
                    <>
                      {isPrimary && (
                        <>
                          <line
                            x1={padL}
                            y1={yPhase(r.val.phaseDeg)}
                            x2={px}
                            y2={yPhase(r.val.phaseDeg)}
                            stroke="#10b981"
                            strokeWidth="1.2"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={Math.min(px + 6, W - padR - 50)}
                            y={Math.max(phaseTop + 12, yPhase(r.val.phaseDeg) - 6)}
                            fontSize="9.5"
                            fontWeight="700"
                            fill="#34d399"
                          >
                            {r.val.phaseDeg.toFixed(1)}°
                          </text>
                        </>
                      )}
                      <circle
                        cx={px}
                        cy={yPhase(r.val.phaseDeg)}
                        r="5"
                        fill="#10b981"
                        stroke="#0f172a"
                        strokeWidth="1.8"
                      />
                    </>
                  )}
                </g>
              );
            })}
            <text
              x={Math.min(Math.max(xOf(pinnedW), padL + 36), W - padR - 42)}
              y={totalH - padB - 4}
              textAnchor="middle"
              fontSize="9.2"
              fontWeight="800"
              fill="#34d399"
            >
              {isHz
                ? `x = ${(pinnedW / TWO_PI).toFixed(3)} Hz`
                : `x = ${pinnedW >= 10 ? pinnedW.toFixed(1) : pinnedW.toFixed(2)} rad/s`}
            </text>
          </g>
        )}

        {/* CURSOR INTERATIVO (mostra linha + valores ao vivo no ganho e na fase, inclusive no modo treino) */}
        {hoverW !== null && hoverW >= wMin && hoverW <= wMax && (
          <g>
            <line
              x1={xOf(hoverW)}
              y1={padT}
              x2={xOf(hoverW)}
              y2={totalH - padB}
              stroke="var(--primary)"
              strokeOpacity="0.9"
              strokeWidth="1.2"
              strokeDasharray="3 2"
            />
            <text
              x={Math.min(Math.max(xOf(hoverW), padL + 42), W - padR - 46)}
              y={padT - 4}
              textAnchor="middle"
              fontSize="9"
              fontWeight="700"
              fill="var(--primary)"
            >
              {isHz
                ? `${(hoverW / TWO_PI) >= 10 ? (hoverW / TWO_PI).toFixed(1) : (hoverW / TWO_PI).toFixed(3)} Hz`
                : `${hoverW >= 10 ? hoverW.toFixed(1) : hoverW.toFixed(2)} rad/s`}
            </text>
            {hoverReadouts.map((r, idx) => {
              const hx = xOf(hoverW);
              const isPrimary = idx === hoverReadouts.length - 1;
              const labelOnLeft = hx > W - padR - 78;
              const labelX = labelOnLeft ? hx - 6 : hx + 6;
              const labelAnchor = labelOnLeft ? 'end' : 'start';
              return (
                <g key={`dot-${r.id}`}>
                  {showMag && r.val?.magDb !== undefined && (
                    <>
                      {isPrimary && (
                        <>
                          <line
                            x1={padL}
                            y1={yMag(r.val.magDb)}
                            x2={hx}
                            y2={yMag(r.val.magDb)}
                            stroke="var(--primary)"
                            strokeOpacity="0.45"
                            strokeWidth="1"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={labelX}
                            y={Math.max(magTop + 11, yMag(r.val.magDb) - 5)}
                            textAnchor={labelAnchor}
                            fontSize="9.5"
                            fontWeight="700"
                            fill="var(--text)"
                          >
                            {r.val.magDb.toFixed(1)} dB
                          </text>
                        </>
                      )}
                      <circle
                        cx={hx}
                        cy={yMag(r.val.magDb)}
                        r="4"
                        fill={r.color}
                        stroke="var(--card-bg)"
                        strokeWidth="1.5"
                      />
                    </>
                  )}
                  {showPhase && r.val?.phaseDeg !== undefined && (
                    <>
                      {isPrimary && (
                        <>
                          <line
                            x1={padL}
                            y1={yPhase(r.val.phaseDeg)}
                            x2={hx}
                            y2={yPhase(r.val.phaseDeg)}
                            stroke="var(--primary)"
                            strokeOpacity="0.45"
                            strokeWidth="1"
                            strokeDasharray="3 3"
                          />
                          <text
                            x={labelX}
                            y={Math.max(phaseTop + 11, yPhase(r.val.phaseDeg) - 5)}
                            textAnchor={labelAnchor}
                            fontSize="9.5"
                            fontWeight="700"
                            fill="var(--text)"
                          >
                            {r.val.phaseDeg.toFixed(1)}°
                          </text>
                        </>
                      )}
                      <circle
                        cx={hx}
                        cy={yPhase(r.val.phaseDeg)}
                        r="4"
                        fill={r.color}
                        stroke="var(--card-bg)"
                        strokeWidth="1.5"
                      />
                    </>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* EIXO X EM POTÊNCIAS DE 10 (10⁻³, 10⁻², 10⁻¹, 10⁰, 10¹, 10², 10³) */}
        {decades.majors.map((m, i) => (
          <text
            key={`xl-${i}`}
            x={xOfDisplay(m.val)}
            y={totalH - padB + 15}
            textAnchor="middle"
            fontSize="10"
            fill="var(--text-muted)"
          >
            {`10${toSuperscript(m.exp)}`}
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
          {isHz ? 'Frequência (Hz)' : 'ω (rad/s)'}
        </text>
      </svg>
    </div>
  );
};
