'use client';

import React, { useMemo, useState } from 'react';
import { MathView } from '@/components/MathView';
import { BodeChartSvg } from './BodeChartSvg';
import { analyzeBodeSystem, evaluateBodeAt } from './bodeEngine';
import { computeStabilityMargins } from './frequencyDesignEngine';
import { SolvedAlgebraicExercise } from './p3AlgebraicStepsData';

const SCILAB_W_MIN = 1e-3 * 2 * Math.PI;
const SCILAB_W_MAX = 1e3 * 2 * Math.PI;

interface SingleAlgebraicExerciseViewProps {
  badge: string;
  exercise: SolvedAlgebraicExercise;
  promptNode?: React.ReactNode;
  gabaritoNode?: React.ReactNode;
}

export const SingleAlgebraicExerciseView: React.FC<SingleAlgebraicExerciseViewProps> = ({
  badge,
  exercise,
  promptNode,
  gabaritoNode
}) => {
  const [showSteps, setShowSteps] = useState<boolean>(true);
  const [showGabarito, setShowGabarito] = useState<boolean>(true);
  const [bode1Unit, setBode1Unit] = useState<'rad/s' | 'Hz'>('rad/s');
  const [bode2Unit, setBode2Unit] = useState<'rad/s' | 'Hz'>('rad/s');

  const bodeData = useMemo(() => {
    const cfg = exercise.bodeConfig;
    if (!cfg) return null;
    const wMin = cfg.wMin ?? 0.1;
    const wMax = cfg.wMax ?? 100;
    const plant = analyzeBodeSystem(cfg.plantExpr, wMin, wMax, 280);
    const plantScilab = analyzeBodeSystem(cfg.plantExpr, SCILAB_W_MIN, SCILAB_W_MAX, 360);
    const pointAtMarker = plant.valid ? evaluateBodeAt(cfg.plantExpr, cfg.markerW) : null;
    const comp = cfg.compensatedExpr
      ? analyzeBodeSystem(cfg.compensatedExpr, wMin, wMax, 280)
      : null;
    const compScilab = cfg.compensatedExpr
      ? analyzeBodeSystem(cfg.compensatedExpr, SCILAB_W_MIN, SCILAB_W_MAX, 360)
      : null;
    const compMargins = cfg.compensatedExpr
      ? computeStabilityMargins(cfg.compensatedExpr)
      : null;
    return { cfg, wMin, wMax, plant, plantScilab, pointAtMarker, comp, compScilab, compMargins };
  }, [exercise.bodeConfig]);

  return (
    <article
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        borderRadius: '10px',
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}
    >
      {/* Cabeçalho do exercício (igual ao modelo de Eletrônica de Potência) */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
          flexWrap: 'wrap',
          paddingBottom: '12px',
          borderBottom: '1px solid var(--card-border)'
        }}
      >
        <div>
          <span
            style={{
              display: 'inline-block',
              fontSize: '0.7rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              padding: '3px 8px',
              borderRadius: '4px',
              background: 'rgba(16, 185, 129, 0.14)',
              color: '#34d399',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              marginBottom: '6px'
            }}
          >
            {badge}
          </span>
          <h3 style={{ margin: 0, fontSize: '1.14rem', color: 'var(--text)' }}>{exercise.title}</h3>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {exercise.matlabFile && (
            <a
              href={`https://matlab.mathworks.com/open/github/v1?repo=adersoncarvalho/calculadora-blocos-web&file=${encodeURIComponent(exercise.matlabFile)}`}
              target="_blank"
              rel="noopener noreferrer"
              title="Abre este script .m pronto diretamente no MATLAB Online (basta apertar Run / F5)"
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                background: 'rgba(234, 88, 12, 0.14)',
                border: '1px solid rgba(234, 88, 12, 0.45)',
                color: '#fb923c',
                fontSize: '0.78rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              Abrir no MATLAB Online ↗
            </a>
          )}
          {gabaritoNode && (
            <button
              type="button"
              onClick={() => setShowGabarito(prev => !prev)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                background: 'var(--code-bg)',
                border: '1px solid var(--card-border)',
                color: 'var(--text)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              {showGabarito ? 'Ocultar Gabarito' : 'Revelar Gabarito'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowSteps(prev => !prev)}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              background: showSteps ? 'var(--code-bg)' : 'rgba(245, 158, 11, 0.16)',
              border: `1px solid ${showSteps ? 'var(--card-border)' : 'rgba(245, 158, 11, 0.45)'}`,
              color: showSteps ? 'var(--text)' : '#fbbf24',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {showSteps ? 'Ocultar Passo a Passo' : 'Mostrar Passo a Passo'}
          </button>
        </div>
      </div>

      {/* Enunciado */}
      {promptNode && (
        <div style={{ fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--text)' }}>{promptNode}</div>
      )}

      {/* Planta / Expressão Principal */}
      <div
        style={{
          padding: '10px 14px',
          background: 'var(--code-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          overflowX: 'auto'
        }}
      >
        <MathView math={exercise.statementLatex} block />
      </div>

      {/* Gabarito / Resultado Final */}
      {gabaritoNode && showGabarito && (
        <section
          style={{
            background: 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            borderLeft: '4px solid #10b981',
            borderRadius: '8px',
            padding: '12px 14px',
            fontSize: '0.86rem',
            lineHeight: 1.6
          }}
        >
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#34d399',
              marginBottom: '6px'
            }}
          >
            Gabarito / Resultado Final
          </div>
          {gabaritoNode}
        </section>
      )}

      {/* Aviso quando Passo a Passo está oculto (Modo Treino) */}
      {!showSteps && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: '6px',
            background: 'rgba(245, 158, 11, 0.08)',
            border: '1px dashed rgba(245, 158, 11, 0.4)',
            fontSize: '0.82rem',
            color: 'var(--text-muted)'
          }}
        >
          <strong>Modo Treino ativo:</strong> o passo a passo está oculto para você tentar resolver sozinho. Clique em <strong>Mostrar Passo a Passo</strong> acima para conferir a resolução completa.
        </div>
      )}

      {/* Passo a Passo Algébrico Completo (com 1º Bode K=1 antes do Passo 2 e 2º Bode Compensado no final) */}
      {showSteps && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div
            style={{
              fontSize: '0.73rem',
              fontWeight: 800,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              color: 'var(--primary)'
            }}
          >
            Memorial Algébrico Passo a Passo (Conferido no Scilab 2027)
          </div>

          {exercise.steps.map((st, idx) => (
            <React.Fragment key={idx}>
              {/* 1º BODE (Planta com K = 1) exatamente acima do passo de leitura */}
              {bodeData && bodeData.plant.valid && idx === bodeData.cfg.insertBeforeStepIndex && (
                <BodeChartSvg
                  title={
                    <span>
                      1º Bode — Planta Pura (<MathView math="K = 1" inline />): leia aqui{' '}
                      {bodeData.pointAtMarker && (
                        <>
                          <MathView
                            math={`|G(j${bodeData.cfg.markerW.toFixed(2).replace('.', '{,}')})| = ${bodeData.pointAtMarker.magDb.toFixed(2).replace('.', '{,}')}\\text{ dB}`}
                            inline
                          />{' '}
                          e{' '}
                          <MathView
                            math={`\\angle G(j${bodeData.cfg.markerW.toFixed(2).replace('.', '{,}')}) = ${bodeData.pointAtMarker.phaseDeg.toFixed(1).replace('.', '{,}')}^\\circ`}
                            inline
                          />{' '}
                        </>
                      )}
                      para usar no próximo passo
                    </span>
                  }
                  freqUnit={bode1Unit}
                  headerExtra={
                    <div style={{ display: 'inline-flex', gap: '4px' }}>
                      {(['rad/s', 'Hz'] as const).map(u => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => setBode1Unit(u)}
                          style={{
                            padding: '2px 8px',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            borderRadius: '4px',
                            cursor: 'pointer',
                            background: bode1Unit === u ? 'var(--primary)' : 'var(--code-bg)',
                            color: bode1Unit === u ? '#fff' : 'var(--text-muted)',
                            border: '1px solid var(--card-border)'
                          }}
                        >
                          {u === 'Hz' ? 'Hz (Scilab)' : 'rad/s'}
                        </button>
                      ))}
                    </div>
                  }
                  series={[
                    {
                      id: `${exercise.id}-k1`,
                      label: bodeData.cfg.plantLabel ?? 'G(s) (K = 1)',
                      color: '#0284c7',
                      points: (bode1Unit === 'Hz' && bodeData.plantScilab.valid ? bodeData.plantScilab : bodeData.plant).points
                    }
                  ]}
                  wMin={bode1Unit === 'Hz' ? SCILAB_W_MIN : bodeData.wMin}
                  wMax={bode1Unit === 'Hz' ? SCILAB_W_MAX : bodeData.wMax}
                  phaseTargetDeg={bodeData.pointAtMarker?.phaseDeg ?? null}
                  markers={[
                    {
                      w: bodeData.cfg.markerW,
                      label:
                        bode1Unit === 'Hz'
                          ? `f = ${(bodeData.cfg.markerW / (2 * Math.PI)).toFixed(3)} Hz`
                          : bodeData.cfg.markerLabel,
                      color: '#d97706'
                    }
                  ]}
                  highlightW={bodeData.cfg.markerW}
                />
              )}

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '6px',
                  borderLeft: `3px solid ${st.status === 'skipped' ? '#f59e0b' : 'var(--primary)'}`,
                  background: st.status === 'skipped' ? 'rgba(245, 158, 11, 0.06)' : 'var(--code-bg)',
                  borderTop: '1px solid var(--card-border)',
                  borderRight: '1px solid var(--card-border)',
                  borderBottom: '1px solid var(--card-border)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text)' }}>{st.stepTitle}</div>
                  {st.status === 'skipped' && (
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        padding: '2px 7px',
                        borderRadius: '4px',
                        background: 'rgba(245, 158, 11, 0.16)',
                        color: '#f59e0b',
                        border: '1px solid rgba(245, 158, 11, 0.4)'
                      }}
                    >
                      Não utilizado neste caso
                    </span>
                  )}
                </div>
                {st.theoryNote && (
                  <div
                    style={{
                      marginTop: '6px',
                      padding: '6px 10px',
                      borderRadius: '5px',
                      background: st.status === 'skipped' ? 'rgba(245, 158, 11, 0.10)' : 'rgba(56, 189, 248, 0.08)',
                      borderLeft: `2px solid ${st.status === 'skipped' ? '#f59e0b' : '#38bdf8'}`,
                      fontSize: '0.78rem',
                      lineHeight: 1.5,
                      color: 'var(--text)'
                    }}
                  >
                    <strong style={{ color: st.status === 'skipped' ? '#f59e0b' : '#38bdf8' }}>
                      {st.status === 'skipped' ? 'Por que este passo não é usado: ' : 'Justificativa teórica: '}
                    </strong>
                    {st.theoryNote}
                  </div>
                )}
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '6px', lineHeight: 1.55 }}>
                  {st.explanation}
                </div>
                {st.latex && (
                  <div style={{ marginTop: '8px', overflowX: 'auto' }}>
                    <MathView math={st.latex} block />
                  </div>
                )}
                {st.equations && st.equations.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
                    {st.equations.map((eq, eqIdx) => (
                      <div key={eqIdx} style={{ overflowX: 'auto' }}>
                        <MathView math={eq} block />
                      </div>
                    ))}
                  </div>
                )}
                {st.stepBode && (() => {
                  const sb = st.stepBode;
                  const wMin = sb.wMin ?? 0.1;
                  const wMax = sb.wMax ?? 100;
                  const res = analyzeBodeSystem(sb.expr, wMin, wMax, 260);
                  if (!res.valid) return null;
                  const baseRes = sb.baseExpr ? analyzeBodeSystem(sb.baseExpr, wMin, wMax, 260) : null;
                  const seriesList = [
                    ...(baseRes && baseRes.valid
                      ? [
                          {
                            id: `${exercise.id}-stepbode-base-${idx}`,
                            label: sb.baseLabel ?? 'K = 1 (Antes)',
                            color: '#60a5fa',
                            dashed: true,
                            points: baseRes.points
                          }
                        ]
                      : []),
                    {
                      id: `${exercise.id}-stepbode-${idx}`,
                      label: sb.label,
                      color: '#10b981',
                      points: res.points
                    }
                  ];
                  return (
                    <div style={{ marginTop: '10px' }}>
                      <BodeChartSvg
                        title={sb.title}
                        series={seriesList}
                        wMin={wMin}
                        wMax={wMax}
                        markers={[{ w: sb.markerW, label: sb.markerLabel }]}
                      />
                    </div>
                  );
                })()}
              </div>
            </React.Fragment>
          ))}

          {/* 2º BODE — Malha Compensada (Scilab show_margins ou Antes × Depois) */}
          {bodeData && bodeData.plant.valid && bodeData.comp && bodeData.comp.valid && (
            <BodeChartSvg
              title={
                bode2Unit === 'Hz'
                  ? '2º Bode — show_margins(L) igual ao Scilab (Malha Compensada)'
                  : '2º Bode — Comparação Final (Planta K = 1 vs Malha Compensada)'
              }
              freqUnit={bode2Unit}
              headerExtra={
                <div style={{ display: 'inline-flex', gap: '4px' }}>
                  {(['Hz', 'rad/s'] as const).map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setBode2Unit(u)}
                      style={{
                        padding: '2px 8px',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        borderRadius: '4px',
                        cursor: 'pointer',
                        background: bode2Unit === u ? 'var(--primary)' : 'var(--code-bg)',
                        color: bode2Unit === u ? '#fff' : 'var(--text-muted)',
                        border: '1px solid var(--card-border)'
                      }}
                    >
                      {u === 'Hz' ? 'Scilab (Hz)' : 'Slides (rad/s)'}
                    </button>
                  ))}
                </div>
              }
              series={
                bode2Unit === 'Hz' && bodeData.compScilab?.valid
                  ? [
                      {
                        id: `${exercise.id}-after-scilab`,
                        label: bodeData.cfg.compensatedLabel ?? 'L(s) = C(s)·G(s)',
                        color: '#e2e8f0',
                        strokeWidth: 2,
                        points: bodeData.compScilab.points
                      }
                    ]
                  : [
                      {
                        id: `${exercise.id}-before`,
                        label: bodeData.cfg.plantLabel ?? 'Antes: G(s) (K = 1)',
                        color: '#64748b',
                        dashed: true,
                        points: bodeData.plant.points
                      },
                      {
                        id: `${exercise.id}-after`,
                        label: bodeData.cfg.compensatedLabel ?? 'Depois: L(s) = C(s)·G(s)',
                        color: '#10b981',
                        points: bodeData.comp.points
                      }
                    ]
              }
              wMin={bode2Unit === 'Hz' ? SCILAB_W_MIN : bodeData.wMin}
              wMax={bode2Unit === 'Hz' ? SCILAB_W_MAX : bodeData.wMax}
              magRange={bode2Unit === 'Hz' ? [-200, 50] : undefined}
              scilabMargins={
                bodeData.compMargins?.valid
                  ? {
                      wc: bodeData.compMargins.wc,
                      w180: bodeData.compMargins.w180,
                      mfDeg: bodeData.compMargins.phaseMarginDeg,
                      mgDb: bodeData.compMargins.gainMarginDb,
                      magAtW180Db:
                        bodeData.compMargins.gainMarginDb !== null &&
                        Number.isFinite(bodeData.compMargins.gainMarginDb)
                          ? -bodeData.compMargins.gainMarginDb
                          : null,
                      phaseAtWcDeg:
                        bodeData.compMargins.phaseMarginDeg !== null &&
                        Number.isFinite(bodeData.compMargins.phaseMarginDeg)
                          ? -180 + bodeData.compMargins.phaseMarginDeg
                          : null
                    }
                  : null
              }
              markers={
                bode2Unit === 'Hz'
                  ? []
                  : [
                      {
                        w: bodeData.cfg.markerW,
                        label: bodeData.cfg.markerLabel,
                        color: '#d97706'
                      }
                    ]
              }
              highlightW={bode2Unit === 'Hz' ? null : bodeData.cfg.markerW}
            />
          )}

          <div
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              background: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              fontSize: '0.78rem',
              color: '#34d399',
              fontWeight: 600
            }}
          >
            ✓ {exercise.scilabVerifiedNote}
          </div>
        </section>
      )}
    </article>
  );
};
