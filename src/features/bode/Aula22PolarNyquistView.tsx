'use client';

import React, { useMemo, useState } from 'react';
import { MathView } from '@/components/MathView';
import { BodeChartSvg } from './BodeChartSvg';
import { PolarNyquistSvg, PolarMarkerPoint } from './PolarNyquistSvg';
import { AULA22_ALGEBRAIC_EXERCISES } from './p3AlgebraicStepsData';
import { P3SidebarItem, P3SidebarWorkspace } from './P3SidebarWorkspace';
import { SingleAlgebraicExerciseView } from './SingleAlgebraicExerciseView';
import { useUrlSyncedParam } from './bodeUrlState';
import { analyzeBodeSystem, evaluateBodeAt } from './bodeEngine';
import { computePolarPoints, computeStabilityMargins } from './frequencyDesignEngine';

type SubTab22 = 'polar' | 'pratica';
type SidebarItem22 = 'nyquist' | 'margens' | 'a22-ex1' | 'a22-ex2';

const SIDEBAR_ITEMS_22: P3SidebarItem[] = [
  { id: 'nyquist', badge: 'NYQ', title: 'Critério de Nyquist (Z = N + P)', subtitle: 'Interativo • P = 0 vs P = 1', group: 'ferramenta' },
  { id: 'margens', badge: 'MAR', title: 'Margens MG & MF + Tarefa', subtitle: 'Interativo • Ajuste de K', group: 'ferramenta' },
  { id: 'a22-ex1', badge: '01', title: 'Exemplo 1 (Slide 11)', subtitle: 'K crítico por Nyquist (P = 0)', group: 'exercicio' },
  { id: 'a22-ex2', badge: '02', title: 'Tarefa (Slide 17)', subtitle: 'Achar K exato para MF = 45°', group: 'exercicio' }
];

const ATIVIDADE2_FTS = [
  {
    id: 'g1',
    name: 'G₁(s)',
    expr: '2/(s+1)',
    latex: 'G_1(s) = \\dfrac{2}{s+1}',
    info: 'Tipo 0 (começa em Re = 2, Im = 0); n − m = 1 (chega à origem por baixo em −90°). Semicírculo de centro 1 e raio 1.'
  },
  {
    id: 'g2',
    name: 'G₂(s)',
    expr: '1/(s*(s+1))',
    latex: 'G_2(s) = \\dfrac{1}{s(s+1)}',
    info: 'Tipo 1 (vem de −j∞ com assíntota vertical Re = −1); n − m = 2 (chega à origem pela esquerda em −180°).'
  },
  {
    id: 'g3',
    name: 'G₃(s)',
    expr: '60/((s+1)*(s+2)*(s+5))',
    latex: 'G_3(s) = \\dfrac{60}{(s+1)(s+2)(s+5)}',
    info: 'Tipo 0 (começa em Re = 6); n − m = 3 (cruza o eixo real negativo e chega à origem por cima em −270° = +90°).'
  },
  {
    id: 'g4',
    name: 'G₄(s)',
    expr: '25/(s^2+2*s+25)',
    latex: 'G_4(s) = \\dfrac{25}{s^2+2s+25}',
    info: 'Tipo 0 (começa em Re = 1); par complexo com ζ = 0,2 cruza o eixo imaginário em −1/(2ζ) = −2,5 (ωn = 5) e chega por −180°.'
  }
];

const ATIVIDADE3_FTS = [
  {
    id: 'a3-g1',
    name: 'G₁(s)',
    expr: '10/(s+2)',
    latex: 'G_1(s) = \\dfrac{10}{s+2} = \\dfrac{5}{1 + 0{,}5s}',
    desafio: 'Centro e raio do semicírculo?',
    resposta: 'Semicírculo no 4º quadrante com centro em (2,5 ; 0) e raio R = 2,5.',
    porque:
      'Toda planta de 1ª ordem na forma K/(1 + sT) desenha um semicírculo no 4º quadrante que vai de (K, 0) até (0, 0). Aqui K = 10/2 = 5, logo o diâmetro vai de Re = 0 até Re = 5 → centro em K/2 = 2,5 e raio R = K/2 = 2,5. No ponto de frequência de corte ω = 2 rad/s, G₁(j2) = 10/(2 + j2) = 2,5 − j2,5 (ponto mais baixo do semicírculo, fase −45°).',
    previsao: 'Início (ω → 0⁺): (5, 0) em 0° (Tipo 0, Kp = 5). Chegada (ω → ∞): origem (0, 0) por baixo em −90° (n − m = 1). Ponto notável: ω = 2 rad/s → 2,5 − j2,5.',
    passos: [
      '1. Polos (valores de s): iguale o denominador a zero → s + 2 = 0 ⇒ s = −2 (1 polo real em −2; nenhum polo na origem ⇒ Tipo 0).',
      '2. Novo G(s) (forma de Bode / constantes de tempo): coloque o 2 em evidência no denominador → (s + 2) = 2(1 + s/2) = 2(1 + 0,5s). Dividindo o 10 de cima por 2: G₁(s) = 5 / (1 + 0,5s) ⇒ ganho DC K = 5 e constante de tempo T = 0,5 s.',
      '3. Substituindo s = jω: para ω = 0 → G₁(j0) = 10/2 = 5 (início). Para ω = 2 → G₁(j2) = 10/(2 + j2) = 10(2 − j2)/(4 + 4) = 2,5 − j2,5. Diâmetro de 0 a 5 ⇒ centro (2,5 ; 0) e raio R = 2,5.'
    ],
    wMin: 0.01,
    wMax: 200,
    showUnitCircle: false,
    markerFreqs: [0.001, 2, 10],
    scilabCode: `s = poly(0, 's');\nG1 = syslin('c', 10/(s+2));\nscf(1); clf(); nyquist(G1, 0.01, 200);`
  },
  {
    id: 'a3-g2',
    name: 'G₂(s)',
    expr: '100/(s*(s+10))',
    latex: 'G_2(s) = \\dfrac{100}{s(s+10)} = \\dfrac{10}{s(1 + 0{,}1s)}',
    desafio: 'Onde fica a assíntota vertical?',
    resposta: 'Assíntota vertical em Re = −1 (à esquerda do eixo imaginário).',
    porque:
      'Para s = jω, G₂(jω) = 100/[jω(10 + jω)] = 100/(−ω² + j10ω). Multiplicando pelo conjugado, a parte real é Re = −100/(ω² + 100). Quando ω → 0⁺, Re → −100/100 = −1 e Im → −∞. Pela fórmula do slide para Tipo 1: Re = Kv·(ΣTz − ΣTp) = 10·(0 − 0,1) = −1.',
    previsao: 'Início (ω → 0⁺): vem de (−1, −∞) ao longo da assíntota vertical Re = −1 (Tipo 1, −90°). Chegada (ω → ∞): origem (0, 0) pela esquerda em −180° (n − m = 2). Ponto notável: ω = 10 rad/s → −0,5 − j0,5.',
    passos: [
      '1. Polos (valores de s): iguale cada fator do denominador a zero → s = 0 (1 polo na origem ⇒ Tipo 1) e s + 10 = 0 ⇒ s = −10.',
      '2. Novo G(s) (forma de constantes de tempo): coloque o 10 em evidência em (s + 10) = 10(1 + 0,1s). Dividindo 100 por 10: G₂(s) = 10 / [s(1 + 0,1s)] ⇒ Kv = 10 e Tp = 0,1 s.',
      '3. Substituindo s = jω: G₂(jω) = 100/[jω(10 + jω)] = 100/(−ω² + j10ω). Multiplicando pelo conjugado (−ω² − j10ω): Re = −100ω²/(ω⁴ + 100ω²) = −100/(ω² + 100). Para ω → 0⁺, Re → −100/100 = −1 (assíntota vertical em Re = −1).'
    ],
    wMin: 0.5,
    wMax: 200,
    showUnitCircle: false,
    markerFreqs: [1, 10, 30],
    scilabCode: `s = poly(0, 's');\nG2 = syslin('c', 100/(s*(s+10)));\nscf(2); clf(); nyquist(G2, 0.5, 200);`
  },
  {
    id: 'a3-g3',
    name: 'G₃(s)',
    expr: '25/(s^2+2*s+25)',
    latex: 'G_3(s) = \\dfrac{25}{s^2 + 2s + 25}',
    desafio: 'Onde cruza o eixo imaginário?',
    resposta: 'Cruza o eixo imaginário negativo em Im = −2,5 (ponto 0 − j2,5), na frequência ω = ωn = 5 rad/s.',
    porque:
      'Comparando s² + 2s + 25 com s² + 2ζωn·s + ωn², temos ωn = 5 rad/s e 2ζ(5) = 2 ⇒ ζ = 0,2. Para s = jω, o denominador é (25 − ω²) + j2ω. O cruzamento no eixo imaginário ocorre quando a parte real zera (25 − ω² = 0 ⇒ ω = 5 rad/s): G₃(j5) = 25/(j10) = −j2,5. Pela fórmula do slide: Im = −1/(2ζ) = −1/(2·0,2) = −2,5.',
    previsao: 'Início (ω → 0⁺): (1, 0) em 0° (Tipo 0, Kp = 1). Cruzamento do eixo Im: (0, −2,5) em ω = 5 rad/s (−90°). Chegada (ω → ∞): origem (0, 0) pela esquerda em −180° (n − m = 2).',
    passos: [
      '1. Polos (valores de s): resolva s² + 2s + 25 = 0 por Bhaskara → Δ = 2² − 4·1·25 = −96 ⇒ s = (−2 ± j√96)/2 = −1 ± j4,899 (par complexo conjugado).',
      '2. Novo G(s) (forma padrão de 2ª ordem): coloque o 25 em evidência no denominador → G₃(s) = 1 / (1 + 2s/25 + s²/25). Comparando com s² + 2ζωn·s + ωn²: ωn = √25 = 5 rad/s e 2ζ(5) = 2 ⇒ ζ = 0,2.',
      '3. Substituindo s = jω: G₃(jω) = 25 / [(25 − ω²) + j2ω]. A parte real zera quando 25 − ω² = 0 ⇒ ω = 5 rad/s. Nesse ponto: G₃(j5) = 25/(j10) = −j2,5 (cruza o eixo imaginário em −2,5).'
    ],
    wMin: 0.01,
    wMax: 100,
    showUnitCircle: false,
    markerFreqs: [0.001, 5, 10],
    scilabCode: `s = poly(0, 's');\nG3 = syslin('c', 25/(s^2 + 2*s + 25));\nscf(3); clf(); nyquist(G3, 0.01, 100);`
  },
  {
    id: 'a3-g4',
    name: 'G₄(s)',
    expr: '25/(s^2+8*s+25)',
    latex: 'G_4(s) = \\dfrac{25}{s^2 + 8s + 25}',
    desafio: 'E agora? Compare com G₃',
    resposta: 'Cruza o eixo imaginário na mesma frequência (ω = 5 rad/s), mas muito mais perto da origem: em Im = −0,625 (4× menor que G₃).',
    porque:
      'Aqui ωn = 5 rad/s continua igual, mas 2ζ(5) = 8 ⇒ ζ = 0,8 (4× mais amortecido que G₃, que tinha ζ = 0,2). Em ω = 5 rad/s: G₄(j5) = 25/(j40) = −j0,625 = −1/(2·0,8). Como o amortecimento ζ é alto (ζ > 0,707), não há pico de ressonância e a curva fica toda encolhida dentro do círculo de raio 1, bem menor que o laço grande de G₃.',
    previsao: 'Início (ω → 0⁺): (1, 0) em 0° (mesmo Kp = 1 de G₃). Cruzamento do eixo Im: (0, −0,625) em ω = 5 rad/s. Chegada (ω → ∞): origem (0, 0) por −180°.',
    passos: [
      '1. Polos (valores de s): resolva s² + 8s + 25 = 0 por Bhaskara → Δ = 8² − 4·1·25 = 64 − 100 = −36 ⇒ s = (−8 ± j6)/2 = −4 ± j3 (par complexo bem mais amortecido que G₃).',
      '2. Novo G(s) (forma padrão): G₄(s) = 1 / (1 + 8s/25 + s²/25). Comparando com s² + 2ζωn·s + ωn²: ωn = 5 rad/s e 2ζ(5) = 8 ⇒ ζ = 0,8 (4× maior que o ζ = 0,2 de G₃).',
      '3. Substituindo s = j5 (onde 25 − ω² = 0): G₄(j5) = 25/(j8·5) = 25/(j40) = −j0,625. Por ter ζ 4× maior, cruza o eixo imaginário 4× mais perto da origem (−0,625 vs −2,5).'
    ],
    wMin: 0.01,
    wMax: 100,
    showUnitCircle: false,
    markerFreqs: [0.001, 5, 10],
    scilabCode: `s = poly(0, 's');\nG4 = syslin('c', 25/(s^2 + 8*s + 25));\nscf(4); clf(); nyquist(G4, 0.01, 100);`
  },
  {
    id: 'a3-g5',
    name: 'G₅(s)',
    expr: '10*(s+1)/(s*(s+10))',
    latex: 'G_5(s) = \\dfrac{10(s+1)}{s(s+10)} = \\dfrac{1 + s}{s(1 + 0{,}1s)}',
    desafio: 'A assíntota fica à esquerda ou à direita?',
    resposta: 'Fica à DIREITA do eixo imaginário, em Re = +0,9.',
    porque:
      'Na forma de constantes de tempo, Kv = 1, Tz = 1 s (zero em −1) e Tp = 0,1 s (polo em −10). Pela fórmula da assíntota vertical de sistemas Tipo 1: Re = Kv·(ΣTz − ΣTp) = 1·(1 − 0,1) = +0,9 > 0. Como o zero (s = −1) é mais lento (mais perto da origem) que o polo (s = −10), ele puxa a curva para o semiplano direito antes de chegar à origem!',
    previsao: 'Início (ω → 0⁺): vem de (+0,9 ; −∞) ao longo da assíntota vertical à direita Re = +0,9 (Tipo 1, −90°). Chegada (ω → ∞): origem (0, 0) por baixo em −90° (n − m = 2 − 1 = 1).',
    passos: [
      '1. Zeros e Polos (valores de s): zero no numerador s + 1 = 0 ⇒ z = −1; polos no denominador s = 0 (Tipo 1) e s + 10 = 0 ⇒ p = −10.',
      '2. Novo G(s) (forma de constantes de tempo): coloque o 10 em evidência em (s + 10) = 10(1 + 0,1s) e corte com o 10 de cima → G₅(s) = 1·(1 + s) / [s(1 + 0,1s)] ⇒ Kv = 1, Tz = 1 s e Tp = 0,1 s.',
      '3. Assíntota vertical (ω → 0⁺): Re = Kv·(Tz − Tp) = 1·(1 − 0,1) = +0,9 > 0. Como o sinal é positivo, a assíntota fica à DIREITA do eixo imaginário.'
    ],
    wMin: 0.15,
    wMax: 200,
    showUnitCircle: false,
    markerFreqs: [0.5, 1, 10],
    scilabCode: `s = poly(0, 's');\nG5 = syslin('c', 10*(s+1)/(s*(s+10)));\nscf(5); clf(); nyquist(G5, 0.15, 200);`
  },
  {
    id: 'a3-g6',
    name: 'G₆(s)',
    expr: '(1-s)/(1+s)',
    latex: 'G_6(s) = \\dfrac{1 - s}{1 + s}',
    desafio: 'Por que a curva é um semicírculo de raio 1?',
    resposta: 'Porque é um filtro passa-tudo: |G₆(jω)| = 1 para TODA frequência ω, enquanto a fase varia de 0° até −180°.',
    porque:
      'Substituindo s = jω: |G₆(jω)| = |1 − jω| / |1 + jω| = √(1 + ω²) / √(1 + ω²) = 1 (distância constante igual a 1 da origem!). Já a fase é ∠G₆(jω) = −atan(ω) − atan(ω) = −2·atan(ω): começa em 0° no ponto (1, 0), passa por −90° no ponto (0, −1) em ω = 1 rad/s e termina em −180° no ponto (−1, 0) quando ω → ∞ — percorrendo exatamente o semicírculo inferior de raio 1 centrado na origem.',
    previsao: 'Início (ω = 0): (+1, 0) em 0°. Ponto médio (ω = 1 rad/s): (0, −1) em −90°. Chegada (ω → ∞): (−1, 0) em −180° (n − m = 0, não vai à origem!).',
    passos: [
      '1. Zeros e Polos (valores de s): zero em 1 − s = 0 ⇒ z = +1 (no semiplano direito — fase não mínima!); polo em 1 + s = 0 ⇒ p = −1 (espelhado no semiplano esquerdo).',
      '2. Novo G(s): já está na forma de constantes de tempo G₆(s) = (1 − s)/(1 + s), com ganho DC K = 1.',
      '3. Substituindo s = jω: módulo |G₆(jω)| = |1 − jω|/|1 + jω| = √(1 + ω²)/√(1 + ω²) = 1 (constante = raio 1!). Fase ∠G₆(jω) = −atan(ω) − atan(ω) = −2·atan(ω), indo de 0° em ω = 0 até −180° em ω → ∞.'
    ],
    wMin: 0.01,
    wMax: 200,
    showUnitCircle: true,
    markerFreqs: [0.001, 1, 100],
    scilabCode: `s = poly(0, 's');\nG6 = syslin('c', (1-s)/(1+s));\nscf(6); clf(); nyquist(G6, 0.01, 200);`
  }
];

const TAREFA_K_VALUES = [12, 24, 48, 120];

export const Aula22PolarNyquistView: React.FC = () => {
  const [subTab, setSubTab] = useUrlSyncedParam<SubTab22>('sub', 'polar', ['polar', 'pratica']);
  const [activeSideId, setActiveSideId] = useUrlSyncedParam<SidebarItem22>('item', 'nyquist', [
    'nyquist',
    'margens',
    'a22-ex1',
    'a22-ex2'
  ]);
  const [selectedAtiv2, setSelectedAtiv2] = useState<string>('g1');
  const [selectedAtiv3, setSelectedAtiv3] = useState<string>('a3-g1');
  const [nyquistEx1K, setNyquistEx1K] = useState<number>(100);
  const [nyquistEx2K, setNyquistEx2K] = useState<number>(2.0);
  const [margensK, setMargensK] = useState<number>(24);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // --- Polar: Atividade 1 (Slide 5-6): G = 40/[(s+2)(s+10)] ---
  const polarWarmupPts = useMemo(() => computePolarPoints('40/((s+2)*(s+10))', 0.01, 200, 300), []);
  const polarWarmupMarkers: PolarMarkerPoint[] = useMemo(() => {
    const freqs = [0.001, 1, 2, 5, 10, 20];
    return freqs
      .map(w => {
        const ev = evaluateBodeAt('40/((s+2)*(s+10))', w);
        if (!ev) return null;
        const rad = (ev.phaseDeg * Math.PI) / 180;
        return {
          w,
          re: ev.magLinear * Math.cos(rad),
          im: ev.magLinear * Math.sin(rad),
          label: w < 0.01 ? 'ω=0' : `ω=${w}`,
          color: w === 2 ? '#d97706' : '#0284c7',
          drawVector: w === 2 || w === 5
        };
      })
      .filter(Boolean) as PolarMarkerPoint[];
  }, []);

  // --- Polar: Atividade 2 ---
  const ativ2Item = ATIVIDADE2_FTS.find(x => x.id === selectedAtiv2) || ATIVIDADE2_FTS[0];
  const ativ2Pts = useMemo(() => computePolarPoints(ativ2Item.expr, 0.15, 100, 300), [ativ2Item]);

  // --- Polar: Atividade 3 (Slide 13 — G1 a G6) ---
  const ativ3Item = ATIVIDADE3_FTS.find(x => x.id === selectedAtiv3) || ATIVIDADE3_FTS[0];
  const ativ3Pts = useMemo(
    () => computePolarPoints(ativ3Item.expr, ativ3Item.wMin, ativ3Item.wMax, 320),
    [ativ3Item]
  );
  const ativ3Markers: PolarMarkerPoint[] = useMemo(() => {
    return ativ3Item.markerFreqs
      .map(w => {
        const ev = evaluateBodeAt(ativ3Item.expr, w);
        if (!ev) return null;
        const rad = (ev.phaseDeg * Math.PI) / 180;
        return {
          w,
          re: ev.magLinear * Math.cos(rad),
          im: ev.magLinear * Math.sin(rad),
          label: w < 0.01 ? 'ω=0' : `ω=${w}`,
          color: w === 5 || w === 2 || w === 1 ? '#d97706' : '#0284c7',
          drawVector: w === 5 || w === 2 || w === 1
        };
      })
      .filter(Boolean) as PolarMarkerPoint[];
  }, [ativ3Item]);

  // --- Nyquist Exemplo 1: L = K/[(s+1)(s+2)(s+5)], Kcrit = 126 ---
  const ex1Expr = `${nyquistEx1K}/((s+1)*(s+2)*(s+5))`;
  const ex1Pts = useMemo(() => computePolarPoints(ex1Expr, 0.01, 80, 280), [ex1Expr]);
  const ex1Margins = useMemo(() => computeStabilityMargins(ex1Expr), [ex1Expr]);

  // --- Nyquist Exemplo 2: L = K/(s-1), P = 1 ---
  const ex2Expr = `${nyquistEx2K}/(s-1)`;
  const ex2Pts = useMemo(() => computePolarPoints(ex2Expr, 0.01, 80, 260), [ex2Expr]);
  const ex2Margins = useMemo(() => computeStabilityMargins(ex2Expr), [ex2Expr]);

  // --- Margens de Estabilidade: L = K/[s(s+2)(s+10)] (Slide 13-17) ---
  const margensExpr = `${margensK}/(s*(s+2)*(s+10))`;
  const margensBode = useMemo(() => analyzeBodeSystem(margensExpr, 0.1, 100, 260), [margensExpr]);
  const margensPolar = useMemo(() => computePolarPoints(margensExpr, 0.4, 80, 260), [margensExpr]);
  const margensData = useMemo(() => computeStabilityMargins(margensExpr), [margensExpr]);

  const tarefaRows = useMemo(() => {
    return TAREFA_K_VALUES.map(k => {
      const m = computeStabilityMargins(`${k}/(s*(s+2)*(s+10))`);
      return { k, m };
    });
  }, []);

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
              Aula 22 • Gráfico Polar, Critério de Nyquist e Margens de Estabilidade
            </span>
            <h2 style={{ margin: '2px 0 0 0', fontSize: '1.18rem', color: 'var(--text)' }}>
              Do Gráfico Polar ao Critério de Nyquist (Z = N + P) e Margens MG / MF
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(
              [
                ['polar', 'Gráfico Polar (Slides 1–14)'],
                ['pratica', 'Nyquist, Margens & Exercícios']
              ] as [SubTab22, string][]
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

      {/* SUB-ABA 1: GRÁFICO POLAR */}
      {subTab === 'polar' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            <section style={cardStyle}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                Slides 3 a 6 • Cada ω vira um vetor
              </div>
              <h3 style={{ margin: '4px 0 8px 0', fontSize: '1.02rem' }}>
                Atividade 1: do Bode para o Polar
              </h3>
              <p style={{ margin: '0 0 10px 0', fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Para <MathView math="G(s) = \dfrac{40}{(s+2)(s+10)}" inline />, o vetor <MathView math="G(j\omega) = |G(j\omega)|\angle G(j\omega)" inline /> encolhe e gira no sentido horário conforme <MathView math="\omega" inline /> cresce.
              </p>
              <PolarNyquistSvg
                title={<MathView math="G(s) = \dfrac{40}{(s+2)(s+10)} \;\;(\omega = 0, 1, 2, 5, 10, 20\text{ rad/s})" inline />}
                points={polarWarmupPts}
                showUnitCircle={false}
                showCriticalPoint={false}
                markedPoints={polarWarmupMarkers}
              />
            </section>

            <section style={cardStyle}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                Slides 7 a 10 • Prever o Formato da Curva
              </div>
              <h3 style={{ margin: '4px 0 10px 0', fontSize: '1.02rem' }}>
                Início pelo Tipo (ω → 0) e Chegada por n − m (ω → ∞)
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--code-bg)', textAlign: 'left' }}>
                      <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Tipo</th>
                      <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Início (ω → 0)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>0</td><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Eixo real em K</td></tr>
                    <tr><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>1</td><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>∞ em −90° (assíntota vertical)</td></tr>
                    <tr><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>2</td><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>∞ em −180°</td></tr>
                  </tbody>
                </table>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--code-bg)', textAlign: 'left' }}>
                      <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>n − m</th>
                      <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Chegada à origem</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>1</td><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Por baixo (−90°)</td></tr>
                    <tr><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>2</td><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Pela esquerda (−180°)</td></tr>
                    <tr><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>3</td><td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Por cima (−270° = +90°)</td></tr>
                  </tbody>
                </table>
              </div>

              <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', fontSize: '0.81rem', lineHeight: 1.55 }}>
                <div>
                  <strong>Semicírculo (1ª ordem):</strong> <MathView math="G(s) = \dfrac{K}{1+sT}" inline /> desenha um semicírculo no 4º quadrante com centro <MathView math="\dfrac{K}{2}" inline /> e raio <MathView math="\dfrac{K}{2}" inline />.
                </div>
                <div style={{ marginTop: '6px' }}>
                  <strong>Assíntota vertical (Tipo 1):</strong> <MathView math="\operatorname{Re} \to K\left(\sum T_z - \sum T_p\right)" inline /> (ex.: <MathView math="\dfrac{1}{s(Ts+1)} \Rightarrow \operatorname{Re} = -T" inline />).
                </div>
                <div style={{ marginTop: '6px' }}>
                  <strong>Par complexo (Slide 10):</strong> em <MathView math="\omega = \omega_n" inline />, a curva cruza o eixo imaginário negativo em <MathView math="-\dfrac{1}{2\zeta}" inline /> (quanto menor <MathView math="\zeta" inline />, mais longe da origem).
                </div>
              </div>
            </section>
          </div>

          {/* Atividade 2: 4 FTs */}
          <section style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
              <div>
                <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                  Slide 11 • Atividade 2: Qual gráfico é de qual FT?
                </div>
                <h3 style={{ margin: '3px 0 0 0', fontSize: '1.02rem' }}>Reconhecimento por Tipo e Excesso de Polos (n − m)</h3>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {ATIVIDADE2_FTS.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedAtiv2(item.id)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '4px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: selectedAtiv2 === item.id ? 'var(--primary)' : 'var(--code-bg)',
                      color: selectedAtiv2 === item.id ? '#fff' : 'var(--text)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px', alignItems: 'center' }}>
              <PolarNyquistSvg
                title={<MathView math={ativ2Item.latex} inline />}
                points={ativ2Pts}
                showUnitCircle={false}
                showCriticalPoint={false}
              />
              <div style={{ padding: '14px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', fontSize: '0.84rem', lineHeight: 1.6 }}>
                <MathView math={ativ2Item.latex} block />
                <p style={{ margin: '10px 0 0 0', color: 'var(--text)' }}>{ativ2Item.info}</p>
              </div>
            </div>
          </section>

          {/* Atividade 3: para casa (Slide 13 — G1 a G6) */}
          <section style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                  Slide 13 • Atividade 3: Para Casa (Gráfico Polar de G₁ a G₆)
                </div>
                <h3 style={{ margin: '3px 0 0 0', fontSize: '1.02rem' }}>
                  Previsão (Início, Chegada, Pontos Notáveis) e Resposta de Cada Desafio
                </h3>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {ATIVIDADE3_FTS.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedAtiv3(item.id)}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '4px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: selectedAtiv3 === item.id ? 'var(--primary)' : 'var(--code-bg)',
                      color: selectedAtiv3 === item.id ? '#fff' : 'var(--text)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px', alignItems: 'start' }}>
              <PolarNyquistSvg
                title={<MathView math={ativ3Item.latex} inline />}
                points={ativ3Pts}
                markedPoints={ativ3Markers}
                showUnitCircle={ativ3Item.showUnitCircle}
                showCriticalPoint={false}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ padding: '12px 14px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', fontSize: '0.84rem', lineHeight: 1.55 }}>
                  <MathView math={ativ3Item.latex} block />
                  <div style={{ marginTop: '10px', padding: '8px 10px', borderRadius: '5px', background: 'rgba(14,165,233,0.08)', borderLeft: '3px solid var(--primary)' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                      Desafio: {ativ3Item.desafio}
                    </div>
                    <div style={{ marginTop: '4px', fontWeight: 700, color: 'var(--text)' }}>
                      {ativ3Item.resposta}
                    </div>
                  </div>
                  <p style={{ margin: '10px 0 0 0', color: 'var(--text)' }}>
                    <strong>Por quê?</strong> {ativ3Item.porque}
                  </p>
                  <div style={{ marginTop: '10px', padding: '10px 12px', borderRadius: '6px', background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase', marginBottom: '6px' }}>
                      Passo a Passo (Polos / s, Novo G(s) e s = jω)
                    </div>
                    <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '0.8rem', color: 'var(--text)' }}>
                      {ativ3Item.passos.map((passo, idx) => (
                        <li key={idx}>{passo.replace(/^\d+\.\s*/, '')}</li>
                      ))}
                    </ol>
                  </div>
                  <p style={{ margin: '8px 0 0 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    <strong>Previsão (início / chegada / pontos notáveis):</strong> {ativ3Item.previsao}
                  </p>
                </div>

                <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Conferência no Scilab ({ativ3Item.name})
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCode(ativ3Item.id, ativ3Item.scilabCode)}
                      style={{
                        padding: '3px 8px',
                        fontSize: '0.73rem',
                        borderRadius: '4px',
                        border: '1px solid var(--card-border)',
                        background: 'var(--card-bg)',
                        color: 'var(--text)',
                        cursor: 'pointer'
                      }}
                    >
                      {copiedId === ativ3Item.id ? 'Copiado!' : 'Copiar Scilab'}
                    </button>
                  </div>
                  <pre style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text)', overflowX: 'auto' }}>{ativ3Item.scilabCode}</pre>
                </div>
              </div>
            </div>

            {/* Tabela resumo clicável de todos os 6 desafios */}
            <div style={{ marginTop: '14px', overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ background: 'var(--code-bg)', textAlign: 'left' }}>
                    <th style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>FT</th>
                    <th style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>Desafio (Slide 13)</th>
                    <th style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>Resposta Direta</th>
                  </tr>
                </thead>
                <tbody>
                  {ATIVIDADE3_FTS.map(item => (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedAtiv3(item.id)}
                      style={{
                        cursor: 'pointer',
                        background: selectedAtiv3 === item.id ? 'rgba(14,165,233,0.1)' : 'transparent'
                      }}
                    >
                      <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        {item.name}
                      </td>
                      <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)' }}>
                        {item.desafio}
                      </td>
                      <td style={{ padding: '7px 10px', borderBottom: '1px solid var(--card-border)', color: 'var(--text-muted)' }}>
                        {item.resposta}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* SUB-ABA 2: NYQUIST, MARGENS & EXERCÍCIOS (LISTA LATERAL À ESQUERDA) */}
      {subTab === 'pratica' && (
        <P3SidebarWorkspace
          headerLabel="AULA 22 · NYQUIST"
          items={SIDEBAR_ITEMS_22}
          activeId={activeSideId}
          onSelect={id => setActiveSideId(id as SidebarItem22)}
        >
          {activeSideId === 'nyquist' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Slides 4 a 10 • Princípio do Argumento e Critério de Estabilidade de Nyquist
            </div>
            <div style={{ padding: '10px 14px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', margin: '10px 0' }}>
              <MathView math="Z = N + P" block />
              <div style={{ fontSize: '0.81rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '4px' }}>
                <strong>Z</strong>: polos de malha fechada no SPD (queremos <strong>Z = 0</strong>) · <strong>N</strong>: voltas horárias (+) ou anti-horárias (−) de <MathView math="L(j\omega)" inline /> em torno de <MathView math="-1" inline /> · <strong>P</strong>: polos de malha aberta no SPD.
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px', fontSize: '0.82rem' }}>
              <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <strong>Malha aberta estável (P = 0):</strong> <MathView math="Z = N" inline />. A curva de Nyquist <strong>não pode envolver</strong> o ponto <MathView math="-1" inline />.
              </div>
              <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <strong>Malha aberta instável (P &gt; 0):</strong> para <MathView math="Z = 0" inline />, exige <MathView math="N = -P" inline /> (<strong>P voltas anti-horárias</strong> em torno de <MathView math="-1" inline />).
              </div>
            </div>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '16px' }}>
            {/* Exemplo 1: P = 0 */}
            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                <div>
                  <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                    Exemplo 1 (Slide 11) • Malha Aberta Estável (P = 0)
                  </div>
                  <div style={{ marginTop: '3px' }}>
                    <MathView math={`L(s) = \\dfrac{${nyquistEx1K}}{(s+1)(s+2)(s+5)}`} inline />
                  </div>
                </div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  K = {nyquistEx1K}
                  <input type="range" min={20} max={220} step={2} value={nyquistEx1K} onChange={e => setNyquistEx1K(Number(e.target.value))} />
                </label>
              </div>
              <div
                style={{
                  padding: '8px 10px',
                  marginBottom: '8px',
                  borderRadius: '5px',
                  background: 'var(--code-bg)',
                  border: `1px solid ${ex1Margins.isClosedLoopStable ? '#10b981' : '#ef4444'}`,
                  fontSize: '0.8rem'
                }}
              >
                Cruza eixo real em <MathView math={`-\\dfrac{K}{126} = -${(nyquistEx1K / 126).toFixed(2)}`} inline /> ·{' '}
                <strong>P = {ex1Margins.openLoopRhpPolesP}</strong>, <strong>N = {ex1Margins.nyquistEncirclementsN}</strong>,{' '}
                <strong>Z = {ex1Margins.closedLoopRhpPolesZ}</strong> →{' '}
                <strong style={{ color: ex1Margins.isClosedLoopStable ? '#10b981' : '#ef4444' }}>
                  {ex1Margins.isClosedLoopStable ? 'Malha Fechada ESTÁVEL (K < 126)' : 'Malha Fechada INSTÁVEL (K > 126)'}
                </strong>
              </div>
              <PolarNyquistSvg points={ex1Pts} showMirror showUnitCircle showCriticalPoint bounds={2.2} height={280} />
            </section>

            {/* Exemplo 2: P = 1 */}
            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                <div>
                  <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>
                    Exemplo 2 (Slide 12) • Malha Aberta Instável (P = 1)
                  </div>
                  <div style={{ marginTop: '3px' }}>
                    <MathView math={`L(s) = \\dfrac{${nyquistEx2K.toFixed(1)}}{s - 1}`} inline />
                  </div>
                </div>
                <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  K = {nyquistEx2K.toFixed(1)}
                  <input type="range" min={0.2} max={3.0} step={0.1} value={nyquistEx2K} onChange={e => setNyquistEx2K(Number(e.target.value))} />
                </label>
              </div>
              <div
                style={{
                  padding: '8px 10px',
                  marginBottom: '8px',
                  borderRadius: '5px',
                  background: 'var(--code-bg)',
                  border: `1px solid ${ex2Margins.isClosedLoopStable ? '#10b981' : '#ef4444'}`,
                  fontSize: '0.8rem'
                }}
              >
                Polo MA em +1: <strong>P = {ex2Margins.openLoopRhpPolesP}</strong>, <strong>N = {ex2Margins.nyquistEncirclementsN}</strong>,{' '}
                <strong>Z = {ex2Margins.closedLoopRhpPolesZ}</strong> →{' '}
                <strong style={{ color: ex2Margins.isClosedLoopStable ? '#10b981' : '#ef4444' }}>
                  {ex2Margins.isClosedLoopStable ? 'ESTÁVEL (envolve −1 anti-horário: K > 1)' : 'INSTÁVEL (não envolve −1: K ≤ 1)'}
                </strong>
              </div>
              <PolarNyquistSvg points={ex2Pts} showMirror showUnitCircle showCriticalPoint bounds={3.2} height={280} />
            </section>
          </div>
            </div>
          )}

          {activeSideId === 'margens' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <section style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                  Slides 13 a 17 • Distância até o Ponto −1 no Nyquist e no Bode
                </div>
                <div style={{ marginTop: '4px' }}>
                  <MathView math={`L(s) = \\dfrac{${margensK}}{s(s+2)(s+10)}`} inline />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                {[12, 24, 48, 120, 240].map(k => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setMargensK(k)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '4px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: margensK === k ? 'var(--primary)' : 'var(--code-bg)',
                      color: margensK === k ? '#fff' : 'var(--text)',
                      border: '1px solid var(--card-border)'
                    }}
                  >
                    K = {k}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px', marginBottom: '14px' }}>
              <div style={{ padding: '10px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>MARGEM DE GANHO (MG)</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: (margensData.gainMarginDb ?? 0) > 6 ? '#10b981' : '#ef4444' }}>
                  {margensData.gainMarginDb !== null && Number.isFinite(margensData.gainMarginDb)
                    ? `${margensData.gainMarginDb.toFixed(1)} dB (×${margensData.gainMarginLinear?.toFixed(2)})`
                    : '∞'}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  em ω₁₈₀ = {margensData.w180?.toFixed(2) ?? '—'} rad/s
                </div>
              </div>
              <div style={{ padding: '10px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>MARGEM DE FASE (MF)</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: (margensData.phaseMarginDeg ?? 0) >= 30 ? '#10b981' : '#ef4444' }}>
                  {margensData.phaseMarginDeg !== null ? `${margensData.phaseMarginDeg.toFixed(1)}°` : '—'}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  em ωc = {margensData.wc?.toFixed(2) ?? '—'} rad/s
                </div>
              </div>
              <div style={{ padding: '10px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>ESTABILIDADE MF</div>
                <div style={{ fontSize: '0.96rem', fontWeight: 800, color: margensData.isClosedLoopStable ? '#10b981' : '#ef4444', marginTop: '2px' }}>
                  {margensData.isClosedLoopStable ? 'Estável (Z = 0)' : `Instável (Z = ${margensData.closedLoopRhpPolesZ})`}
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                  Regra prática: MG ≥ 6 dB e MF ∈ [30°, 60°]
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
              <BodeChartSvg
                title={<MathView math={`L(s) = \\dfrac{${margensK}}{s(s+2)(s+10)}`} inline />}
                series={[{ id: 'm-bode', label: 'L(jω)', color: '#0d9488', points: margensBode.points }]}
                wMin={0.1}
                wMax={100}
                markers={[
                  ...(margensData.wc ? [{ w: margensData.wc, label: `ωc = ${margensData.wc.toFixed(2)}`, color: '#0284c7' }] : []),
                  ...(margensData.w180 ? [{ w: margensData.w180, label: `ω₁₈₀ = ${margensData.w180.toFixed(2)}`, color: '#d97706' }] : [])
                ]}
              />
              <PolarNyquistSvg
                title={<MathView math={`\\text{Nyquist de } L(s) = \\dfrac{${margensK}}{s(s+2)(s+10)}`} inline />}
                points={margensPolar}
                showMirror
                showUnitCircle
                showCriticalPoint
                bounds={2.2}
                height={330}
              />
            </div>
          </section>

          {/* Tabela da Tarefa + Scilab (Slides 16–17) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            <section style={cardStyle}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                Slide 17 • Tarefa: tarefa_margens.sce
              </div>
              <h3 style={{ margin: '4px 0 8px 0', fontSize: '0.98rem' }}>
                Comparação para K = 12, 24, 48 e 120
              </h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.81rem' }}>
                <thead>
                  <tr style={{ background: 'var(--code-bg)', textAlign: 'left' }}>
                    <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>K</th>
                    <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>ωc (rad/s)</th>
                    <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>MF (°)</th>
                    <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>MG (dB)</th>
                  </tr>
                </thead>
                <tbody>
                  {tarefaRows.map(({ k, m }) => (
                    <tr key={k}>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)', fontWeight: 700 }}>{k}</td>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>{m.wc?.toFixed(2) ?? '—'}</td>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>{m.phaseMarginDeg?.toFixed(1) ?? '—'}°</td>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>{m.gainMarginDb?.toFixed(1) ?? '—'} dB</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ fontSize: '0.79rem', color: 'var(--text-muted)', marginTop: '8px' }}>
                Nota (conferida no Scilab): para obter exatamente <strong>MF = 45°</strong> nesta planta, <MathView math="\omega_c = -6 + \sqrt{56} = 1{,}483\text{ rad/s}" inline /> e <strong>K = 37,33</strong>.
              </div>
            </section>

            <section style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <strong style={{ fontSize: '0.88rem' }}>Margens e Nyquist no Scilab (Slide 16)</strong>
                <button
                  type="button"
                  onClick={() =>
                    copyCode(
                      'scilab-a22',
                      `s = poly(0, 's');\nL = syslin('c', 24/(s*(s+2)*(s+10)));\nshow_margins(L);            // Bode com MG e MF\nshow_margins(L, 'nyquist'); // no Nyquist\n[mg, fg] = g_margin(L)      // mg em dB, fg em Hz!\n[mf, ff] = p_margin(L)      // mf em graus, ff em Hz!\nwg = 2*%pi*fg; wf = 2*%pi*ff // rad/s`
                    )
                  }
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
                  {copiedId === 'scilab-a22' ? 'Copiado' : 'Copiar'}
                </button>
              </div>
              <pre style={{ margin: 0, padding: '10px 12px', borderRadius: '6px', background: '#0f172a', color: '#e2e8f0', fontSize: '0.76rem', overflowX: 'auto', lineHeight: 1.5 }}>
{`s = poly(0, 's');
L = syslin('c', 24/(s*(s+2)*(s+10)));
show_margins(L);            // Bode com MG e MF
show_margins(L, 'nyquist'); // no Nyquist
[mg, fg] = g_margin(L)      // mg em dB, fg em Hz!
[mf, ff] = p_margin(L)      // mf em graus, ff em Hz!
wg = 2*%pi*fg; wf = 2*%pi*ff // rad/s`}
              </pre>
            </section>
          </div>

            </div>
          )}

          {activeSideId === 'a22-ex1' && (
            <SingleAlgebraicExerciseView
              key="a22-ex1"
              badge="AULA 22 · SLIDE 11 · NYQUIST"
              exercise={AULA22_ALGEBRAIC_EXERCISES[0]}
            />
          )}

          {activeSideId === 'a22-ex2' && (
            <SingleAlgebraicExerciseView
              key="a22-ex2"
              badge="AULA 22 · SLIDE 17 · TAREFA MARGENS"
              exercise={AULA22_ALGEBRAIC_EXERCISES[1]}
            />
          )}
        </P3SidebarWorkspace>
      )}
    </div>
  );
};
