'use client';

import React, { useEffect, useState } from 'react';
import { BodeSection } from './BodeSection';
import { Aula22PolarNyquistView } from './Aula22PolarNyquistView';
import { Aula23ProjetoPBodeView } from './Aula23ProjetoPBodeView';
import { Aula24AvancoBodeView } from './Aula24AvancoBodeView';
import { P3JumpTarget, PlanoEstudoP3View } from './PlanoEstudoP3View';

type AulaFreqId = 'plano' | '21' | '22' | '23' | '24';

const AULAS_FREQ: { id: AulaFreqId; badge: string; title: string; accent?: boolean }[] = [
  { id: 'plano', badge: 'Plano P3', title: 'Plano de Estudo (Prova Quinta)', accent: true },
  { id: '21', badge: 'Aula 21', title: 'Diagrama de Bode (Revisão)' },
  { id: '22', badge: 'Aula 22', title: 'Polar, Nyquist & Margens' },
  { id: '23', badge: 'Aula 23', title: 'Projeto P & Desempenho (Bode)' },
  { id: '24', badge: 'Aula 24', title: 'Avanço de Fase (Método Direto)' }
];

export const FrequencyResponseHub: React.FC = () => {
  const [activeAula, setActiveAula] = useState<AulaFreqId>('plano');
  const [jumpTick, setJumpTick] = useState<number>(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const aulaParam = params.get('aula');
    if (aulaParam === 'plano' || aulaParam === '21' || aulaParam === '22' || aulaParam === '23' || aulaParam === '24') {
      setActiveAula(aulaParam);
    }
  }, []);

  const handleSelectAula = (id: AulaFreqId) => {
    setActiveAula(id);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('view', 'controllers');
      params.set('tab', 'bode');
      params.set('aula', id);
      params.delete('sub');
      params.delete('item');
      window.history.replaceState(null, '', `/?${params.toString()}`);
    }
  };

  const handleJumpFromPlan = (target: P3JumpTarget) => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.set('view', 'controllers');
      params.set('tab', 'bode');
      params.set('aula', target.aula);
      params.set('sub', target.sub);
      if (target.item) {
        params.set('item', target.item);
      } else {
        params.delete('item');
      }
      window.history.replaceState(null, '', `/?${params.toString()}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setActiveAula(target.aula);
    setJumpTick(t => t + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Seletor: Plano de Estudo P3 + 4 Aulas de Resposta em Frequência */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
          gap: '10px',
          background: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '12px'
        }}
      >
        {AULAS_FREQ.map(aula => {
          const isActive = activeAula === aula.id;
          const isPlan = Boolean(aula.accent);
          return (
            <button
              key={aula.id}
              type="button"
              onClick={() => handleSelectAula(aula.id)}
              style={{
                textAlign: 'left',
                padding: '10px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
                background: isActive
                  ? isPlan
                    ? '#10b981'
                    : 'var(--primary)'
                  : isPlan
                    ? 'rgba(16, 185, 129, 0.08)'
                    : 'var(--code-bg)',
                color: isActive ? (isPlan ? '#052e16' : '#fff') : 'var(--text)',
                border: `1px solid ${
                  isActive
                    ? isPlan
                      ? '#10b981'
                      : 'var(--primary)'
                    : isPlan
                      ? 'rgba(16, 185, 129, 0.45)'
                      : 'var(--card-border)'
                }`,
                display: 'flex',
                flexDirection: 'column',
                gap: '2px'
              }}
            >
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: isActive ? undefined : isPlan ? '#34d399' : undefined,
                  opacity: isActive ? 0.95 : 0.8
                }}
              >
                {aula.badge}
              </span>
              <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>{aula.title}</span>
            </button>
          );
        })}
      </div>

      {activeAula === 'plano' && <PlanoEstudoP3View onJump={handleJumpFromPlan} />}
      {activeAula === '21' && <BodeSection key={`a21-${jumpTick}`} />}
      {activeAula === '22' && <Aula22PolarNyquistView key={`a22-${jumpTick}`} />}
      {activeAula === '23' && <Aula23ProjetoPBodeView key={`a23-${jumpTick}`} />}
      {activeAula === '24' && <Aula24AvancoBodeView key={`a24-${jumpTick}`} />}
    </div>
  );
};
