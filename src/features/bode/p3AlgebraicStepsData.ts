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
  /** Nota teórica explícita explicando por que este passo é usado (ou por que não se aplica) */
  theoryNote?: string;
  /** 'skipped' destaca visualmente que o passo não foi usado neste exercício e explica o motivo */
  status?: 'used' | 'skipped';
  latex?: string;
  equations?: string[];
  /** Gráfico de Bode opcional exibido diretamente dentro deste passo/item */
  stepBode?: {
    title: string;
    expr: string;
    label: string;
    markerW: number;
    markerLabel: string;
    wMin?: number;
    wMax?: number;
  };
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
        theoryNote: 'Em sistemas lineares estáveis, uma entrada senoidal X·sen(ωt) produz em regime permanente uma saída de mesma frequência ω, multiplicada pelo módulo |G(jω)| e defasada de ∠G(jω).',
        explanation: 'Aplicando a fórmula da resposta senoidal em regime permanente (com X = 1 e ω = 5 rad/s):',
        equations: [
          'y_{ss}(t) = X\\,|G_A(j\\omega)|\\,\\operatorname{sen}\\bigl(\\omega t + \\angle G_A(j\\omega)\\bigr) = 1 \\cdot 0{,}3508\\,\\operatorname{sen}(5t - 105{,}26^\\circ) = 0{,}351\\operatorname{sen}(5t - 105{,}3^\\circ)'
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
        theoryNote: 'Comparar o termo quadrático com s² + 2ζωn s + ωn² revela se há pico ressonante (ocorre sempre que ζ < 0,707).',
        explanation: 'Comparando s² + s + 25 com a forma canônica s² + 2ζωn s + ωn²:',
        equations: [
          '\\omega_n^2 = 25 \\;\\Rightarrow\\; \\omega_n = \\sqrt{25} = 5\\text{ rad/s}',
          '2\\zeta\\omega_n = 1 \\;\\Rightarrow\\; \\zeta = \\dfrac{1}{2\\omega_n} = \\dfrac{1}{2 \\cdot 5} = 0{,}10'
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
        stepTitle: 'Passo 0 — Triagem do Tipo da Planta',
        theoryNote: 'A fórmula exata de Margem de Fase (MF) foi deduzida para sistemas Tipo 1 (erro ao degrau nulo). Por isso sempre verificamos o Tipo antes de iniciar.',
        explanation: 'Há 1 polo na origem (s = 0) → Planta Tipo 1. O método da MF vale diretamente.',
        equations: ['N = 1 \\;(\\text{Tipo 1})']
      },
      {
        stepTitle: 'Passo 1 — Especificação de Fase (Mp → ζ → MFdes)',
        theoryNote: 'No domínio da frequência, o sobressinal máximo Mp é controlado pela Margem de Fase (MF). Usamos a relação exata de 2ª ordem para traduzir Mp ≤ 15% em MFdes.',
        explanation: 'De Mp = 15% = 0,15:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(0{,}15)}{\\sqrt{\\pi^2 + \\ln^2(0{,}15)}} = 0{,}517',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(0{,}517)}{0{,}775}\\right) = 53{,}2^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 2 — Fase Alvo no Bode com K = 1',
        theoryNote: 'Como um controlador proporcional K > 0 NÃO altera a fase de G(jω), a fase desejada já deve existir na curva de fase da planta pura (K = 1).',
        explanation: 'Fase necessária em ωc no 1º Bode acima:',
        equations: [
          '\\angle G(j\\omega_c) = -180^\\circ + 53{,}2^\\circ = -126{,}8^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 3 — Frequência de Cruzamento (ωc)',
        theoryNote: 'Achamos a frequência ωc onde a curva de fase do 1º Bode cruza a fase alvo −126,8°; será nessa frequência que o ganho K fará |K·G(jωc)| = 1 (0 dB).',
        explanation: 'Resolvendo −90° − arctan(ωc/2) − arctan(ωc/5) = −126,8°:',
        equations: [
          '\\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) + \\arctan\\!\\left(\\dfrac{\\omega_c}{5}\\right) = 36{,}8^\\circ',
          '\\dfrac{7\\omega_c}{10 - \\omega_c^2} = \\tan(36{,}8^\\circ) = 0{,}748 \\;\\Rightarrow\\; \\omega_c = 0{,}969\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 4 — Decisão: o Controlador P Basta? (Caminho a no item a; Caminho b no item b)',
        theoryNote: 'A deficiência de fase mede "o que eu preciso (MFdes) menos o que a planta já tem (180° + ∠G)". No item (a) não há requisito de ts, então escolhemos ωc = 0,969 rad/s justamente onde a planta já tem ∠G = −126,8° (MF = 53,2°): logo φdef = 53,2° − 53,2° = 0° e o P basta! No item (b), o ts trava uma frequência mínima ωc,des: se φdef ≤ 0° (sobra fase) o P basta; se φdef > 0° (falta fase) precisa de Avanço de Fase.',
        explanation: 'Substituição explícita na fórmula φdef = MFdes − [180° + ∠G(jω)] para o item (a) (só Mp) e para os dois testes do item (b) (ts ≤ 4 s e ts ≤ 8 s):',
        equations: [
          '\\text{Item (a) — Só } M_p:\\; \\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j0{,}969)\\bigr] = 53{,}2^\\circ - \\bigl[180^\\circ + (-126{,}8^\\circ)\\bigr] = 53{,}2^\\circ - 53{,}2^\\circ = 0^\\circ \\;(\\text{P basta})',
          't_s \\le 4\\text{ s}:\\; \\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{0{,}517 \\cdot 4} = 1{,}934\\text{ rad/s}',
          '\\omega_{c,\\text{des}} = \\omega_n\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2} = 1{,}934 \\cdot 0{,}775 = 1{,}50\\text{ rad/s}',
          '\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j1{,}50)\\bigr] = 53{,}2^\\circ - (180^\\circ - 143{,}5^\\circ) = 53{,}2^\\circ - 36{,}5^\\circ = +16{,}7^\\circ > 0 \\;(\\text{falta fase} \\Rightarrow \\text{Avanço})',
          't_s \\le 8\\text{ s}:\\; \\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{0{,}517 \\cdot 8} = 0{,}967\\text{ rad/s} \\;\\Rightarrow\\; \\omega_{c,\\text{des}} = 0{,}967 \\cdot 0{,}775 = 0{,}75\\text{ rad/s}',
          '\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j0{,}75)\\bigr] = 53{,}2^\\circ - (180^\\circ - 119{,}0^\\circ) = 53{,}2^\\circ - 61{,}0^\\circ = -7{,}8^\\circ \\le 0 \\;(\\text{sobra fase} \\Rightarrow \\text{P basta})'
        ]
      },
      {
        stepTitle: 'Passo 5 — Cálculo do Ganho Proporcional (K) pelo Gráfico de Bode (Slide 19)',
        theoryNote: 'Primeiro lemos |G(jωc)| em dB no 1º Bode (K = 1), trocamos o sinal para achar quanto precisamos subir a curva até 0 dB (KdB) e convertemos para linear com 10^(KdB/20).',
        explanation: 'Leitura no 1º Bode em ωc = 0,969 rad/s, conversão para linear e conferência algébrica enxuta (s = j0,969):',
        equations: [
          '|G(j0{,}969)|_{\\text{dB}} = -20{,}80\\text{ dB} \\;\\Rightarrow\\; K_{\\text{dB}} = -(-20{,}80\\text{ dB}) = +20{,}80\\text{ dB}',
          'K = 10^{K_{\\text{dB}}/20} = 10^{20{,}80/20} = 10{,}97',
          '\\text{Conferência: } G(j0{,}969) = \\dfrac{1}{(j0{,}969)(j0{,}969+2)(j0{,}969+5)} \\;\\Rightarrow\\; |G| = 0{,}09115 \\;\\Rightarrow\\; K = \\dfrac{1}{0{,}09115} = 10{,}97'
        ]
      },
      {
        stepTitle: 'Passo 6 — Verificação Final (Margem de Ganho, Erro à Rampa e Degrau)',
        theoryNote: 'Garantir apenas MF não basta: é obrigatório conferir MG ≥ 6 dB (robustez), erro estacionário e a resposta real ao degrau (pois a planta é de 3ª ordem, não 2ª ordem pura).',
        explanation: 'Cruzamento de −180° em ω₁₈₀ = √(2·5) = √10 = 3,162 rad/s:',
        equations: [
          '|L(j\\omega_{180})| = \\dfrac{K}{(2+5)\\omega_{180}^2} = \\dfrac{10{,}97}{7 \\cdot 10} = 0{,}1567 \\;\\Rightarrow\\; MG = -20\\log_{10}(0{,}1567) = 16{,}1\\text{ dB} > 6\\text{ dB}\\;\\checkmark',
          'K_{\\text{vel}} = \\dfrac{K}{2 \\cdot 5} = \\dfrac{10{,}97}{10} = 1{,}10 \\;\\Rightarrow\\; e_{\\text{rampa}} = \\dfrac{1}{K_{\\text{vel}}} = 0{,}91'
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
      insertBeforeStepIndex: 2,
      compensatedExpr: '16.44/(s*(s+2)*(s+8))',
      compensatedLabel: 'L(s) = 16,44·G(s) (MF = 58,6°)'
    },
    title: 'Aula 23 · Exercício 2 (Slide 27/30)',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+8)}, \\qquad M_p \\le 10\\%',
    scilabVerifiedNote: 'Scilab 2027: ζ = 0,591, MF = 58,59°, ωc = 0,925 rad/s, K = 16,44, MG = 19,76 dB (ω₁₈₀ = 4,00), Mp = 9,3%, ts = 4,35 s.',
    steps: [
      {
        stepTitle: 'Passo 0 — Triagem do Tipo da Planta',
        theoryNote: 'Verificamos se há polo na origem para saber se a relação de MF de 2ª ordem vale diretamente.',
        explanation: 'Há 1 polo na origem (s = 0) → Planta Tipo 1. Segue o procedimento padrão.',
        equations: ['N = 1 \\;(\\text{Tipo 1})']
      },
      {
        stepTitle: 'Passo 1 — Especificação de Fase (Mp → ζ → MFdes)',
        theoryNote: 'Traduzimos Mp ≤ 10% em amortecimento ζ e na Margem de Fase alvo MFdes.',
        explanation: 'Fórmulas do coeficiente de amortecimento ζ e da Margem de Fase desejada MFdes, seguidas da substituição de Mp = 0,10:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(0{,}10)}{\\sqrt{\\pi^2 + \\ln^2(0{,}10)}} = 0{,}591',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(0{,}591)}{0{,}722}\\right) = 58{,}6^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 2 — Fase Alvo no Bode com K = 1',
        theoryNote: 'Definimos qual ângulo de fase precisamos localizar no 1º Bode (K = 1) para garantir MF = 58,6°.',
        explanation: 'Fórmula da fase alvo e substituição de MFdes = 58,6°:',
        equations: [
          '\\angle G(j\\omega_c) = -180^\\circ + MF_{\\text{des}} = -180^\\circ + 58{,}6^\\circ = -121{,}4^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 3 — Frequência de Cruzamento (ωc)',
        theoryNote: 'Lemos a frequência ωc onde a planta pura (K = 1) atinge −121,4°.',
        explanation: 'Equação de fase dos polos de G(s) e resolução para ωc:',
        equations: [
          '-90^\\circ - \\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) - \\arctan\\!\\left(\\dfrac{\\omega_c}{8}\\right) = -121{,}4^\\circ \\;\\Rightarrow\\; \\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) + \\arctan\\!\\left(\\dfrac{\\omega_c}{8}\\right) = 31{,}4^\\circ \\;\\Rightarrow\\; \\omega_c = 0{,}925\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 4 — Decisão: o Controlador P Basta? (Caminho a no item a; Caminho b no item b)',
        theoryNote: 'No item (a) não há exigência de ts, então usamos o próprio ωc = 0,925 rad/s do Passo 3 onde a planta já tem MF = 58,6° (φdef = 0° → P basta). No item (b), o ts trava ωc,des: comparamos o que precisamos (MFdes) com o que a planta tem (180° + ∠G) para decidir se φdef ≤ 0° (P basta) ou φdef > 0° (Avanço).',
        explanation: 'Substituição explícita na fórmula φdef = MFdes − [180° + ∠G(jω)] para o item (a) (só Mp) e para os dois testes do item (b) (ts ≤ 6 s e ts ≤ 3 s):',
        equations: [
          '\\text{Item (a) — Só } M_p:\\; \\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j0{,}925)\\bigr] = 58{,}6^\\circ - \\bigl[180^\\circ + (-121{,}4^\\circ)\\bigr] = 58{,}6^\\circ - 58{,}6^\\circ = 0^\\circ \\;(\\text{P basta})',
          't_s \\le 6\\text{ s}:\\; \\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{0{,}591 \\cdot 6} = 1{,}128\\text{ rad/s} \\;\\Rightarrow\\; \\omega_{c,\\text{des}} = \\omega_n\\cdot 0{,}722 = 0{,}814\\text{ rad/s}',
          '\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j0{,}814)\\bigr] = 58{,}6^\\circ - (180^\\circ - 118{,}0^\\circ) = 58{,}6^\\circ - 62{,}0^\\circ = -3{,}4^\\circ \\le 0\\;(\\text{sobra fase} \\Rightarrow \\text{P basta})',
          't_s \\le 3\\text{ s}:\\; \\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{0{,}591 \\cdot 3} = 2{,}256\\text{ rad/s} \\;\\Rightarrow\\; \\omega_{c,\\text{des}} = \\omega_n\\cdot 0{,}722 = 1{,}628\\text{ rad/s}',
          '\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j1{,}628)\\bigr] = 58{,}6^\\circ - (180^\\circ - 140{,}6^\\circ) = 58{,}6^\\circ - 39{,}4^\\circ = +19{,}2^\\circ > 0\\;(\\text{falta fase} \\Rightarrow \\text{Avanço})'
        ]
      },
      {
        stepTitle: 'Passo 5 — Cálculo do Ganho Proporcional (K) pelo Gráfico de Bode (Slide 19)',
        theoryNote: 'Lemos |G(j0,925)| em dB no 1º Bode (K = 1), trocamos o sinal para trazer o módulo a 0 dB e convertemos com K = 10^(KdB/20).',
        explanation: 'Leitura no 1º Bode em ωc = 0,925 rad/s, conversão para linear e conferência algébrica enxuta (s = j0,925):',
        equations: [
          '|G(j0{,}925)|_{\\text{dB}} = -24{,}32\\text{ dB} \\;\\Rightarrow\\; K_{\\text{dB}} = -(-24{,}32\\text{ dB}) = +24{,}32\\text{ dB}',
          'K = 10^{K_{\\text{dB}}/20} = 10^{24{,}32/20} = 16{,}44',
          '\\text{Conferência: } G(j0{,}925) = \\dfrac{1}{(j0{,}925)(j0{,}925+2)(j0{,}925+8)} \\;\\Rightarrow\\; |G| = 0{,}06083 \\;\\Rightarrow\\; K = \\dfrac{1}{0{,}06083} = 16{,}44'
        ]
      },
      {
        stepTitle: 'Passo 6 — Verificação Final (MG, Erro à Rampa e Item c)',
        theoryNote: 'Conferimos MG ≥ 6 dB, erro à rampa e testamos o item (c) (e_rampa ≤ 0,2): ao forçar K = 80 com P puro, a MF desaba para 16,8° (Mp = 62%), provando por que P não resolve erro + transitório simultaneamente.',
        explanation: 'Usando ω₁₈₀ = √(2·8) = 4 rad/s:',
        equations: [
          'MG = 20\\log_{10}\\!\\left(\\dfrac{160}{16{,}44}\\right) = 19{,}8\\text{ dB} > 6\\text{ dB}\\;\\checkmark, \\qquad K_{\\text{vel}} = \\dfrac{16{,}44}{16} = 1{,}027 \\;\\Rightarrow\\; e_{\\text{rampa}} = 0{,}974',
          '\\text{Item (c): } K_{\\text{vel}} \\ge 5 \\Rightarrow K = 80 \\Rightarrow MG = 6{,}0\\text{ dB},\\; MF = 16{,}8^\\circ\\;(M_p = 62\\%) \\Rightarrow \\text{P não serve; usar Atraso ou PI.}'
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
        stepTitle: 'Passo 0 — Triagem (Planta Tipo 0): Teste com P e Correção com PI',
        theoryNote: 'Como a planta NÃO tem integrador (Tipo 0), testamos P primeiro: o erro e_P = 20,8% (> 2%) invalida a fórmula da MF (Mp real dispara para 24,1%). Por isso inserimos o integrador do PI com zero cancelando o polo lento (zi = 1/1,1) para tornar a malha Tipo 1 antes de seguir.',
        explanation: 'G(0) = 10/40 = 0,25. Com P (K = 15,2): eP = 20,8% > 2% (falha). Com PI (polo lento em s = −1):',
        equations: [
          'K_{\\text{pos}} = 15{,}2 \\cdot 0{,}25 = 3{,}80 \\;\\Rightarrow\\; e_P = \\dfrac{1}{1+3{,}80} = 20{,}8\\% > 2\\% \\;(\\text{P não serve})',
          'z_i = \\dfrac{|s_{\\text{lenta}}|}{1{,}1} = \\dfrac{1}{1{,}1} = 0{,}909\\text{ rad/s} \\;\\Rightarrow\\; G_{PI}(s) = \\dfrac{s + 0{,}909}{s}\\,G(s) \\;(\\text{agora Tipo 1!})'
        ]
      },
      {
        stepTitle: 'Passo 1 — Especificação de Fase (Mp ≤ 10% → ζ → MFdes)',
        theoryNote: 'Agora que G_PI(s) é Tipo 1 (erro ao degrau nulo), a relação exata de 2ª ordem para MFdes passa a ser válida.',
        explanation: 'Fórmulas de ζ e MFdes com substituição de Mp = 0,10:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(0{,}10)}{\\sqrt{\\pi^2 + \\ln^2(0{,}10)}} = 0{,}591',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(0{,}591)}{0{,}722}\\right) = 58{,}6^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 2 — Fase Alvo no Bode de G_PI(s) com Kc = 1',
        theoryNote: 'Traçamos o 1º Bode acima já incluindo o bloco (s + 0,909)/s com ganho unitário Kc = 1, e buscamos a fase alvo −121,4°.',
        explanation: 'Fase necessária em ωc:',
        equations: [
          '\\angle G_{PI}(j\\omega_c) = -180^\\circ + 58{,}6^\\circ = -121{,}4^\\circ'
        ]
      },
      {
        stepTitle: 'Passo 3 — Frequência de Cruzamento (ωc)',
        theoryNote: 'Localizamos no 1º Bode a frequência onde a fase de G_PI(jω) cruza −121,4°.',
        explanation: 'Da curva de fase de G_PI(jω):',
        equations: [
          '\\omega_c = 1{,}76\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 4 — Decisão de Rapidez (φdef — Caminho a)',
        status: 'skipped',
        theoryNote: 'O enunciado não exige tempo de acomodação ts (pede apenas Mp ≤ 10% e eP ≤ 2%). Pelo Caminho (a) do Slide 14/16, usamos o próprio ωc = 1,76 rad/s onde ∠G_PI = −121,4° (MF = 58,6°), resultando em φdef = 0° — o PI sozinho já basta.',
        explanation: 'Substituição explícita em φdef para o Caminho (a) (sem requisito de ts):',
        equations: [
          '\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G_{PI}(j1{,}76)\\bigr] = 58{,}6^\\circ - \\bigl[180^\\circ + (-121{,}4^\\circ)\\bigr] = 58{,}6^\\circ - 58{,}6^\\circ = 0^\\circ \\;(\\text{PI basta})'
        ]
      },
      {
        stepTitle: 'Passo 5 — Ganho do Controlador PI (Kc) pelo Gráfico de Bode (Slide 19)',
        theoryNote: 'Lemos |G_PI(j1,759)| em dB no 1º Bode (Kc = 1), trocamos o sinal para trazer o módulo a 0 dB e convertemos com Kc = 10^(Kc,dB/20).',
        explanation: 'Leitura no 1º Bode em ωc = 1,759 rad/s, conversão para linear e conferência algébrica enxuta (s = j1,759):',
        equations: [
          '|G_{PI}(j1{,}759)|_{\\text{dB}} = -18{,}03\\text{ dB} \\;\\Rightarrow\\; K_{c,\\text{dB}} = -(-18{,}03\\text{ dB}) = +18{,}03\\text{ dB}',
          'K_c = 10^{K_{c,\\text{dB}}/20} = 10^{18{,}03/20} = 7{,}97',
          '\\text{Conferência: } G_{PI}(j1{,}759) = \\dfrac{10(j1{,}759+0{,}909)}{(j1{,}759)(j1{,}759+1)(j1{,}759+4)(j1{,}759+10)} \\;\\Rightarrow\\; |G_{PI}| = 0{,}12547 \\;\\Rightarrow\\; K_c = \\dfrac{1}{0{,}12547} = 7{,}97'
        ]
      },
      {
        stepTitle: 'Passo 6 — Verificação Final (MG, Degrau e Circuito Amp-Op)',
        theoryNote: 'Conferimos MG ≥ 6 dB, validamos o degrau (Mp = 8,9% ≤ 10%, ts = 2,14 s, erro = 0) e dimensionamos R1 e R2 do circuito PI com C = 10 µF.',
        explanation: 'Margens, degrau e circuito do item (d):',
        equations: [
          'MG = 17{,}2\\text{ dB}\\;(\\omega_{180} = 6{,}42\\text{ rad/s}) > 6\\text{ dB}\\;\\checkmark, \\qquad M_p = 8{,}9\\%,\\; t_s = 2{,}14\\text{ s},\\; e_P = 0',
          'R_2 = \\dfrac{1}{z_i\\,C} = \\dfrac{1}{0{,}909 \\cdot 10\\times 10^{-6}} = 110\\text{ k}\\Omega, \\qquad R_1 = \\dfrac{R_2}{K_c} = \\dfrac{110\\text{ k}\\Omega}{7{,}97} = 13{,}8\\text{ k}\\Omega'
        ]
      },
      {
        stepTitle: 'Item (a) — Tipo da Planta, Projeto do P e Erro ao Degrau',
        theoryNote: 'Primeiro verificamos se um controlador puramente proporcional (P) atende às especificações. Como a planta é Tipo 0, o erro ao degrau fica em 20,8% (muito acima dos 2% pedidos) — logo o P não serve.',
        explanation: 'Cálculo do P pela MF (58,6°) e erro ao degrau:',
        equations: [
          '\\text{Tipo da planta: Tipo 0 (sem polo na origem)} \\;\\Rightarrow\\; G(0) = \\dfrac{10}{1 \\cdot 4 \\cdot 10} = 0{,}25',
          '\\text{Só P } (MF = 58{,}6^\\circ \\Rightarrow \\angle G = -121{,}4^\\circ):\\quad \\omega_c = 2{,}82\\text{ rad/s},\\quad |G(j2{,}82)| = -23{,}64\\text{ dB} \\;\\Rightarrow\\; K_P = 15{,}21',
          'K_{\\text{pos}} = K_P \\cdot G(0) = 15{,}21 \\cdot 0{,}25 = 3{,}80 \\;\\Rightarrow\\; e_P = \\dfrac{1}{1 + 3{,}80} = 0{,}208 = 20{,}8\\% > 2\\% \\;(\\text{P não serve!})'
        ],
        stepBode: {
          title: 'Bode do Item (a) — Malha com Controlador P: L_P(s) = 15,21·G(s) (ωc = 2,82 rad/s, MF = 58,6°)',
          expr: '152.12/((s+1)*(s+4)*(s+10))',
          label: 'L_P(s) = 15,21·G(s) (Só P)',
          markerW: 2.82,
          markerLabel: 'ωc = 2,82 (P)',
          wMin: 0.1,
          wMax: 100
        }
      },
      {
        stepTitle: 'Item (b) — Projeto do Controlador PI (zi, ωc, Kc e MG)',
        theoryNote: 'Usamos o PI com zero próximo ao polo lento (zi = |s_lenta|/1,1 = 0,909 rad/s) para zerar o erro e aplicamos o procedimento da MF em G_PI(s).',
        explanation: 'Parâmetros finais do controlador PI:',
        equations: [
          'z_i = \\dfrac{1}{1{,}1} = 0{,}909\\text{ rad/s}, \\qquad \\omega_c = 1{,}76\\text{ rad/s}, \\qquad K_c = 7{,}97',
          'C(s) = 7{,}97\\,\\dfrac{s + 0{,}909}{s}, \\qquad MG = 17{,}2\\text{ dB}\\;(\\omega_{180} = 6{,}42\\text{ rad/s}) > 6\\text{ dB}\\;\\checkmark'
        ],
        stepBode: {
          title: 'Bode do Item (b) — Malha com Controlador PI: L_PI(s) = 7,97·[(s+0,909)/s]·G(s) (ωc = 1,76 rad/s, MF = 58,6°, MG = 17,2 dB)',
          expr: '(79.7*(s+0.909))/(s*(s+1)*(s+4)*(s+10))',
          label: 'L_PI(s) = 7,97·[(s+0,909)/s]·G(s)',
          markerW: 1.76,
          markerLabel: 'ωc = 1,76 (PI)',
          wMin: 0.1,
          wMax: 100
        }
      },
      {
        stepTitle: 'Item (c) — Simulação ao Degrau com PI e Comparação com o P',
        theoryNote: 'O PI zera completamente o erro estacionário (de 20,8% para 0%) mantendo o sobressinal abaixo do limite de 10%.',
        explanation: 'Desempenho ao degrau com PI:',
        equations: [
          'M_p = 8{,}9\\% \\le 10\\%\\;\\checkmark, \\qquad t_s = 2{,}14\\text{ s}, \\qquad e_{ss} = 0\\% \\;(\\text{contra } 20{,}8\\% \\text{ do P no item a})'
        ]
      },
      {
        stepTitle: 'Item (d) — Circuito PI com Amp-Op (C = 10 µF)',
        theoryNote: 'No PI com amp-op inversor, zi = 1/(R2·C) e Kc = R2/R1. Como C = 10 µF foi dado, calculamos R2 primeiro e depois R1.',
        explanation: 'Dimensionamento de R₂ e R₁:',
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
      insertBeforeStepIndex: 2,
      compensatedExpr: '(34.1*(s+2.01))/((s+4.11)*s*(s+2)*(s+5))',
      compensatedLabel: 'L(s) = 34,1·[(s+2,01)/(s+4,11)]·G(s) (MF = 53,2°)'
    },
    title: 'Aula 24 · Exercício 1 (Slide 25/27)',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+5)}, \\qquad M_p \\le 15\\%,\\; t_s \\le 4\\text{ s},\\; e_{\\text{rampa}} \\le 0{,}6',
    scilabVerifiedNote: 'Scilab 2027: C(s) = 34,1(s+2,01)/(s+4,11), MF = 53,2°, MG = 14,8 dB, Mp = 14,8%, ts = 3,70 s.',
    steps: [
      {
        stepTitle: 'Passo 0 — Triagem do Tipo da Planta',
        theoryNote: 'Conferimos se há polo na origem (Tipo 1) para garantir erro ao degrau nulo e validar as fórmulas exatas de MFdes e ωc,des.',
        explanation: 'Há 1 polo na origem (s = 0) → Planta Tipo 1. Segue o método direto do Avanço de Fase.',
        equations: ['N = 1 \\;(\\text{Tipo 1})']
      },
      {
        stepTitle: 'Passo 1 — Especificações na Frequência (ζ, MFdes, ωn e ωc,des)',
        theoryNote: 'Traduzimos Mp ≤ 15% e ts ≤ 4 s em metas de frequência (MFdes e ωc,des) que vão guiar a leitura no 1º Bode.',
        explanation: 'Fórmula literal, substituição e resultado para cada grandeza de especificação:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(0{,}15)}{\\sqrt{\\pi^2 + \\ln^2(0{,}15)}} = 0{,}517',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(0{,}517)}{0{,}775}\\right) = 53{,}2^\\circ',
          '\\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{0{,}517 \\cdot 4} = 1{,}934\\text{ rad/s}',
          '\\omega_{c,\\text{des}} = \\omega_n\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2} = 1{,}934 \\cdot 0{,}775 = 1{,}498\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 2 — Leituras no Bode (K = 1) e Deficiência de Fase (φdef)',
        theoryNote: 'Lemos |G| em dB e ∠G em ωc,des no 1º Bode acima, convertemos |G| para linear (10^(MdB/20)) e calculamos φdef para confirmar se falta fase (φdef > 0 → Avanço).',
        explanation: 'Leitura no 1º Bode em ωc,des = 1,498 rad/s, conferência enxuta (s = j1,498) e deficiência de fase:',
        equations: [
          '|G(j1{,}498)|_{\\text{dB}} = -25{,}82\\text{ dB} \\;\\Rightarrow\\; |G(j1{,}498)| = 10^{-25{,}82/20} = 0{,}0512',
          '\\text{Conferência: } G(j1{,}498) = \\dfrac{1}{(j1{,}498)(j1{,}498+2)(j1{,}498+5)} \\;\\Rightarrow\\; |G| = 0{,}0512',
          '\\angle G(j1{,}498) = -90^\\circ - \\arctan\\!\\left(\\dfrac{1{,}498}{2}\\right) - \\arctan\\!\\left(\\dfrac{1{,}498}{5}\\right) = -143{,}5^\\circ',
          '\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j\\omega_{c,\\text{des}})\\bigr] = 53{,}2^\\circ - \\bigl[180^\\circ + (-143{,}5^\\circ)\\bigr] = +16{,}7^\\circ > 0 \\;(\\text{Avanço de Fase})'
        ]
      },
      {
        stepTitle: 'Passo 3 — Os Três Ganhos (Kmáx, Kc e Kerro)',
        theoryNote: 'Antes de calcular α e T, comparamos o ganho do erro (Kerro) com o teto absoluto Kmáx e o limite prático 0,9·Kmáx para saber se UM único avanço resolve sem explodir o esforço de controle.',
        explanation: 'Fórmulas dos três ganhos (teto Kmáx, centrado Kc e ganho do erro Kerro) e suas substituições:',
        equations: [
          'K_{\\max} = \\dfrac{\\cos\\varphi_{\\text{def}}}{|G(j\\omega_{c,\\text{des}})|} = \\dfrac{\\cos(16{,}7^\\circ)}{0{,}0512} = 18{,}7 \\;\\Rightarrow\\; 0{,}9\\,K_{\\max} = 16{,}8',
          '\\alpha_c = \\dfrac{1 - \\operatorname{sen}\\varphi_{\\text{def}}}{1 + \\operatorname{sen}\\varphi_{\\text{def}}} = \\dfrac{1 - \\operatorname{sen}(16{,}7^\\circ)}{1 + \\operatorname{sen}(16{,}7^\\circ)} = 0{,}554 \\;\\Rightarrow\\; K_c = \\dfrac{\\sqrt{\\alpha_c}}{|G(j\\omega_{c,\\text{des}})|} = \\dfrac{\\sqrt{0{,}554}}{0{,}0512} = 14{,}5',
          'K_{\\text{erro}} = \\dfrac{2 \\cdot 5}{e_{\\text{rampa}}} = \\dfrac{10}{0{,}6} = 16{,}67 \\;\\Rightarrow\\; K = \\max(K_c;\\,K_{\\text{erro}}) = \\max(14{,}5;\\,16{,}67) = 16{,}67 \\le 16{,}8\\;\\checkmark'
        ]
      },
      {
        stepTitle: 'Passo 4 — Módulo Imposto (Mm) e Viabilidade',
        theoryNote: 'Calculamos o ganho Mm que o compensador precisa entregar em ωc,des para fechar |K·Gc·G| = 1 e confirmamos Mm·cos(φm) > 1 (garante 0 < α < 1).',
        explanation: 'Fórmula de Mm e teste de viabilidade Mm·cos(φm) > 1:',
        equations: [
          'M_m = \\dfrac{1}{K\\,|G(j\\omega_{c,\\text{des}})|} = \\dfrac{1}{16{,}67 \\cdot 0{,}0512} = 1{,}172',
          'M_m\\cos\\varphi_m = 1{,}172 \\cdot \\cos(16{,}7^\\circ) = 1{,}172 \\cdot 0{,}9578 = 1{,}123 > 1\\;\\checkmark'
        ]
      },
      {
        stepTitle: 'Passo 5 — Fórmulas Diretas de α, T, zc, pc e C(s)',
        theoryNote: 'Com Mm e φm = φdef viáveis, aplicamos as duas fórmulas analíticas diretas da Aula 24 para encontrar α e T sem tentativa e erro.',
        explanation: 'Fórmulas diretas de α, T, zero zc, polo pc e controlador final C(s):',
        equations: [
          '\\alpha = \\dfrac{M_m\\cos\\varphi_m - 1}{M_m^2 - M_m\\cos\\varphi_m} = \\dfrac{1{,}123 - 1}{1{,}172^2 - 1{,}123} = \\dfrac{0{,}123}{0{,}251} = 0{,}489',
          'T = \\dfrac{M_m - \\cos\\varphi_m}{\\omega_{c,\\text{des}}\\operatorname{sen}\\varphi_m} = \\dfrac{1{,}172 - 0{,}9578}{1{,}498 \\cdot 0{,}2874} = 0{,}498\\text{ s}',
          'z_c = \\dfrac{1}{T} = \\dfrac{1}{0{,}498} = 2{,}01, \\quad p_c = \\dfrac{1}{\\alpha T} = \\dfrac{1}{0{,}489 \\cdot 0{,}498} = 4{,}11, \\quad C(s) = \\dfrac{K}{\\alpha}\\,\\dfrac{s + z_c}{s + p_c} = 34{,}1\\,\\dfrac{s + 2{,}01}{s + 4{,}11}'
        ]
      },
      {
        stepTitle: 'Passo 6 — Verificação Final, Circuito (R = 100 kΩ, R₃ = 10 kΩ) e Item (c)',
        theoryNote: 'Conferimos MF, MG, resposta ao degrau, dimensionamos o circuito com 2 Amp-Ops e mostramos por que e_rampa ≤ 0,5 (item c) é inviável com um único avanço (Kerro > Kmáx).',
        explanation: 'Fórmulas dos componentes do circuito (C₁ = T/R, C₂ = αT/R, R₄ = K·R₃) e teste do item (c):',
        equations: [
          'C_1 = \\dfrac{T}{R} = \\dfrac{0{,}498}{100\\times 10^3} = 4{,}98\\,\\mu\\text{F}, \\qquad C_2 = \\dfrac{\\alpha T}{R} = \\dfrac{0{,}489 \\cdot 0{,}498}{100\\times 10^3} = 2{,}44\\,\\mu\\text{F}, \\qquad R_4 = K\\,R_3 = 16{,}67 \\cdot 10\\text{ k}\\Omega = 167\\text{ k}\\Omega',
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
      insertBeforeStepIndex: 2,
      compensatedExpr: '(54.8*(s+1.57))/((s+3.23)*s*(s+2)*(s+8))',
      compensatedLabel: 'L(s) = 54,8·[(s+1,57)/(s+3,23)]·G(s) (Item b, MF = 58,6°)'
    },
    title: 'Aula 24 · Exercício 2 (Slide 25/28)',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+8)}, \\qquad M_p \\le 10\\%,\\; t_s \\le 3\\text{ s}',
    scilabVerifiedNote: 'Scilab 2027: ωc,des = 1,628, φdef = 19,25°, Kmáx = 32,4, Kc = 24,3. Item (b): C(s) = 54,8(s+1,57)/(s+3,23).',
    steps: [
      {
        stepTitle: 'Passo 0 — Triagem do Tipo da Planta',
        theoryNote: 'Verificamos o integrador na origem para confirmar sistema Tipo 1 e liberar as relações de MFdes e ωc,des.',
        explanation: 'Há 1 polo na origem (s = 0) → Planta Tipo 1. Segue o método direto.',
        equations: ['N = 1 \\;(\\text{Tipo 1})']
      },
      {
        stepTitle: 'Passo 1 — Especificações na Frequência (ζ, MFdes, ωn e ωc,des)',
        theoryNote: 'Convertemos Mp ≤ 10% e ts ≤ 3 s nas metas de frequência que são comuns aos quatro itens (a, b, c, d).',
        explanation: 'Fórmula literal, substituição numérica e resultado de ζ, MFdes, ωn e ωc,des:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(0{,}10)}{\\sqrt{\\pi^2 + \\ln^2(0{,}10)}} = 0{,}591',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(0{,}591)}{0{,}722}\\right) = 58{,}6^\\circ',
          '\\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{0{,}591 \\cdot 3} = 2{,}256\\text{ rad/s}',
          '\\omega_{c,\\text{des}} = \\omega_n\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2} = 2{,}256 \\cdot 0{,}722 = 1{,}628\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 2 — Leituras no Bode (K = 1) e Deficiência de Fase (φdef)',
        theoryNote: 'Lemos |G| em dB e ∠G em ωc,des = 1,628 rad/s no 1º Bode acima, convertemos |G| para linear (10^(MdB/20)) e confirmamos que falta fase (φdef > 0).',
        explanation: 'Leitura no 1º Bode em ωc,des = 1,628 rad/s, conferência enxuta (s = j1,628) e deficiência de fase:',
        equations: [
          '|G(j1{,}628)|_{\\text{dB}} = -30{,}70\\text{ dB} \\;\\Rightarrow\\; |G(j1{,}628)| = 10^{-30{,}70/20} = 0{,}0292',
          '\\text{Conferência: } G(j1{,}628) = \\dfrac{1}{(j1{,}628)(j1{,}628+2)(j1{,}628+8)} \\;\\Rightarrow\\; |G| = 0{,}0292',
          '\\angle G(j1{,}628) = -90^\\circ - \\arctan\\!\\left(\\dfrac{1{,}628}{2}\\right) - \\arctan\\!\\left(\\dfrac{1{,}628}{8}\\right) = -140{,}7^\\circ',
          '\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j\\omega_{c,\\text{des}})\\bigr] = 58{,}6^\\circ - (180^\\circ - 140{,}7^\\circ) = +19{,}3^\\circ > 0 \\;(\\text{Avanço de Fase})'
        ]
      },
      {
        stepTitle: 'Passo 3 — Os Três Ganhos (Kmáx, 0,9·Kmáx, Kc e Kerro nos 4 cenários)',
        theoryNote: 'Comparamos o ganho pedido pelo erro em cada cenário (a, b, c, d) com Kc = 24,3, 0,9·Kmáx = 29,1 e o teto Kmáx = 32,4.',
        explanation: 'Fórmulas de Kmáx, αc e Kc seguidas da triagem dos 4 cenários:',
        equations: [
          'K_{\\max} = \\dfrac{\\cos\\varphi_{\\text{def}}}{|G(j\\omega_{c,\\text{des}})|} = \\dfrac{\\cos(19{,}3^\\circ)}{0{,}0292} = 32{,}4 \\;\\Rightarrow\\; 0{,}9\\,K_{\\max} = 29{,}1',
          '\\alpha_c = \\dfrac{1 - \\operatorname{sen}\\varphi_{\\text{def}}}{1 + \\operatorname{sen}\\varphi_{\\text{def}}} = 0{,}504 \\;\\Rightarrow\\; K_c = \\dfrac{\\sqrt{\\alpha_c}}{|G(j\\omega_{c,\\text{des}})|} = \\dfrac{\\sqrt{0{,}504}}{0{,}0292} = 24{,}3',
          '\\text{(a) } K = 24{,}3 \\;\\checkmark, \\quad \\text{(b) } K = 26{,}7 \\le 29{,}1\\;\\checkmark, \\quad \\text{(c) } K = 32{,}0 = 0{,}99 K_{\\max}\\;(\\text{alerta!}), \\quad \\text{(d) } K = 40 > 32{,}4\\;(\\text{inviável})'
        ]
      },
      {
        stepTitle: 'Passo 4 — Módulo Imposto (Mm) e Viabilidade (Item b: e ≤ 0,6)',
        theoryNote: 'Para o item (b) (K = 26,7), calculamos Mm e confirmamos Mm·cos(φm) > 1. No item (d) (K = 40), Mm·cos(φm) < 1, confirmando a inviabilidade.',
        explanation: 'Fórmula de Mm e teste Mm·cos(φm) > 1 para K = 26,7 (item b):',
        equations: [
          'M_m = \\dfrac{1}{K\\,|G(j\\omega_{c,\\text{des}})|} = \\dfrac{1}{26{,}7 \\cdot 0{,}0292} = 1{,}283, \\qquad M_m\\cos\\varphi_m = 1{,}283 \\cdot \\cos(19{,}3^\\circ) = 1{,}211 > 1\\;\\checkmark'
        ]
      },
      {
        stepTitle: 'Passo 5 — Fórmulas Diretas de α, T e Controladores C(s)',
        theoryNote: 'Aplicamos as duas fórmulas diretas de α e T (mostradas passo a passo para o item b) e comparamos os controladores nos 3 cenários viáveis (a, b, c).',
        explanation: 'Cálculo explícito de α, T, zc e pc no item (b) (K = 26,7, Mm = 1,283, φm = 19,25°) e resumo comparativo:',
        equations: [
          '\\alpha = \\dfrac{M_m\\cos\\varphi_m - 1}{M_m^2 - M_m\\cos\\varphi_m} = \\dfrac{1{,}211 - 1}{1{,}283^2 - 1{,}211} = \\dfrac{0{,}211}{0{,}435} = 0{,}487',
          'T = \\dfrac{M_m - \\cos\\varphi_m}{\\omega_{c,\\text{des}}\\operatorname{sen}\\varphi_m} = \\dfrac{1{,}283 - 0{,}944}{1{,}628 \\cdot 0{,}330} = 0{,}636\\text{ s} \\;\\Rightarrow\\; z_c = \\dfrac{1}{T} = 1{,}57,\\; p_c = \\dfrac{1}{\\alpha T} = 3{,}23',
          '\\text{(a) Centrado } (K = 24{,}3):\\; C(s) = 48{,}3\\,\\dfrac{s+1{,}16}{s+2{,}29} \\quad | \\quad \\text{(b) } e \\le 0{,}6\\;(K = 26{,}7):\\; C(s) = 54{,}8\\,\\dfrac{s+1{,}57}{s+3{,}23}',
          '\\text{(c) } e \\le 0{,}5\\;(K = 32{,}0):\\; C(s) = 382\\,\\dfrac{s+4{,}22}{s+50{,}4} \\;(\\text{K/}\\alpha\\text{ dispara } 7\\times \\Rightarrow \\text{evitar!})'
        ]
      },
      {
        stepTitle: 'Passo 6 — Verificação Final (Degrau, Margens e Regra 0,9·Kmáx)',
        theoryNote: 'Mostra na prática por que subir K de 24,3 para 26,7 elimina a cauda lenta do zero (ts cai de 3,49 s para 2,27 s), mas encostar em Kmáx (item c) explode K/α para 382 (usar avanço-atraso).',
        explanation: 'Resultados de simulação e circuito do item (b):',
        equations: [
          '\\text{(a) } M_p = 8{,}8\\%,\\; t_s = 3{,}49\\text{ s } (>3\\text{ s}) \\qquad | \\qquad \\text{(b) } M_p = 9{,}2\\%,\\; t_s = 2{,}27\\text{ s}\\;\\checkmark,\\; MG = 16{,}1\\text{ dB}',
          '\\text{Circuito (b): } C_1 = 6{,}36\\,\\mu\\text{F},\\quad C_2 = 3{,}10\\,\\mu\\text{F},\\quad R_4 = 267\\text{ k}\\Omega'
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
      insertBeforeStepIndex: 2,
      compensatedExpr: '1960/((s+1)*(s+4)*(s+10))',
      compensatedLabel: 'Só P (K = 196): MF = −23° (Instável!)'
    },
    title: 'Aula 24 · Exercício 3 (Slide 26/29) — Triagem antes de Calcular',
    statementLatex: 'G(s) = \\dfrac{10}{(s+1)(s+4)(s+10)}, \\qquad M_p \\le 10\\%,\\; t_s \\le 2\\text{ s},\\; e_P \\le 2\\%',
    scilabVerifiedNote: 'Scilab 2027: ωc,des = 2,442, φdef = −8,54° < 0 (sobra fase → atraso de fase).',
    steps: [
      {
        stepTitle: 'Passo 0 — Triagem do Tipo da Planta (Tipo 0 com eP ≤ 2%)',
        theoryNote: 'Mesmo sendo Tipo 0 (sem integrador), o enunciado exige eP ≤ 2%, o que garante valor final ≥ 0,98 e valida a fórmula da Margem de Fase.',
        explanation: 'Como G(0) = 10/40 = 0,25, calculamos o ganho K exigido pelo erro ao degrau:',
        equations: [
          'e_P = \\dfrac{1}{1 + K_{\\text{pos}}} \\le 0{,}02 \\;\\Rightarrow\\; K_{\\text{pos}} = 49 \\;\\Rightarrow\\; K_{\\text{erro}} = \\dfrac{49}{0{,}25} = 196'
        ]
      },
      {
        stepTitle: 'Passo 1 — Especificações na Frequência (ζ, MFdes, ωn e ωc,des)',
        theoryNote: 'Traduzimos Mp ≤ 10% e ts ≤ 2 s em MFdes e ωc,des para saber em qual frequência ler o 1º Bode.',
        explanation: 'Fórmula literal, substituição numérica e resultado de ζ, MFdes, ωn e ωc,des:',
        equations: [
          '\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(0{,}10)}{\\sqrt{\\pi^2 + \\ln^2(0{,}10)}} = 0{,}591',
          'MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(0{,}591)}{0{,}722}\\right) = 58{,}6^\\circ',
          '\\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{0{,}591 \\cdot 2} = 3{,}383\\text{ rad/s}',
          '\\omega_{c,\\text{des}} = \\omega_n\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2} = 3{,}383 \\cdot 0{,}722 = 2{,}442\\text{ rad/s}'
        ]
      },
      {
        stepTitle: 'Passo 2 — Leitura no Bode (K = 1) em ωc,des = 2,44 rad/s e φdef',
        theoryNote: 'Este é o passo decisivo: lemos |G| em dB e ∠G no 1º Bode acima e descobrimos o sinal de φdef ANTES de sair aplicando fórmulas de avanço.',
        explanation: 'Leitura no 1º Bode em ωc,des = 2,442 rad/s, conferência enxuta (s = j2,442) e deficiência de fase:',
        equations: [
          '|G(j2{,}442)|_{\\text{dB}} = -22{,}10\\text{ dB} \\;\\Rightarrow\\; |G(j2{,}442)| = 10^{-22{,}10/20} = 0{,}0785',
          '\\text{Conferência: } G(j2{,}442) = \\dfrac{10}{(j2{,}442+1)(j2{,}442+4)(j2{,}442+10)} \\;\\Rightarrow\\; |G| = 0{,}0785',
          '\\angle G(j2{,}442) = -\\arctan(2{,}442) - \\arctan\\!\\left(\\dfrac{2{,}442}{4}\\right) - \\arctan\\!\\left(\\dfrac{2{,}442}{10}\\right) = -112{,}9^\\circ',
          '\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j\\omega_{c,\\text{des}})\\bigr] = 58{,}6^\\circ - (180^\\circ - 112{,}9^\\circ) = -8{,}5^\\circ < 0 \\;(\\text{SOBRA FASE!})'
        ]
      },
      {
        stepTitle: 'Passo 3 — Os Três Ganhos do Avanço (Kmáx e Kc)',
        status: 'skipped',
        theoryNote: 'Como φdef = −8,5° < 0 (sobra fase em ωc,des), o compensador necessário NÃO é de Avanço de Fase. Logo, calcular Kmáx e Kc de avanço não faz sentido físico aqui.',
        explanation: 'Com o ganho do erro (K = 196), |K·G(j2,44)| = 196·0,0785 = 15,4 (+23,8 dB): falta ATENUAR o módulo em alta frequência, e não adicionar fase.'
      },
      {
        stepTitle: 'Passo 4 — Módulo Imposto (Mm) e Diagnóstico de Atraso',
        status: 'skipped',
        theoryNote: 'Em vez de Mm > 1 (que amplifica, típico de avanço), aqui obtemos Mm = 0,065 < 1 (atenuação) com φm < 0. Isso identifica matematicamente um Compensador de Atraso de Fase (α > 1).',
        explanation: 'Verificação do regime de atraso:',
        equations: [
          'M_m = \\dfrac{1}{K\\,|G(j\\omega_{c,\\text{des}})|} = \\dfrac{1}{196 \\cdot 0{,}0785} = 0{,}065 < 1, \\qquad \\varphi_m < 0 \\;\\Rightarrow\\; \\alpha = 15{,}6 > 1\\;(\\text{Atraso de Fase})'
        ]
      },
      {
        stepTitle: 'Passo 5 — Fórmulas de Avanço (α < 1 e T)',
        status: 'skipped',
        theoryNote: 'Não projetamos avanço de fase (0 < α < 1) porque ele elevaria ainda mais o ganho em alta frequência. O projeto correto será feito com Compensador de Atraso de Fase (próxima aula, com α = 15,6 e T = 2,55 s).',
        explanation: 'Interrompemos o roteiro de avanço aqui — compensador indicado: Atraso de Fase.'
      },
      {
        stepTitle: 'Passo 6 — Verificação do P Puro com K = 196 (Justificativa)',
        theoryNote: 'Mesmo sem projetar o avanço, verificamos no 2º Bode abaixo o que ocorre com P puro (K = 196): a malha fecha INSTÁVEL (MF = −23°), confirmando que o P sozinho não serve e que precisamos do Atraso de Fase.',
        explanation: 'Com L(s) = 196·G(s): MF = −23° (instável!).'
      }
    ]
  }
];
