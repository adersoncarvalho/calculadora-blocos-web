'use client';

import React, { useEffect, useState } from 'react';
import { MathView } from '@/components/MathView';

export interface P3JumpTarget {
  aula: '21' | '22' | '23' | '24';
  sub: 'teoria' | 'polar' | 'pratica';
  item?: string;
}

interface PlanoEstudoP3ViewProps {
  onJump: (target: P3JumpTarget) => void;
}

interface StudyTask {
  id: string;
  block: 'Nyquist (Aula 22)' | 'Projeto P (Aula 23)' | 'Avanço de Fase (Aula 24)' | 'Revisão Base (Aula 21)';
  priority: 'Essencial' | 'Alta' | 'Revisão rápida';
  title: string;
  tip: string;
  target: P3JumpTarget;
}

const P3_STUDY_TASKS: StudyTask[] = [
  {
    id: 't-a21-rev',
    block: 'Revisão Base (Aula 21)',
    priority: 'Revisão rápida',
    title: 'Revisar leitura rápida de Bode (Tipo, Kp/Kv, dB ↔ linear e fase)',
    tip: '15 min: conferir inclinação inicial (0 / −20 / −40 dB/déc) e saída senoidal y_ss(t).',
    target: { aula: '21', sub: 'teoria' }
  },
  {
    id: 't-a22-nyq-teoria',
    block: 'Nyquist (Aula 22)',
    priority: 'Essencial',
    title: 'Dominar Z = N + P (MA estável P = 0 vs MA instável P = 1)',
    tip: 'Guardar convenção de voltas em torno do ponto −1: N > 0 horário, N < 0 anti-horário.',
    target: { aula: '22', sub: 'pratica', item: 'nyquist' }
  },
  {
    id: 't-a22-ex1',
    block: 'Nyquist (Aula 22)',
    priority: 'Essencial',
    title: 'Resolver Exemplo 1 (Slide 11): K crítico por Nyquist (ω₁₈₀ e −K/126)',
    tip: 'Separar parte real e imaginária de D(jω), zerar Im para achar ω₁₈₀ e impor Re > −1.',
    target: { aula: '22', sub: 'pratica', item: 'a22-ex1' }
  },
  {
    id: 't-a22-ex2',
    block: 'Nyquist (Aula 22)',
    priority: 'Essencial',
    title: 'Resolver Tarefa (Slide 17): Achar K exato para MF = 45° e MG/MF',
    tip: 'Saber calcular MG em dB, MF em graus e verificar por que olhar só MG engana (caso K = 120).',
    target: { aula: '22', sub: 'pratica', item: 'a22-ex2' }
  },
  {
    id: 't-a23-metodo',
    block: 'Projeto P (Aula 23)',
    priority: 'Essencial',
    title: 'Revisar os Passos 0 a 6 do Projeto P + Alerta de Planta Tipo 0',
    tip: 'Atenção: se a planta for Tipo 0 e e_P > 2%, a fórmula da MF falha → corrigir com PI (zi = |s_lenta|/1,1).',
    target: { aula: '23', sub: 'teoria' }
  },
  {
    id: 't-a23-ex1',
    block: 'Projeto P (Aula 23)',
    priority: 'Essencial',
    title: 'Aula 23 · Exercício 1: P para Mp ≤ 15% + teste de φdef (ts ≤ 4 s vs 8 s)',
    tip: 'Treinar a decisão do Passo 4: φdef > 0 → Avanço; φdef ≤ 0 → P basta.',
    target: { aula: '23', sub: 'pratica', item: 'a23-ex1' }
  },
  {
    id: 't-a23-ex2',
    block: 'Projeto P (Aula 23)',
    priority: 'Alta',
    title: 'Aula 23 · Exercício 2: P para Mp ≤ 10%, φdef e conflito de erro à rampa',
    tip: 'Entender por que forçar K = 80 pelo erro derruba a MF para 16,8° (Mp = 62%).',
    target: { aula: '23', sub: 'pratica', item: 'a23-ex2' }
  },
  {
    id: 't-a23-ex3',
    block: 'Projeto P (Aula 23)',
    priority: 'Essencial',
    title: 'Aula 23 · Exercício 3: Planta Tipo 0 (falha do P → PI + Amp-Op)',
    tip: 'Clássica de prova: mostrar e_P = 20,8%, projetar PI com zi = 0,909 e achar R1 e R2.',
    target: { aula: '23', sub: 'pratica', item: 'a23-ex3' }
  },
  {
    id: 't-a24-metodo',
    block: 'Avanço de Fase (Aula 24)',
    priority: 'Essencial',
    title: 'Revisar os Passos 0 a 6 do Avanço Direto (Kmáx, Kc, Mm, α e T)',
    tip: 'Memorizar a regra prática K ≤ 0,9·Kmáx e a condição de viabilidade Mm·cos(φm) > 1.',
    target: { aula: '24', sub: 'teoria' }
  },
  {
    id: 't-a24-ex1',
    block: 'Avanço de Fase (Aula 24)',
    priority: 'Essencial',
    title: 'Aula 24 · Exercício 1: Avanço completo (e ≤ 0,6) + teste de inviabilidade (e ≤ 0,5)',
    tip: 'Treinar as duas fórmulas diretas de α e T e o cálculo de C1, C2 e R4.',
    target: { aula: '24', sub: 'pratica', item: 'a24-ex1' }
  },
  {
    id: 't-a24-ex2',
    block: 'Avanço de Fase (Aula 24)',
    priority: 'Alta',
    title: 'Aula 24 · Exercício 2: Centrado vs e ≤ 0,6 vs 0,99·Kmáx (e ≤ 0,5) vs inviável',
    tip: 'Observar como encostar em Kmáx faz K/α disparar de 54,8 para 382.',
    target: { aula: '24', sub: 'pratica', item: 'a24-ex2' }
  },
  {
    id: 't-a24-ex3',
    block: 'Avanço de Fase (Aula 24)',
    priority: 'Essencial',
    title: 'Aula 24 · Exercício 3: Decidir antes de calcular (Tipo 0, φdef < 0 → Atraso)',
    tip: 'Pegadinha clássica: se φdef < 0, NÃO aplique fórmulas de avanço — é Atraso de Fase!',
    target: { aula: '24', sub: 'pratica', item: 'a24-ex3' }
  }
];

const STORAGE_KEY = 'controlelab_p3_study_plan_v1';

export const PlanoEstudoP3View: React.FC<PlanoEstudoP3ViewProps> = ({ onJump }) => {
  const [doneIds, setDoneIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setDoneIds(parsed);
      }
    } catch {
      // ignora indisponibilidade de localStorage
    }
  }, []);

  const toggleDone = (id: string) => {
    setDoneIds(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignora erro de armazenamento
      }
      return next;
    });
  };

  const resetProgress = () => {
    setDoneIds([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignora
    }
  };

  const progressPct = Math.round((doneIds.length / P3_STUDY_TASKS.length) * 100);

  const cardStyle: React.CSSProperties = {
    background: 'var(--card-bg)',
    border: '1px solid var(--card-border)',
    borderRadius: '10px',
    padding: '18px 20px'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Cabeçalho do Plano de Estudo P3 */}
      <section style={{ ...cardStyle, borderTop: '3px solid #10b981' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#34d399', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Plano de Estudo P3 • Foco Total na Prova de Quinta-feira
            </span>
            <h2 style={{ margin: '3px 0 4px 0', fontSize: '1.22rem', color: 'var(--text)' }}>
              Roteiro Guiado: Nyquist (Aula 22), Projeto P (Aula 23) e Avanço de Fase (Aula 24)
            </h2>
            <p style={{ margin: 0, fontSize: '0.83rem', color: 'var(--text-muted)' }}>
              A Aula 21 entra como revisão rápida de leitura de Bode; o peso principal da prova está nas Aulas 22, 23 e 24. Marque cada etapa concluída e use os atalhos para ir direto ao exercício.
            </p>
          </div>
          <div style={{ textAlign: 'right', minWidth: '170px' }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text)' }}>
              Progresso: <span style={{ color: '#34d399' }}>{doneIds.length}/{P3_STUDY_TASKS.length}</span> ({progressPct}%)
            </div>
            <div style={{ height: '8px', background: 'var(--code-bg)', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--card-border)', marginTop: '6px' }}>
              <div style={{ width: `${progressPct}%`, height: '100%', background: '#10b981', transition: 'width 0.25s ease' }} />
            </div>
            {doneIds.length > 0 && (
              <button
                type="button"
                onClick={resetProgress}
                style={{ marginTop: '6px', background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.72rem', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Zerar checklist
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Checklist Interativo de Estudo com Atalhos Diretos */}
      <section style={cardStyle}>
        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', marginBottom: '12px' }}>
          Checklist de Estudo (Clique em &quot;Abrir →&quot; para ir direto ao exercício ou teoria)
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {P3_STUDY_TASKS.map((task, idx) => {
            const done = doneIds.includes(task.id);
            const priorityColor =
              task.priority === 'Essencial' ? '#10b981' : task.priority === 'Alta' ? '#38bdf8' : '#94a3b8';
            return (
              <div
                key={task.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  background: done ? 'rgba(16, 185, 129, 0.08)' : 'var(--code-bg)',
                  border: done ? '1px solid rgba(16, 185, 129, 0.35)' : '1px solid var(--card-border)'
                }}
              >
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer', flex: '1 1 380px' }}>
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleDone(task.id)}
                    style={{ marginTop: '3px', width: '16px', height: '16px', accentColor: '#10b981', cursor: 'pointer' }}
                  />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.68rem', fontWeight: 800, color: priorityColor, textTransform: 'uppercase', padding: '1px 6px', borderRadius: '4px', background: `${priorityColor}1c`, border: `1px solid ${priorityColor}44` }}>
                        {String(idx + 1).padStart(2, '0')} · {task.block}
                      </span>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                        [{task.priority}]
                      </span>
                    </div>
                    <div style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--text)', textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.72 : 1, marginTop: '3px' }}>
                      {task.title}
                    </div>
                    <div style={{ fontSize: '0.77rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {task.tip}
                    </div>
                  </div>
                </label>

                <button
                  type="button"
                  onClick={() => onJump(task.target)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '6px',
                    background: 'var(--card-bg)',
                    border: '1px solid var(--card-border)',
                    color: 'var(--primary)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  Abrir →
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Folha de Fórmulas Essenciais + Pegadinhas de Prova */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
        <section style={cardStyle}>
          <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#38bdf8', textTransform: 'uppercase', marginBottom: '10px' }}>
            Formulário de Bolso da P3 (Aulas 22, 23 e 24)
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', overflowX: 'auto' }}>
            <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>Nyquist e Margens (Aula 22)</div>
              <MathView math="Z = N + P, \qquad MG_{\text{dB}} = -20\log_{10}|L(j\omega_{180})| \ge 6\text{ dB}, \qquad MF = 180^\circ + \angle L(j\omega_c) \in [30^\circ, 60^\circ]" block />
            </div>
            <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>Desempenho e Deficiência de Fase (Aulas 23 e 24)</div>
              <MathView math="\zeta = \dfrac{-\ln M_p}{\sqrt{\pi^2 + \ln^2 M_p}}, \quad MF_{\text{des}} = \arctan\!\left(\dfrac{2\zeta}{\sqrt{\sqrt{1+4\zeta^4}-2\zeta^2}}\right), \quad \omega_n = \dfrac{4}{\zeta\,t_s}" block />
              <MathView math="\omega_{c,\text{des}} = \omega_n\sqrt{\sqrt{1+4\zeta^4}-2\zeta^2}, \qquad \varphi_{\text{def}} = MF_{\text{des}} - \bigl[180^\circ + \angle G(j\omega_{c,\text{des}})\bigr]" block />
            </div>
            <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '4px' }}>Avanço de Fase Direto (Aula 24)</div>
              <MathView math="K_{\max} = \dfrac{\cos\varphi_{\text{def}}}{|G|}, \quad \alpha_c = \dfrac{1-\operatorname{sen}\varphi_{\text{def}}}{1+\operatorname{sen}\varphi_{\text{def}}}, \quad K_c = \dfrac{\sqrt{\alpha_c}}{|G|}, \quad K = \max(K_c, K_{\text{erro}}) \le 0{,}9\,K_{\max}" block />
              <MathView math="M_m = \dfrac{1}{K|G|}, \quad \alpha = \dfrac{M_m\cos\varphi_m - 1}{M_m^2 - M_m\cos\varphi_m}, \quad T = \dfrac{M_m - \cos\varphi_m}{\omega_{c,\text{des}}\operatorname{sen}\varphi_m}, \quad C(s) = \dfrac{K}{\alpha}\dfrac{s+1/T}{s+1/(\alpha T)}" block />
            </div>
          </div>
        </section>

        <section style={cardStyle}>
          <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#f59e0b', textTransform: 'uppercase', marginBottom: '10px' }}>
            5 Armadilhas Clássicas do Professor na P3 (Não Caia!)
          </div>
          <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.84rem', lineHeight: 1.7, color: 'var(--text)', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <li>
              <strong>1. Planta Tipo 0 com erro alto (<MathView math="e_P > 2\%" inline />):</strong> a fórmula da MF superestima o amortecimento e o <MathView math="M_p" inline /> real dispara. Resolva antes com <strong>PI</strong> (<MathView math="z_i = |s_{\text{lenta}}|/1{,}1" inline />).
            </li>
            <li>
              <strong>2. <MathView math="\varphi_{\text{def}} \le 0^\circ" inline /> na Aula 24:</strong> sobra fase! <strong>Não</strong> é Avanço de Fase — se o módulo estiver alto pelo ganho do erro, é <strong>Atraso de Fase</strong> (ex.: Exercício 3 da Aula 24).
            </li>
            <li>
              <strong>3. Regra dos <MathView math="0{,}9\,K_{\max}" inline />:</strong> acima de <MathView math="0{,}9\,K_{\max}" inline />, <MathView math="\alpha \to 0" inline /> e <MathView math="K/\alpha" inline /> explode (ruído e saturação). Acima de <MathView math="K_{\max}" inline /> é matematicamente inviável → usar <strong>Avanço-Atraso</strong>.
            </li>
            <li>
              <strong>4. Olhar só MG ou só MF:</strong> um sistema pode ter <MathView math="MG = 6\text{ dB}" inline /> e <MathView math="MF = 15^\circ" inline /> (<MathView math="M_p > 60\%" inline />!). Verifique sempre <strong>as duas margens</strong>.
            </li>
            <li>
              <strong>5. Scilab em Hz vs rad/s:</strong> no Scilab, <code>g_margin</code> e <code>p_margin</code> devolvem frequência em <strong>Hz</strong> (<MathView math="\omega = 2\pi f" inline />); no MATLAB (<code>margin</code>), já sai em <strong>rad/s</strong>.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
};
