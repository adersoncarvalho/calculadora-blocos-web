'use client';

import React, { useMemo, useState } from 'react';
import { PolarPoint } from './frequencyDesignEngine';

export interface PolarMarkerPoint {
  w: number;
  re: number;
  im: number;
  label: string;
  color?: string;
  drawVector?: boolean;
}

interface PolarNyquistSvgProps {
  title?: React.ReactNode;
  ariaLabel?: string;
  points: PolarPoint[];
  showMirror?: boolean; // espelho w < 0 para Nyquist
  showUnitCircle?: boolean;
  showCriticalPoint?: boolean;
  markedPoints?: PolarMarkerPoint[];
  bounds?: number; // limite simétrico [-bounds, +bounds] se não fornecido, auto-calculado
  height?: number;
}

export const PolarNyquistSvg: React.FC<PolarNyquistSvgProps> = ({
  title,
  ariaLabel,
  points,
  showMirror = false,
  showUnitCircle = true,
  showCriticalPoint = true,
  markedPoints = [],
  bounds,
  height = 310
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 440;
  const H = height;
  const pad = 34;

  // Calcular limites finitos ignorando pontos muito distantes (ex.: integradores em w -> 0)
  const { minX, maxX, minY, maxY } = useMemo(() => {
    if (bounds && bounds > 0) {
      return { minX: -bounds, maxX: bounds, minY: -bounds, maxY: bounds };
    }
    const clipped = points.filter(p => Math.abs(p.re) < 15 && Math.abs(p.im) < 15);
    const refPts = clipped.length > 5 ? clipped : points.slice(-50);
    let x0 = showCriticalPoint ? -1.4 : -0.5;
    let x1 = 0.8;
    let y0 = -1.2;
    let y1 = showMirror ? 1.2 : 0.6;

    for (const p of refPts) {
      if (!Number.isFinite(p.re) || !Number.isFinite(p.im)) continue;
      if (p.re < x0) x0 = p.re;
      if (p.re > x1) x1 = p.re;
      if (p.im < y0) y0 = p.im;
      if (p.im > y1) y1 = p.im;
      if (showMirror) {
        if (-p.im < y0) y0 = -p.im;
        if (-p.im > y1) y1 = -p.im;
      }
    }
    if (showUnitCircle) {
      x0 = Math.min(x0, -1.2);
      x1 = Math.max(x1, 1.2);
      y0 = Math.min(y0, -1.2);
      y1 = Math.max(y1, 1.2);
    }
    // Tornar escala isométrica (1:1 em Re e Im)
    const spanX = Math.max(1e-3, x1 - x0);
    const spanY = Math.max(1e-3, y1 - y0);
    const plotW = W - 2 * pad;
    const plotH = H - 2 * pad;
    const scale = Math.min(plotW / spanX, plotH / spanY);
    const neededX = plotW / scale;
    const neededY = plotH / scale;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const margin = 1.12;
    return {
      minX: cx - (neededX * margin) / 2,
      maxX: cx + (neededX * margin) / 2,
      minY: cy - (neededY * margin) / 2,
      maxY: cy + (neededY * margin) / 2
    };
  }, [points, bounds, showCriticalPoint, showMirror, showUnitCircle, H]);

  const xOf = (re: number) => pad + ((re - minX) / (maxX - minX)) * (W - 2 * pad);
  const yOf = (im: number) => H - pad - ((im - minY) / (maxY - minY)) * (H - 2 * pad);

  const unitRadiusPx = Math.abs(xOf(1) - xOf(0));

  const buildCurvePath = (mirror: boolean) => {
    let d = '';
    let penDown = false;
    for (const p of points) {
      const re = p.re;
      const im = mirror ? -p.im : p.im;
      if (
        !Number.isFinite(re) ||
        !Number.isFinite(im) ||
        re < minX - (maxX - minX) * 0.5 ||
        re > maxX + (maxX - minX) * 0.5 ||
        im < minY - (maxY - minY) * 0.5 ||
        im > maxY + (maxY - minY) * 0.5
      ) {
        penDown = false;
        continue;
      }
      const x = xOf(re);
      const y = yOf(im);
      d += `${penDown ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)} `;
      penDown = true;
    }
    return d.trim();
  };

  const posPath = useMemo(() => buildCurvePath(false), [points, minX, maxX, minY, maxY]);
  const negPath = useMemo(() => (showMirror ? buildCurvePath(true) : ''), [points, showMirror, minX, maxX, minY, maxY]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * W;
    const sy = ((e.clientY - rect.top) / rect.height) * H;
    let best = -1;
    let bestDist = 28 * 28;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (!Number.isFinite(p.re) || !Number.isFinite(p.im)) continue;
      const dx = xOf(p.re) - sx;
      const dy = yOf(p.im) - sy;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        best = i;
      }
    }
    setHoverIdx(best >= 0 ? best : null);
  };

  const activePt = hoverIdx !== null ? points[hoverIdx] : null;
  const clipId = useMemo(() => `polar-clip-${Math.random().toString(36).slice(2, 8)}`, []);

  return (
    <div
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        borderRadius: '8px',
        padding: '12px 14px'
      }}
    >
      {title && (
        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)', marginBottom: '6px' }}>
          {title}
        </div>
      )}

      <div
        style={{
          minHeight: '26px',
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
          padding: '4px 10px',
          marginBottom: '6px',
          borderRadius: '5px',
          background: 'var(--code-bg)',
          border: '1px solid var(--card-border)',
          fontSize: '0.76rem',
          color: 'var(--text)'
        }}
      >
        {activePt ? (
          <>
            <strong>ω = {activePt.w >= 10 ? activePt.w.toFixed(1) : activePt.w.toFixed(2)} rad/s</strong>
            <span>
              Re = {activePt.re.toFixed(3)}, Im = {activePt.im.toFixed(3)}
            </span>
            <span>
              |L| = {activePt.mag.toFixed(3)}, ∠L = {activePt.phaseDeg.toFixed(1)}°
            </span>
          </>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>
            Passe o mouse sobre a curva para ler ω, Re, Im, |L(jω)| e ∠L(jω).
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        style={{ width: '100%', height: 'auto', display: 'block', cursor: 'crosshair' }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label={ariaLabel || (typeof title === 'string' ? title : 'Gráfico Polar / Nyquist')}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={pad} y={pad} width={W - 2 * pad} height={H - 2 * pad} />
          </clipPath>
        </defs>

        <rect
          x={pad}
          y={pad}
          width={W - 2 * pad}
          height={H - 2 * pad}
          fill="transparent"
          stroke="var(--card-border)"
          strokeWidth="1"
        />

        <g clipPath={`url(#${clipId})`}>
          {/* Eixos Re e Im */}
          <line x1={pad} y1={yOf(0)} x2={W - pad} y2={yOf(0)} stroke="var(--text-muted)" strokeOpacity="0.6" strokeWidth="1" />
          <line x1={xOf(0)} y1={pad} x2={xOf(0)} y2={H - pad} stroke="var(--text-muted)" strokeOpacity="0.6" strokeWidth="1" />

          {/* Círculo unitário |L| = 1 */}
          {showUnitCircle && (
            <circle
              cx={xOf(0)}
              cy={yOf(0)}
              r={unitRadiusPx}
              fill="none"
              stroke="var(--text-muted)"
              strokeOpacity="0.45"
              strokeDasharray="4 3"
              strokeWidth="1"
            />
          )}

          {/* Espelho de Nyquist (ω < 0) */}
          {showMirror && negPath && (
            <path d={negPath} fill="none" stroke="#94a3b8" strokeWidth="1.7" strokeDasharray="5 4" />
          )}

          {/* Curva Polar (ω > 0) */}
          {posPath && <path d={posPath} fill="none" stroke="#0d9488" strokeWidth="2.4" />}

          {/* Ponto crítico (-1, 0) */}
          {showCriticalPoint && (
            <g>
              <line x1={xOf(-1) - 5} y1={yOf(0) - 5} x2={xOf(-1) + 5} y2={yOf(0) + 5} stroke="#ef4444" strokeWidth="2" />
              <line x1={xOf(-1) - 5} y1={yOf(0) + 5} x2={xOf(-1) + 5} y2={yOf(0) - 5} stroke="#ef4444" strokeWidth="2" />
              <text x={xOf(-1) - 6} y={yOf(0) - 8} textAnchor="end" fontSize="10" fontWeight="700" fill="#ef4444">
                −1
              </text>
            </g>
          )}

          {/* Pontos marcados e vetores opcionais */}
          {markedPoints.map((m, i) => (
            <g key={`mp-${i}`}>
              {m.drawVector && (
                <line
                  x1={xOf(0)}
                  y1={yOf(0)}
                  x2={xOf(m.re)}
                  y2={yOf(m.im)}
                  stroke={m.color || '#d97706'}
                  strokeWidth="1.4"
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx={xOf(m.re)}
                cy={yOf(m.im)}
                r="4"
                fill={m.color || '#d97706'}
                stroke="var(--card-bg)"
                strokeWidth="1.3"
              />
              <text
                x={xOf(m.re) + 6}
                y={yOf(m.im) - 4}
                fontSize="9.5"
                fontWeight="700"
                fill={m.color || 'var(--text)'}
              >
                {m.label}
              </text>
            </g>
          ))}

          {/* Vetor do ponto em hover */}
          {activePt && (
            <g>
              <line
                x1={xOf(0)}
                y1={yOf(0)}
                x2={xOf(activePt.re)}
                y2={yOf(activePt.im)}
                stroke="var(--primary)"
                strokeWidth="1.6"
              />
              <circle cx={xOf(activePt.re)} cy={yOf(activePt.im)} r="4.5" fill="var(--primary)" stroke="var(--card-bg)" strokeWidth="1.5" />
            </g>
          )}
        </g>

        {/* Rótulos dos eixos */}
        <text x={W - pad - 4} y={Math.max(pad + 12, Math.min(H - pad - 4, yOf(0) - 6))} textAnchor="end" fontSize="10" fontWeight="700" fill="var(--text-muted)">
          Re
        </text>
        <text x={Math.max(pad + 8, Math.min(W - pad - 18, xOf(0) + 6))} y={pad + 12} fontSize="10" fontWeight="700" fill="var(--text-muted)">
          Im
        </text>
      </svg>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '6px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span style={{ width: '16px', borderTop: '2.5px solid #0d9488' }} /> ω &gt; 0 (Polar)
        </span>
        {showMirror && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '16px', borderTop: '2px dashed #94a3b8' }} /> ω &lt; 0 (Espelho Nyquist)
          </span>
        )}
        {showUnitCircle && <span>Círculo tracejado: |L| = 1</span>}
        {showCriticalPoint && <span style={{ color: '#ef4444', fontWeight: 600 }}>× Ponto crítico (−1, j0)</span>}
      </div>
    </div>
  );
};
