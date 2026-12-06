/**
 * Memorial Algébrico Passo a Passo de Todos os Exercícios da P3 (Aulas 21 a 24)
 * - Passos SEMPRE separados (nunca agrupados).
 * - Cada grandeza em sua própria linha: Fórmula simbólica = Substituição = Resultado.
 * - Todas as frações em formato vertical LaTeX (\dfrac{...}{...}).
 * - Todos os valores conferidos no Scilab 2027.0.0.
 */

export interface AlgebraicStepItem {
  stepTitle: string;
  explanation: string;
  latex?: string;
  equations?: string[];
}

export interface ExerciseBodeConfig {
  /** Expressão da planta pura (K = 1) para o 1º Bode (leitura do Passo 2) */
  plantExpr: string;
  plantLabel?: string;
  /** Frequência de leitura destacada no 1º Bode (ex.: ωc,des ou ωc) */
  markerW: number;
  markerLabel: string;
  /** Índice do passo (0-based) acima do qual o 1º Bode será inserido */
  insertBeforeStepIndex: number;
  /** Expressão opcional da malha compensada L(s) = C(s)G(s) para o 2º Bode ao final */
  compensatedExpr?: string;
  compensatedLabel?: string;
  wMin?: number;
  wMax?: number;
}

export interface SolvedAlgebraicExercise {
  id: string;
  title: string;
  statementLatex: string;
  scilabVerifiedNote: string;
  bodeConfig?: ExerciseBodeConfig;
  /** Caminho do script .m no repositório GitHub para abrir direto no MATLAB Online */
  matlabFile?: string;
  steps: AlgebraicStepItem[];
}

export const AULA21_ALGEBRAIC_EXERCISES: SolvedAlgebraicExercise[] = [
  {
    id: 'a21-planta-a',
    matlabFile: 'matlab/a21_planta_a.m',
    title: 'Aula 21 · Atividade (Slide 19) — Planta A',
    statementLatex: 'G_A(s) = \\dfrac{20}{(s+1)(s+10)} = \\dfrac{2}{(1+s)\\left(1+\\dfrac{s}{10}\\right)}, \\qquad r(t) = \\operatorname{sen}(5t)',
    scilabVerifiedNote: 'Scilab 2027: |G_A(j5)| = 0,3508 (−9,10 dB), ∠G_A(j5) = −105,26°.',
    bodeConfig: {
      plantExpr: '20/((s+1)*(s+10))',
      plantLabel: 'G_A(s) = 20 / [(s+1)(s+10)]',
      markerW: 5,
      markerLabel: 'ω = 5 rad/s',
      insertBeforeStepIndex: 1
    },
    steps: [
      {
        stepTitle: 'Passo 1 — Tipo do Sistema e Ganho DC (Kp)',
        explanation: 'Sem polo na origem (N = 0 → Tipo 0). Calculando o ganho em baixa frequência e o patamar em dB:',
        equations: [
          'K_p = \\lim_{s\\to 0} G_A(s) = \\dfrac{20}{(0+1)(0+10)} = \\dfrac{20}{10} = 2',
          'M_0 = 20\\log_{10}(K_p) = 20\\log_{10}(2) = +6{,}02\\text{ dB}',
          'e_{\\text{degrau}} = \\dfrac{1}{1 + K_p} = \\dfrac{1}{1 + 2} = 0{,}333'
        ]
      },
      {
        stepTitle: 'Passo 2 — Módulo em ω = 5 rad/s',
        explanation: 'Substituindo s = j5 na função de transferência e calculando o módulo de cada fator:',
        equations: [
          '|G_A(j\\omega)| = \\dfrac{20}{\\sqrt{1^2 + \\omega^2}\\,\\sqrt{10^2 + \\omega^2}}',
          '|G_A(j5)| = \\dfrac{20}{\\sqrt{1 + 25}\\,\\sqrt{100 + 25}} = \\dfrac{20}{5{,}099 \\cdot 11{,}180} = 0{,}3508',
          'M_{\\text{dB}} = 20\\log_{10}(0{,}3508) = -9{,}10\\text{ dB}'
        ]
      },
      {
        stepTitle: 'Passo 3 — Fase em ω = 5 rad/s (soma de fatores)',
        explanation: 'Somando a contribuição de fase de cada polo real separadamente:',
        equations: [
          '\\angle G_A(j\\omega) = -\\arctan\\!\\left(\\dfrac{\\omega}{1}\\right) - \\arctan\\!\\left(\\dfrac{\\omega}{10}\\right)',
          '\\angle G_A(j5) = -\\arctan(5) - \\arctan(0{,}5) = -78{,}69^\\circ - 26{,}57^\\circ = -105{,}26^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 4 — Saída Senoidal em Regime Permanente',
        explanation: 'Aplicando y_ss(t) = X·|G(jω)|·sen(ωt + ∠G(jω)) com X = 1:',
        equations: [
          'y_{ss}(t) = 0{,}351\\operatorname{sen}(5t - 105{,}3^\\circ)'
        ]
      }
    ]
  },
  {
    id: 'a21-planta-b',
    matlabFile: 'matlab/a21_planta_b.m',
    title: 'Aula 21 · Atividade (Slide 19) — Planta B (Instável em MF)',
    statementLatex: 'G_B(s) = \\dfrac{100}{s(s^2 + s + 25)}, \\qquad r(t) = \\operatorname{sen}(5t)',
    scilabVerifiedNote: 'Scilab 2027: |G_B(j5)| = 4,0000 (+12,04 dB), ∠G_B(j5) = −180,00°, polo MF em Re = +1,074 (instável).',
    bodeConfig: {
      plantExpr: '100/(s*(s^2+s+25))',
      plantLabel: 'G_B(s) = 100 / [s(s² + s + 25)]',
      markerW: 5,
      markerLabel: 'ω = 5 rad/s',
      insertBeforeStepIndex: 2
    },
    steps: [
      {
        stepTitle: 'Passo 1 — Tipo e Constante de Velocidade (Kv)',
        explanation: 'Há 1 polo na origem (Tipo 1 → inclinação inicial de −20 dB/déc):',
        equations: [
          'K_v = \\lim_{s\\to 0} s\\,G_B(s) = \\dfrac{100}{0^2 + 0 + 25} = \\dfrac{100}{25} = 4'
        ]
      },
      {
        stepTitle: 'Passo 2 — Identificação do Par Complexo (ωn e ζ)',
        explanation: 'Comparando s² + s + 25 com a forma canônica s² + 2ζωn s + ωn²:',
        equations: [
          '\\omega_n = \\sqrt{25} = 5\\text{ rad/s}',
          '2\\zeta\\omega_n = 1 \\;\\Rightarrow\\; \\zeta = \\dfrac{1}{2 \\cdot 5} = 0{,}10'
        ]
      },
      {
        stepTitle: 'Passo 3 — Módulo e Fase em ω = 5 rad/s',
        explanation: 'Substituindo s = j5 (onde 25 − ω² = 0):',
        equations: [
          'G_B(j5) = \\dfrac{100}{(j5)(25 - 5^2 + j5)} = \\dfrac{100}{(j5)(j5)} = \\dfrac{100}{-25} = -4',
          '|G_B(j5)| = 4 \\;\\Rightarrow\\; 20\\log_{10}(4) = +12{,}04\\text{ dB}',
          '\\angle G_B(j5) = -90^\\circ - 90^\\circ = -180^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 4 — Teste de Estabilidade em Malha Fechada (Routh-Hurwitz)',
        explanation: 'Equação característica 1 + G_B(s) = 0 → s³ + s² + 25s + 100 = 0:',
        equations: [
          'a_2\\,a_1 = 1 \\cdot 25 = 25',
          'a_3\\,a_0 = 1 \\cdot 100 = 100',
          'a_2\\,a_1 < a_3\\,a_0 \\;\\Rightarrow\\; \\text{Malha fechada INSTÁVEL (logo } e_{\\text{rampa}} = \\dfrac{1}{K_v}\\text{ NÃO vale!)}'
        ]
      }
    ]
  }
];

export const AULA22_ALGEBRAIC_EXERCISES: SolvedAlgebraicExercise[] = [
  {
    id: 'a22-nyquist-ex1',
    matlabFile: 'matlab/a22_nyquist_ex1.m',
    title: 'Aula 22 · Exemplo 1 (Slide 11) — K crítico por Nyquist',
    statementLatex: 'L(s) = \\dfrac{K}{(s+1)(s+2)(s+5)} = \\dfrac{K}{s^3 + 8s^2 + 17s + 10}, \\qquad P = 0',
    scilabVerifiedNote: 'Scilab 2027: ω₁₈₀ = √17 = 4,123 rad/s, K_crít = 126.',
    bodeConfig: {
      plantExpr: '1/((s+1)*(s+2)*(s+5))',
      plantLabel: 'G(s) = 1 / [(s+1)(s+2)(s+5)] (K = 1)',
      markerW: 4.123,
      markerLabel: 'ω₁₈₀ = 4,12',
      insertBeforeStepIndex: 1
    },
    steps: [
      {
        stepTitle: 'Passo 1 — Substituir s = jω e separar Parte Real e Imaginária',
        explanation: 'Usando (jω)² = −ω² e (jω)³ = −jω³:',
        equations: [
          'D(j\\omega) = -j\\omega^3 - 8\\omega^2 + 17j\\omega + 10 = (10 - 8\\omega^2) + j\\omega(17 - \\omega^2)',
          'L(j\\omega) = \\dfrac{K}{(10 - 8\\omega^2) + j\\omega(17 - \\omega^2)}'
        ]
      },
      {
        stepTitle: 'Passo 2 — Frequência de Cruzamento do Eixo Real (ω₁₈₀)',
        explanation: 'A parte imaginária zera quando (17 − ω²) = 0 (para ω > 0):',
        equations: [
          '17 - \\omega_{180}^2 = 0 \\;\\Rightarrow\\; \\omega_{180} = \\sqrt{17} = 4{,}123\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 3 — Ponto de Cruzamento e Condição de Estabilidade (Z = N = 0)',
        explanation: 'Substituindo ω₁₈₀² = 17 na parte real e exigindo que a curva fique à direita de −1:',
        equations: [
          'L(j\\omega_{180}) = \\dfrac{K}{10 - 8(17)} = \\dfrac{K}{-126} = -\\dfrac{K}{126}',
          '-\\dfrac{K}{126} > -1 \\;\\Longleftrightarrow\\; K < 126'
        ]
      }
    ]
  },
  {
    id: 'a22-tarefa-mf45',
    matlabFile: 'matlab/a22_tarefa_mf45.m',
    bodeConfig: {
      plantExpr: '1/(s*(s+2)*(s+10))',
      plantLabel: 'G(s) = 1 / [s(s+2)(s+10)] (K = 1)',
      markerW: 1.483,
      markerLabel: 'ωc = 1,48',
      insertBeforeStepIndex: 1,
      compensatedExpr: '37.33/(s*(s+2)*(s+10))',
      compensatedLabel: 'L(s) = 37,33·G(s) (MF = 45°)'
    },
    title: 'Aula 22 · Tarefa (Slide 17) — Achar K exato para MF = 45°',
    statementLatex: 'L(s) = \\dfrac{K}{s(s+2)(s+10)}, \\qquad \\text{Condição: } MF = 45^\\circ',
    scilabVerifiedNote: 'Scilab 2027: ωc = 1,483 rad/s, K = 37,33 (MG = 16,17 dB em ω₁₈₀ = 4,472 rad/s).',
    steps: [
      {
        stepTitle: 'Passo 1 — Fase Alvo para MF = 45°',
        explanation: 'Da definição MF = 180° + ∠L(jωc):',
        equations: [
          '\\angle L(j\\omega_c) = -180^\\circ + MF = -180^\\circ + 45^\\circ = -135^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 2 — Equação Algébrica para ωc',
        explanation: 'O polo na origem dá −90°, restando −45° para os dois polos reais (−2 e −10):',
        equations: [
          '-90^\\circ - \\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) - \\arctan\\!\\left(\\dfrac{\\omega_c}{10}\\right) = -135^\\circ',
          '\\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) + \\arctan\\!\\left(\\dfrac{\\omega_c}{10}\\right) = 45^\\circ',
          '\\dfrac{\\dfrac{\\omega_c}{2} + \\dfrac{\\omega_c}{10}}{1 - \\dfrac{\\omega_c^2}{20}} = \\tan(45^\\circ) = 1 \\;\\Rightarrow\\; \\dfrac{12\\omega_c}{20 - \\omega_c^2} = 1',
          '\\omega_c^2 + 12\\omega_c - 20 = 0 \\;\\Rightarrow\\; \\omega_c = \\dfrac{-12 + \\sqrt{144 + 80}}{2} = -6 + \\sqrt{56} = 1{,}4833\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 3 — Cálculo do Ganho K pela Condição de Módulo',
        explanation: 'Impondo |L(jωc)| = 1 em ωc = 1,4833 rad/s:',
        equations: [
          'K = \\omega_c\\sqrt{2^2 + \\omega_c^2}\\,\\sqrt{10^2 + \\omega_c^2}',
          'K = 1{,}4833 \\cdot \\sqrt{4 + 2{,}200} \\cdot \\sqrt{100 + 2{,}200} = 1{,}4833 \\cdot 2{,}490 \\cdot 10{,}109 = 37{,}33'
        ]
      }
    ]
  }
];

export const AULA23_ALGEBRAIC_EXERCISES: SolvedAlgebraicExercise[] = [
  {
    id: 'a23-ex1',
    matlabFile: 'matlab/a23_ex1.m',
    bodeConfig: {
      plantExpr: '1/(s*(s+2)*(s+5))',
      plantLabel: 'G(s) = 1 / [s(s+2)(s+5)] (K = 1)',
      markerW: 0.969,
      markerLabel: 'ωc = 0,97',
      insertBeforeStepIndex: 2,
      compensatedExpr: '10.97/(s*(s+2)*(s+5))',
      compensatedLabel: 'L(s) = 10,97·G(s) (MF = 53,2°)'
    },
    title: 'Aula 23 · Exercício 1 (Slide 27/29)',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+5)}, \\qquad M_p \\le 15\\%',
    scilabVerifiedNote: 'Scilab 2027: ζ = 0,517, MF = 53,17°, ωc = 0,969 rad/s, K = 10,97, MG = 16,09 dB, Mp = 14,7%, ts = 5,77 s.',
    steps: [
      {
        stepTitle: 'Passo 0 — Triagem do Tipo',
        explanation: 'Há polo na origem → Planta Tipo 1. Segue o procedimento padrão.',
        equations: ['N = 1 \\;(\\text{Tipo 1})']
      },
      {
        stepTitle: 'Passo 1 — Amortecimento (ζ) e Margem de Fase (MFdes)',
        explanation: 'De Mp = 15% = 0,15:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(0{,}15)}{\\sqrt{\\pi^2 + \\ln^2(0{,}15)}} = 0{,}517',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(0{,}517)}{0{,}775}\\right) = 53{,}2^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 2 — Fase Alvo no Bode (K = 1)',
        explanation: 'Fase necessária em ωc:',
        equations: [
          '\\angle G(j\\omega_c) = -180^\\circ + 53{,}2^\\circ = -126{,}8^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 3 — Frequência de Cruzamento (ωc)',
        explanation: 'Resolvendo −90° − arctan(ωc/2) − arctan(ωc/5) = −126,8°:',
        equations: [
          '\\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) + \\arctan\\!\\left(\\dfrac{\\omega_c}{5}\\right) = 36{,}8^\\circ',
          '\\dfrac{7\\omega_c}{10 - \\omega_c^2} = \\tan(36{,}8^\\circ) = 0{,}748 \\;\\Rightarrow\\; \\omega_c = 0{,}969\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 4 — Item (b): Deficiência de Fase para ts ≤ 4 s e ts ≤ 8 s',
        explanation: 'Calculando ωn = 4/(ζ·ts), ωc,des = 0,775·ωn e φdef = MFdes − [180° + ∠G(jωc,des)]:',
        equations: [
          't_s \\le 4\\text{ s}:\\; \\omega_n = \\dfrac{4}{0{,}517 \\cdot 4} = 1{,}934 \\;\\Rightarrow\\; \\omega_{c,\\text{des}} = 1{,}50\\text{ rad/s}',
          '\\angle G(j1{,}50) = -143{,}5^\\circ \\;\\Rightarrow\\; \\varphi_{\\text{def}} = 53{,}2^\\circ - 36{,}5^\\circ = +16{,}7^\\circ > 0 \\;(\\text{usar Avanço})',
          't_s \\le 8\\text{ s}:\\; \\omega_n = \\dfrac{4}{0{,}517 \\cdot 8} = 0{,}967 \\;\\Rightarrow\\; \\omega_{c,\\text{des}} = 0{,}75\\text{ rad/s} \\;\\Rightarrow\\; \\varphi_{\\text{def}} = -7{,}8^\\circ \\le 0 \\;(\\text{P basta})'
        ]
      },
      {
        stepTitle: 'Passo 5 — Ganho Proporcional (K)',
        explanation: 'Calculando K = 1/|G(j0,969)|:',
        equations: [
          'K = \\omega_c\\sqrt{2^2 + \\omega_c^2}\\,\\sqrt{5^2 + \\omega_c^2} = 0{,}969 \\cdot 2{,}222 \\cdot 5{,}093 = 10{,}97',
          'K_{\\text{dB}} = 20\\log_{10}(10{,}97) = +20{,}8\\text{ dB}'
        ]
      },
      {
        stepTitle: 'Passo 6 — Margem de Ganho (MG) e Erro à Rampa',
        explanation: 'Cruzamento de −180° em ω₁₈₀ = √(2·5) = √10 = 3,162 rad/s:',
        equations: [
          '|L(j\\omega_{180})| = \\dfrac{K}{(2+5)\\omega_{180}^2} = \\dfrac{10{,}97}{7 \\cdot 10} = 0{,}1567 \\;\\Rightarrow\\; MG = -20\\log_{10}(0{,}1567) = 16{,}1\\text{ dB}',
          'K_{\\text{vel}} = \\dfrac{K}{2 \\cdot 5} = \\dfrac{10{,}97}{10} = 1{,}10 \\;\\Rightarrow\\; e_{\\text{rampa}} = \\dfrac{1}{K_{\\text{vel}}} = \\dfrac{1}{1{,}10} = 0{,}91'
        ]
      }
    ]
  },
  {
    id: 'a23-ex2',
    matlabFile: 'matlab/a23_ex2.m',
    bodeConfig: {
      plantExpr: '1/(s*(s+2)*(s+8))',
      plantLabel: 'G(s) = 1 / [s(s+2)(s+8)] (K = 1)',
      markerW: 0.925,
      markerLabel: 'ωc = 0,93',
      insertBeforeStepIndex: 1,
      compensatedExpr: '16.44/(s*(s+2)*(s+8))',
      compensatedLabel: 'L(s) = 16,44·G(s) (MF = 58,6°)'
    },
    title: 'Aula 23 · Exercício 2 (Slide 27/30)',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+8)}, \\qquad M_p \\le 10\\%',
    scilabVerifiedNote: 'Scilab 2027: ζ = 0,591, MF = 58,59°, ωc = 0,925 rad/s, K = 16,44, MG = 19,76 dB (ω₁₈₀ = 4,00), Mp = 9,3%, ts = 4,35 s.',
    steps: [
      {
        stepTitle: 'Passo 1 — Amortecimento (ζ) e Margem de Fase (MFdes)',
        explanation: 'Para Mp = 10% = 0,10:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(0{,}10)}{\\sqrt{\\pi^2 + \\ln^2(0{,}10)}} = 0{,}591',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2(0{,}591)}{0{,}722}\\right) = 58{,}6^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 2 — Frequência de Cruzamento (ωc)',
        explanation: 'Igualando ∠G(jωc) = −180° + 58,6° = −121,4°:',
        equations: [
          '\\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) + \\arctan\\!\\left(\\dfrac{\\omega_c}{8}\\right) = 31{,}4^\\circ \\;\\Rightarrow\\; \\omega_c = 0{,}925\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 3 — Ganho K, MG e Erro à Rampa (Item a)',
        explanation: 'Usando ω₁₈₀ = √(2·8) = 4 rad/s:',
        equations: [
          'K = 0{,}925\\sqrt{4 + 0{,}925^2}\\,\\sqrt{64 + 0{,}925^2} = 16{,}44\\;(+24{,}3\\text{ dB})',
          'MG = 20\\log_{10}\\!\\left(\\dfrac{(2+8)\\cdot 16}{16{,}44}\\right) = 20\\log_{10}\\!\\left(\\dfrac{160}{16{,}44}\\right) = 19{,}8\\text{ dB}',
          'K_{\\text{vel}} = \\dfrac{16{,}44}{16} = 1{,}027 \\;\\Rightarrow\\; e_{\\text{rampa}} = \\dfrac{1}{1{,}027} = 0{,}974'
        ]
      },
      {
        stepTitle: 'Passo 4 — Item (b): Deficiência de Fase (ts ≤ 6 s e ts ≤ 3 s)',
        explanation: 'Com ωn = 4/(0,591·ts) e ωc,des = 0,722·ωn:',
        equations: [
          't_s \\le 6\\text{ s}:\\; \\omega_{c,\\text{des}} = 0{,}81 \\;\\Rightarrow\\; \\varphi_{\\text{def}} = -3{,}4^\\circ \\le 0\\;(\\text{P basta})',
          't_s \\le 3\\text{ s}:\\; \\omega_{c,\\text{des}} = 1{,}63 \\;\\Rightarrow\\; \\varphi_{\\text{def}} = +19{,}2^\\circ > 0\\;(\\text{Avanço})'
        ]
      },
      {
        stepTitle: 'Passo 5 — Item (c): Erro à Rampa ≤ 0,2 com ts ≤ 6 s',
        explanation: 'Exigindo Kvel ≥ 5 → K = 5·16 = 80:',
        equations: [
          'K = 80 \\;\\Rightarrow\\; MG = 20\\log_{10}\\!\\left(\\dfrac{160}{80}\\right) = 6{,}0\\text{ dB}, \\quad MF = 16{,}8^\\circ \\;(\\text{Mp} = 62\\%)',
          '\\text{P não serve. Como } \\varphi_{\\text{def}} \\le 0 \\;\\Rightarrow\\; \\text{usar Atraso de Fase ou PI.}'
        ]
      }
    ]
  },
  {
    id: 'a23-ex3',
    matlabFile: 'matlab/a23_ex3.m',
    bodeConfig: {
      plantExpr: '(10*(s+0.909))/(s*(s+1)*(s+4)*(s+10))',
      plantLabel: '[(s+0,909)/s]·G(s) (Kc = 1)',
      markerW: 1.759,
      markerLabel: 'ωc = 1,76',
      insertBeforeStepIndex: 2,
      compensatedExpr: '(79.7*(s+0.909))/(s*(s+1)*(s+4)*(s+10))',
      compensatedLabel: 'L_PI(s) = 7,97·[(s+0,909)/s]·G(s) (MF = 58,6°)'
    },
    title: 'Aula 23 · Exercício 3 (Slide 28/31) — Planta Tipo 0 com PI',
    statementLatex: 'G(s) = \\dfrac{10}{(s+1)(s+4)(s+10)}, \\qquad M_p \\le 10\\%,\\; e_P \\le 2\\%',
    scilabVerifiedNote: 'Scilab 2027: PI com zi = 0,909 → ωc = 1,759 rad/s, Kc = 7,97, MG = 17,21 dB, Mp = 8,9%, ts = 2,14 s.',
    steps: [
      {
        stepTitle: 'Passo 0 — Triagem (Planta Tipo 0) e Teste com P',
        explanation: 'G(0) = 10/40 = 0,25. Projetando P para MF = 58,6° dá ωc = 2,82 rad/s e K = 15,2:',
        equations: [
          'K_{\\text{pos}} = K\\,G(0) = 15{,}2 \\cdot 0{,}25 = 3{,}80',
          'e_P = \\dfrac{1}{1 + K_{\\text{pos}}} = \\dfrac{1}{1 + 3{,}80} = 20{,}8\\% > 2\\% \\;\\Rightarrow\\; \\text{P não serve (Mp sim = 24,1\\%)}'
        ]
      },
      {
        stepTitle: 'Passo 1 — Escolha do Zero do PI (Cancelamento do Polo Lento)',
        explanation: 'O polo mais lento está em s = −1:',
        equations: [
          'z_i = \\dfrac{|s_{\\text{lenta}}|}{1{,}1} = \\dfrac{1}{1{,}1} = 0{,}909\\text{ rad/s}',
          'G_{PI}(s) = \\dfrac{s + 0{,}909}{s}\\,G(s)'
        ]
      },
      {
        stepTitle: 'Passo 2 — Frequência de Cruzamento (ωc) e Ganho (Kc) com PI',
        explanation: 'Impondo ∠G_PI(jωc) = −121,4° e |Kc·G_PI(jωc)| = 1:',
        equations: [
          '\\omega_c = 1{,}76\\text{ rad/s}',
          'K_c = \\dfrac{1}{|G_{PI}(j1{,}76)|} = 7{,}97 \\;\\Rightarrow\\; MG = 17{,}2\\text{ dB}\\;(\\omega_{180} = 6{,}42\\text{ rad/s})'
        ]
      },
      {
        stepTitle: 'Passo 3 — Circuito PI com Amp-Op (C = 10 µF)',
        explanation: 'Dimensionando R₂ (define o zero zi) e R₁ (define o ganho Kc):',
        equations: [
          'R_2 = \\dfrac{1}{z_i\\,C} = \\dfrac{1}{0{,}909 \\cdot 10\\times 10^{-6}} = 110\\text{ k}\\Omega',
          'R_1 = \\dfrac{R_2}{K_c} = \\dfrac{110\\text{ k}\\Omega}{7{,}97} = 13{,}8\\text{ k}\\Omega'
        ]
      }
    ]
  }
];

export const AULA24_ALGEBRAIC_EXERCISES: SolvedAlgebraicExercise[] = [
  {
    id: 'a24-ex1',
    matlabFile: 'matlab/a24_ex1.m',
    bodeConfig: {
      plantExpr: '1/(s*(s+2)*(s+5))',
      plantLabel: 'G(s) = 1 / [s(s+2)(s+5)] (K = 1)',
      markerW: 1.498,
      markerLabel: 'ωc,des = 1,50',
      insertBeforeStepIndex: 1,
      compensatedExpr: '(34.1*(s+2.01))/((s+4.11)*s*(s+2)*(s+5))',
      compensatedLabel: 'L(s) = 34,1·[(s+2,01)/(s+4,11)]·G(s) (MF = 53,2°)'
    },
    title: 'Aula 24 · Exercício 1 (Slide 25/27)',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+5)}, \\qquad M_p \\le 15\\%,\\; t_s \\le 4\\text{ s},\\; e_{\\text{rampa}} \\le 0{,}6',
    scilabVerifiedNote: 'Scilab 2027: C(s) = 34,1(s+2,01)/(s+4,11), MF = 53,2°, MG = 14,8 dB, Mp = 14,8%, ts = 3,70 s.',
    steps: [
      {
        stepTitle: 'Passo 1 — Especificações na Frequência (ζ, MFdes, ωn e ωc,des)',
        explanation: 'Separando cada fórmula e sua substituição numérica:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(0{,}15)}{\\sqrt{\\pi^2 + \\ln^2(0{,}15)}} = 0{,}517',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2(0{,}517)}{0{,}775}\\right) = 53{,}2^\\circ',
          '\\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{0{,}517 \\cdot 4} = 1{,}934\\text{ rad/s}',
          '\\omega_{c,\\text{des}} = \\omega_n\\cdot 0{,}775 = 1{,}498\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 2 — Leituras no Bode (K = 1) e Deficiência de Fase (φdef)',
        explanation: 'Avaliando G(j1,498):',
        equations: [
          '|G(j1{,}498)| = \\dfrac{1}{1{,}498\\sqrt{4 + 1{,}498^2}\\,\\sqrt{25 + 1{,}498^2}} = 0{,}0512\\;(-25{,}82\\text{ dB})',
          '\\angle G(j1{,}498) = -90^\\circ - \\arctan(0{,}749) - \\arctan(0{,}300) = -143{,}5^\\circ',
          '\\varphi_{\\text{def}} = 53{,}2^\\circ - \\bigl[180^\\circ + (-143{,}5^\\circ)\\bigr] = 16{,}7^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 3 — Os Três Ganhos (Kmáx, Kc e Kerro)',
        explanation: 'Verificando se Kerro ≤ 0,9·Kmáx:',
        equations: [
          'K_{\\max} = \\dfrac{\\cos(16{,}7^\\circ)}{0{,}0512} = 18{,}7 \\;\\Rightarrow\\; 0{,}9\\,K_{\\max} = 16{,}8',
          '\\alpha_c = \\dfrac{1 - \\operatorname{sen}(16{,}7^\\circ)}{1 + \\operatorname{sen}(16{,}7^\\circ)} = 0{,}554 \\;\\Rightarrow\\; K_c = \\dfrac{\\sqrt{0{,}554}}{0{,}0512} = 14{,}5',
          'K_{\\text{erro}} = \\dfrac{10}{0{,}6} = 16{,}67 \\;\\Rightarrow\\; K = \\max(14{,}5;\\,16{,}67) = 16{,}67 \\le 16{,}8\\;\\checkmark'
        ]
      },
      {
        stepTitle: 'Passo 4 — Módulo Imposto (Mm) e Viabilidade',
        explanation: 'Calculando Mm e conferindo Mm·cos(φm) > 1:',
        equations: [
          'M_m = \\dfrac{1}{K\\,|G(j\\omega_{c,\\text{des}})|} = \\dfrac{1}{16{,}67 \\cdot 0{,}0512} = 1{,}172',
          'M_m\\cos(16{,}7^\\circ) = 1{,}172 \\cdot 0{,}9578 = 1{,}123 > 1\\;\\checkmark'
        ]
      },
      {
        stepTitle: 'Passo 5 — Fórmulas Diretas de α, T, zc, pc e C(s)',
        explanation: 'Aplicando as duas fórmulas diretas:',
        equations: [
          '\\alpha = \\dfrac{1{,}123 - 1}{1{,}172^2 - 1{,}123} = \\dfrac{0{,}123}{0{,}251} = 0{,}489',
          'T = \\dfrac{1{,}172 - 0{,}9578}{1{,}498 \\cdot 0{,}2874} = 0{,}498\\text{ s}',
          'z_c = \\dfrac{1}{0{,}498} = 2{,}01, \\quad p_c = \\dfrac{1}{0{,}489 \\cdot 0{,}498} = 4{,}11, \\quad C(s) = 34{,}1\\,\\dfrac{s + 2{,}01}{s + 4{,}11}'
        ]
      },
      {
        stepTitle: 'Passo 6 — Circuito (R = 100 kΩ, R₃ = 10 kΩ) e Item (c)',
        explanation: 'Capacitores, ganho do 2º estágio e limite para e ≤ 0,5:',
        equations: [
          'C_1 = \\dfrac{0{,}498}{100\\times 10^3} = 4{,}98\\,\\mu\\text{F}, \\qquad C_2 = \\dfrac{0{,}489 \\cdot 0{,}498}{100\\times 10^3} = 2{,}44\\,\\mu\\text{F}, \\qquad R_4 = 16{,}67 \\cdot 10\\text{ k}\\Omega = 167\\text{ k}\\Omega',
          '\\text{Item (c): } e_{\\text{rampa}} \\le 0{,}5 \\Rightarrow K_{\\text{erro}} = \\dfrac{10}{0{,}5} = 20 > K_{\\max} = 18{,}7 \\;(\\text{inviável: avanço-atraso})'
        ]
      }
    ]
  },
  {
    id: 'a24-ex2',
    matlabFile: 'matlab/a24_ex2.m',
    bodeConfig: {
      plantExpr: '1/(s*(s+2)*(s+8))',
      plantLabel: 'G(s) = 1 / [s(s+2)(s+8)] (K = 1)',
      markerW: 1.628,
      markerLabel: 'ωc,des = 1,63',
      insertBeforeStepIndex: 1,
      compensatedExpr: '(54.8*(s+1.57))/((s+3.23)*s*(s+2)*(s+8))',
      compensatedLabel: 'L(s) = 54,8·[(s+1,57)/(s+3,23)]·G(s) (Item b, MF = 58,6°)'
    },
    title: 'Aula 24 · Exercício 2 (Slide 25/28)',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+8)}, \\qquad M_p \\le 10\\%,\\; t_s \\le 3\\text{ s}',
    scilabVerifiedNote: 'Scilab 2027: ωc,des = 1,628, φdef = 19,25°, Kmáx = 32,4, Kc = 24,3. Item (b): C(s) = 54,8(s+1,57)/(s+3,23).',
    steps: [
      {
        stepTitle: 'Passo 1 — Especificações na Frequência',
        explanation: 'De Mp = 10% e ts = 3 s:',
        equations: [
          '\\zeta = 0{,}591, \\qquad MF_{\\text{des}} = 58{,}6^\\circ',
          '\\omega_n = \\dfrac{4}{0{,}591 \\cdot 3} = 2{,}256\\text{ rad/s}',
          '\\omega_{c,\\text{des}} = 2{,}256 \\cdot 0{,}722 = 1{,}628\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 2 — Leituras no Bode (K = 1) e φdef',
        explanation: 'Avaliando G(j1,628):',
        equations: [
          '|G(j1{,}628)| = 0{,}0292\\;(-30{,}70\\text{ dB})',
          '\\angle G(j1{,}628) = -140{,}7^\\circ',
          '\\varphi_{\\text{def}} = 58{,}6^\\circ - (180^\\circ - 140{,}7^\\circ) = 19{,}3^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 3 — Ganhos Kmáx, 0,9·Kmáx e Kc',
        explanation: 'Cálculo dos limites de ganho:',
        equations: [
          'K_{\\max} = \\dfrac{\\cos(19{,}3^\\circ)}{0{,}0292} = 32{,}4 \\;\\Rightarrow\\; 0{,}9\\,K_{\\max} = 29{,}1',
          'K_c = \\dfrac{\\sqrt{0{,}504}}{0{,}0292} = 24{,}3'
        ]
      },
      {
        stepTitle: 'Passo 4 — Comparação dos Itens (a), (b), (c) e (d)',
        explanation: 'Aplicando as fórmulas diretas para cada requisito de erro:',
        equations: [
          '\\text{(a) Centrado } (K = 24{,}3):\\; C(s) = 48{,}3\\,\\dfrac{s+1{,}16}{s+2{,}29} \\quad (M_p = 8{,}8\\%,\\; t_s = 3{,}49\\text{ s})',
          '\\text{(b) } e \\le 0{,}6\\;(K = 26{,}7):\\; C(s) = 54{,}8\\,\\dfrac{s+1{,}57}{s+3{,}23} \\quad (M_p = 9{,}2\\%,\\; t_s = 2{,}27\\text{ s})',
          '\\text{(c) } e \\le 0{,}5\\;(K = 32{,}0 = 0{,}99 K_{\\max}):\\; \\dfrac{K}{\\alpha} = 382 \\;(\\text{excede } 0{,}9 K_{\\max} \\Rightarrow \\text{avanço-atraso})',
          '\\text{(d) } e \\le 0{,}4\\;(K = 40{,}0 > 32{,}4):\\; \\text{inviável com um avanço}'
        ]
      }
    ]
  },
  {
    id: 'a24-ex3',
    matlabFile: 'matlab/a24_ex3.m',
    bodeConfig: {
      plantExpr: '10/((s+1)*(s+4)*(s+10))',
      plantLabel: 'G(s) = 10 / [(s+1)(s+4)(s+10)] (K = 1)',
      markerW: 2.442,
      markerLabel: 'ωc,des = 2,44',
      insertBeforeStepIndex: 1,
      compensatedExpr: '1960/((s+1)*(s+4)*(s+10))',
      compensatedLabel: 'Só P (K = 196): MF = −23° (Instável!)'
    },
    title: 'Aula 24 · Exercício 3 (Slide 26/29) — Triagem antes de Calcular',
    statementLatex: 'G(s) = \\dfrac{10}{(s+1)(s+4)(s+10)}, \\qquad M_p \\le 10\\%,\\; t_s \\le 2\\text{ s},\\; e_P \\le 2\\%',
    scilabVerifiedNote: 'Scilab 2027: ωc,des = 2,442, φdef = −8,54° < 0 (sobra fase → atraso de fase).',
    steps: [
      {
        stepTitle: 'Passo 1 — Passo 0 e Ganho K para eP ≤ 2%',
        explanation: 'Como G(0) = 10/40 = 0,25:',
        equations: [
          'e_P = \\dfrac{1}{1 + K_{\\text{pos}}} \\le 0{,}02 \\;\\Rightarrow\\; K_{\\text{pos}} = 49',
          'K = \\dfrac{K_{\\text{pos}}}{G(0)} = \\dfrac{49}{0{,}25} = 196'
        ]
      },
      {
        stepTitle: 'Passo 2 — Leitura em ωc,des = 2,44 rad/s e φdef',
        explanation: 'Calculando módulo e fase com K = 1:',
        equations: [
          '|G(j2{,}44)| = 0{,}0785\\;(-22{,}1\\text{ dB})',
          '\\angle G(j2{,}44) = -112{,}9^\\circ',
          '\\varphi_{\\text{def}} = 58{,}6^\\circ - (180^\\circ - 112{,}9^\\circ) = -8{,}5^\\circ < 0'
        ]
      },
      {
        stepTitle: 'Passo 3 — Decisão do Compensador',
        explanation: 'Sobra fase (não é avanço), mas com K = 196 o módulo em ωc,des fica em +23,8 dB (e só P fecha instável com MF = −23°):',
        equations: [
          'M_m = \\dfrac{1}{196 \\cdot 0{,}0785} = 0{,}065 < 1, \\qquad \\varphi_m < 0 \\;\\Rightarrow\\; \\alpha = 15{,}6 > 1\\;(\\text{Atraso de Fase})'
        ]
      }
    ]
  }
];
