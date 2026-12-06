'use client';

import React, { useMemo, useState } from 'react';
import { MathView } from '@/components/MathView';
import { InteractiveTimeChart } from '@/components/InteractiveTimeChart';
import { parseRatExpr } from '@/core/algebra/parser';
import { ratToLatex } from '@/core/algebra/rational';
import { buildClosedLoopTf, simulateInputResponseRK4 } from '@/features/controllers/controllersData';
import { BodeChartSvg } from './BodeChartSvg';
import { AULA23_ALGEBRAIC_EXERCISES } from './p3AlgebraicStepsData';
import { P3SidebarItem, P3SidebarWorkspace } from './P3SidebarWorkspace';
import { SingleAlgebraicExerciseView } from './SingleAlgebraicExerciseView';
import { useUrlSyncedParam } from './bodeUrlState';
import { analyzeBodeSystem } from './bodeEngine';
import { designPByBode } from './frequencyDesignEngine';

type SubTab23 = 'teoria' | 'pratica';
type SidebarItem23 = 'projetista' | 'a23-ex1' | 'a23-ex2' | 'a23-ex3';

const SIDEBAR_ITEMS_23: P3SidebarItem[] = [
  { id: 'projetista', badge: 'PRJ', title: 'Projetista Interativo de P', subtitle: 'Bode • Passos 0 a 6 + φdef', group: 'ferramenta' },
  { id: 'a23-ex1', badge: '01', title: 'Exercício 1 (Slide 27/29)', subtitle: 'G = 1/[s(s+2)(s+5)] • Mp≤15%', group: 'exercicio' },
  { id: 'a23-ex2', badge: '02', title: 'Exercício 2 (Slide 27/30)', subtitle: 'G = 1/[s(s+2)(s+8)] • Mp≤10%', group: 'exercicio' },
  { id: 'a23-ex3', badge: '03', title: 'Exercício 3 (Slide 28/31)', subtitle: 'Planta Tipo 0 • PI + Amp-Op', group: 'exercicio' }
];

const PRESETS_A23 = [
  {
    label: 'Exemplo 1 (Só Mp ≤ 10%)',
    expr: '1/(s*(s+4)*(s+10))',
    latex: '\\dfrac{1}{s(s+4)(s+10)}',
    mp: 10,
    ts: ''
  },
  {
    label: 'Exemplo 2a (Mp ≤ 10%, ts ≤ 4 s)',
    expr: '1/(s*(s+4)*(s+10))',
    latex: '\\dfrac{1}{s(s+4)(s+10)}',
    mp: 10,
    ts: '4'
  },
  {
    label: 'Exemplo 2b (Mp ≤ 10%, ts ≤ 2 s)',
    expr: '1/(s*(s+4)*(s+10))',
    latex: '\\dfrac{1}{s(s+4)(s+10)}',
    mp: 10,
    ts: '2'
  },
  {
    label: 'Exercício 1 (Mp ≤ 15%)',
    expr: '1/(s*(s+2)*(s+5))',
    latex: '\\dfrac{1}{s(s+2)(s+5)}',
    mp: 15,
    ts: ''
  },
  {
    label: 'Exercício 2 (Mp ≤ 10%, ts ≤ 6 s)',
    expr: '1/(s*(s+2)*(s+8))',
    latex: '\\dfrac{1}{s(s+2)(s+8)}',
    mp: 10,
    ts: '6'
  },
  {
    label: 'Exercício 3 — Tipo 0 (Mp ≤ 10%)',
    expr: '10/((s+1)*(s+4)*(s+10))',
    latex: '\\dfrac{10}{(s+1)(s+4)(s+10)}',
    mp: 10,
    ts: ''
  }
];

const TIPO0_TABLE = [
  { a: '1', ep: '23,9%', mp: '31,7%' },
  { a: '0,5', ep: '18,9%', mp: '27,6%' },
  { a: '0,2', ep: '11,5%', mp: '22,2%' },
  { a: '0,05', ep: '4,0%', mp: '17,1%' },
  { a: '0,01', ep: '0,9%', mp: '15,2%' }
];

export const Aula23ProjetoPBodeView: React.FC = () => {
  const [subTab, setSubTab] = useUrlSyncedParam<SubTab23>('sub', 'teoria', ['teoria', 'pratica']);
  const [activeSideId, setActiveSideId] = useUrlSyncedParam<SidebarItem23>('item', 'projetista', [
    'projetista',
    'a23-ex1',
    'a23-ex2',
    'a23-ex3'
  ]);
  const [plantExpr, setPlantExpr] = useState<string>('1/(s*(s+4)*(s+10))');
  const [mpPercent, setMpPercent] = useState<number>(10);
  const [tsStr, setTsStr] = useState<string>('');
  const [showExAnswers, setShowExAnswers] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [bode1Unit, setBode1Unit] = useState<'rad/s' | 'Hz'>('rad/s');
  const [bode2Unit, setBode2Unit] = useState<'rad/s' | 'Hz'>('rad/s');
  const [showSteps, setShowSteps] = useState<boolean>(true);

  const copyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Comparação Tipo 1 vs Tipo 0 (Slide 9)
  const tipo0Sim = useMemo(() => {
    try {
      const g1 = parseRatExpr('1/(s*(s+2)*(s+5))');
      const g0 = parseRatExpr('1/((s+1)*(s+2)*(s+5))');
      const t1 = buildClosedLoopTf(g1, parseRatExpr('10.97'));
      const t0 = buildClosedLoopTf(g0, parseRatExpr('31.8'));
      const s1 = simulateInputResponseRK4(t1, () => 1, 10, 220);
      const s0 = simulateInputResponseRK4(t0, () => 1, 10, 220);
      if (!s1 || !s0) return null;
      return { t: s1.t, y1: s1.y, y0: s0.y };
    } catch {
      return null;
    }
  }, []);

  // Projetista P pelo Bode
  const tsNum = tsStr.trim() ? parseFloat(tsStr.replace(',', '.')) : null;
  const design = useMemo(
    () =>
      designPByBode({
        plantExpr,
        mpPercent,
        tsMax: tsNum && Number.isFinite(tsNum) && tsNum > 0 ? tsNum : null
      }),
    [plantExpr, mpPercent, tsNum]
  );

  const plantLatex = useMemo(() => {
    const preset = PRESETS_A23.find(p => p.expr === plantExpr.trim());
    if (preset) return preset.latex;
    try {
      return ratToLatex(parseRatExpr(plantExpr)).replace(/\\frac\{/g, '\\dfrac{');
    } catch {
      return plantExpr;
    }
  }, [plantExpr]);

  const SCILAB_W_MIN = 1e-3 * 2 * Math.PI;
  const SCILAB_W_MAX = 1e3 * 2 * Math.PI;

  const bodeK1 = useMemo(() => analyzeBodeSystem(plantExpr, 0.1, 100, 240), [plantExpr]);
  const bodeK1Scilab = useMemo(
    () => analyzeBodeSystem(plantExpr, SCILAB_W_MIN, SCILAB_W_MAX, 360),
    [plantExpr]
  );
  const bodeComp = useMemo(() => {
    if (!design.valid || design.gainK === null) return null;
    return analyzeBodeSystem(`(${design.gainK.toFixed(5)})*(${plantExpr})`, 0.1, 100, 240);
  }, [design, plantExpr]);
  const bodeCompScilab = useMemo(() => {
    if (!design.valid || design.gainK === null) return null;
    return analyzeBodeSystem(`(${design.gainK.toFixed(5)})*(${plantExpr})`, SCILAB_W_MIN, SCILAB_W_MAX, 360);
  }, [design, plantExpr]);

  const stepSim = useMemo(() => {
    if (!design.valid || design.gainK === null) return null;
    try {
      const G = parseRatExpr(plantExpr);
      const T = buildClosedLoopTf(G, parseRatExpr(design.gainK.toFixed(5)));
      const tMax = tsNum && tsNum > 0 ? Math.max(6, tsNum * 2.5) : 8;
      const sim = simulateInputResponseRK4(T, () => 1, tMax, 240);
      if (!sim) return null;
      const yFinal = sim.y[sim.y.length - 1];
      const yPeak = Math.max(...sim.y);
      const mpSim = yFinal > 1e-4 ? Math.max(0, ((yPeak - yFinal) / yFinal) * 100) : 0;
      return { t: sim.t, y: sim.y, r: sim.t.map(() => 1), yFinal, mpSim };
    } catch {
      return null;
    }
  }, [design, plantExpr, tsNum]);

  const scilabScript = useMemo(() => {
    const mfVal = design.valid ? design.mfDesDeg.toFixed(2) : '58.6';
    const basePhase = design.valid ? -90 * design.systemType : -90;
    return `// O núcleo do script p_bode.sce (Aula 23 — Slide 25)
clear; clc; close(winsid());

function ph = fase(G, w)
    Gw = horner(G.num, %i*w) ./ horner(G.den, %i*w);
    ph = unwrap(atan(imag(Gw), real(Gw))) * 180 / %pi;
    ph = ph - 360 * round((ph(1) - (${basePhase})) / 360);
endfunction

s = poly(0, 's');
G = syslin('c', ${plantExpr});
w = logspace(-3, 3, 50000);
MF = ${mfVal};

// passos 2 e 3: fase contínua em rad/s
ph = fase(G, w); i = find(ph <= -180 + MF, 1);
wc = w(i);

// passo 4
K = 1/abs(horner(G, %i*wc)); L = K*G;

// passo 5
[MG, f180] = g_margin(L); // f180 em Hz!
[MFr, fc] = p_margin(L);  // fc em Hz!
t = linspace(0, 6, 1000);
T = syslin('c', L.num, L.den + L.num);
y = csim('step', t, T);
show_margins(L); // eixo em Hz

mprintf("wc = %.3f rad/s | K = %.3f | MF = %.2f deg | MG = %.2f dB\\n", wc, K, MFr, MG);`;
  }, [plantExpr, design]);

  const cardStyle: React.CSSProperties = {
    background: 'var(--card-bg)',
    border: '1px solid var(--card-border)',
    borderRadius: '8px',
    padding: '16px 18px'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <section style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Aula 23 • Critérios de Desempenho na Frequência e Projeto do Controlador P
            </span>
            <h2 style={{ margin: '2px 0 0 0', fontSize: '1.18rem', color: 'var(--text)' }}>
              Projeto do Controlador P pelo Diagrama de Bode &amp; Deficiência de Fase
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(
              [
                ['teoria', 'Relações & Método (Slides 1–17)'],
                ['pratica', 'Projetista Interativo & Exercícios (1, 2 e 3)']
              ] as [SubTab23, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                style={{
                  padding: '7px 13px',
                  borderRadius: '5px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: subTab === id ? 'var(--primary)' : 'var(--code-bg)',
                  color: subTab === id ? '#fff' : 'var(--text)',
                  border: `1px solid ${subTab === id ? 'var(--primary)' : 'var(--card-border)'}`
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SUB-ABA 1: TEORIA E MÉTODO */}
      {subTab === 'teoria' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Deduções exatas */}
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Slides 6 a 8 • Sistema Canônico de Referência (2ª ordem, Tipo 1)
            </div>
            <div style={{ padding: '10px 14px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', margin: '10px 0' }}>
              <MathView math="L(s) = \dfrac{\omega_n^2}{s(s + 2\zeta\omega_n)} \;\;\Rightarrow\;\; T(s) = \dfrac{\omega_n^2}{s^2 + 2\zeta\omega_n s + \omega_n^2}" block />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '4px' }}>1. Sobressinal → ζ → MF</div>
                <MathView math="\zeta = \dfrac{-\ln M_p}{\sqrt{\pi^2 + \ln^2 M_p}}" block />
                <MathView math="MF = \arctan\!\left(\dfrac{2\zeta}{\sqrt{\sqrt{1+4\zeta^4} - 2\zeta^2}}\right)" block />
              </div>
              <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '4px' }}>2. Acomodação (2%) → ωn → ωc,des</div>
                <MathView math="\omega_n = \dfrac{4}{\zeta\,t_s}" block />
                <MathView math="\omega_{c,\text{des}} = \omega_n\sqrt{\sqrt{1+4\zeta^4} - 2\zeta^2}" block />
              </div>
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '10px' }}>
              <strong>Mapa da aula (Slide 11):</strong> <strong>MF</strong> controla o sobressinal · <strong>ωc</strong> controla a rapidez · <strong>baixa frequência</strong> controla o erro estacionário · <strong>MG ≥ 6 dB</strong> e <strong>MF ∈ [30°, 60°]</strong> garantem robustez.
            </div>
          </section>

          {/* Alerta Tipo 0 vs Tipo 1 (Slides 9-10) */}
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>
              Slides 9, 10 e 15 • Alerta Crítico: Plantas Tipo 0 × Tipo 1
            </div>
            <h3 style={{ margin: '4px 0 8px 0', fontSize: '1.02rem' }}>
              A fórmula da MF foi deduzida para malha Tipo 1 (ou quase Tipo 1)
            </h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Projetando o mesmo <MathView math="MF_{\text{des}} = 53{,}2^\circ" inline /> (<MathView math="M_p \le 15\%" inline />) em{' '}
              <MathView math="G_{\text{tipo 1}}(s) = \dfrac{1}{s(s+2)(s+5)}" inline /> (<MathView math="M_p = 14{,}7\%" inline />) vs{' '}
              <MathView math="G_{\text{tipo 0}}(s) = \dfrac{1}{(s+1)(s+2)(s+5)}" inline /> (<MathView math="M_p = 31{,}7\%" inline />, valor final <MathView math="0{,}761" inline />): em plantas Tipo 0 com erro ao degrau <MathView math="e_P > 2\%" inline />, a fórmula superestima o amortecimento. Use <strong>PI com o zero cancelando o polo lento</strong> (<MathView math="z_i = \dfrac{|s_{\text{lenta}}|}{1{,}1}" inline />) antes de aplicar a MF.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px', alignItems: 'center' }}>
              {tipo0Sim && (
                <InteractiveTimeChart
                  title="Mesmo MF = 53,2°: Tipo 1 (Mp = 14,7%) vs Tipo 0 (Mp = 31,7%)"
                  xValues={tipo0Sim.t}
                  inputType="step"
                  height={220}
                  series={[
                    { id: 't1', label: 'Tipo 1 (K = 10,97): final 1,00', values: tipo0Sim.y1, color: '#0284c7', strokeWidth: 2.2 },
                    { id: 't0', label: 'Tipo 0 (K = 31,8): final 0,761', values: tipo0Sim.y0, color: '#d97706', strokeWidth: 2.2 }
                  ]}
                />
              )}
              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, marginBottom: '6px' }}>
                  Efeito de aproximar o polo da origem em <MathView math="G(s) = \dfrac{1}{(s+a)(s+2)(s+5)}" inline />:
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.81rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--code-bg)', textAlign: 'left' }}>
                      <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Polo a</th>
                      <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Erro e_P</th>
                      <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Mp real (pedido 15%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TIPO0_TABLE.map(r => (
                      <tr key={r.a}>
                        <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)', fontWeight: 600 }}>{r.a}</td>
                        <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>{r.ep}</td>
                        <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>{r.mp}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Roteiro Completo em 7 Passos Individuais (Passo 0 a Passo 6) — mesmo padrão visual da Aula 24 */}
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Roteiro do Professor — Projeto do Controlador P pelo Bode (Passos 0 a 6)
            </div>
            <h3 style={{ margin: '3px 0 14px 0', fontSize: '1.04rem', color: 'var(--text)' }}>
              Sequência Completa de Projeto: Passo 0 até Passo 6
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* PASSO 0 */}
              <div style={{ padding: '12px 14px', background: 'var(--code-bg)', borderRadius: '6px', borderLeft: '3px solid var(--primary)', borderTop: '1px solid var(--card-border)', borderRight: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)' }}>Passo 0 — Triagem do Tipo da Planta</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.55 }}>
                  Verifique se <MathView math="G(s)" inline /> possui polo na origem (integrador):
                  <ul style={{ margin: '6px 0 0 0', paddingLeft: '18px' }}>
                    <li><strong>Tipo 1 ou superior:</strong> erro ao degrau nulo → segue direto com o procedimento da Margem de Fase.</li>
                    <li><strong>Tipo 0:</strong> só use a fórmula da MF se <MathView math="e_P \le 2\%" inline />; caso contrário, projete primeiro um <strong>PI</strong> com o zero cancelando o polo lento (<MathView math="z_i = \dfrac{|s_{\text{lenta}}|}{1{,}1}" inline />).</li>
                  </ul>
                </div>
              </div>

              {/* PASSO 1 */}
              <div style={{ padding: '12px 14px', background: 'var(--code-bg)', borderRadius: '6px', borderLeft: '3px solid var(--primary)', borderTop: '1px solid var(--card-border)', borderRight: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)', overflowX: 'auto' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)' }}>Passo 1 — Especificação de Fase (<MathView math="M_p \to \zeta \to MF_{\text{des}}" inline />)</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px', marginBottom: '8px' }}>
                  Converta o sobressinal máximo <MathView math="M_p" inline /> em coeficiente de amortecimento <MathView math="\zeta" inline /> e Margem de Fase desejada <MathView math="MF_{\text{des}}" inline />:
                </div>
                <MathView math="\zeta = \dfrac{-\ln(M_p)}{\sqrt{\pi^2 + \ln^2(M_p)}}, \qquad MF_{\text{des}} = \arctan\!\left(\dfrac{2\zeta}{\sqrt{\sqrt{1+4\zeta^4}-2\zeta^2}}\right)" block />
              </div>

              {/* PASSO 2 */}
              <div style={{ padding: '12px 14px', background: 'var(--code-bg)', borderRadius: '6px', borderLeft: '3px solid var(--primary)', borderTop: '1px solid var(--card-border)', borderRight: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)', overflowX: 'auto' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)' }}>Passo 2 — Diagrama de Bode com <MathView math="K = 1" inline /> e Fase Alvo</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px', marginBottom: '8px' }}>
                  Trace o 1º Bode da planta pura <MathView math="G(j\omega)" inline /> (com <MathView math="K = 1" inline />) e defina a fase alvo correspondente à margem desejada:
                </div>
                <MathView math="\angle G(j\omega_c) = -180^\circ + MF_{\text{des}}" block />
              </div>

              {/* PASSO 3 */}
              <div style={{ padding: '12px 14px', background: 'var(--code-bg)', borderRadius: '6px', borderLeft: '3px solid var(--primary)', borderTop: '1px solid var(--card-border)', borderRight: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)', overflowX: 'auto' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)' }}>Passo 3 — Frequência de Cruzamento (<MathView math="\omega_c" inline />)</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.55 }}>
                  Leia no gráfico de fase do Bode (com <MathView math="K = 1" inline />) a frequência <MathView math="\omega_c" inline /> onde a curva de fase cruza <MathView math="-180^\circ + MF_{\text{des}}" inline />.
                </div>
              </div>

              {/* PASSO 4 */}
              <div style={{ padding: '12px 14px', background: 'var(--code-bg)', borderRadius: '6px', borderLeft: '3px solid var(--primary)', borderTop: '1px solid var(--card-border)', borderRight: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)', overflowX: 'auto' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)' }}>Passo 4 — Decisão: o Controlador P Basta? (<MathView math="\varphi_{\text{def}}" inline />)</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px', marginBottom: '8px', lineHeight: 1.55 }}>
                  • <strong>Caminho (a) — Só <MathView math="M_p" inline />:</strong> se o cruzamento <MathView math="\omega_c" inline /> existe, <MathView math="\varphi_{\text{def}} = 0^\circ" inline /> → <strong>o P basta</strong>.<br />
                  • <strong>Caminho (b) — Com <MathView math="t_s" inline />:</strong> calcule <MathView math="\omega_{c,\text{des}}" inline /> e a deficiência de fase:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <MathView math="\omega_n = \dfrac{4}{\zeta\,t_s}, \qquad \omega_{c,\text{des}} = \omega_n\sqrt{\sqrt{1+4\zeta^4}-2\zeta^2}" block />
                  <MathView math="\varphi_{\text{def}} = MF_{\text{des}} - \bigl[180^\circ + \angle G(j\omega_{c,\text{des}})\bigr]" block />
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Se <MathView math="\varphi_{\text{def}} \le 0^\circ" inline />: <strong>o P basta</strong> (siga para o Passo 5). Se <MathView math="\varphi_{\text{def}} > 0^\circ" inline />: falta fase → usar <strong>Avanço de Fase (Aula 24)</strong>.
                </div>
              </div>

              {/* PASSO 5 */}
              <div style={{ padding: '12px 14px', background: 'var(--code-bg)', borderRadius: '6px', borderLeft: '3px solid var(--primary)', borderTop: '1px solid var(--card-border)', borderRight: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)', overflowX: 'auto' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text)' }}>Passo 5 — Cálculo do Ganho Proporcional (<MathView math="K" inline />)</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px', marginBottom: '8px' }}>
                  Suba a curva de módulo até cruzar <MathView math="0\text{ dB}" inline /> exatamente em <MathView math="\omega_c" inline />:
                </div>
                <MathView math="K = \dfrac{1}{|G(j\omega_c)|} \;\;\Longleftrightarrow\;\; K_{\text{dB}} = -|G(j\omega_c)|_{\text{dB}}" block />
              </div>

              {/* PASSO 6 */}
              <div style={{ padding: '12px 14px', background: 'var(--code-bg)', borderRadius: '6px', borderLeft: '3px solid #10b981', borderTop: '1px solid var(--card-border)', borderRight: '1px solid var(--card-border)', borderBottom: '1px solid var(--card-border)', overflowX: 'auto' }}>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#34d399' }}>Passo 6 — Verificação Final (Margens, Erro, Degrau e Esforço)</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.55 }}>
                  Com <MathView math="L(s) = K\,G(s)" inline />, confira: (1) <MathView math="MF = MF_{\text{des}}" inline /> em <MathView math="\omega_c" inline />; (2) <MathView math="MG \ge 6\text{ dB}" inline /> em <MathView math="\omega_{180}" inline />; (3) erro estacionário (<MathView math="K_{\text{vel}}" inline /> e <MathView math="e_{\text{rampa}}" inline />); (4) resposta ao degrau (<MathView math="M_p" inline /> e <MathView math="t_s(2\%)" inline />); e (5) esforço inicial <MathView math="u(0^+) = K\Delta e \le 12\text{ V}" inline />.
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* SUB-ABA 2: PROJETISTA INTERATIVO & EXERCÍCIOS 1, 2 E 3 (LISTA LATERAL À ESQUERDA) */}
      {subTab === 'pratica' && (
        <P3SidebarWorkspace
          headerLabel="AULA 23 · PROJETO P"
          items={SIDEBAR_ITEMS_23}
          activeId={activeSideId}
          onSelect={id => setActiveSideId(id as SidebarItem23)}
        >
          {activeSideId === 'projetista' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <section style={cardStyle}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
              {PRESETS_A23.map(p => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPlantExpr(p.expr);
                    setMpPercent(p.mp);
                    setTsStr(p.ts);
                  }}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '4px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: plantExpr === p.expr && mpPercent === p.mp && tsStr === p.ts ? 'var(--primary)' : 'var(--code-bg)',
                    color: plantExpr === p.expr && mpPercent === p.mp && tsStr === p.ts ? '#fff' : 'var(--text)',
                    border: '1px solid var(--card-border)'
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', alignItems: 'end' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', gridColumn: 'span 2' }}>
                <strong>Planta G(s)</strong>
                <input
                  type="text"
                  value={plantExpr}
                  onChange={e => setPlantExpr(e.target.value)}
                  style={{ padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--card-border)', background: 'var(--code-bg)', color: 'var(--text)', fontFamily: 'monospace' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                <strong>Sobressinal máximo Mp (%)</strong>
                <input
                  type="number"
                  step="1"
                  min={1}
                  max={60}
                  value={mpPercent}
                  onChange={e => setMpPercent(Math.max(1, parseFloat(e.target.value) || 10))}
                  style={{ padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--card-border)', background: 'var(--code-bg)', color: 'var(--text)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                <strong>ts máximo (s) — opcional</strong>
                <input
                  type="text"
                  value={tsStr}
                  placeholder="Vazio = só Mp"
                  onChange={e => setTsStr(e.target.value)}
                  style={{ padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--card-border)', background: 'var(--code-bg)', color: 'var(--text)' }}
                />
              </label>
            </div>
          </section>

          {design.valid && (
            <>
              <div
                style={{
                  ...cardStyle,
                  borderLeft: `4px solid ${
                    design.decision === 'P_BASTA' ? '#10b981' : design.decision === 'AVANCO' ? '#d97706' : '#ef4444'
                  }`
                }}
              >
                <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--primary)' }}>
                  Decisão do Passo 0 &amp; Passo 4
                </div>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, marginTop: '4px', color: 'var(--text)' }}>
                  {design.decisionText}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>ζ · MF DESEJADA</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary)' }}>
                    ζ = {design.zeta.toFixed(3)} · {design.mfDesDeg.toFixed(1)}°
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Tipo {design.systemType}</div>
                </div>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>GANHO K PROJETADO</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)' }}>
                    {design.gainK !== null ? `K = ${design.gainK.toFixed(2)} (+${design.gainDb?.toFixed(1)} dB)` : '—'}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    ωc = {design.wc?.toFixed(2) ?? '—'} rad/s
                  </div>
                </div>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>MARGEM DE GANHO</div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: (design.margins?.gainMarginDb ?? 0) >= 6 ? '#10b981' : '#ef4444' }}>
                    {design.margins?.gainMarginDb !== null && Number.isFinite(design.margins?.gainMarginDb)
                      ? `${design.margins!.gainMarginDb!.toFixed(1)} dB`
                      : '∞'}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    ω₁₈₀ = {design.margins?.w180?.toFixed(2) ?? '—'} rad/s
                  </div>
                </div>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>AMP-OP (R₁ = 10 kΩ)</div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text)' }}>
                    R₂ = {design.r2Ohm !== null ? `${(design.r2Ohm / 1000).toFixed(1)} kΩ` : '—'}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Δe ≤ {design.maxStepVolts12V?.toFixed(2) ?? '—'} V (12 V máx.)
                  </div>
                </div>
              </div>

              {/* Memorial Algébrico Passo a Passo Dinâmico — Passos 0 a 6 separados */}
              {(() => {
                const mpDec = (mpPercent / 100).toFixed(2);
                const z = design.zeta;
                const z2 = z * z;
                const z4 = z2 * z2;
                const rFactor = Math.sqrt(Math.sqrt(1 + 4 * z4) - 2 * z2);
                const stepBox: React.CSSProperties = {
                  padding: '10px 14px',
                  borderRadius: '6px',
                  borderLeft: '3px solid var(--primary)',
                  background: 'var(--code-bg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  overflowX: 'auto'
                };
                const subLabel: React.CSSProperties = {
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginTop: '4px'
                };
                return (
                  <section style={cardStyle}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
                      <div>
                        <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                          Memorial Algébrico Passo a Passo (Calculado em Tempo Real)
                        </div>
                        <h3 style={{ margin: '3px 0 0 0', fontSize: '1.0rem', color: 'var(--text)' }}>
                          Projeto do Controlador P para <MathView math={`G(s) = ${plantLatex}`} inline />
                        </h3>
                      </div>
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
                    {!showSteps && (
                      <div style={{ padding: '12px 14px', borderRadius: '6px', background: 'rgba(245, 158, 11, 0.08)', border: '1px dashed rgba(245, 158, 11, 0.4)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        <strong>Modo Treino ativo:</strong> o passo a passo está oculto para você tentar resolver no papel. Quando terminar, clique em <strong>Mostrar Passo a Passo</strong> para conferir cada etapa.
                      </div>
                    )}
                    {showSteps && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {/* PASSO 0 */}
                      <div style={stepBox}>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 0 — Triagem do Tipo da Planta</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Planta <strong>Tipo {design.systemType}</strong>{' '}
                          {design.systemType >= 1
                            ? '(polo na origem presente → segue direto o procedimento de 6 passos).'
                            : '(sem polo na origem → verificar erro ao degrau e_P ≤ 2%; se maior, aplicar PI antes).'}
                        </div>
                      </div>

                      {/* PASSO 1 */}
                      <div style={stepBox}>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 1 — Amortecimento (ζ) e Margem de Fase Desejada (MFdes)</div>

                        <div style={subLabel}>1.1 Fator de amortecimento (ζ)</div>
                        <MathView
                          math={`\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(${mpDec})}{\\sqrt{\\pi^2 + \\ln^2(${mpDec})}} = ${z.toFixed(3)}`}
                          block
                        />

                        <div style={subLabel}>1.2 Margem de Fase desejada (MFdes)</div>
                        <MathView
                          math={`MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(${z.toFixed(3)})}{${rFactor.toFixed(3)}}\\right) = ${design.mfDesDeg.toFixed(1)}^\\circ`}
                          block
                        />
                      </div>

                      {/* PRIMEIRO BODE (K = 1): acima do Passo 2, pois dele saem ωc e |G(jωc)| */}
                      {bodeK1.valid && (
                        <BodeChartSvg
                          title={
                            <span>
                              1º Bode — Planta Pura (<MathView math="K = 1" inline />): leia aqui{' '}
                              <MathView math={`\\omega_c = ${design.wc?.toFixed(2) ?? '—'}\\text{ rad/s}`} inline /> e{' '}
                              <MathView math="|G(j\omega_c)|" inline /> para os Passos 2–5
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
                              id: 'k1-p-first',
                              label: <MathView math={`G(s) = ${plantLatex}\\;(K = 1)`} inline />,
                              color: '#0284c7',
                              points: (bode1Unit === 'Hz' && bodeK1Scilab.valid ? bodeK1Scilab : bodeK1).points
                            }
                          ]}
                          wMin={bode1Unit === 'Hz' ? SCILAB_W_MIN : 0.1}
                          wMax={bode1Unit === 'Hz' ? SCILAB_W_MAX : 100}
                          phaseTargetDeg={-180 + design.mfDesDeg}
                          markers={[
                            ...(design.wc
                              ? [
                                  {
                                    w: design.wc,
                                    label:
                                      bode1Unit === 'Hz'
                                        ? `fc = ${(design.wc / (2 * Math.PI)).toFixed(3)} Hz`
                                        : `ωc = ${design.wc.toFixed(2)}`,
                                    color: '#d97706'
                                  }
                                ]
                              : []),
                            ...(design.wcDes
                              ? [
                                  {
                                    w: design.wcDes,
                                    label:
                                      bode1Unit === 'Hz'
                                        ? `fc,des = ${(design.wcDes / (2 * Math.PI)).toFixed(3)} Hz`
                                        : `ωc,des = ${design.wcDes.toFixed(2)}`,
                                    color: '#ef4444'
                                  }
                                ]
                              : [])
                          ]}
                          highlightW={design.wc}
                        />
                      )}

                      {/* PASSO 2 */}
                      <div style={stepBox}>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 2 — Fase Alvo no Bode com K = 1</div>
                        <MathView
                          math={`\\angle G(j\\omega_c) = -180^\\circ + MF_{\\text{des}} = -180^\\circ + ${design.mfDesDeg.toFixed(1)}^\\circ = ${(-180 + design.mfDesDeg).toFixed(1)}^\\circ`}
                          block
                        />
                      </div>

                      {/* PASSO 3 */}
                      {design.wc !== null && (
                        <div style={stepBox}>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 3 — Frequência de Cruzamento (ωc)</div>
                          <MathView
                            math={`\\angle G(j\\omega_c) = ${(-180 + design.mfDesDeg).toFixed(1)}^\\circ \\;\\Rightarrow\\; \\omega_c = ${design.wc.toFixed(3)}\\text{ rad/s}`}
                            block
                          />
                        </div>
                      )}

                      {/* PASSO 4 */}
                      <div style={{ ...stepBox, borderLeftColor: design.phiDefDeg && design.phiDefDeg > 0 ? '#d97706' : 'var(--primary)' }}>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 4 — Decisão: o Controlador P Basta?</div>
                        {design.wcDes !== null && design.wnDes !== null && design.phiDefDeg !== null ? (
                          <>
                            <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                              <strong>Caminho (b) — Com requisito de rapidez (<MathView math="t_s" inline />):</strong> o tempo de acomodação trava uma frequência mínima <MathView math="\omega_{c,\text{des}}" inline />. Medimos a margem de fase que a planta pura já tem lá (<MathView math="180^\circ + \angle G(j\omega_{c,\text{des}})" inline />) e subtraímos da margem desejada (<MathView math="MF_{\text{des}}" inline />):
                            </div>
                            <div style={subLabel}>4.1 Frequência natural (ωn)</div>
                            <MathView
                              math={`\\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{${z.toFixed(3)} \\cdot ${tsStr}} = ${design.wnDes.toFixed(3)}\\text{ rad/s}`}
                              block
                            />
                            <div style={subLabel}>4.2 Frequência de cruzamento desejada (ωc,des)</div>
                            <MathView
                              math={`\\omega_{c,\\text{des}} = \\omega_n\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2} = ${design.wnDes.toFixed(3)} \\cdot ${rFactor.toFixed(3)} = ${design.wcDes.toFixed(3)}\\text{ rad/s}`}
                              block
                            />
                            <div style={subLabel}>4.3 Deficiência de fase (φdef = o que preciso − o que a planta tem)</div>
                            <MathView
                              math={`\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j\\omega_{c,\\text{des}})\\bigr] = ${design.mfDesDeg.toFixed(1)}^\\circ - \\bigl[180^\\circ + (${design.phaseAtWcDes?.toFixed(1)}^\\circ)\\bigr] = ${design.phiDefDeg.toFixed(1)}^\\circ`}
                              block
                            />
                            <div style={{ fontSize: '0.79rem', color: design.phiDefDeg > 0 ? '#f59e0b' : '#34d399', fontWeight: 600 }}>
                              {design.phiDefDeg > 0
                                ? `Como φdef = +${design.phiDefDeg.toFixed(1)}° > 0°, FALTA fase em ωc,des → o P não basta (usar Avanço de Fase — Aula 24).`
                                : `Como φdef = ${design.phiDefDeg.toFixed(1)}° ≤ 0°, SOBRA fase em ωc,des (o ωc do P já é mais rápido que ωc,des) → o controlador P basta!`}
                            </div>
                          </>
                        ) : (
                          <>
                            <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                              <strong>Caminho (a) — Só <MathView math="M_p" inline /> especificado (sem <MathView math="t_s" inline />):</strong> como não há exigência de rapidez, somos livres para escolher no Passo 3 o próprio <MathView math="\omega_c" inline /> onde a planta já tem a fase exata <MathView math={`-180^\\circ + ${design.mfDesDeg.toFixed(1)}^\\circ = ${(-180 + design.mfDesDeg).toFixed(1)}^\\circ`} inline />. Substituindo esse ponto na fórmula da deficiência de fase:
                            </div>
                            <MathView
                              math={`\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j\\omega_c)\\bigr] = ${design.mfDesDeg.toFixed(1)}^\\circ - \\bigl[180^\\circ + (${(-180 + design.mfDesDeg).toFixed(1)}^\\circ)\\bigr] = ${design.mfDesDeg.toFixed(1)}^\\circ - ${design.mfDesDeg.toFixed(1)}^\\circ = 0^\\circ`}
                              block
                            />
                            <div style={{ fontSize: '0.79rem', color: '#34d399', fontWeight: 600 }}>
                              Não falta fase (φdef = 0°) → o controlador P basta (multiplicar por K &gt; 0 não muda a fase, só sobe o módulo até 0 dB em ωc). Se houver ts em outro exercício, preencha o campo ts acima para testar o Caminho (b): φdef ≤ 0° → P basta; φdef &gt; 0° → Avanço de Fase.
                            </div>
                          </>
                        )}
                      </div>

                      {/* PASSO 5 */}
                      {design.wc !== null && design.gainK !== null && design.gainDb !== null && (() => {
                        const magLin = 1 / design.gainK;
                        const magDb = -design.gainDb;
                        const kDbSign = design.gainDb >= 0 ? '+' : '';
                        return (
                          <div style={stepBox}>
                            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 5 — Cálculo do Ganho Proporcional (K) pelo Gráfico de Bode (Slide 19)</div>
                            <div style={subLabel}>5.1 Leitura do módulo no 1º Bode (K = 1) em ωc = {design.wc.toFixed(3)} rad/s</div>
                            <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                              Lendo direto na curva de módulo do 1º Bode em <MathView math={`\\omega_c = ${design.wc.toFixed(3)}\\text{ rad/s}`} inline />:
                            </div>
                            <MathView
                              math={`|G(j${design.wc.toFixed(3)})|_{\\text{dB}} = ${magDb.toFixed(2)}\\text{ dB} \\qquad \\bigl(\\text{em linear: } |G(j${design.wc.toFixed(3)})| = ${magLin.toFixed(5)}\\bigr)`}
                              block
                            />
                            <div style={subLabel}>5.2 Ganho em dB para trazer o módulo até 0 dB (basta trocar o sinal)</div>
                            <MathView
                              math={`K_{\\text{dB}} = -|G(j\\omega_c)|_{\\text{dB}} = -(${magDb.toFixed(2)}\\text{ dB}) = ${kDbSign}${design.gainDb.toFixed(2)}\\text{ dB}`}
                              block
                            />
                            <div style={subLabel}>5.3 Conversão de dB para linear (como o professor faz no Slide 19)</div>
                            <MathView
                              math={`K = 10^{K_{\\text{dB}}/20} = 10^{${design.gainDb.toFixed(2)}/20} = ${design.gainK.toFixed(2)}`}
                              block
                            />
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                              <em>Conferência algébrica (substituindo <MathView math={`s = j${design.wc.toFixed(3).replace('.', '{,}')}`} inline /> em <MathView math="G(s)" inline />):</em>
                            </div>
                            <MathView
                              math={`G(j${design.wc.toFixed(3).replace('.', '{,}')}) = ${plantLatex
                                .split(/(\\[a-zA-Z]+)/g)
                                .map((part, i) => {
                                  if (i % 2 === 1) return part;
                                  const jw = `j${design.wc!.toFixed(3).replace('.', '{,}')}`;
                                  return part
                                    .replace(/\bs(?=\^)/g, `(${jw})`)
                                    .replace(/\bs(?=\()/g, `(${jw})`)
                                    .replace(/\bs\b/g, jw);
                                })
                                .join('')} \\;\\Rightarrow\\; |G| = ${magLin.toFixed(5)} \\;\\Rightarrow\\; K = \\dfrac{1}{${magLin.toFixed(5)}} = ${design.gainK.toFixed(2)}`}
                              block
                            />
                          </div>
                        );
                      })()}

                      {/* PASSO 6 */}
                      {design.gainK !== null && (() => {
                        const fmtPt = (n: number, dec: number) => n.toFixed(dec).replace('.', '{,}');
                        const w180 = design.margins?.w180 ?? null;
                        const magL180 = design.margins?.magAtW180 ?? null;
                        const mgDb = design.margins?.gainMarginDb ?? null;
                        const hasFiniteMg = w180 !== null && magL180 !== null && mgDb !== null && Number.isFinite(mgDb);
                        const magL180Db = hasFiniteMg ? -mgDb : null;
                        const f180 = w180 !== null ? w180 / (2 * Math.PI) : null;
                        const kPlantStatic = bodeK1.valid ? Math.abs(bodeK1.bodeGainK) : null;
                        return (
                          <div style={{ ...stepBox, borderLeftColor: '#10b981' }}>
                            <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 6 — Verificação de Margem de Ganho (MG) e Erro Estacionário (Slides 19–20)</div>

                            <div style={subLabel}>6.1 Margem de Ganho (MG ≥ 6 dB) — leitura direta no 2º Bode</div>
                            {hasFiniteMg && magL180Db !== null && f180 !== null ? (
                              <>
                                <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                  No <strong>2º Bode abaixo</strong> (<MathView math="L = K\cdot G" inline />, igual ao <code>show_margins(L)</code> do Scilab), os valores de <MathView math="\omega_{180}" inline />, <MathView math="MG" inline /> e <MathView math="MF" inline /> já aparecem fixos no gráfico. Clique em <strong>Ocultar valores</strong> se quiser treinar a leitura manual clicando na curva:
                                </div>
                                <MathView
                                  math={`\\omega_{180} = ${fmtPt(w180, 2)}\\text{ rad/s} \\;\\bigl(f_{180} = ${fmtPt(f180, 2)}\\text{ Hz}\\bigr), \\quad |L(j\\omega_{180})|_{\\text{dB}} = ${fmtPt(magL180Db, 1)}\\text{ dB} \\;\\Rightarrow\\; MG = ${fmtPt(mgDb, 1)}\\text{ dB}`}
                                  block
                                />
                                <div style={{ fontSize: '0.78rem', color: mgDb >= 6 ? '#34d399' : '#f87171', fontWeight: 600 }}>
                                  {mgDb >= 6
                                    ? `MG = ${mgDb.toFixed(1).replace('.', ',')} dB ≥ 6 dB → atende (barra vermelha no gráfico abaixo).`
                                    : `MG = ${mgDb.toFixed(1).replace('.', ',')} dB < 6 dB → abaixo dos 6 dB recomendados.`}
                                </div>
                              </>
                            ) : (
                              <MathView
                                math={`\\text{A fase nunca cruza } -180^\\circ \\;\\Rightarrow\\; MG = \\infty \\;(\\ge 6\\text{ dB})`}
                                block
                              />
                            )}

                            {/* 2º BODE DENTRO DO PASSO 6: mostra fixos ω180, MG, ωc e MF com botão "Ocultar valores" */}
                            {(bodeComp || bodeCompScilab) && (
                              <div style={{ marginTop: '6px' }}>
                                <BodeChartSvg
                                  title={
                                    <span>
                                      2º Bode —{' '}
                                      {bode2Unit === 'Hz' ? (
                                        <>
                                          <code>show_margins(L)</code> igual ao Scilab (<MathView math={`L = ${design.gainK?.toFixed(1) ?? '1'}\\cdot G`} inline />)
                                        </>
                                      ) : (
                                        <>
                                          Bode Compensado Final (<MathView math="K = 1" inline /> vs{' '}
                                          <MathView math={`L = ${design.gainK?.toFixed(1) ?? '1'}\\cdot G`} inline />)
                                        </>
                                      )}
                                    </span>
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
                                    bode2Unit === 'Hz'
                                      ? [
                                          ...(bodeCompScilab
                                            ? [
                                                {
                                                  id: 'kc-scilab',
                                                  label: `L(s) = ${design.gainK?.toFixed(1)}·G(s)`,
                                                  color: '#e2e8f0',
                                                  strokeWidth: 2,
                                                  points: bodeCompScilab.points
                                                }
                                              ]
                                            : [])
                                        ]
                                      : [
                                          { id: 'k1', label: 'G(s) com K = 1', color: '#94a3b8', dashed: true, strokeWidth: 1.6, points: bodeK1.points },
                                          ...(bodeComp
                                            ? [{ id: 'kc', label: `L(s) = ${design.gainK?.toFixed(1)}·G(s)`, color: '#0d9488', points: bodeComp.points }]
                                            : [])
                                        ]
                                  }
                                  wMin={bode2Unit === 'Hz' ? SCILAB_W_MIN : 0.1}
                                  wMax={bode2Unit === 'Hz' ? SCILAB_W_MAX : 100}
                                  magRange={bode2Unit === 'Hz' ? [-200, 50] : undefined}
                                  highlightW={w180 ?? design.wc ?? null}
                                  scilabMargins={{
                                    wc: design.wc,
                                    w180,
                                    mfDeg: design.margins?.phaseMarginDeg ?? design.mfDesDeg,
                                    mgDb,
                                    magAtW180Db: magL180Db,
                                    phaseAtWcDeg:
                                      design.margins?.phaseMarginDeg !== null &&
                                      design.margins?.phaseMarginDeg !== undefined &&
                                      Number.isFinite(design.margins.phaseMarginDeg)
                                        ? -180 + design.margins.phaseMarginDeg
                                        : -180 + design.mfDesDeg
                                  }}
                                  markers={
                                    bode2Unit === 'Hz'
                                      ? []
                                      : [
                                          ...(design.wc ? [{ w: design.wc, label: `ωc = ${design.wc.toFixed(2)}`, color: '#3b82f6' }] : []),
                                          ...(w180 ? [{ w: w180, label: `ω180 = ${w180.toFixed(2)}`, color: '#ef4444' }] : [])
                                        ]
                                  }
                                />
                              </div>
                            )}

                            {design.steadyStateError !== null && design.kErrorConst !== null && (() => {
                              const N = design.systemType;
                              const numAt0 = bodeK1.valid ? (bodeK1.numAsc[0] ?? null) : null;
                              const denAt0 = bodeK1.valid ? (bodeK1.denAsc[N] ?? null) : null;
                              const fmtClean = (v: number) => {
                                const r = Math.abs(v - Math.round(v)) < 1e-4 ? String(Math.round(v)) : v.toFixed(3).replace(/0+$/, '').replace(/\.$/, '').replace('.', '{,}');
                                return r;
                              };
                              const nonOriginPoles = bodeK1.valid
                                ? bodeK1.poles.filter(p => Math.hypot(p.re, p.im) > 1e-4)
                                : [];
                              const allRealSimple =
                                bodeK1.valid &&
                                bodeK1.zeros.length === 0 &&
                                nonOriginPoles.length > 0 &&
                                nonOriginPoles.every(p => Math.abs(p.im) < 1e-4 && p.re < 0);
                              // Ordenar polos reais por |re| crescente (ex.: 4, 10)
                              const sortedRealPoles = allRealSimple
                                ? [...nonOriginPoles].sort((a, b) => Math.abs(a.re) - Math.abs(b.re))
                                : [];
                              const leadDen = bodeK1.valid ? bodeK1.denAsc[bodeK1.denAsc.length - 1] : 1;
                              const denSubLatex = allRealSimple && Math.abs(leadDen - 1) < 1e-4
                                ? sortedRealPoles.map(p => `(0 + ${fmtClean(-p.re)})`).join('')
                                : null;
                              const denProdLatex = allRealSimple && Math.abs(leadDen - 1) < 1e-4
                                ? sortedRealPoles.map(p => fmtClean(-p.re)).join(' \\cdot ')
                                : null;
                              const denNoOriginLatex = allRealSimple && Math.abs(leadDen - 1) < 1e-4
                                ? sortedRealPoles.map(p => `(s + ${fmtClean(-p.re)})`).join('')
                                : null;
                              const sPow = N === 0 ? '' : N === 1 ? 's' : `s^{${N}}`;
                              const constSym = N === 0 ? 'K_{\\text{pos}}' : N === 1 ? 'K_{\\text{vel}}' : 'K_{\\text{acel}}';
                              const numStr = numAt0 !== null ? fmtClean(Math.abs(numAt0)) : '1';
                              const denStr = denAt0 !== null ? fmtClean(Math.abs(denAt0)) : '1';
                              const kStaticStr = kPlantStatic !== null
                                ? kPlantStatic.toFixed(4).replace(/0+$/, '').replace(/\.$/, '').replace('.', '{,}')
                                : '';
                              return (
                                <>
                                  <div style={subLabel}>6.2 Constante de Erro Estacionário ({N === 0 ? 'Kpos' : N === 1 ? 'Kvel' : 'Kacel'} — Teorema do Valor Final, Planta Tipo {N})</div>
                                  <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                    {N === 0 ? (
                                      <>
                                        <strong>1) Calcular o limite <MathView math="\lim_{s\to 0} G(s)" inline />:</strong> substitui-se <MathView math="s = 0" inline /> diretamente na planta <MathView math="G(s)" inline />:
                                      </>
                                    ) : N === 1 ? (
                                      <>
                                        <strong>1) Calcular o limite <MathView math="\lim_{s\to 0} s\,G(s)" inline />:</strong> como a planta é <strong>Tipo 1</strong> (tem um <MathView math="s" inline /> no denominador), multiplica-se por <MathView math="s" inline /> para cancelar o <MathView math="s" inline /> da origem e depois substitui-se <MathView math="s = 0" inline /> no que sobrar:
                                      </>
                                    ) : (
                                      <>
                                        <strong>1) Calcular o limite <MathView math={`\\lim_{s\\to 0} s^{${N}} G(s)`} inline />:</strong> cancela-se <MathView math={`s^{${N}}`} inline /> da origem e substitui-se <MathView math="s = 0" inline /> no que sobrar:
                                      </>
                                    )}
                                  </div>
                                  <MathView
                                    math={
                                      denSubLatex && denProdLatex && denNoOriginLatex && numAt0 !== null && denAt0 !== null
                                        ? `\\lim_{s\\to 0} ${sPow ? `${sPow}\\,` : ''}G(s) = \\lim_{s\\to 0} ${sPow ? `${sPow}\\cdot` : ''}${plantLatex} = \\lim_{s\\to 0} \\dfrac{${numStr}}{${denNoOriginLatex}} = \\dfrac{${numStr}}{${denSubLatex}} = \\dfrac{${numStr}}{${denProdLatex}} = \\dfrac{${numStr}}{${denStr}} = ${kStaticStr}`
                                        : `\\lim_{s\\to 0} ${sPow ? `${sPow}\\,` : ''}G(s) = \\lim_{s\\to 0} ${sPow ? `${sPow}\\cdot` : ''}${plantLatex} = \\dfrac{${numStr}}{${denStr}} = ${kStaticStr}`
                                    }
                                    block
                                  />
                                  <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                    <strong>2) Multiplicar pelo ganho <MathView math={`K = ${fmtPt(design.gainK, 2)}`} inline /> encontrado no Passo 5:</strong>
                                  </div>
                                  <MathView
                                    math={`${constSym} = \\lim_{s\\to 0} ${sPow ? `${sPow}\\,` : ''}L(s) = K \\cdot \\lim_{s\\to 0} ${sPow ? `${sPow}\\,` : ''}G(s) = ${fmtPt(design.gainK, 2)} \\cdot ${kStaticStr} = ${fmtPt(design.kErrorConst, 2)}`}
                                    block
                                  />

                                  <div style={subLabel}>6.3 Erro Estacionário (ess)</div>
                                  <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                                    {N === 0 ? (
                                      <>Para planta <strong>Tipo 0</strong> e entrada em <strong>degrau unitário</strong>:</>
                                    ) : N === 1 ? (
                                      <>Para planta <strong>Tipo 1</strong>, o erro ao degrau é zero e o erro à <strong>rampa unitária</strong> vale <MathView math="1 / K_{\text{vel}}" inline />:</>
                                    ) : (
                                      <>Para planta <strong>Tipo {N}</strong>, o erro ao degrau e à rampa são zero e o erro à <strong>parábola</strong> vale <MathView math="1 / K_{\text{acel}}" inline />:</>
                                    )}
                                  </div>
                                  {N === 0 ? (
                                    <MathView
                                      math={`e_{\\text{degrau}} = \\dfrac{1}{1 + K_{\\text{pos}}} = \\dfrac{1}{1 + ${fmtPt(design.kErrorConst, 2)}} = ${fmtPt(design.steadyStateError, 3)} \\;\\bigl(${fmtPt(design.steadyStateError * 100, 1)}\\%\\bigr)`}
                                      block
                                    />
                                  ) : N === 1 ? (
                                    <MathView
                                      math={`e_{\\text{degrau}} = 0, \\qquad e_{\\text{rampa}} = \\dfrac{1}{K_{\\text{vel}}} = \\dfrac{1}{${fmtPt(design.kErrorConst, 2)}} = ${fmtPt(design.steadyStateError, 3)}`}
                                      block
                                    />
                                  ) : (
                                    <MathView
                                      math={`e_{\\text{degrau}} = e_{\\text{rampa}} = 0, \\qquad e_{\\text{parábola}} = \\dfrac{1}{K_{\\text{acel}}} = \\dfrac{1}{${fmtPt(design.kErrorConst, 2)}} = ${fmtPt(design.steadyStateError, 3)}`}
                                      block
                                    />
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        );
                      })()}

                      {/* PASSO BÔNUS (OPCIONAL — NÃO COBRADO NA P3) */}
                      {design.gainK !== null && (
                        <details
                          style={{
                            padding: '10px 14px',
                            borderRadius: '6px',
                            border: '1px dashed var(--card-border)',
                            background: 'var(--code-bg)',
                            fontSize: '0.8rem'
                          }}
                        >
                          <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--text-muted)' }}>
                            Passo Bônus (Opcional — Não cobrado na P3): Componentes do Circuito com Amp-Op
                          </summary>
                          <div style={{ marginTop: '8px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                            Complementar apenas para implementação física em bancada (escolha de resistores <MathView math="R_1, R_2" inline /> e limite de saturação ±12 V do atuador).
                          </div>
                          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px', overflowX: 'auto' }}>
                            <MathView
                              math={`R_2 = K\\,R_1 = ${design.gainK.toFixed(2)} \\cdot 10\\text{ k}\\Omega = ${((design.r2Ohm ?? 0) / 1000).toFixed(1)}\\text{ k}\\Omega, \\quad \\Delta e \\le \\dfrac{12}{${design.gainK.toFixed(2)}} = ${design.maxStepVolts12V?.toFixed(2)}\\text{ V}`}
                              block
                            />
                          </div>
                        </details>
                      )}
                    </div>
                    )}
                  </section>
                );
              })()}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
                <BodeChartSvg
                  title={
                    <span>
                      Bode do Sistema Final — Sobreposição (Slide 20:{' '}
                      <MathView math="G\;(K = 1)" inline /> vs{' '}
                      <MathView math={`L = ${design.gainK?.toFixed(1) ?? '1'}\\cdot G`} inline />)
                    </span>
                  }
                  freqUnit="rad/s"
                  series={[
                    { id: 'k1', label: 'G(s) com K = 1', color: '#94a3b8', dashed: true, strokeWidth: 1.6, points: bodeK1.points },
                    ...(bodeComp
                      ? [{ id: 'kc', label: `L(s) = ${design.gainK?.toFixed(1)}·G(s)`, color: '#0d9488', points: bodeComp.points }]
                      : [])
                  ]}
                  wMin={0.1}
                  wMax={100}
                  scilabMargins={{
                    wc: design.wc,
                    w180: design.margins?.w180 ?? null,
                    mfDeg: design.margins?.phaseMarginDeg ?? design.mfDesDeg,
                    mgDb: design.margins?.gainMarginDb ?? null,
                    magAtW180Db:
                      design.margins?.gainMarginDb !== null &&
                      design.margins?.gainMarginDb !== undefined &&
                      Number.isFinite(design.margins.gainMarginDb)
                        ? -design.margins.gainMarginDb
                        : null,
                    phaseAtWcDeg:
                      design.margins?.phaseMarginDeg !== null &&
                      design.margins?.phaseMarginDeg !== undefined &&
                      Number.isFinite(design.margins.phaseMarginDeg)
                        ? -180 + design.margins.phaseMarginDeg
                        : -180 + design.mfDesDeg
                  }}
                  markers={[
                    ...(design.wc ? [{ w: design.wc, label: `ωc = ${design.wc.toFixed(2)}`, color: '#3b82f6' }] : []),
                    ...(design.margins?.w180 ? [{ w: design.margins.w180, label: `ω180 = ${design.margins.w180.toFixed(2)}`, color: '#ef4444' }] : []),
                    ...(design.wcDes ? [{ w: design.wcDes, label: `ωc,des = ${design.wcDes.toFixed(2)}`, color: '#d97706' }] : [])
                  ]}
                />

                {stepSim && (
                  <InteractiveTimeChart
                    title={`Degrau em Malha Fechada (Mp sim = ${stepSim.mpSim.toFixed(1)}%, final = ${stepSim.yFinal.toFixed(3)})`}
                    xValues={stepSim.t}
                    inputType="step"
                    height={330}
                    series={[
                      { id: 'ref', label: 'Referência r(t) = 1', values: stepSim.r, color: '#94a3b8', dashed: true, strokeWidth: 1.4 },
                      { id: 'y', label: `Saída y(t) com K = ${design.gainK?.toFixed(1)}`, values: stepSim.y, color: '#0d9488', strokeWidth: 2.3 }
                    ]}
                  />
                )}
              </div>

              <section style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
                  <strong style={{ fontSize: '0.88rem' }}>Script Scilab (p_bode.sce) &amp; MATLAB Online</strong>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => copyCode('scilab-a23', scilabScript)}
                      style={{ padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600, borderRadius: '4px', cursor: 'pointer', background: 'var(--code-bg)', color: 'var(--primary)', border: '1px solid var(--card-border)' }}
                    >
                      {copiedId === 'scilab-a23' ? 'Copiado' : 'Copiar Scilab'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const kVal = design.gainK ? design.gainK.toFixed(3) : '1';
                        const matlabCode = `%% Aula 23 - Projeto P pelo Bode (MATLAB Online)\nclear; clc; close all;\ns = tf('s');\nG = ${plantExpr};\nK = ${kVal};\nL = K * G;\nfigure('Name', 'Bode e Margens'); margin(L); grid on;\nfigure('Name', 'Resposta ao Degrau'); step(feedback(L, 1)); grid on;\nstepinfo(feedback(L, 1))\n`;
                        copyCode('matlab-a23', matlabCode);
                        const trimmed = plantExpr.replace(/\s+/g, '');
                        const matlabFile =
                          trimmed === '1/(s*(s+2)*(s+5))'
                            ? 'matlab/a23_ex1.m'
                            : trimmed === '1/(s*(s+2)*(s+8))'
                              ? 'matlab/a23_ex2.m'
                              : trimmed === '10/((s+1)*(s+4)*(s+10))'
                                ? 'matlab/a23_ex3.m'
                                : 'matlab/a23_exemplo1.m';
                        window.open(
                          `https://matlab.mathworks.com/open/github/v1?repo=adersoncarvalho/calculadora-blocos-web&file=${encodeURIComponent(matlabFile)}`,
                          '_blank',
                          'noopener,noreferrer'
                        );
                      }}
                      title="Abre o script .m diretamente no editor do MATLAB Online (e copia o código customizado para a área de transferência)"
                      style={{ padding: '4px 10px', fontSize: '0.75rem', fontWeight: 700, borderRadius: '4px', cursor: 'pointer', background: 'rgba(234, 88, 12, 0.14)', color: '#fb923c', border: '1px solid rgba(234, 88, 12, 0.45)' }}
                    >
                      {copiedId === 'matlab-a23' ? '✓ Abrindo no MATLAB Online!' : 'Abrir direto no MATLAB Online ↗'}
                    </button>
                  </div>
                </div>
                <pre style={{ margin: 0, padding: '10px 12px', borderRadius: '6px', background: '#0f172a', color: '#e2e8f0', fontSize: '0.76rem', overflowX: 'auto', lineHeight: 1.45 }}>
                  {scilabScript}
                </pre>
              </section>
            </>
          )}
            </div>
          )}

          {activeSideId === 'a23-ex1' && (
            <SingleAlgebraicExerciseView
              key="a23-ex1"
              badge="AULA 23 · SLIDES 27 E 29"
              exercise={AULA23_ALGEBRAIC_EXERCISES[0]}
              promptNode={
                <ul style={{ margin: 0, paddingLeft: '18px' }}>
                  <li>a) Projete P para <MathView math="M_p \le 15\%" inline /> (informe <MathView math="K, MF, MG, t_s" inline /> e erro à rampa).</li>
                  <li>b) Qual controlador usar para <MathView math="t_s \le 4\text{ s}" inline />? E para <MathView math="t_s \le 8\text{ s}" inline />?</li>
                </ul>
              }
              gabaritoNode={
                <div>
                  <div><strong>a)</strong> Tipo 1; <MathView math="\zeta = 0{,}517,\; MF = 53{,}2^\circ,\; \omega_c = 0{,}969,\; K = 10{,}97\;(20{,}8\text{ dB})" inline />; <MathView math="MG = 16{,}1\text{ dB}" inline /> (<MathView math="\omega_{180} = 3{,}16" inline />); <MathView math="M_p = 14{,}7\%,\; t_s = 5{,}77\text{ s},\; K_{\text{vel}} = 1{,}10,\; e_{\text{rampa}} = 0{,}91" inline />.</div>
                  <div style={{ marginTop: '4px' }}><strong>b)</strong> <MathView math="t_s \le 4\text{ s}" inline />: <MathView math="\omega_{c,\text{des}} = 1{,}50,\; \varphi_{\text{def}} = +16{,}7^\circ \Rightarrow" inline /> <strong>Avanço</strong>. <MathView math="t_s \le 8\text{ s}" inline />: <MathView math="\omega_{c,\text{des}} = 0{,}75,\; \varphi_{\text{def}} = -7{,}8^\circ \Rightarrow" inline /> <strong>P basta</strong>.</div>
                </div>
              }
            />
          )}

          {activeSideId === 'a23-ex2' && (
            <SingleAlgebraicExerciseView
              key="a23-ex2"
              badge="AULA 23 · SLIDES 27 E 30"
              exercise={AULA23_ALGEBRAIC_EXERCISES[1]}
              promptNode={
                <ul style={{ margin: 0, paddingLeft: '18px' }}>
                  <li>a) Projete P para <MathView math="M_p \le 10\%" inline />.</li>
                  <li>b) Calcule <MathView math="\varphi_{\text{def}}" inline /> para <MathView math="t_s \le 6\text{ s}" inline /> e <MathView math="t_s \le 3\text{ s}" inline />.</li>
                  <li>c) Com <MathView math="t_s \le 6\text{ s}" inline /> e <MathView math="e_{\text{rampa}} \le 0{,}2" inline />, P serve?</li>
                </ul>
              }
              gabaritoNode={
                <div>
                  <div><strong>a)</strong> <MathView math="MF = 58{,}6^\circ,\; \omega_c = 0{,}925,\; K = 16{,}4\;(24{,}3\text{ dB}),\; MG = 19{,}8\text{ dB}\;(\omega_{180}=4)" inline />; <MathView math="M_p = 9{,}3\%,\; t_s = 4{,}36\text{ s},\; e_{\text{rampa}} = 0{,}975" inline />.</div>
                  <div style={{ marginTop: '4px' }}><strong>b)</strong> <MathView math="t_s \le 6\text{ s}" inline />: <MathView math="\varphi_{\text{def}} = -3{,}4^\circ" inline /> (<strong>P</strong>). <MathView math="t_s \le 3\text{ s}" inline />: <MathView math="\varphi_{\text{def}} = +19{,}2^\circ" inline /> (<strong>Avanço</strong>).</div>
                  <div style={{ marginTop: '4px' }}><strong>c)</strong> <MathView math="K_{\text{vel}} = 5 \Rightarrow K = 80" inline /> dá <MathView math="MF = 16{,}8^\circ,\; M_p = 62\%" inline /> (não serve). Como <MathView math="\varphi_{\text{def}} \le 0" inline />, usar <strong>Atraso ou PI</strong>.</div>
                </div>
              }
            />
          )}

          {activeSideId === 'a23-ex3' && (
            <SingleAlgebraicExerciseView
              key="a23-ex3"
              badge="AULA 23 · SLIDES 28 E 31 · TIPO 0"
              exercise={AULA23_ALGEBRAIC_EXERCISES[2]}
              promptNode={
                <ul style={{ margin: 0, paddingLeft: '18px' }}>
                  <li>a) Teste P pela MF (<MathView math="M_p \le 10\%,\; e_P \le 2\%" inline />) e calcule <MathView math="e_P" inline />.</li>
                  <li>b–c) Projete PI cancelando o polo lento (<MathView math="z_i = \dfrac{1}{1{,}1}" inline />) e simule.</li>
                  <li>d) Calcule <MathView math="R_1" inline /> e <MathView math="R_2" inline /> para <MathView math="C = 10\,\mu\text{F}" inline />.</li>
                </ul>
              }
              gabaritoNode={
                <div>
                  <div><strong>a)</strong> P dá <MathView math="\omega_c = 2{,}82,\; K = 15{,}2,\; K_{\text{pos}} = 3{,}80,\; e_P = 20{,}8\%" inline /> e <MathView math="M_p = 24{,}1\%" inline /> (não serve).</div>
                  <div style={{ marginTop: '4px' }}><strong>b–c)</strong> PI com <MathView math="z_i = 0{,}909" inline />: <MathView math="\omega_c = 1{,}76,\; K_c = 7{,}97,\; MG = 17{,}2\text{ dB}" inline />; degrau: <MathView math="M_p = 8{,}9\%,\; t_s = 2{,}14\text{ s},\; e_P = 0" inline />.</div>
                  <div style={{ marginTop: '4px' }}><strong>d)</strong> <MathView math="R_2 = \dfrac{1}{z_i C} = 110\text{ k}\Omega" inline /> e <MathView math="R_1 = \dfrac{R_2}{K_c} = 13{,}8\text{ k}\Omega" inline />.</div>
                </div>
              }
            />
          )}
        </P3SidebarWorkspace>
      )}
    </div>
  );
};
