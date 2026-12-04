'use client';

import React, { useState } from 'react';
import { MathView } from '@/components/MathView';
import { SolvedAlgebraicExercise } from './p3AlgebraicStepsData';

interface AlgebraicStepsAccordionProps {
  sectionTitle: string;
  exercises: SolvedAlgebraicExercise[];
  defaultOpenAll?: boolean;
}

export const AlgebraicStepsAccordion: React.FC<AlgebraicStepsAccordionProps> = ({
  sectionTitle,
  exercises,
  defaultOpenAll = true
}) => {
  const [openIds, setOpenIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    exercises.forEach((ex, idx) => {
      init[ex.id] = defaultOpenAll || idx === 0;
    });
    return init;
  });

  const toggle = (id: string) => {
    setOpenIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const setAll = (open: boolean) => {
    const next: Record<string, boolean> = {};
    exercises.forEach(ex => {
      next[ex.id] = open;
    });
    setOpenIds(next);
  };

  return (
    <section
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
        borderRadius: '8px',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
            Memorial Algébrico Passo a Passo (Conferido no Scilab 2027)
          </div>
          <h3 style={{ margin: '2px 0 0 0', fontSize: '1.05rem', color: 'var(--text)' }}>{sectionTitle}</h3>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            type="button"
            onClick={() => setAll(true)}
            style={{
              padding: '4px 10px',
              fontSize: '0.76rem',
              fontWeight: 600,
              borderRadius: '4px',
              cursor: 'pointer',
              background: 'var(--code-bg)',
              color: 'var(--primary)',
              border: '1px solid var(--card-border)'
            }}
          >
            Expandir todos
          </button>
          <button
            type="button"
            onClick={() => setAll(false)}
            style={{
              padding: '4px 10px',
              fontSize: '0.76rem',
              fontWeight: 600,
              borderRadius: '4px',
              cursor: 'pointer',
              background: 'var(--code-bg)',
              color: 'var(--text-muted)',
              border: '1px solid var(--card-border)'
            }}
          >
            Recolher todos
          </button>
        </div>
      </div>

      {exercises.map(ex => {
        const isOpen = Boolean(openIds[ex.id]);
        return (
          <div
            key={ex.id}
            style={{
              border: '1px solid var(--card-border)',
              borderRadius: '6px',
              background: 'var(--code-bg)',
              overflow: 'hidden'
            }}
          >
            <button
              type="button"
              onClick={() => toggle(ex.id)}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '10px 14px',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                color: 'var(--text)'
              }}
            >
              <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>{ex.title}</span>
              <span style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                {isOpen ? 'Recolher ▲' : 'Ver passo a passo ▼'}
              </span>
            </button>

            {isOpen && (
              <div
                style={{
                  padding: '12px 14px',
                  borderTop: '1px solid var(--card-border)',
                  background: 'var(--card-bg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}
              >
                <div style={{ padding: '8px 10px', background: 'var(--code-bg)', borderRadius: '5px', overflowX: 'auto' }}>
                  <MathView math={ex.statementLatex} block />
                </div>

                {ex.steps.map((st, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '5px',
                      borderLeft: '3px solid var(--primary)',
                      background: 'var(--code-bg)'
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text)' }}>{st.stepTitle}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '3px', lineHeight: 1.5 }}>
                      {st.explanation}
                    </div>
                    {st.latex && (
                      <div style={{ marginTop: '6px', overflowX: 'auto' }}>
                        <MathView math={st.latex} block />
                      </div>
                    )}
                    {st.equations && st.equations.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
                        {st.equations.map((eq, eqIdx) => (
                          <div key={eqIdx} style={{ overflowX: 'auto' }}>
                            <MathView math={eq} block />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                <div style={{ fontSize: '0.77rem', color: '#10b981', fontWeight: 600 }}>
                  {ex.scilabVerifiedNote}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
};
