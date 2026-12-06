'use client';

import React, { useState } from 'react';
import { MathView } from '@/components/MathView';
import { SolvedAlgebraicExercise } from './p3AlgebraicStepsData';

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
              background: 'var(--code-bg)',
              border: '1px solid var(--card-border)',
              color: 'var(--text)',
              fontSize: '0.78rem',
              fontWeight: 600,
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

      {/* Passo a Passo Algébrico Completo */}
      {showSteps && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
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
            <div
              key={idx}
              style={{
                padding: '12px 14px',
                borderRadius: '6px',
                borderLeft: '3px solid var(--primary)',
                background: 'var(--code-bg)',
                borderTop: '1px solid var(--card-border)',
                borderRight: '1px solid var(--card-border)',
                borderBottom: '1px solid var(--card-border)'
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text)' }}>{st.stepTitle}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.55 }}>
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
            </div>
          ))}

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
