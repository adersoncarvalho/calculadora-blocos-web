/**
 * Memorial Algébrico Passo a Passo de Todos os Exercícios da P3 (Aulas 21 a 24)
 * Todas as expressões fracionárias usam \dfrac{...}{...} e todos os valores foram
 * conferidos diretamente no Scilab 2027.0.0.
 */

export interface AlgebraicStepItem {
  stepTitle: string;
  explanation: string;
  latex?: string;
}

export interface SolvedAlgebraicExercise {
  id: string;
  title: string;
  statementLatex: string;
  scilabVerifiedNote: string;
  steps: AlgebraicStepItem[];
}

export const AULA21_ALGEBRAIC_EXERCISES: SolvedAlgebraicExercise[] = [
  {
    id: 'a21-planta-a',
    title: 'Aula 21 · Atividade (Slide 19) — Planta A',
    statementLatex: 'G_A(s) = \\dfrac{20}{(s+1)(s+10)} = \\dfrac{2}{(1+s)\\left(1+\\dfrac{s}{10}\\right)}, \\qquad r(t) = \\operatorname{sen}(5t)',
    scilabVerifiedNote: 'Scilab: |G_A(j5)| = 0,3508 (−9,10 dB), ∠G_A(j5) = −105,26°.',
    steps: [
      {
        stepTitle: '1. Forma de Bode, Tipo e Constante de Erro',
        explanation: 'Colocando os fatores na forma (1 + s/p), não há polo na origem (N = 0 → Tipo 0). O ganho DC é Kp = 2 (+6,02 dB).',
        latex: 'K_p = \\lim_{s\\to 0} G_A(s) = \\dfrac{20}{1 \\cdot 10} = 2 \\;\\Rightarrow\\; M_0 = 20\\log_{10}(2) = +6{,}02\\text{ dB}, \\quad e_{\\text{degrau}} = \\dfrac{1}{1+2} = 0{,}333'
      },
      {
        stepTitle: '2. Módulo em ω = 5 rad/s',
        explanation: 'Substituindo s = j5 e tomando o módulo de cada fator do denominador:',
        latex: '|G_A(j5)| = \\dfrac{20}{|1+j5|\\,|10+j5|} = \\dfrac{20}{\\sqrt{1^2+5^2}\\,\\sqrt{10^2+5^2}} = \\dfrac{20}{\\sqrt{26}\\,\\sqrt{125}} = \\dfrac{20}{5{,}099 \\cdot 11{,}180} = 0{,}3508 \\;(-9{,}10\\text{ dB})'
      },
      {
        stepTitle: '3. Fase em ω = 5 rad/s (soma de fatores) e Saída em Regime',
        explanation: 'Somando a fase de cada polo real para evitar saltos da calculadora:',
        latex: '\\angle G_A(j5) = -\\arctan\\!\\left(\\dfrac{5}{1}\\right) - \\arctan\\!\\left(\\dfrac{5}{10}\\right) = -78{,}69^\\circ - 26{,}57^\\circ = -105{,}26^\\circ \\;\\Rightarrow\\; y_{ss}(t) = 0{,}351\\operatorname{sen}(5t - 105{,}3^\\circ)'
      }
    ]
  },
  {
    id: 'a21-planta-b',
    title: 'Aula 21 · Atividade (Slide 19) — Planta B (Instável em MF)',
    statementLatex: 'G_B(s) = \\dfrac{100}{s(s^2 + s + 25)} = \\dfrac{4}{s\\left(1 + \\dfrac{s}{25} + \\dfrac{s^2}{25}\\right)}, \\qquad r(t) = \\operatorname{sen}(5t)',
    scilabVerifiedNote: 'Scilab: |G_B(j5)| = 4,0000 (+12,04 dB), ∠G_B(j5) = −180,00°, polo MF em Re = +1,074 (instável).',
    steps: [
      {
        stepTitle: '1. Tipo, Kv e Par Complexo',
        explanation: 'Há 1 integrador (Tipo 1, −20 dB/déc inicial). Do termo quadrático s² + 2ζωn s + ωn² = s² + s + 25:',
        latex: 'K_v = \\lim_{s\\to 0} s\\,G_B(s) = \\dfrac{100}{25} = 4, \\qquad \\omega_n = \\sqrt{25} = 5\\text{ rad/s}, \\qquad 2\\zeta\\omega_n = 1 \\Rightarrow \\zeta = \\dfrac{1}{10} = 0{,}1'
      },
      {
        stepTitle: '2. Módulo e Fase exatos em ω = ωn = 5 rad/s',
        explanation: 'Em ω = 5, a parte real de (25 − ω²) zera e sobra apenas j5 no par complexo:',
        latex: 'G_B(j5) = \\dfrac{100}{(j5)(25 - 25 + j5)} = \\dfrac{100}{-25} = -4 \\;\\Rightarrow\\; |G_B(j5)| = 4\\;(+12{,}04\\text{ dB}), \\quad \\angle G_B(j5) = -90^\\circ - 90^\\circ = -180^\\circ'
      },
      {
        stepTitle: '3. Prova de Instabilidade em Malha Fechada (Routh-Hurwitz)',
        explanation: 'Equação característica 1 + G_B(s) = 0 → s³ + s² + 25s + 100 = 0. Para 3ª ordem, estabilidade exige a₂·a₁ > a₃·a₀:',
        latex: 'a_2 a_1 = 1 \\cdot 25 = 25 \\; < \\; a_3 a_0 = 1 \\cdot 100 = 100 \\;\\Rightarrow\\; \\text{INSTÁVEL em MF (e}_{\\text{rampa}} = \\dfrac{1}{K_v}\\text{ NÃO vale!)}'
      }
    ]
  }
];

export const AULA22_ALGEBRAIC_EXERCISES: SolvedAlgebraicExercise[] = [
  {
    id: 'a22-nyquist-ex1',
    title: 'Aula 22 · Exemplo 1 (Slide 11) — K crítico por Nyquist',
    statementLatex: 'L(s) = \\dfrac{K}{(s+1)(s+2)(s+5)} = \\dfrac{K}{s^3 + 8s^2 + 17s + 10}, \\qquad P = 0',
    scilabVerifiedNote: 'Scilab: ω₁₈₀ = √17 = 4,123 rad/s, K_crít = 126 (instável para K > 126).',
    steps: [
      {
        stepTitle: '1. Substituir s = jω e separar Parte Real e Imaginária do Denominador',
        explanation: 'Expandindo (jω)³ + 8(jω)² + 17(jω) + 10 = (10 − 8ω²) + jω(17 − ω²):',
        latex: 'L(j\\omega) = \\dfrac{K}{(10 - 8\\omega^2) + j\\omega(17 - \\omega^2)}'
      },
      {
        stepTitle: '2. Frequência de cruzamento do eixo real negativo (ω₁₈₀)',
        explanation: 'A curva cruza o eixo real quando a parte imaginária do denominador é nula (ω > 0):',
        latex: '17 - \\omega_{180}^2 = 0 \\;\\Rightarrow\\; \\omega_{180} = \\sqrt{17} \\approx 4{,}123\\text{ rad/s}'
      },
      {
        stepTitle: '3. Ponto de cruzamento e Condição de Estabilidade (Z = N = 0)',
        explanation: 'Substituindo ω₁₈₀² = 17 na parte real e exigindo que a curva não envolva −1:',
        latex: 'L(j\\omega_{180}) = \\dfrac{K}{10 - 8(17)} = -\\dfrac{K}{126} \\;\\Rightarrow\\; -\\dfrac{K}{126} > -1 \\;\\Longleftrightarrow\\; K < 126'
      }
    ]
  },
  {
    id: 'a22-tarefa-mf45',
    title: 'Aula 22 · Tarefa (Slide 17) — Achar K exato para MF = 45°',
    statementLatex: 'L(s) = \\dfrac{K}{s(s+2)(s+10)}, \\qquad \\text{Condição: } MF = 45^\\circ',
    scilabVerifiedNote: 'Scilab: ωc = 1,483 rad/s, K = 37,33 (MG = 16,17 dB em ω₁₈₀ = √20 = 4,472 rad/s).',
    steps: [
      {
        stepTitle: '1. Expressão da Fase e Equação para MF = 45°',
        explanation: 'MF = 45° exige ∠L(jωc) = −180° + 45° = −135°. Como o integrador 1/s já contribui com −90°:',
        latex: '-90^\\circ - \\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) - \\arctan\\!\\left(\\dfrac{\\omega_c}{10}\\right) = -135^\\circ \\;\\Rightarrow\\; \\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) + \\arctan\\!\\left(\\dfrac{\\omega_c}{10}\\right) = 45^\\circ'
      },
      {
        stepTitle: '2. Aplicar tan(A + B) = 1 para resolver ωc algebricamente',
        explanation: 'Usando a identidade trigonométrica tan(A + B) = (tan A + tan B)/(1 − tan A · tan B) = tan(45°) = 1:',
        latex: '\\dfrac{\\dfrac{\\omega_c}{2} + \\dfrac{\\omega_c}{10}}{1 - \\dfrac{\\omega_c^2}{20}} = 1 \\;\\Rightarrow\\; \\dfrac{12\\omega_c}{20 - \\omega_c^2} = 1 \\;\\Rightarrow\\; \\omega_c^2 + 12\\omega_c - 20 = 0 \\;\\Rightarrow\\; \\omega_c = -6 + \\sqrt{56} = 1{,}4833\\text{ rad/s}'
      },
      {
        stepTitle: '3. Calcular K pela Condição de Módulo |L(jωc)| = 1',
        explanation: 'Impondo |L(j1,4833)| = 1 para cruzar 0 dB exatamente nessa frequência:',
        latex: 'K = \\omega_c\\sqrt{2^2 + \\omega_c^2}\\,\\sqrt{10^2 + \\omega_c^2} = 1{,}4833 \\cdot 2{,}490 \\cdot 10{,}109 = 37{,}33'
      }
    ]
  }
];

export const AULA23_ALGEBRAIC_EXERCISES: SolvedAlgebraicExercise[] = [
  {
    id: 'a23-ex1',
    title: 'Aula 23 · Exercício 1 (Slide 27/29) — Passo a Passo Completo',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+5)}, \\qquad M_p \\le 15\\% \\quad (\\text{e } t_s \\le 4\\text{ s ou } t_s \\le 8\\text{ s})',
    scilabVerifiedNote: 'Scilab: ζ = 0,517, MF = 53,17°, ωc = 0,969 rad/s, K = 10,97, MG = 16,09 dB, Mp = 14,7%, ts = 5,77 s.',
    steps: [
      {
        stepTitle: 'Passo 0 e 1 — Triagem, ζ e MF desejada',
        explanation: 'Planta Tipo 1 (há polo na origem). De Mp = 0,15 obtemos ζ e MFdes pela fórmula exata:',
        latex: '\\zeta = \\dfrac{-\\ln(0{,}15)}{\\sqrt{\\pi^2 + \\ln^2(0{,}15)}} = 0{,}517, \\qquad MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2(0{,}517)}{\\sqrt{\\sqrt{1+4(0{,}517)^4} - 2(0{,}517)^2}}\\right) = 53{,}2^\\circ'
      },
      {
        stepTitle: 'Passo 2 e 3 — Achar ωc onde ∠G(jωc) = −180° + 53,2° = −126,8°',
        explanation: 'Igualando a fase da planta a −126,8° (isto é, soma dos dois polos reais = 36,8°):',
        latex: '\\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) + \\arctan\\!\\left(\\dfrac{\\omega_c}{5}\\right) = 36{,}8^\\circ \\;\\Rightarrow\\; \\dfrac{7\\omega_c}{10 - \\omega_c^2} = \\tan(36{,}8^\\circ) = 0{,}748 \\;\\Rightarrow\\; \\omega_c = 0{,}969\\text{ rad/s}'
      },
      {
        stepTitle: 'Passo 5 e 6 — Ganho K, Margem de Ganho (ω₁₈₀) e Erro à Rampa',
        explanation: 'Calculando K = 1/|G(jωc)|, cruzamento de fase ω₁₈₀ = √(2·5) = √10 e erro à rampa:',
        latex: 'K = 0{,}969\\sqrt{2^2 + 0{,}969^2}\\,\\sqrt{5^2 + 0{,}969^2} = 10{,}97\\;(+20{,}8\\text{ dB}), \\qquad \\omega_{180} = \\sqrt{10} = 3{,}162\\text{ rad/s}'
      },
      {
        stepTitle: 'Verificação de MG e Erro à Rampa',
        explanation: 'Em ω₁₈₀ = √10, o módulo de L(jω₁₈₀) = K / [ω₁₈₀ · (2+5) · ω₁₈₀] = K / 70:',
        latex: '|L(j\\omega_{180})| = \\dfrac{10{,}97}{70} = 0{,}1567 \\Rightarrow MG = -20\\log_{10}(0{,}1567) = 16{,}1\\text{ dB}, \\qquad K_{\\text{vel}} = \\dfrac{10{,}97}{10} = 1{,}10 \\Rightarrow e_{\\text{rampa}} = \\dfrac{1}{1{,}10} = 0{,}91'
      },
      {
        stepTitle: 'Item (b) — Deficiência de Fase para ts ≤ 4 s e ts ≤ 8 s',
        explanation: 'Calculando ωn = 4/(ζ·ts), ωc,des = 0,775·ωn e φdef = MFdes − [180° + ∠G(jωc,des)]:',
        latex: 't_s \\le 4\\text{ s}:\\; \\omega_{c,\\text{des}} = 1{,}50,\\; \\angle G = -143{,}5^\\circ \\Rightarrow \\varphi_{\\text{def}} = +16{,}7^\\circ\\;(\\text{Avanço}); \\quad t_s \\le 8\\text{ s}:\\; \\omega_{c,\\text{des}} = 0{,}75 \\Rightarrow \\varphi_{\\text{def}} = -7{,}8^\\circ\\;(\\text{P basta})'
      }
    ]
  },
  {
    id: 'a23-ex2',
    title: 'Aula 23 · Exercício 2 (Slide 27/30) — Passo a Passo Completo',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+8)}, \\qquad M_p \\le 10\\%',
    scilabVerifiedNote: 'Scilab: ζ = 0,591, MF = 58,59°, ωc = 0,925 rad/s, K = 16,44, MG = 19,76 dB (ω₁₈₀ = 4,00), Mp = 9,3%, ts = 4,35 s.',
    steps: [
      {
        stepTitle: 'Item (a) — ζ, MFdes, ωc e K',
        explanation: 'Para Mp = 10% temos ζ = 0,591 e MFdes = 58,6°. Exigindo ∠G(jωc) = −180° + 58,6° = −121,4°:',
        latex: '\\arctan\\!\\left(\\dfrac{\\omega_c}{2}\\right) + \\arctan\\!\\left(\\dfrac{\\omega_c}{8}\\right) = 31{,}4^\\circ \\;\\Rightarrow\\; \\omega_c = 0{,}925\\text{ rad/s}, \\quad K = 0{,}925\\sqrt{4 + 0{,}925^2}\\,\\sqrt{64 + 0{,}925^2} = 16{,}44\\;(+24{,}3\\text{ dB})'
      },
      {
        stepTitle: 'Margem de Ganho e Erro à Rampa do Item (a)',
        explanation: 'Cruzamento de −180° em ω₁₈₀ = √(2·8) = 4 rad/s, onde |G(j4)| = 1 / [10·16] = 1/160:',
        latex: 'MG = 20\\log_{10}\\!\\left(\\dfrac{160}{16{,}44}\\right) = 19{,}8\\text{ dB}, \\qquad K_{\\text{vel}} = \\dfrac{16{,}44}{16} = 1{,}027 \\;\\Rightarrow\\; e_{\\text{rampa}} = \\dfrac{1}{1{,}027} = 0{,}974'
      },
      {
        stepTitle: 'Item (b) — Deficiência de Fase para ts ≤ 6 s e ts ≤ 3 s',
        explanation: 'Usando ωn = 4/(0,591·ts) e ωc,des = 0,722·ωn:',
        latex: 't_s \\le 6\\text{ s}:\\; \\omega_{c,\\text{des}} = 0{,}81 \\Rightarrow \\varphi_{\\text{def}} = -3{,}4^\\circ\\;(\\text{P basta}); \\qquad t_s \\le 3\\text{ s}:\\; \\omega_{c,\\text{des}} = 1{,}63 \\Rightarrow \\varphi_{\\text{def}} = +19{,}2^\\circ\\;(\\text{Avanço})'
      },
      {
        stepTitle: 'Item (c) — Erro à rampa ≤ 0,2 com ts ≤ 6 s',
        explanation: 'Exigir erampa ≤ 0,2 impõe Kvel ≥ 5 → K = 5·16 = 80. Com K = 80, MG cai para 6,0 dB e MF cai para 16,8° (Mp = 62%):',
        latex: 'K = 80 \\;\\Rightarrow\\; MG = 20\\log_{10}\\!\\left(\\dfrac{160}{80}\\right) = 6{,}0\\text{ dB}, \\quad MF = 16{,}8^\\circ \\;(\\text{inaceitável}). \\text{ Como } \\varphi_{\\text{def}} \\le 0 \\Rightarrow \\text{Atraso ou PI.}'
      }
    ]
  },
  {
    id: 'a23-ex3',
    title: 'Aula 23 · Exercício 3 (Slide 28/31) — Planta Tipo 0 com PI',
    statementLatex: 'G(s) = \\dfrac{10}{(s+1)(s+4)(s+10)}, \\qquad M_p \\le 10\\%,\\; e_P \\le 2\\%',
    scilabVerifiedNote: 'Scilab: PI com zi = 0,909 → ωc = 1,759 rad/s, Kc = 7,97, MG = 17,21 dB (ω₁₈₀ = 6,42), Mp = 8,9%, ts = 2,14 s.',
    steps: [
      {
        stepTitle: 'Item (a) — Passo 0 (Tipo 0) e falha do Controlador P',
        explanation: 'Sem polo na origem (Tipo 0) com G(0) = 10/40 = 0,25. Projetando P para MF = 58,6° dá ωc = 2,82 rad/s e K = 15,2:',
        latex: 'K_{\\text{pos}} = 15{,}2 \\cdot 0{,}25 = 3{,}80 \\;\\Rightarrow\\; e_P = \\dfrac{1}{1 + 3{,}80} = 20{,}8\\% > 2\\% \\quad (M_{p,\\text{sim}} = 24{,}1\\% \\gg 10\\%)'
      },
      {
        stepTitle: 'Item (b–c) — PI com zero cancelando o polo lento (s = −1)',
        explanation: 'Escolhendo zi = |s_lenta|/1,1 = 1/1,1 = 0,909, a malha L(s) = Kc·[(s+0,909)/s]·G(s) vira Tipo 1 (erro ao degrau = 0):',
        latex: '\\angle\\!\\left(\\dfrac{s+0{,}909}{s}G(s)\\right)\\Big|_{\\omega_c} = -121{,}4^\\circ \\;\\Rightarrow\\; \\omega_c = 1{,}76\\text{ rad/s}, \\quad K_c = \\dfrac{1}{|G_{PI}(j1{,}76)|} = 7{,}97 \\;\\Rightarrow\\; MG = 17{,}2\\text{ dB}'
      },
      {
        stepTitle: 'Item (d) — Circuito PI com Amp-Op (C = 10 µF)',
        explanation: 'Para o integrador-proporcional inversor com C(s) = Kc·(s + zi)/s = (R₂/R₁)·(s + 1/(R₂C))/s:',
        latex: 'R_2 = \\dfrac{1}{z_i\\,C} = \\dfrac{1}{0{,}909 \\cdot 10\\times 10^{-6}} = 110\\text{ k}\\Omega, \\qquad R_1 = \\dfrac{R_2}{K_c} = \\dfrac{110\\text{ k}\\Omega}{7{,}97} = 13{,}8\\text{ k}\\Omega'
      }
    ]
  }
];

export const AULA24_ALGEBRAIC_EXERCISES: SolvedAlgebraicExercise[] = [
  {
    id: 'a24-ex1',
    title: 'Aula 24 · Exercício 1 (Slide 25/27) — Avanço Direto Completo',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+5)}, \\qquad M_p \\le 15\\%,\\; t_s \\le 4\\text{ s},\\; e_{\\text{rampa}} \\le 0{,}6',
    scilabVerifiedNote: 'Scilab: C(s) = 34,1(s+2,01)/(s+4,11), MF = 53,2°, MG = 14,8 dB, Mp = 14,8%, ts = 3,70 s.',
    steps: [
      {
        stepTitle: 'Passos 1 e 2 — Especificações e Leitura no Bode (K = 1)',
        explanation: 'De Mp = 15% → ζ = 0,517, MFdes = 53,2°; de ts = 4 s → ωn = 4/(0,517·4) = 1,934 e ωc,des = 1,498 rad/s:',
        latex: '|G(j1{,}498)| = \\dfrac{1}{1{,}498\\sqrt{4+1{,}498^2}\\,\\sqrt{25+1{,}498^2}} = 0{,}0512\\;(-25{,}82\\text{ dB}), \\quad \\angle G = -143{,}5^\\circ \\Rightarrow \\varphi_{\\text{def}} = 53{,}2^\\circ - 36{,}5^\\circ = 16{,}7^\\circ'
      },
      {
        stepTitle: 'Passo 3 — Os 3 Ganhos (Kmáx, Kc e Kerro)',
        explanation: 'Como Kvel = K/10 ≥ 1/0,6 → Kerro = 16,67. Verificando a regra do 0,9·Kmáx:',
        latex: 'K_{\\max} = \\dfrac{\\cos 16{,}7^\\circ}{0{,}0512} = 18{,}7, \\quad K_c = \\dfrac{\\sqrt{0{,}554}}{0{,}0512} = 14{,}5, \\quad K = \\max(14{,}5;\\,16{,}67) = 16{,}67 \\le 0{,}9\\cdot 18{,}7 = 16{,}8\\;\\checkmark'
      },
      {
        stepTitle: 'Passos 4 e 5 — Fórmulas Diretas de Mm, α, T, zc e pc',
        explanation: 'Calculando Mm = 1/(K·|G|) = 1,172 e aplicando as duas fórmulas diretas:',
        latex: '\\alpha = \\dfrac{1{,}172\\cos 16{,}7^\\circ - 1}{1{,}172^2 - 1{,}172\\cos 16{,}7^\\circ} = 0{,}489, \\quad T = \\dfrac{1{,}172 - \\cos 16{,}7^\\circ}{1{,}498\\operatorname{sen}16{,}7^\\circ} = 0{,}498\\text{ s} \\;\\Rightarrow\\; C(s) = 34{,}1\\,\\dfrac{s + 2{,}01}{s + 4{,}11}'
      },
      {
        stepTitle: 'Circuito (R = 100 kΩ, R₃ = 10 kΩ) e Item (c)',
        explanation: 'Capacitores e ganho do 2º estágio; para erampa ≤ 0,5 exige Kerro = 20 > Kmáx = 18,7 (inviável com 1 avanço):',
        latex: 'C_1 = \\dfrac{T}{R} = 4{,}98\\,\\mu\\text{F}, \\quad C_2 = \\dfrac{\\alpha T}{R} = 2{,}44\\,\\mu\\text{F}, \\quad R_4 = K\\,R_3 = 167\\text{ k}\\Omega'
      }
    ]
  },
  {
    id: 'a24-ex2',
    title: 'Aula 24 · Exercício 2 (Slide 25/28) — Comparação de K (Itens a–d)',
    statementLatex: 'G(s) = \\dfrac{1}{s(s+2)(s+8)}, \\qquad M_p \\le 10\\%,\\; t_s \\le 3\\text{ s}',
    scilabVerifiedNote: 'Scilab: ωc,des = 1,628, φdef = 19,25°, Kmáx = 32,4, Kc = 24,3. Item (b): C(s) = 54,8(s+1,57)/(s+3,23).',
    steps: [
      {
        stepTitle: 'Passos 1 a 3 — Leituras em ωc,des = 1,628 rad/s e Ganhos',
        explanation: 'De Mp = 10% (ζ = 0,591, MF = 58,6°) e ts = 3 s (ωn = 2,256 → ωc,des = 1,628):',
        latex: '|G(j1{,}628)| = 0{,}0292\\;(-30{,}70\\text{ dB}), \\quad \\angle G = -140{,}7^\\circ \\Rightarrow \\varphi_{\\text{def}} = 19{,}3^\\circ, \\quad K_{\\max} = 32{,}4,\\; 0{,}9 K_{\\max} = 29{,}1,\\; K_c = 24{,}3'
      },
      {
        stepTitle: 'Itens (a) Centrado e (b) erampa ≤ 0,6 (K = 26,7)',
        explanation: 'No centrado (K = 24,3) o zero em 1,16 deixa cauda (ts = 3,49 s). Subindo para K = 26,7 (e ≤ 0,6), ts cai para 2,27 s:',
        latex: '(a)\\; C(s) = 48{,}3\\,\\dfrac{s+1{,}16}{s+2{,}29}; \\qquad (b)\\; M_m = \\dfrac{1}{26{,}7\\cdot 0{,}0292} = 1{,}283 \\Rightarrow \\alpha = 0{,}487,\\; T = 0{,}636\\text{ s} \\Rightarrow C(s) = 54{,}8\\,\\dfrac{s+1{,}57}{s+3{,}23}'
      },
      {
        stepTitle: 'Itens (c) e ≤ 0,5 e (d) e ≤ 0,4 — Limite de Viabilidade',
        explanation: 'Em (c), K = 32 = 0,99·Kmáx faz α despencar para 0,084 e K/α disparar para 382 (usar avanço-atraso). Em (d), K = 40 > Kmáx (inviável):',
        latex: '(c)\\; K = 32{,}0 \\Rightarrow \\dfrac{K}{\\alpha} = 382 \\;(\\text{viola } 0{,}9 K_{\\max}); \\qquad (d)\\; K = 40{,}0 > K_{\\max} = 32{,}4 \\;(\\text{inviável})'
      }
    ]
  },
  {
    id: 'a24-ex3',
    title: 'Aula 24 · Exercício 3 (Slide 26/29) — Triagem antes de Calcular',
    statementLatex: 'G(s) = \\dfrac{10}{(s+1)(s+4)(s+10)}, \\qquad M_p \\le 10\\%,\\; t_s \\le 2\\text{ s},\\; e_P \\le 2\\%',
    scilabVerifiedNote: 'Scilab: ωc,des = 2,442, φdef = −8,54° < 0 (sobra fase → atraso de fase).',
    steps: [
      {
        stepTitle: 'Item (a) — Passo 0 e Ganho K para o Erro ao Degrau',
        explanation: 'Como eP ≤ 2% é exigido, a malha ficará quase Tipo 1 e a fórmula da MF vale. Como G(0) = 10/40 = 0,25:',
        latex: 'e_P = \\dfrac{1}{1 + K_{\\text{pos}}} \\le 0{,}02 \\;\\Rightarrow\\; K_{\\text{pos}} = 49 = K\\cdot \\dfrac{1}{4} \\;\\Rightarrow\\; K = 196'
      },
      {
        stepTitle: 'Item (b) — Leitura em ωc,des = 2,44 rad/s e φdef',
        explanation: 'Com K = 1 em ωc,des = 2,442 rad/s, sobra fase (φdef < 0):',
        latex: '|G(j2{,}44)| = 0{,}0785\\;(-22{,}1\\text{ dB}), \\quad \\angle G = -112{,}9^\\circ \\;\\Rightarrow\\; \\varphi_{\\text{def}} = 58{,}6^\\circ - (180^\\circ - 112{,}9^\\circ) = -8{,}5^\\circ < 0'
      },
      {
        stepTitle: 'Item (c) — Decisão do Compensador',
        explanation: 'Não falta fase, mas com K = 196 o módulo em ωc,des sobe para +23,8 dB (e só P fecha instável com MF = −23°). Logo é preciso atenuar módulo → Atraso de Fase:',
        latex: 'M_m = \\dfrac{1}{196 \\cdot 0{,}0785} = 0{,}065 < 1, \\quad \\varphi_m < 0 \\;\\Rightarrow\\; \\alpha = 15{,}6 > 1 \\;(\\text{Atraso de Fase})'
      }
    ]
  }
];
