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
      tipo: 'Tipo 0. Por quê? No diagrama de Bode em baixa frequência (ω → 0,1 rad/s), o módulo forma um patamar horizontal (inclinação de 0 dB/déc) e a fase parte de 0°. Como cada integrador (1/s) adiciona −20 dB/déc na inclinação inicial e −90° na fase inicial, ausência de inclinação e fase partindo de 0° provam que não há polos na origem (N = 0).',
      constante: 'Kp = 2 (planta Tipo 0 usa constante de posição Kp). Por quê? Como não há integrador, o patamar horizontal em baixa frequência vale M₀ = 20·log₁₀(Kp). Lendo no gráfico em ω = 0,1 rad/s, o patamar está em +6,0 dB → Kp = 10^(6,02/20) = 2,0. Pela equação: Kp = lim(s→0) 20/[(s+1)(s+10)] = 20/10 = 2. Em malha fechada unitária, o erro ao degrau é e_ss = 1/(1 + Kp) = 1/3 ≈ 0,333.',
      parComplexo: 'Não há par complexo. Por quê? Um par de polos complexos subamortecidos (ζ < 0,707) cria um pico de ressonância no módulo e uma queda abrupta de 180° na fase em torno de ωn. Na Planta A, a curva de módulo cai suavemente (0 → −20 dB/déc após ω = 1 rad/s e → −40 dB/déc após ω = 10 rad/s) sem nenhum pico, e a fase desce gradualmente ao longo de mais de duas décadas (0° → −180°). Isso é a assinatura clássica de 2 polos reais distintos em s = −1 e s = −10.',
      saidaSen5t: 'y_ss(t) = 0,351·sen(5t − 105,3°). Por quê? Para entrada senoidal r(t) = X·sen(ωt), a saída em regime permanente de uma planta linear estável é y_ss(t) = X·|G(jω)|·sen(ωt + ∠G(jω)). Na linha tracejada ω = 5 rad/s do gráfico: módulo ≈ −9,1 dB → ganho linear |G_A(j5)| = 10^(−9,10/20) = 0,3508; fase ∠G_A(j5) = −atan(5/1) − atan(5/10) = −78,69° − 26,57° = −105,26°.',
      alertaEstabilidade: 'Estável em malha aberta (polos em −1 e −10) e em malha fechada unitária: 1 + G_A(s) = 0 ⇒ (s+1)(s+10) + 20 = s² + 11s + 30 = (s+5)(s+6) = 0, logo os polos de malha fechada são reais negativos em s = −5 e s = −6.'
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
      tipo: 'Tipo 1. Por quê? Em baixa frequência (ω = 0,1 a 1 rad/s), o módulo cai a −20 dB/déc (vai de +32 dB em ω = 0,1 para +12 dB em ω = 1) e a fase parte exatamente de −90°. Essa combinação (−20 dB/déc e −90° iniciais) é a assinatura de exatamente 1 polo na origem (um integrador 1/s, N = 1).',
      constante: 'Kv = 4 (planta Tipo 1 usa constante de velocidade Kv). Por quê? Na reta assintótica de baixa frequência de um sistema Tipo 1, |G(jω)| ≈ Kv/ω. Em ω = 1 rad/s, o valor da reta é 20·log₁₀(Kv) = +12,0 dB → Kv = 10^(12,04/20) = 4,0 (e a reta cruza 0 dB em ω = Kv = 4 rad/s). Pela equação: Kv = lim(s→0) s·G_B(s) = 100/25 = 4.',
      parComplexo: 'Sim, há par complexo com ζ muito baixo (ζ = 0,1). Por quê? Em ω = 5 rad/s o módulo apresenta um pico pronunciado de ressonância (o ganho sobe antes de cair a −60 dB/déc) e a fase despenca de forma quase vertical em 180° (de −90° para −270°). Quanto menor o amortecimento ζ, maior o pico e mais íngreme a queda de fase. Pela equação: s² + s + 25 = s² + 2ζωn·s + ωn² ⇒ ωn = 5 rad/s e 2ζ(5) = 1 ⇒ ζ = 0,1.',
      saidaSen5t: 'Em ω = 5 rad/s: |G_B(j5)| = +12,04 dB (ganho linear 4,0) e ∠G_B(j5) = −180° → componente senoidal 4·sen(5t − 180°) = −4·sen(5t). Por quê? Substituindo s = j5: G_B(j5) = 100 / [j5·(−25 + j5 + 25)] = 100 / (j5·j5) = 100 / (−25) = −4, ou seja, módulo 4 (+12,04 dB) e fase −180° (inversão de sinal). Obs.: por ter integrador 1/s, a resposta em malha aberta ao seno também carrega um deslocamento DC constante.',
      alertaEstabilidade: 'ATENÇÃO (Slide 14): A malha fechada unitária de G_B é INSTÁVEL! Por quê? Em 1 + G_B(s) = 0 ⇒ s³ + s² + 25s + 100 = 0, o critério de Routh falha (1·25 < 1·100) e os polos de malha fechada ficam em +1,074 ± j5,533 (semiplano direito) e −3,148. No próprio Bode já dá para ver: quando a fase cruza −180° (ω = 5 rad/s), o módulo ainda é +12 dB (> 0 dB), dando margem de ganho negativa (−12 dB). Por isso a fórmula e_rampa = 1/Kv NÃO vale em malha fechada!'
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
