/**
 * Conteúdo estruturado da Aula 21 — Diagrama de Bode: revisão para leitura
 * Fundamentos de Controle Clássico · Prof. Leandro Castilho Brolin (UTFPR Campo Mourão)
 */

export interface DbReferenceCard {
  db: string;
  linear: string;
  note: string;
}

export const DB_REFERENCE_CARDS: DbReferenceCard[] = [
  { db: '+20 dB', linear: '×10', note: 'Uma década de ganho' },
  { db: '+6 dB', linear: '×2', note: 'Dobro da amplitude (exato: +6,02 dB)' },
  { db: '0 dB', linear: '×1', note: 'Ganho unitário (sem amplificação nem atenuação)' },
  { db: '−3 dB', linear: '×0,707', note: '1/√2 — frequência de corte de um polo real' },
  { db: '−6 dB', linear: '×0,5', note: 'Metade da amplitude (exato: −6,02 dB)' },
  { db: '−20 dB', linear: '×0,1', note: 'Um décimo da amplitude' }
];

export interface QuickDbQuizItem {
  id: string;
  promptDb: number;
  label: string;
  mentalDecomp: string;
  mentalLinear: string;
  exactLinear: string;
}

export const QUICK_DB_QUIZ: QuickDbQuizItem[] = [
  {
    id: 'q1',
    promptDb: -20,
    label: '−20 dB',
    mentalDecomp: 'Valor direto da tabela',
    mentalLinear: '×0,1',
    exactLinear: '0,100'
  },
  {
    id: 'q2',
    promptDb: 26,
    label: '+26 dB',
    mentalDecomp: '+20 dB + 6 dB → 10 × 2',
    mentalLinear: '×20',
    exactLinear: '19,95'
  },
  {
    id: 'q3',
    promptDb: -9,
    label: '−9 dB',
    mentalDecomp: '−6 dB − 3 dB → 0,5 × 0,707',
    mentalLinear: '×0,354',
    exactLinear: '0,355'
  },
  {
    id: 'q4',
    promptDb: 40,
    label: '+40 dB',
    mentalDecomp: '+20 dB + 20 dB → 10 × 10',
    mentalLinear: '×100',
    exactLinear: '100,0'
  }
];

export interface BodeSignatureRow {
  factor: string;
  factorLatex: string;
  magnitude: string;
  phase: string;
  whereToLook: string;
}

export const BODE_SIGNATURES_TABLE: BodeSignatureRow[] = [
  {
    factor: 'Ganho K',
    factorLatex: 'K',
    magnitude: 'reta em 20·log|K|',
    phase: '0° (−180° se K < 0)',
    whereToLook: 'nível em baixa freq.'
  },
  {
    factor: 'Integradores',
    factorLatex: '\\frac{1}{s^N}',
    magnitude: '−20N dB/déc desde o início',
    phase: '−90N° constante',
    whereToLook: 'inclinação em baixa freq.'
  },
  {
    factor: 'Polo real',
    factorLatex: '\\frac{1}{1 + s/p}',
    magnitude: '0 → −20 dB/déc',
    phase: '0° → −90°',
    whereToLook: '−3 dB e −45° em ω = p'
  },
  {
    factor: 'Zero real',
    factorLatex: '1 + \\frac{s}{z}',
    magnitude: '0 → +20 dB/déc',
    phase: '0° → +90°',
    whereToLook: '+3 dB e +45° em ω = z'
  },
  {
    factor: 'Par complexo',
    factorLatex: '\\frac{\\omega_n^2}{s^2 + 2\\zeta\\omega_n s + \\omega_n^2}',
    magnitude: '0 → −40 dB/déc',
    phase: '0° → −180°',
    whereToLook: 'pico em ωn se ζ < 0,707'
  },
  {
    factor: 'Zero no SPD',
    factorLatex: '1 - \\frac{s}{z}',
    magnitude: 'igual ao zero real',
    phase: '0° → −90°',
    whereToLook: 'fase cai sem o módulo cair'
  }
];

export interface ErrorConstantBodeRow {
  slope: string;
  type: number;
  constantLatex: string;
  bodeRule: string;
  essLatex: string;
}

export const ERROR_CONSTANT_BODE_TABLE: ErrorConstantBodeRow[] = [
  {
    slope: '0 dB/déc',
    type: 0,
    constantLatex: 'K_p = \\lim_{s\\to 0} G(s)',
    bodeRule: 'Kp = 10^(M₀/20) (patamar em baixa freq.)',
    essLatex: 'e_{\\text{degrau}} = \\frac{1}{1 + K_p}'
  },
  {
    slope: '−20 dB/déc',
    type: 1,
    constantLatex: 'K_v = \\lim_{s\\to 0} s\\,G(s)',
    bodeRule: 'Kv = ω onde a reta prolongada cruza 0 dB',
    essLatex: 'e_{\\text{rampa}} = \\frac{1}{K_v}'
  },
  {
    slope: '−40 dB/déc',
    type: 2,
    constantLatex: 'K_a = \\lim_{s\\to 0} s^2\\,G(s)',
    bodeRule: 'Ka = ω² onde a reta prolongada cruza 0 dB',
    essLatex: 'e_{\\text{parábola}} = \\frac{1}{K_a}'
  }
];

export interface ActivityPlantItem {
  id: 'planta-a' | 'planta-b';
  name: string;
  expr: string;
  latex: string;
  bodeFormLatex: string;
  testW: number;
  wMin: number;
  wMax: number;
  answers: {
    tipo: string;
    constante: string;
    parComplexo: string;
    saidaSen5t: string;
    alertaEstabilidade: string;
  };
  scilabCode: string;
}

export const ACTIVITY_PLANTS: ActivityPlantItem[] = [
  {
    id: 'planta-a',
    name: 'Planta A (Slide 19)',
    expr: '20/((s+1)*(s+10))',
    latex: 'G_A(s) = \\frac{20}{(s+1)(s+10)}',
    bodeFormLatex: 'G_A(s) = \\frac{2}{(1 + s)(1 + s/10)}',
    testW: 5,
    wMin: 0.1,
    wMax: 100,
    answers: {
      tipo: 'Tipo 0 — patamar horizontal (0 dB/déc) em baixa frequência e fase partindo de 0°.',
      constante: 'Kp = 2 (patamar M₀ ≈ +6,0 dB → 10^(6/20) = 2,0). Em malha fechada unitária, e_degrau = 1/(1+2) = 0,333.',
      parComplexo: 'Não há par complexo. A curva cai suavemente (−20 dB/déc após ω = 1 e −40 dB/déc após ω = 10) sem pico de ressonância (2 polos reais em −1 e −10).',
      saidaSen5t: 'Em ω = 5 rad/s: |G_A(j5)| ≈ −9,1 dB (0,351) e ∠G_A(j5) ≈ −105,3° → y_ss(t) = 0,351·sen(5t − 105,3°).',
      alertaEstabilidade: 'Estável em malha aberta e em malha fechada unitária (polos MF em −5,5 ± j1,32).'
    },
    scilabCode: `// Conferência da Planta A (Aula 21 - Slide 19)
s = poly(0, 's');
GA = syslin('c', 20/((s+1)*(s+10)));
scf(0); clf();
bode(GA, 0.1, 100, "rad");

w = 5;
Gw = horner(GA.num, %i*w) / horner(GA.den, %i*w);
MdB = 20*log10(abs(Gw))
Mlin = abs(Gw)
fase = atan(imag(Gw), real(Gw))*180/%pi`
  },
  {
    id: 'planta-b',
    name: 'Planta B (Slide 19)',
    expr: '100/(s*(s^2+s+25))',
    latex: 'G_B(s) = \\frac{100}{s(s^2 + s + 25)}',
    bodeFormLatex: 'G_B(s) = \\frac{4}{s\\left(1 + \\frac{s}{25} + \\frac{s^2}{25}\\right)}',
    testW: 5,
    wMin: 0.1,
    wMax: 100,
    answers: {
      tipo: 'Tipo 1 — inclinação inicial de −20 dB/déc e fase partindo de −90° (um integrador 1/s).',
      constante: 'Kv = 4 (em ω = 1 rad/s a reta de baixa freq. passa em +12 dB = 20·log(4), cruzando 0 dB em ω = 4 rad/s).',
      parComplexo: 'Sim! Pico pronunciado em ω ≈ 5 rad/s com queda brusca de fase (−90° → −270°): par complexo com ωn = 5 rad/s e amortecimento muito baixo (ζ = 0,1).',
      saidaSen5t: 'Em ω = 5 rad/s: |G_B(j5)| ≈ +12,0 dB (×4,0) e ∠G_B(j5) = −180° → ganho de 4× com inversão de fase. Obs.: por ter polo em s = 0, a resposta ao seno em malha aberta mantém deslocamento constante (termo de 1/s).',
      alertaEstabilidade: 'ATENÇÃO (Slide 14): A malha fechada unitária de G_B é INSTÁVEL (1 + G_B = s³ + s² + 25s + 100 = 0 viola Routh: 1·25 < 1·100; em ∠ = −180° o módulo é +12 dB > 0 dB). Por isso a fórmula e_rampa = 1/Kv NÃO vale em malha fechada!'
    },
    scilabCode: `// Conferência da Planta B (Aula 21 - Slide 19)
s = poly(0, 's');
GB = syslin('c', 100/(s*(s^2 + s + 25)));
scf(1); clf();
bode(GB, 0.1, 100, "rad");

w = 5;
Gw = horner(GB.num, %i*w) / horner(GB.den, %i*w);
MdB = 20*log10(abs(Gw))
Mlin = abs(Gw)
fase = atan(imag(Gw), real(Gw))*180/%pi // atenção: próximo de -180°

// Verificar estabilidade em malha fechada:
T = GB /. 1;
roots(T.den) // há polos no semiplano direito (instável!)`
  }
];

export interface ScilabPracticeFt {
  id: string;
  symbol: string;
  expr: string;
  latex: string;
  whatToLookFor: string;
  findings: string;
  markers: { w: number; label: string }[];
  scilabCode: string;
}

export const SCILAB_PRACTICE_FTS: ScilabPracticeFt[] = [
  {
    id: 'g1',
    symbol: 'G₁(s)',
    expr: '10/(s+2)',
    latex: 'G_1(s) = \\frac{10}{s+2} = \\frac{5}{1 + s/2}',
    whatToLookFor: 'Patamar e ponto de −3 dB',
    findings:
      'Patamar em baixa frequência: Kp = 5 (+14,0 dB). Ponto 3 dB abaixo do patamar (+11,0 dB) e fase −45° ocorrem exatamente no polo em ω = 2 rad/s. Inclinação final −20 dB/déc e fase → −90°.',
    markers: [{ w: 2, label: 'p = 2' }],
    scilabCode: `s = poly(0, 's');
G1 = syslin('c', 10/(s+2));
scf(1); clf();
bode(G1, 0.1, 100, "rad");`
  },
  {
    id: 'g2',
    symbol: 'G₂(s)',
    expr: '100/(s*(s+10))',
    latex: 'G_2(s) = \\frac{100}{s(s+10)} = \\frac{10}{s(1 + s/10)}',
    whatToLookFor: 'Onde a reta Kv/ω cruza 0 dB?',
    findings:
      'Sistema Tipo 1 com Kv = 10. A reta prolongada de baixa frequência (−20 dB/déc) cruza 0 dB em ω = 10 rad/s. Já a curva real passa em −3 dB em ω = 10 (pois o polo também está em 10), cruzando 0 dB antes (em ω ≈ 7,86 rad/s).',
    markers: [{ w: 10, label: 'Kv = p = 10' }],
    scilabCode: `s = poly(0, 's');
G2 = syslin('c', 100/(s*(s+10)));
scf(1); clf();
bode(G2, 0.1, 100, "rad");`
  },
  {
    id: 'g3',
    symbol: 'G₃(s)',
    expr: '25/(s^2+2*s+25)',
    latex: 'G_3(s) = \\frac{25}{s^2 + 2s + 25} \\quad (\\omega_n = 5,\\; \\zeta = 0{,}2)',
    whatToLookFor: 'Altura do pico e ωr',
    findings:
      'Como ζ = 0,2 < 0,707, há pico de ressonância acentuado: ωr = 5√(1 − 2·0,2²) = 4,80 rad/s e Mr = 1/(2·0,2·√0,96) = 2,55 (+8,14 dB). A fase cai rapidamente em torno de ωn = 5 rad/s.',
    markers: [{ w: 4.8, label: 'ωr = 4,8' }],
    scilabCode: `s = poly(0, 's');
G3 = syslin('c', 25/(s^2+2*s+25));
scf(1); clf();
bode(G3, 0.1, 100, "rad");`
  },
  {
    id: 'g4',
    symbol: 'G₄(s)',
    expr: '25/(s^2+8*s+25)',
    latex: 'G_4(s) = \\frac{25}{s^2 + 8s + 25} \\quad (\\omega_n = 5,\\; \\zeta = 0{,}8)',
    whatToLookFor: 'Há pico? Quanto cai em ω = 5?',
    findings:
      'Não há pico de ressonância porque ζ = 0,8 > 0,707. Em ω = ωn = 5 rad/s, |G₄(j5)| = 1/(2ζ) = 1/1,6 = 0,625, caindo −4,08 dB abaixo do patamar de 0 dB, com transição de fase muito mais suave que G₃.',
    markers: [{ w: 5, label: 'ωn = 5' }],
    scilabCode: `s = poly(0, 's');
G4 = syslin('c', 25/(s^2+8*s+25));
scf(1); clf();
bode(G4, 0.1, 100, "rad");`
  },
  {
    id: 'g5',
    symbol: 'G₅(s)',
    expr: '10*(s+1)/(s*(s+10))',
    latex: 'G_5(s) = \\frac{10(s+1)}{s(s+10)} = \\frac{1\\cdot(1+s)}{s(1+s/10)}',
    whatToLookFor: 'O que o zero faz com a inclinação?',
    findings:
      'Começa a −20 dB/déc (integrador, Kv = 1). O zero em ω = 1 soma +20 dB/déc, achatando o módulo para um patamar de 0 dB/déc entre ω = 1 e ω = 10 e elevando a fase (pico de fase ≈ −35° em ω ≈ 3,16 rad/s). Após o polo em ω = 10, volta a cair a −20 dB/déc e −90°.',
    markers: [
      { w: 1, label: 'z = 1' },
      { w: 10, label: 'p = 10' }
    ],
    scilabCode: `s = poly(0, 's');
G5 = syslin('c', 10*(s+1)/(s*(s+10)));
scf(1); clf();
bode(G5, 0.1, 100, "rad");`
  },
  {
    id: 'g6',
    symbol: 'G₆(s)',
    expr: '(1-s)/(1+s)',
    latex: 'G_6(s) = \\frac{1 - s}{1 + s}',
    whatToLookFor: 'O módulo muda? E a fase?',
    findings:
      'Filtro passa-tudo (fase não mínima: zero no SPD em s = +1 e polo simétrico em s = −1). O módulo permanece constante em 0 dB (|G₆(jω)| = 1) para toda frequência, mas a fase cai continuamente de 0° até −180° (passando por −90° em ω = 1 rad/s).',
    markers: [{ w: 1, label: 'ω = 1 (−90°)' }],
    scilabCode: `s = poly(0, 's');
G6 = syslin('c', (1-s)/(1+s));
scf(1); clf();
bode(G6, 0.1, 100, "rad");`
  }
];

export const BODE_LAB_PRESETS = [
  { label: 'Aquecimento (Slide 3)', expr: '40/((s+2)*(s+10))', latex: '\\frac{40}{(s+2)(s+10)}', wTest: 10, ampX: 1 },
  { label: 'Bode Real (Slide 13)', expr: '10*(s+3)/(s*(s+2)*(s^2+s+2))', latex: '\\frac{10(s+3)}{s(s+2)(s^2+s+2)}', wTest: 1.41, ampX: 1 },
  { label: 'Tipo 1 (Slide 15)', expr: '50/(s*(s+5))', latex: '\\frac{50}{s(s+5)}', wTest: 10, ampX: 1 },
  { label: 'Tipo 2 (Slide 15)', expr: '10*(s+1)/(s^2*(s+5))', latex: '\\frac{10(s+1)}{s^2(s+5)}', wTest: 1.41, ampX: 1 },
  { label: 'Passa-Tudo (Slide 20)', expr: '(1-s)/(1+s)', latex: '\\frac{1-s}{1+s}', wTest: 1, ampX: 1 },
  { label: 'Planta A (Slide 19)', expr: '20/((s+1)*(s+10))', latex: '\\frac{20}{(s+1)(s+10)}', wTest: 5, ampX: 1 },
  { label: 'Planta B (Slide 19)', expr: '100/(s*(s^2+s+25))', latex: '\\frac{100}{s(s^2+s+25)}', wTest: 5, ampX: 1 }
];
