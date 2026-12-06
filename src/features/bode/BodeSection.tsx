'use client';

import React, { useMemo, useState } from 'react';
import { MathView } from '@/components/MathView';
import { InteractiveTimeChart } from '@/components/InteractiveTimeChart';
import { parseRatExpr } from '@/core/algebra/parser';
import { ratToLatex } from '@/core/algebra/rational';
import { BodeChartSvg, BodeSeries } from './BodeChartSvg';
import { AULA21_ALGEBRAIC_EXERCISES } from './p3AlgebraicStepsData';
import { P3SidebarItem, P3SidebarWorkspace } from './P3SidebarWorkspace';
import { SingleAlgebraicExerciseView } from './SingleAlgebraicExerciseView';
import { useUrlSyncedParam } from './bodeUrlState';
import {
  analyzeBodeSystem,
  buildCalculatorTrapPhasePoints,
  buildLowFreqAsymptotePoints,
  dbToLinear,
  evaluateBodeAt,
  linearToDb
} from './bodeEngine';
import {
  ACTIVITY_PLANTS,
  BODE_LAB_PRESETS,
  BODE_SIGNATURES_TABLE,
  DB_REFERENCE_CARDS,
  ERROR_CONSTANT_BODE_TABLE,
  QUICK_DB_QUIZ,
  SCILAB_PRACTICE_FTS
} from './bodeData';

type BodeSubTab = 'teoria' | 'pratica';
type SidebarItem21 = 'laboratorio' | 'pratica-scilab' | 'a21-planta-a' | 'a21-planta-b';

const SIDEBAR_ITEMS_21: P3SidebarItem[] = [
  { id: 'laboratorio', badge: 'LAB', title: 'Laboratório Interativo de Bode', subtitle: 'Plotagem & Leitura de Módulo/Fase', group: 'ferramenta' },
  { id: 'pratica-scilab', badge: 'SCB', title: 'Atividade & Prática Scilab (G₁–G₆)', subtitle: 'Slides 19–20 • Gráficos e Scripts', group: 'ferramenta' },
  { id: 'a21-planta-a', badge: '01', title: 'Atividade Slide 19 — Planta A', subtitle: 'G_A = 20/[(s+1)(s+10)] • Tipo 0', group: 'exercicio' },
  { id: 'a21-planta-b', badge: '02', title: 'Atividade Slide 19 — Planta B', subtitle: 'G_B = 100/[s(s²+s+25)] • Instável MF', group: 'exercicio' }
];

export const BodeSection: React.FC = () => {
  const [subTab, setSubTab] = useUrlSyncedParam<BodeSubTab>('sub', 'teoria', ['teoria', 'pratica']);
  const [activeSideId, setActiveSideId] = useUrlSyncedParam<SidebarItem21>('item', 'laboratorio', [
    'laboratorio',
    'pratica-scilab',
    'a21-planta-a',
    'a21-planta-b'
  ]);

  // Estados da aba Teoria
  const [convDb, setConvDb] = useState<string>('-11.1');
  const [convLin, setConvLin] = useState<string>('0.277');
  const [showQuizAnswers, setShowQuizAnswers] = useState<boolean>(false);
  const [demoZeta, setDemoZeta] = useState<number>(0.2);
  const [errorDemoType, setErrorDemoType] = useState<1 | 2>(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Estados da aba Laboratório Interativo
  const [labExpr, setLabExpr] = useState<string>('40/((s+2)*(s+10))');
  const [labWMin, setLabWMin] = useState<number>(0.01);
  const [labWMax, setLabWMax] = useState<number>(1000);
  const [labTestW, setLabTestW] = useState<number>(10);
  const [labAmpX, setLabAmpX] = useState<number>(1);
  const [showAsymptote, setShowAsymptote] = useState<boolean>(true);

  // Estados da aba Atividade & Prática
  const [activePlantId, setActivePlantId] = useState<'planta-a' | 'planta-b'>('planta-a');
  const [revealActivityAnswers, setRevealActivityAnswers] = useState<boolean>(false);
  const [selectedPracticeId, setSelectedPracticeId] = useState<string>('g3');
  const [compareG3G4, setCompareG3G4] = useState<boolean>(true);

  const copyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // --- Dados computados: Aquecimento (Slides 3–6) ---
  const warmupBode = useMemo(() => analyzeBodeSystem('40/((s+2)*(s+10))', 0.1, 1000, 260), []);
  const warmupTimeSeries = useMemo(() => {
    const N = 260;
    const tMax = 4;
    const t: number[] = [];
    const input: number[] = [];
    const yFull: number[] = [];
    const yTransient: number[] = [];
    const ySteady: number[] = [];
    const phiRad = (-123.69 * Math.PI) / 180;
    for (let i = 0; i <= N; i++) {
      const ti = (i / N) * tMax;
      const tr = 0.48077 * Math.exp(-2 * ti) - 0.25 * Math.exp(-10 * ti);
      const ss = 0.27735 * Math.sin(10 * ti + phiRad);
      t.push(Number(ti.toFixed(3)));
      input.push(Math.sin(10 * ti));
      yTransient.push(tr);
      ySteady.push(ss);
      yFull.push(tr + ss);
    }
    return { t, input, yFull, yTransient, ySteady };
  }, []);

  // --- Dados computados: Par Complexo interativo (Slide 11) ---
  const complexDemoSeries = useMemo(() => {
    const zVal = demoZeta;
    const expr = `1/(s^2+${(2 * zVal).toFixed(4)}*s+1)`;
    const cur = analyzeBodeSystem(expr, 0.01, 100, 240);
    const ref0707 = analyzeBodeSystem('1/(s^2+1.4142*s+1)', 0.01, 100, 200);
    const hasPeak = zVal < Math.SQRT1_2;
    const mrLin = hasPeak ? 1 / (2 * zVal * Math.sqrt(1 - zVal * zVal)) : null;
    const mrDb = mrLin !== null ? linearToDb(mrLin) : null;
    const wrRatio = hasPeak ? Math.sqrt(1 - 2 * zVal * zVal) : null;
    return { cur, ref0707, hasPeak, mrDb, wrRatio };
  }, [demoZeta]);

  // --- Dados computados: Armadilha da Calculadora (Slide 12) ---
  const trapComparison = useMemo(() => {
    const exact = analyzeBodeSystem('1/((s+2)*(s+4))', 0.1, 100, 260);
    const wrong = buildCalculatorTrapPhasePoints(0.1, 100, 260);
    return { exact, wrong };
  }, []);

  // --- Dados computados: Constantes de Erro no Bode (Slides 15–16) ---
  const errorDemo = useMemo(() => {
    if (errorDemoType === 1) {
      const sys = analyzeBodeSystem('50/(s*(s+5))', 0.1, 100, 220);
      const asym = buildLowFreqAsymptotePoints(10, 1, 0.1, 30, 80);
      return {
        sys,
        asym,
        title: (
          <span>
            Tipo 1: <MathView math="G(s) = \dfrac{50}{s(s+5)} \Rightarrow K_v = 10" inline />
          </span>
        ),
        asymLabel: (
          <span>
            Reta prolongada <MathView math="\frac{K_v}{\omega}" inline /> (cruza 0 dB em ω = 10)
          </span>
        ),
        markers: [
          { w: 5, label: 'p = 5', color: '#64748b' },
          { w: 10, label: 'Kv = 10 (0 dB)', color: '#d97706' }
        ]
      };
    }
    const sys = analyzeBodeSystem('10*(s+1)/(s^2*(s+5))', 0.1, 100, 220);
    const asym = buildLowFreqAsymptotePoints(2, 2, 0.1, 10, 80);
    return {
      sys,
      asym,
      title: (
        <span>
          Tipo 2: <MathView math="G(s) = \dfrac{10(s+1)}{s^2(s+5)} \Rightarrow K_a = 2" inline />
        </span>
      ),
      asymLabel: (
        <span>
          Reta prolongada <MathView math="\frac{K_a}{\omega^2}" inline /> (cruza 0 dB em ω = √2 ≈ 1,41)
        </span>
      ),
      markers: [
        { w: 1, label: 'z = 1', color: '#64748b' },
        { w: Math.SQRT2, label: 'ω = √Ka ≈ 1,41', color: '#d97706' }
      ]
    };
  }, [errorDemoType]);

  // --- Dados computados: Fase Mínima vs Não Mínima (Slide 17) ---
  const minPhaseComparison = useMemo(() => {
    const g1 = analyzeBodeSystem('(1+s)/(1+0.1*s)', 0.01, 1000, 240);
    const g2 = analyzeBodeSystem('(1-s)/(1+0.1*s)', 0.01, 1000, 240);
    return { g1, g2 };
  }, []);

  // --- Dados computados: Laboratório Interativo ---
  const labAnalysis = useMemo(
    () => analyzeBodeSystem(labExpr, labWMin, labWMax, 300),
    [labExpr, labWMin, labWMax]
  );

  const labPoint = useMemo(
    () => (labAnalysis.valid ? evaluateBodeAt(labExpr, labTestW, labAmpX) : null),
    [labAnalysis.valid, labExpr, labTestW, labAmpX]
  );

  const labLatex = useMemo(() => {
    const preset = BODE_LAB_PRESETS.find(p => p.expr === labExpr.trim());
    if (preset) return preset.latex;
    try {
      return ratToLatex(parseRatExpr(labExpr));
    } catch {
      return labExpr;
    }
  }, [labExpr]);

  const labSeries: BodeSeries[] = useMemo(() => {
    if (!labAnalysis.valid) return [];
    const list: BodeSeries[] = [
      {
        id: 'lab-main',
        label: <MathView math={`G(s) = ${labLatex}`} inline />,
        color: '#0d9488',
        points: labAnalysis.points
      }
    ];
    if (showAsymptote && (labAnalysis.systemType === 0 || labAnalysis.systemType === 1 || labAnalysis.systemType === 2)) {
      const asym = buildLowFreqAsymptotePoints(
        labAnalysis.bodeGainK,
        labAnalysis.systemType,
        labWMin,
        labWMax,
        80
      );
      list.push({
        id: 'lab-asym',
        label:
          labAnalysis.systemType === 0
            ? `Patamar Kp = ${labAnalysis.errorConstantValue.toFixed(2)}`
            : labAnalysis.systemType === 1
            ? (
                <span>
                  Reta <MathView math="\frac{K_v}{\omega}" inline /> (Kv = {labAnalysis.errorConstantValue.toFixed(2)})
                </span>
              )
            : (
                <span>
                  Reta <MathView math="\frac{K_a}{\omega^2}" inline /> (Ka = {labAnalysis.errorConstantValue.toFixed(2)})
                </span>
              ),
        color: '#d97706',
        dashed: true,
        strokeWidth: 1.7,
        points: asym
      });
    }
    return list;
  }, [labAnalysis, labLatex, showAsymptote, labWMin, labWMax]);

  const labScilabCode = useMemo(() => {
    const cleanExpr = labExpr.replace(/²/g, '^2').replace(/³/g, '^3');
    return `// Diagrama de Bode e avaliação pontual no Scilab (Aula 21)
s = poly(0, 's');
G = syslin('c', ${cleanExpr});

scf(0); clf();
bode(G, ${labWMin}, ${labWMax}, "rad"); // eixo em rad/s

w = ${labTestW}; // rad/s
Gw = horner(G.num, %i*w) / horner(G.den, %i*w);
MdB = 20*log10(abs(Gw))
Mlin = abs(Gw)
fase = atan(imag(Gw), real(Gw))*180/%pi // entre -180° e +180°`;
  }, [labExpr, labWMin, labWMax, labTestW]);

  // --- Dados computados: Atividade Slide 19 ---
  const activePlant = useMemo(
    () => ACTIVITY_PLANTS.find(p => p.id === activePlantId) || ACTIVITY_PLANTS[0],
    [activePlantId]
  );
  const activePlantAnalysis = useMemo(
    () => analyzeBodeSystem(activePlant.expr, activePlant.wMin, activePlant.wMax, 280),
    [activePlant]
  );

  // --- Dados computados: Prática Slide 20 ---
  const activePractice = useMemo(
    () => SCILAB_PRACTICE_FTS.find(f => f.id === selectedPracticeId) || SCILAB_PRACTICE_FTS[0],
    [selectedPracticeId]
  );
  const practiceChartSeries: BodeSeries[] = useMemo(() => {
    if (compareG3G4 && (activePractice.id === 'g3' || activePractice.id === 'g4')) {
      const g3 = analyzeBodeSystem('25/(s^2+2*s+25)', 0.1, 100, 260);
      const g4 = analyzeBodeSystem('25/(s^2+8*s+25)', 0.1, 100, 260);
      return [
        { id: 'g3', label: 'G₃(s): ζ = 0,2 (com pico)', color: '#0d9488', points: g3.points },
        { id: 'g4', label: 'G₄(s): ζ = 0,8 (sem pico)', color: '#d97706', dashed: true, points: g4.points }
      ];
    }
    const analysis = analyzeBodeSystem(activePractice.expr, 0.1, 100, 260);
    const list: BodeSeries[] = [
      { id: activePractice.id, label: activePractice.symbol, color: '#0d9488', points: analysis.points }
    ];
    if (activePractice.id === 'g2') {
      list.push({
        id: 'g2-asym',
        label: (
          <span>
            Reta <MathView math="\frac{K_v}{\omega}" inline /> (Kv = 10)
          </span>
        ),
        color: '#d97706',
        dashed: true,
        strokeWidth: 1.7,
        points: buildLowFreqAsymptotePoints(10, 1, 0.1, 30, 80)
      });
    }
    return list;
  }, [activePractice, compareG3G4]);

  const handleDbChange = (val: string) => {
    setConvDb(val);
    const n = parseFloat(val.replace(',', '.'));
    if (Number.isFinite(n)) {
      setConvLin(dbToLinear(n).toFixed(4));
    }
  };

  const handleLinChange = (val: string) => {
    setConvLin(val);
    const n = parseFloat(val.replace(',', '.'));
    if (Number.isFinite(n) && n > 0) {
      setConvDb(linearToDb(n).toFixed(2));
    }
  };

  const cardStyle: React.CSSProperties = {
    background: 'var(--card-bg)',
    border: '1px solid var(--card-border)',
    borderRadius: '8px',
    padding: '16px 18px'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Cabeçalho e Subnavegação da Aula 21 */}
      <section style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px'
          }}
        >
          <div>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Aula 21 • Resposta em Frequência · Prof. Leandro Castilho Brolin
            </span>
            <h2 style={{ margin: '2px 0 0 0', fontSize: '1.2rem', color: 'var(--text)' }}>
              Diagrama de Bode: Revisão para Leitura e Interpretação
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              O Scilab desenha; o engenheiro lê, interpreta e decide. Saída senoidal em regime, dB ↔ linear, assinaturas de polos/zeros, constantes de erro e armadilhas de unidade.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(
              [
                ['teoria', 'Revisão & Leitura (Slides 1–18)'],
                ['pratica', 'Laboratório & Exercícios (Slides 19–20)']
              ] as [BodeSubTab, string][]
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

      {/* ================================================================== */}
      {/* SUB-ABA 1: REVISÃO & LEITURA (SLIDES 1–18)                         */}
      {/* ================================================================== */}
      {subTab === 'teoria' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* 1. Aquecimento e Resposta Completa (Slides 3–6) */}
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Slides 3 a 6 • Saída Senoidal em Regime Permanente
            </div>
            <h3 style={{ margin: '4px 0 8px 0', fontSize: '1.05rem', color: 'var(--text)' }}>
              Aquecimento: lendo módulo e fase no Bode + transitório vs. regime
            </h3>
            <p style={{ margin: '0 0 12px 0', fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Para uma entrada senoidal <MathView math="x(t) = X\operatorname{sen}(\omega t)" inline /> aplicada a um sistema linear <strong>estável</strong>{' '}
              <MathView math="G(s)" inline />, a saída em regime permanente mantém a mesma frequência com amplitude multiplicada por{' '}
              <MathView math="|G(j\omega)|" inline /> e fase deslocada de <MathView math="\angle G(j\omega)" inline />:
            </p>
            <div
              style={{
                padding: '10px 14px',
                background: 'var(--code-bg)',
                borderRadius: '6px',
                border: '1px solid var(--card-border)',
                marginBottom: '14px'
              }}
            >
              <MathView math="y_{ss}(t) = X\,|G(j\omega)|\,\operatorname{sen}\!\bigl(\omega t + \angle G(j\omega)\bigr)" block />
              <div style={{ fontSize: '0.79rem', color: '#d97706', fontWeight: 600, textAlign: 'center', marginTop: '4px' }}>
                Regra de validade: só vale em regime permanente (após ~4τ do polo mais lento) e somente se G(s) for estável (sem polos no SPD).
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
              <BodeChartSvg
                title={
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <MathView math="G(s) = \dfrac{40}{(s+2)(s+10)}" inline />
                    <span>com entrada</span>
                    <MathView math="r(t) = \operatorname{sen}(10t)" inline />
                  </span>
                }
                ariaLabel="Diagrama de Bode de G(s) = 40/((s+2)(s+10))"
                series={[{ id: 'warmup', label: 'G(s)', color: '#0d9488', points: warmupBode.points }]}
                wMin={0.1}
                wMax={1000}
                markers={[{ w: 10, label: 'ω = 10 rad/s', color: '#d97706' }]}
                highlightW={10}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <InteractiveTimeChart
                  title="Resposta Completa y(t) = Transitório + Regime (τ = 0,5 s → 4τ = 2 s)"
                  xValues={warmupTimeSeries.t}
                  inputType="step"
                  height={235}
                  series={[
                    { id: 'in', label: 'Entrada sen(10t)', values: warmupTimeSeries.input, color: '#94a3b8', strokeWidth: 1.3 },
                    { id: 'tr', label: 'Transitório (0,481e⁻²ᵗ − 0,25e⁻¹⁰ᵗ)', values: warmupTimeSeries.yTransient, color: '#d97706', dashed: true, strokeWidth: 1.7 },
                    { id: 'yf', label: 'Saída completa y(t)', values: warmupTimeSeries.yFull, color: '#0d9488', strokeWidth: 2.2 }
                  ]}
                />
                <div
                  style={{
                    padding: '10px 12px',
                    background: 'var(--code-bg)',
                    borderRadius: '6px',
                    border: '1px solid var(--card-border)',
                    fontSize: '0.8rem',
                    lineHeight: 1.5
                  }}
                >
                  <div>
                    <strong>Leitura em ω = 10 rad/s:</strong> <MathView math="|G(j10)| = -11{,}1\text{ dB} \Rightarrow 10^{-11{,}1/20} = 0{,}277" inline /> e{' '}
                    <MathView math="\angle G(j10) = -123{,}7^\circ" inline />.
                  </div>
                  <div style={{ marginTop: '4px' }}>
                    <strong>Saída em regime:</strong> <MathView math="y_{ss}(t) = 0{,}277\operatorname{sen}(10t - 123{,}7^\circ)" inline />. Em <MathView math="t=0" inline />, os polos compensam{' '}
                    <MathView math="y_{ss}(0) = -0{,}231" inline /> para garantir <MathView math="y(0)=0" inline />.
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Conversão dB <-> Linear + Teste Rápido (Slide 7) */}
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Slide 7 • Conversão Rápida dB ↔ Ganho Linear
            </div>
            <h3 style={{ margin: '4px 0 10px 0', fontSize: '1.05rem', color: 'var(--text)' }}>
              Valores que valem decorar + Conversor interativo
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', marginBottom: '14px' }}>
              {DB_REFERENCE_CARDS.map(c => (
                <div
                  key={c.db}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '6px',
                    background: 'var(--code-bg)',
                    border: '1px solid var(--card-border)',
                    textAlign: 'center'
                  }}
                >
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary)' }}>{c.db}</div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--text)', marginTop: '2px' }}>{c.linear}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '3px' }}>{c.note}</div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
              {/* Conversor bidirecional */}
              <div style={{ padding: '12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: '8px' }}>
                  Conversor instantâneo: <MathView math="M_{\text{dB}} = 20\log_{10}|G|" inline />
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 110px' }}>
                    Módulo (dB)
                    <input
                      type="text"
                      value={convDb}
                      onChange={e => handleDbChange(e.target.value)}
                      style={{
                        padding: '6px 9px',
                        borderRadius: '4px',
                        border: '1px solid var(--card-border)',
                        background: 'var(--card-bg)',
                        color: 'var(--text)',
                        fontWeight: 600
                      }}
                    />
                  </label>
                  <span style={{ fontWeight: 700, color: 'var(--text-muted)', marginTop: '16px' }}>↔</span>
                  <label style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '4px', flex: '1 1 110px' }}>
                    Ganho linear |G|
                    <input
                      type="text"
                      value={convLin}
                      onChange={e => handleLinChange(e.target.value)}
                      style={{
                        padding: '6px 9px',
                        borderRadius: '4px',
                        border: '1px solid var(--card-border)',
                        background: 'var(--card-bg)',
                        color: 'var(--text)',
                        fontWeight: 600
                      }}
                    />
                  </label>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                  Regra de bolso: dB somam quando os ganhos lineares multiplicam.
                </div>
              </div>

              {/* Teste rápido do Slide 7 */}
              <div style={{ padding: '12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <strong style={{ fontSize: '0.84rem' }}>Teste rápido (Slide 7)</strong>
                  <button
                    type="button"
                    onClick={() => setShowQuizAnswers(prev => !prev)}
                    style={{
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      borderRadius: '4px',
                      cursor: 'pointer',
                      background: 'var(--card-bg)',
                      color: 'var(--primary)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    {showQuizAnswers ? 'Ocultar respostas' : 'Revelar respostas'}
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.81rem' }}>
                  {QUICK_DB_QUIZ.map(q => (
                    <div
                      key={q.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '4px 8px',
                        borderRadius: '4px',
                        background: 'var(--card-bg)',
                        border: '1px solid var(--card-border)'
                      }}
                    >
                      <strong>{q.label} →</strong>
                      {showQuizAnswers ? (
                        <span>
                          <strong>{q.mentalLinear}</strong>{' '}
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                            ({q.mentalDecomp}; exato: {q.exactLinear})
                          </span>
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>?</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 3. Tabela de Assinaturas + Par Complexo Interativo (Slides 8–11) */}
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Slides 8 a 11 • Assinaturas de Fatores e Ressonância
            </div>
            <h3 style={{ margin: '4px 0 10px 0', fontSize: '1.05rem', color: 'var(--text)' }}>
              Tabela de assinaturas (escala log transforma produto em soma)
            </h3>

            <div style={{ overflowX: 'auto', marginBottom: '14px' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ background: 'var(--code-bg)', textAlign: 'left' }}>
                    <th style={{ padding: '8px 10px', borderBottom: '1px solid var(--card-border)' }}>Fator</th>
                    <th style={{ padding: '8px 10px', borderBottom: '1px solid var(--card-border)' }}>Módulo</th>
                    <th style={{ padding: '8px 10px', borderBottom: '1px solid var(--card-border)' }}>Fase</th>
                    <th style={{ padding: '8px 10px', borderBottom: '1px solid var(--card-border)' }}>Onde olhar</th>
                  </tr>
                </thead>
                <tbody>
                  {BODE_SIGNATURES_TABLE.map(row => (
                    <tr key={row.factor}>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid var(--card-border)', fontWeight: 600 }}>
                        {row.factor} <MathView math={row.factorLatex} inline />
                      </td>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid var(--card-border)' }}>{row.magnitude}</td>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid var(--card-border)' }}>{row.phase}</td>
                      <td style={{ padding: '8px 10px', borderBottom: '1px solid var(--card-border)', color: 'var(--text-muted)' }}>
                        {row.whereToLook}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '14px' }}>
              Inclinação final: <strong>−20·(nº de polos − nº de zeros) dB/déc</strong>; fase final (fase mínima):{' '}
              <strong>−90°·(polos − zeros)</strong>.
            </div>

            {/* Simulador interativo do Par Complexo (Slide 11) */}
            <div style={{ padding: '12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
                <div>
                  <strong style={{ fontSize: '0.88rem' }}>Exploração interativa — Par Complexo (Slide 11)</strong>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Arraste o amortecimento ζ para observar o pico de ressonância <MathView math="M_r = \frac{1}{2\zeta\sqrt{1-\zeta^2}}" inline /> e{' '}
                    <MathView math="\omega_r = \omega_n\sqrt{1-2\zeta^2}" inline /> (existe pico se ζ &lt; 0,707).
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.82rem', fontWeight: 700 }}>
                  ζ = {demoZeta.toFixed(2)}
                  <input
                    type="range"
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    value={demoZeta}
                    onChange={e => setDemoZeta(parseFloat(e.target.value))}
                  />
                </label>
              </div>
              <div style={{ fontSize: '0.8rem', marginBottom: '8px', color: 'var(--text)' }}>
                {complexDemoSeries.hasPeak && complexDemoSeries.mrDb !== null && complexDemoSeries.wrRatio !== null ? (
                  <span>
                    Pico de ressonância: <strong>Mr = +{complexDemoSeries.mrDb.toFixed(2)} dB</strong> em{' '}
                    <strong>ωr / ωn = {complexDemoSeries.wrRatio.toFixed(3)}</strong> (sobressinal elevado no degrau).
                  </span>
                ) : (
                  <span>
                    Sem pico de ressonância (ζ ≥ 0,707). Em ω = ωn, o módulo cai para{' '}
                    <strong>{linearToDb(1 / (2 * demoZeta)).toFixed(2)} dB</strong>.
                  </span>
                )}
              </div>
              <BodeChartSvg
                title="Par complexo normalizado (eixo ω / ωn)"
                series={[
                  { id: 'z-cur', label: `ζ = ${demoZeta.toFixed(2)}`, color: '#0d9488', points: complexDemoSeries.cur.points },
                  { id: 'z-ref', label: 'ζ = 0,707 (limite sem pico)', color: '#94a3b8', dashed: true, strokeWidth: 1.5, points: complexDemoSeries.ref0707.points }
                ]}
                wMin={0.01}
                wMax={100}
                markers={[{ w: 1, label: 'ω = ωn', color: '#64748b' }]}
                magRange={[-60, 20]}
                phaseRange={[-180, 0]}
                height={145}
              />
            </div>
          </section>

          {/* 4. Armadilha da Calculadora (Slide 12) + Constantes de Erro (Slides 14–16) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '16px' }}>
            <section style={cardStyle}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>
                Slide 12 • Armadilha da Fase na Calculadora
              </div>
              <h3 style={{ margin: '4px 0 8px 0', fontSize: '1.0rem', color: 'var(--text)' }}>
                Por que somar a fase de cada fator
              </h3>
              <p style={{ margin: '0 0 10px 0', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Em <MathView math="G(s) = \frac{1}{(s+2)(s+4)}" inline />, calcular{' '}
                <MathView math="-\tan^{-1}\!\left(\frac{6\omega}{8-\omega^2}\right)" inline /> devolve apenas ângulos em{' '}
                <MathView math="(-90^\circ, +90^\circ)" inline /> e gera um salto falso em <MathView math="\omega = \sqrt{8}" inline />.
                Regra segura: <MathView math="\angle G = -\tan^{-1}(\omega/2) - \tan^{-1}(\omega/4)" inline />.
              </p>
              <BodeChartSvg
                mode="phase"
                series={[
                  {
                    id: 'ok',
                    label: (
                      <span>
                        Correto: <MathView math="-\tan^{-1}\!\left(\frac{\omega}{2}\right) - \tan^{-1}\!\left(\frac{\omega}{4}\right)" inline />
                      </span>
                    ),
                    color: '#0d9488',
                    points: trapComparison.exact.points
                  },
                  {
                    id: 'err',
                    label: (
                      <span>
                        Errado (calculadora): <MathView math="-\tan^{-1}\!\left(\frac{6\omega}{8-\omega^2}\right)" inline />
                      </span>
                    ),
                    color: '#ea580c',
                    dashed: true,
                    points: trapComparison.wrong
                  }
                ]}
                wMin={0.1}
                wMax={100}
                markers={[{ w: Math.sqrt(8), label: 'ω = √8', color: '#ef4444' }]}
                phaseRange={[-180, 90]}
                height={200}
              />
            </section>

            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                    Slides 14 a 16 • Tipo e Erro Estacionário no Bode
                  </div>
                  <h3 style={{ margin: '4px 0 6px 0', fontSize: '1.0rem', color: 'var(--text)' }}>
                    Leitura de Kp, Kv e Ka na reta prolongada
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => setErrorDemoType(1)}
                    style={{
                      padding: '4px 9px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      borderRadius: '4px',
                      cursor: 'pointer',
                      background: errorDemoType === 1 ? 'var(--primary)' : 'var(--code-bg)',
                      color: errorDemoType === 1 ? '#fff' : 'var(--text)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    Tipo 1 (Kv)
                  </button>
                  <button
                    type="button"
                    onClick={() => setErrorDemoType(2)}
                    style={{
                      padding: '4px 9px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      borderRadius: '4px',
                      cursor: 'pointer',
                      background: errorDemoType === 2 ? 'var(--primary)' : 'var(--code-bg)',
                      color: errorDemoType === 2 ? '#fff' : 'var(--text)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    Tipo 2 (Ka)
                  </button>
                </div>
              </div>
              <p style={{ margin: '0 0 10px 0', fontSize: '0.81rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                Prolongue a reta de baixa frequência até <strong>0 dB</strong> (onde <MathView math="|G| = 1 \Rightarrow \omega^N = K" inline />).
                Leia na <strong>reta tracejada</strong>, não na curva real. Só vale em malha fechada se ela for estável.
              </p>
              <BodeChartSvg
                title={errorDemo.title}
                mode="magnitude"
                series={[
                  { id: 'real', label: 'Curva real |G(jω)|', color: '#0d9488', points: errorDemo.sys.points },
                  { id: 'asym', label: errorDemo.asymLabel, color: '#d97706', dashed: true, points: errorDemo.asym }
                ]}
                wMin={0.1}
                wMax={100}
                markers={errorDemo.markers}
                magRange={[-40, 45]}
                height={185}
              />
            </section>
          </div>

          {/* Tabela Resumo Tipo vs Erro */}
          <section style={cardStyle}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ background: 'var(--code-bg)', textAlign: 'left' }}>
                    <th style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>Inclinação em baixa freq.</th>
                    <th style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>Tipo (N)</th>
                    <th style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>Constante</th>
                    <th style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>Leitura no Bode</th>
                    <th style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>Erro em regime (MF estável)</th>
                  </tr>
                </thead>
                <tbody>
                  {ERROR_CONSTANT_BODE_TABLE.map(row => (
                    <tr key={row.type}>
                      <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)', fontWeight: 600 }}>{row.slope}</td>
                      <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>Tipo {row.type}</td>
                      <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>
                        <MathView math={row.constantLatex} inline />
                      </td>
                      <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>{row.bodeRule}</td>
                      <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>
                        <MathView math={row.essLatex} inline />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 5. Fase Mínima vs Não Mínima + Guia Scilab (Slides 17–18) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '16px' }}>
            <section style={cardStyle}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                Slide 17 • Fase Mínima × Fase Não Mínima
              </div>
              <h3 style={{ margin: '4px 0 8px 0', fontSize: '1.0rem', color: 'var(--text)' }}>
                Mesmo módulo, fases muito diferentes
              </h3>
              <p style={{ margin: '0 0 10px 0', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Sistemas de <strong>fase mínima</strong> não têm polos nem zeros no semiplano direito (SPD). Apenas neles a fase pode ser deduzida diretamente do módulo.
              </p>
              <BodeChartSvg
                series={[
                  {
                    id: 'g1',
                    label: (
                      <span>
                        <MathView math="G_1 = \frac{1+s}{1+0{,}1s}" inline /> — Fase mínima
                      </span>
                    ),
                    color: '#0d9488',
                    points: minPhaseComparison.g1.points
                  },
                  {
                    id: 'g2',
                    label: (
                      <span>
                        <MathView math="G_2 = \frac{1-s}{1+0{,}1s}" inline /> — Fase não mínima
                      </span>
                    ),
                    color: '#ea580c',
                    dashed: true,
                    points: minPhaseComparison.g2.points
                  }
                ]}
                wMin={0.01}
                wMax={1000}
                magRange={[-5, 25]}
                phaseRange={[-180, 90]}
                height={130}
              />
            </section>

            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <div>
                  <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                    Slide 18 • Bode e Valores Pontuais no Scilab
                  </div>
                  <h3 style={{ margin: '4px 0 0 0', fontSize: '1.0rem', color: 'var(--text)' }}>
                    Sem cair na armadilha das unidades (Hz vs rad/s)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    copyCode(
                      'scilab-s18',
                      `s = poly(0, 's');\nG = syslin('c', 40/((s+2)*(s+10)));\n\nscf(0); clf();\nbode(G, 0.01, 100, "rad"); // eixo em rad/s\n\nw = 10; // rad/s\nGw = horner(G.num, %i*w) / horner(G.den, %i*w);\nMdB = 20*log10(abs(Gw))\nfase = atan(imag(Gw), real(Gw))*180/%pi`
                    )
                  }
                  style={{
                    padding: '5px 10px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    borderRadius: '4px',
                    cursor: 'pointer',
                    background: 'var(--code-bg)',
                    color: 'var(--primary)',
                    border: '1px solid var(--card-border)'
                  }}
                >
                  {copiedId === 'scilab-s18' ? 'Copiado' : 'Copiar código'}
                </button>
              </div>
              <pre
                style={{
                  margin: '10px 0',
                  padding: '12px',
                  borderRadius: '6px',
                  background: '#0f172a',
                  color: '#e2e8f0',
                  fontSize: '0.78rem',
                  overflowX: 'auto',
                  lineHeight: 1.5
                }}
              >
{`s = poly(0, 's');
G = syslin('c', 40/((s+2)*(s+10)));

scf(0); clf();
bode(G, 0.01, 100, "rad"); // eixo em rad/s

w = 10;                    // rad/s
Gw = horner(G.num, %i*w) / horner(G.den, %i*w);
MdB = 20*log10(abs(Gw))
fase = atan(imag(Gw), real(Gw))*180/%pi`}
              </pre>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.81rem', color: 'var(--text-muted)' }}>
                <div>
                  <strong style={{ color: '#d97706' }}>Cuidado com Hz:</strong> sem <code>&quot;rad&quot;</code>, <code>bode()</code> usa Hz. Funções{' '}
                  <code>repfreq</code>, <code>g_margin</code> e <code>p_margin</code> devolvem frequência em Hz (<MathView math="\omega = 2\pi f" inline />).
                </div>
                <div>
                  <strong style={{ color: 'var(--primary)' }}>Fase pelo atan(y, x):</strong> fica restrita entre −180° e +180°; abaixo de −180°, confira a continuidade no gráfico.
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* SUB-ABA 2: LABORATÓRIO & EXERCÍCIOS (LISTA LATERAL À ESQUERDA)     */}
      {/* ================================================================== */}
      {subTab === 'pratica' && (
        <P3SidebarWorkspace
          headerLabel="AULA 21 · BODE"
          items={SIDEBAR_ITEMS_21}
          activeId={activeSideId}
          onSelect={id => setActiveSideId(id as SidebarItem21)}
        >
          {activeSideId === 'laboratorio' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <section style={cardStyle}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              {BODE_LAB_PRESETS.map(p => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setLabExpr(p.expr);
                    setLabTestW(p.wTest);
                    setLabAmpX(p.ampX);
                  }}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '4px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: labExpr === p.expr ? 'var(--primary)' : 'var(--code-bg)',
                    color: labExpr === p.expr ? '#fff' : 'var(--text)',
                    border: '1px solid var(--card-border)'
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px', alignItems: 'end' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', gridColumn: 'span 2' }}>
                <strong>Função de Transferência G(s)</strong>
                <input
                  type="text"
                  value={labExpr}
                  onChange={e => setLabExpr(e.target.value)}
                  placeholder="Ex.: 40/((s+2)*(s+10))"
                  style={{
                    padding: '7px 10px',
                    borderRadius: '4px',
                    border: '1px solid var(--card-border)',
                    background: 'var(--code-bg)',
                    color: 'var(--text)',
                    fontFamily: 'monospace',
                    fontSize: '0.88rem'
                  }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                <strong>ω de entrada (rad/s)</strong>
                <input
                  type="number"
                  step="any"
                  min={0.001}
                  value={labTestW}
                  onChange={e => setLabTestW(Math.max(0.001, parseFloat(e.target.value) || 1))}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '4px',
                    border: '1px solid var(--card-border)',
                    background: 'var(--code-bg)',
                    color: 'var(--text)'
                  }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                <strong>Amplitude X</strong>
                <input
                  type="number"
                  step="any"
                  min={0.01}
                  value={labAmpX}
                  onChange={e => setLabAmpX(Math.max(0.01, parseFloat(e.target.value) || 1))}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '4px',
                    border: '1px solid var(--card-border)',
                    background: 'var(--code-bg)',
                    color: 'var(--text)'
                  }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                <strong>Faixa ω (rad/s)</strong>
                <select
                  value={`${labWMin}-${labWMax}`}
                  onChange={e => {
                    const [a, b] = e.target.value.split('-').map(Number);
                    setLabWMin(a);
                    setLabWMax(b);
                  }}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '4px',
                    border: '1px solid var(--card-border)',
                    background: 'var(--code-bg)',
                    color: 'var(--text)'
                  }}
                >
                  <option value="0.01-100">0,01 a 100</option>
                  <option value="0.01-1000">0,01 a 1000</option>
                  <option value="0.1-100">0,1 a 100</option>
                  <option value="0.1-1000">0,1 a 1000</option>
                </select>
              </label>
            </div>

            <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap', fontSize: '0.8rem' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={showAsymptote}
                  onChange={e => setShowAsymptote(e.target.checked)}
                />
                Mostrar reta assintótica de baixa frequência (Kp / Kv / Ka)
              </label>
            </div>
          </section>

          {!labAnalysis.valid ? (
            <section style={{ ...cardStyle, borderColor: '#ef4444', color: '#ef4444', fontSize: '0.86rem' }}>
              {labAnalysis.error || 'Expressão inválida.'}
            </section>
          ) : (
            <>
              {/* Cards de leitura instantânea */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px' }}>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Tipo &amp; Constante de Erro
                  </div>
                  <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--primary)', marginTop: '3px' }}>
                    Tipo {labAnalysis.systemType} · {labAnalysis.errorConstantName} = {labAnalysis.errorConstantValue.toFixed(3)}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Início: {labAnalysis.lowFreqSlopeDbDec} dB/déc · Fim: {labAnalysis.highFreqSlopeDbDec} dB/déc
                  </div>
                </div>

                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Leitura em ω = {labTestW} rad/s
                  </div>
                  {labPoint && (
                    <>
                      <div style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginTop: '3px' }}>
                        {labPoint.magDb.toFixed(2)} dB (×{labPoint.magLinear.toFixed(3)})
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Fase contínua: <strong>{labPoint.phaseDeg.toFixed(1)}°</strong>
                      </div>
                    </>
                  )}
                </div>

                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Fase Mínima &amp; Estabilidade
                  </div>
                  <div style={{ fontSize: '0.92rem', fontWeight: 700, marginTop: '3px', color: labAnalysis.isMinimumPhase ? '#10b981' : '#d97706' }}>
                    {labAnalysis.isMinimumPhase ? 'Fase Mínima' : 'Fase Não Mínima (SPD)'}
                  </div>
                  <div style={{ fontSize: '0.75rem', marginTop: '2px', color: labAnalysis.isClosedLoopStable ? 'var(--text-muted)' : '#ef4444' }}>
                    Malha fechada unitária: <strong>{labAnalysis.isClosedLoopStable ? 'Estável' : 'INSTÁVEL'}</strong>
                  </div>
                </div>

                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
                    Ressonância
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text)', marginTop: '3px' }}>
                    {labAnalysis.resonancePeakDb !== null && labAnalysis.resonanceFreq !== null
                      ? `+${labAnalysis.resonancePeakDb.toFixed(1)} dB em ωr = ${labAnalysis.resonanceFreq.toFixed(2)}`
                      : 'Sem pico de ressonância'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Fase final: {labAnalysis.highFreqPhaseDeg.toFixed(0)}°
                  </div>
                </div>
              </div>

              {/* Saída senoidal em regime */}
              {labPoint && (
                <section style={{ ...cardStyle, background: 'var(--code-bg)' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '4px' }}>
                    Saída Senoidal em Regime Permanente para r(t) = {labAmpX === 1 ? '' : `${labAmpX}·`}sen({labTestW}t)
                  </div>
                  <MathView math={labPoint.yssLatex} block />
                  {!labAnalysis.isOpenLoopStable && (
                    <div style={{ fontSize: '0.78rem', color: '#d97706', marginTop: '4px', textAlign: 'center' }}>
                      Aviso: G(s) possui polo na origem ou no SPD; em malha aberta a resposta senoidal pode apresentar deslocamento constante ou divergência.
                    </div>
                  )}
                </section>
              )}

              {/* Gráfico interativo */}
              <BodeChartSvg
                title={
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span>Diagrama de Bode —</span>
                    <MathView math={`G(s) = ${labLatex.replace(/\\frac\{/g, '\\dfrac{')}`} inline />
                  </span>
                }
                ariaLabel={`Diagrama de Bode de G(s) = ${labExpr}`}
                series={labSeries}
                wMin={labWMin}
                wMax={labWMax}
                markers={[{ w: labTestW, label: `ω = ${labTestW}`, color: '#d97706' }]}
                highlightW={labTestW}
              />

              {/* Fatores identificados + Scilab */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
                <section style={cardStyle}>
                  <strong style={{ fontSize: '0.88rem' }}>Assinaturas identificadas em G(s)</strong>
                  <ul style={{ margin: '8px 0 0 0', paddingLeft: '18px', fontSize: '0.82rem', lineHeight: 1.6 }}>
                    {labAnalysis.factors.map((f, idx) => (
                      <li key={idx}>
                        <strong>{f.label}:</strong> <span style={{ color: 'var(--text-muted)' }}>{f.note}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <strong style={{ fontSize: '0.88rem' }}>Script Scilab Equivalente</strong>
                    <button
                      type="button"
                      onClick={() => copyCode('lab-scilab', labScilabCode)}
                      style={{
                        padding: '4px 10px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        borderRadius: '4px',
                        cursor: 'pointer',
                        background: 'var(--code-bg)',
                        color: 'var(--primary)',
                        border: '1px solid var(--card-border)'
                      }}
                    >
                      {copiedId === 'lab-scilab' ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>
                  <pre
                    style={{
                      margin: 0,
                      padding: '10px',
                      borderRadius: '6px',
                      background: '#0f172a',
                      color: '#e2e8f0',
                      fontSize: '0.76rem',
                      overflowX: 'auto',
                      lineHeight: 1.45
                    }}
                  >
                    {labScilabCode}
                  </pre>
                </section>
              </div>
            </>
          )}
            </div>
          )}

          {activeSideId === 'pratica-scilab' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Atividade: Planta A e Planta B (Slide 19) */}
          <section style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                  Slide 19 • Atividade: Leia as Duas Plantas
                </div>
                <h3 style={{ margin: '3px 0 0 0', fontSize: '1.05rem', color: 'var(--text)' }}>
                  Identificação pelo gráfico + conferência analítica e Scilab
                </h3>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {ACTIVITY_PLANTS.map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePlantId(p.id)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '5px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: activePlantId === p.id ? 'var(--primary)' : 'var(--code-bg)',
                      color: activePlantId === p.id ? '#fff' : 'var(--text)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    {p.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setRevealActivityAnswers(prev => !prev)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '5px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: revealActivityAnswers ? '#0d9488' : 'var(--code-bg)',
                    color: revealActivityAnswers ? '#fff' : 'var(--primary)',
                    border: '1px solid var(--card-border)'
                  }}
                >
                  {revealActivityAnswers ? 'Ocultar gabarito' : 'Revelar gabarito'}
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
              <BodeChartSvg
                title={`${activePlant.name} — Linha tracejada em ω = 5 rad/s`}
                series={[
                  {
                    id: activePlant.id,
                    label: activePlant.name,
                    color: '#0d9488',
                    points: activePlantAnalysis.points
                  }
                ]}
                wMin={activePlant.wMin}
                wMax={activePlant.wMax}
                markers={[{ w: activePlant.testW, label: 'ω = 5', color: '#d97706' }]}
                highlightW={activePlant.testW}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ padding: '12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                  <strong style={{ fontSize: '0.84rem' }}>Roteiro de leitura (Slide 19):</strong>
                  <ol style={{ margin: '6px 0 0 0', paddingLeft: '18px', fontSize: '0.82rem', lineHeight: 1.65 }}>
                    <li>
                      <strong>Qual o tipo?</strong>
                      {revealActivityAnswers && <div style={{ color: 'var(--text-muted)' }}>{activePlant.answers.tipo}</div>}
                    </li>
                    <li>
                      <strong>Kp ou Kv?</strong>
                      {revealActivityAnswers && <div style={{ color: 'var(--text-muted)' }}>{activePlant.answers.constante}</div>}
                    </li>
                    <li>
                      <strong>Há par complexo? ζ alto ou baixo?</strong>
                      {revealActivityAnswers && <div style={{ color: 'var(--text-muted)' }}>{activePlant.answers.parComplexo}</div>}
                    </li>
                    <li>
                      <strong>y(t) para r(t) = sen(5t)?</strong>
                      {revealActivityAnswers && <div style={{ color: 'var(--text-muted)' }}>{activePlant.answers.saidaSen5t}</div>}
                    </li>
                    <li>
                      <strong>Estabilidade &amp; Função de Transferência identificada:</strong>
                      {revealActivityAnswers && (
                        <div style={{ marginTop: '4px' }}>
                          <MathView math={`${activePlant.latex} \\;\\;=\\;\\; ${activePlant.bodeFormLatex}`} block />
                          <div
                            style={{
                              fontSize: '0.79rem',
                              marginTop: '4px',
                              color: activePlant.id === 'planta-b' ? '#ef4444' : '#10b981',
                              fontWeight: 600
                            }}
                          >
                            {activePlant.answers.alertaEstabilidade}
                          </div>
                        </div>
                      )}
                    </li>
                  </ol>
                </div>

                {revealActivityAnswers && (
                  <div style={{ position: 'relative' }}>
                    <button
                      type="button"
                      onClick={() => copyCode(`act-${activePlant.id}`, activePlant.scilabCode)}
                      style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        padding: '3px 8px',
                        fontSize: '0.73rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        background: '#1e293b',
                        color: '#38bdf8',
                        border: '1px solid #334155'
                      }}
                    >
                      {copiedId === `act-${activePlant.id}` ? 'Copiado' : 'Copiar Scilab'}
                    </button>
                    <pre
                      style={{
                        margin: 0,
                        padding: '10px 12px',
                        borderRadius: '6px',
                        background: '#0f172a',
                        color: '#e2e8f0',
                        fontSize: '0.75rem',
                        overflowX: 'auto',
                        lineHeight: 1.45
                      }}
                    >
                      {activePlant.scilabCode}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Prática no Scilab: G1 a G6 (Slide 20) */}
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Slide 20 • Prática no Scilab: Plote e Investigue (G₁ a G₆)
            </div>
            <h3 style={{ margin: '3px 0 10px 0', fontSize: '1.05rem', color: 'var(--text)' }}>
              Comparação das 6 funções de transferência propostas
            </h3>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px', alignItems: 'center' }}>
              {SCILAB_PRACTICE_FTS.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedPracticeId(item.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '5px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: selectedPracticeId === item.id ? 'var(--primary)' : 'var(--code-bg)',
                    color: selectedPracticeId === item.id ? '#fff' : 'var(--text)',
                    border: '1px solid var(--card-border)'
                  }}
                >
                  {item.symbol}
                </button>
              ))}
              {(selectedPracticeId === 'g3' || selectedPracticeId === 'g4') && (
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', marginLeft: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={compareG3G4}
                    onChange={e => setCompareG3G4(e.target.checked)}
                  />
                  Sobrepor G₃ e G₄ (mesmo ωn = 5)
                </label>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
              <BodeChartSvg
                title={
                  compareG3G4 && (activePractice.id === 'g3' || activePractice.id === 'g4')
                    ? 'Comparação G₃ (ζ = 0,2) × G₄ (ζ = 0,8) — mesmo ωn = 5 rad/s'
                    : `${activePractice.symbol} — ${activePractice.whatToLookFor}`
                }
                series={practiceChartSeries}
                wMin={0.1}
                wMax={100}
                markers={activePractice.markers.map(m => ({ ...m, color: '#d97706' }))}
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ padding: '12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                  <MathView math={activePractice.latex} block />
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--primary)', marginTop: '8px' }}>
                    O que procurar no gráfico: {activePractice.whatToLookFor}
                  </div>
                  <p style={{ margin: '6px 0 0 0', fontSize: '0.83rem', color: 'var(--text)', lineHeight: 1.55 }}>
                    {activePractice.findings}
                  </p>
                </div>

                <div style={{ position: 'relative' }}>
                  <button
                    type="button"
                    onClick={() => copyCode(`pr-${activePractice.id}`, activePractice.scilabCode)}
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      padding: '3px 8px',
                      fontSize: '0.73rem',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      background: '#1e293b',
                      color: '#38bdf8',
                      border: '1px solid #334155'
                    }}
                  >
                    {copiedId === `pr-${activePractice.id}` ? 'Copiado' : 'Copiar Scilab'}
                  </button>
                  <pre
                    style={{
                      margin: 0,
                      padding: '10px 12px',
                      borderRadius: '6px',
                      background: '#0f172a',
                      color: '#e2e8f0',
                      fontSize: '0.76rem',
                      overflowX: 'auto',
                      lineHeight: 1.45
                    }}
                  >
                    {activePractice.scilabCode}
                  </pre>
                </div>
              </div>
            </div>
          </section>

            </div>
          )}

          {activeSideId === 'a21-planta-a' && (
            <SingleAlgebraicExerciseView
              key="a21-planta-a"
              badge="AULA 21 · SLIDE 19 · PLANTA A"
              exercise={AULA21_ALGEBRAIC_EXERCISES[0]}
            />
          )}

          {activeSideId === 'a21-planta-b' && (
            <SingleAlgebraicExerciseView
              key="a21-planta-b"
              badge="AULA 21 · SLIDE 19 · PLANTA B"
              exercise={AULA21_ALGEBRAIC_EXERCISES[1]}
            />
          )}
        </P3SidebarWorkspace>
      )}
    </div>
  );
};
