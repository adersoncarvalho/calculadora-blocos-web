'use client';

import React, { useEffect, useState } from 'react';
import { BodeSection } from './BodeSection';
import { Aula22PolarNyquistView } from './Aula22PolarNyquistView';
import { Aula23ProjetoPBodeView } from './Aula23ProjetoPBodeView';
import { Aula24AvancoBodeView } from './Aula24AvancoBodeView';

type AulaFreqId = '21' | '22' | '23' | '24';

const AULAS_FREQ: { id: AulaFreqId; badge: string; title: string }[] = [
  { id: '21', badge: 'Aula 21', title: 'Diagrama de Bode (Leitura)' },
  { id: '22', badge: 'Aula 22', title: 'Polar, Nyquist & Margens' },
  { id: '23', badge: 'Aula 23', title: 'Projeto P & Desempenho (Bode)' },
  { id: '24', badge: 'Aula 24', title: 'Avanço de Fase (Método Direto)' }
];

export const FrequencyResponseHub: React.FC = () => {
  const [activeAula, setActiveAula] = useState<AulaFreqId>('21');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const aulaParam = params.get('aula');
    if (aulaParam === '21' || aulaParam === '22' || aulaParam === '23' || aulaParam === '24') {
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Seletor das 4 Aulas de Resposta em Frequência */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '10px',
          background: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          borderRadius: '8px',
          padding: '12px'
        }}
      >
        {AULAS_FREQ.map(aula => {
          const isActive = activeAula === aula.id;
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
                background: isActive ? 'var(--primary)' : 'var(--code-bg)',
                color: isActive ? '#fff' : 'var(--text)',
                border: `1px solid ${isActive ? 'var(--primary)' : 'var(--card-border)'}`,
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
                  opacity: isActive ? 0.9 : 0.7
                }}
              >
                {aula.badge}
              </span>
              <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>{aula.title}</span>
            </button>
          );
        })}
      </div>

      {activeAula === '21' && <BodeSection />}
      {activeAula === '22' && <Aula22PolarNyquistView />}
      {activeAula === '23' && <Aula23ProjetoPBodeView />}
      {activeAula === '24' && <Aula24AvancoBodeView />}
    </div>
  );
};
