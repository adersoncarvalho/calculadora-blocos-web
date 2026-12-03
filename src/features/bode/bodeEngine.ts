/**
 * Motor Numérico e Analítico de Diagrama de Bode (Aula 21 — Controle Clássico)
 * Avalia G(jw), desempacota fase continuamente (sem saltos de ±180°),
 * identifica tipo do sistema, constantes Kp/Kv/Ka, fase mínima vs. não mínima,
 * picos de ressonância e resposta senoidal em regime permanente.
 */

import { parseRatExpr } from '@/core/algebra/parser';
import { isUnivariateInS, toUnivariateArr, trimUni } from '@/core/algebra/polynomial';
import { RatFunc, ratAdd, ratOne } from '@/core/algebra/rational';
import { ComplexNumber, computeRootsPoly } from '@/core/analysis/stability';

export interface BodePoint {
  w: number;
  magLinear: number;
  magDb: number;
  phaseDeg: number; // fase contínua (unwrapped) em graus
  wrappedPhaseDeg: number; // fase restrita a (-180°, 180°]
}

export interface BodeFactorSignature {
  kind: 'gain' | 'integrator' | 'differentiator' | 'real_pole' | 'real_zero' | 'rhp_pole' | 'rhp_zero' | 'complex_pole' | 'complex_zero';
  label: string;
  cornerFreq?: number;
  zeta?: number;
  mrDb?: number;
  wr?: number;
  multiplicity?: number;
  note: string;
}

export interface BodeSystemAnalysis {
  valid: boolean;
  error?: string;
  expr: string;
  numAsc: number[];
  denAsc: number[];
  poles: ComplexNumber[];
  zeros: ComplexNumber[];
  systemType: number; // N = nº de integradores (polos em s = 0)
  bodeGainK: number; // K na forma de Bode: G(s) ≈ K / s^N para s -> 0
  errorConstantName: 'Kp' | 'Kv' | 'Ka' | 'K';
  errorConstantValue: number;
  lowFreqSlopeDbDec: number; // -20 * N (ou +20 se diferenciador)
  highFreqSlopeDbDec: number; // -20 * (np - nz)
  highFreqPhaseDeg: number; // fase assintótica em alta frequência (considerando fase não mínima)
  isOpenLoopStable: boolean;
  isClosedLoopStable: boolean;
  isMinimumPhase: boolean;
  hasRhpZeros: boolean;
  hasRhpPoles: boolean;
  resonancePeakDb: number | null;
  resonanceFreq: number | null;
  factors: BodeFactorSignature[];
  points: BodePoint[];
}

export interface SinusoidalResponsePoint {
  w: number;
  amplitudeX: number;
  magLinear: number;
  magDb: number;
  phaseDeg: number;
  outputAmplitude: number;
  yssLatex: string;
}

export function linearToDb(mag: number): number {
  if (mag <= 0) return -160;
  return 20 * Math.log10(mag);
}

export function dbToLinear(db: number): number {
  return Math.pow(10, db / 20);
}

function evalPolyJw(coeffsAsc: number[], w: number): ComplexNumber {
  // Avalia P(j*w) = sum_k c_k * (j*w)^k
  let re = 0;
  let im = 0;
  let wPow = 1;
  for (let k = 0; k < coeffsAsc.length; k++) {
    const c = coeffsAsc[k];
    const mod = k % 4;
    if (mod === 0) re += c * wPow;
    else if (mod === 1) im += c * wPow;
    else if (mod === 2) re -= c * wPow;
    else im -= c * wPow;
    wPow *= w;
  }
  return { re, im };
}

function evalRatJw(numAsc: number[], denAsc: number[], w: number): ComplexNumber {
  const n = evalPolyJw(numAsc, w);
  const d = evalPolyJw(denAsc, w);
  const denomMag2 = d.re * d.re + d.im * d.im;
  if (denomMag2 < 1e-24) {
    return { re: NaN, im: NaN };
  }
  return {
    re: (n.re * d.re + n.im * d.im) / denomMag2,
    im: (n.im * d.re - n.re * d.im) / denomMag2
  };
}

/**
 * Calcula a fase exata somando a contribuição de cada fator (regra segura do Slide 12):
 * evita qualquer ambiguidade de quadrante ou salto de ±180°/±360°.
 */
function computeExactFactoredPhaseDeg(
  numAsc: number[],
  denAsc: number[],
  zeros: ComplexNumber[],
  poles: ComplexNumber[],
  w: number
): number {
  // Sinal do coeficiente líder da forma fatorada: (a_n / b_m) * prod(s - z_i) / prod(s - p_j)
  const leadNum = numAsc[numAsc.length - 1] ?? 1;
  const leadDen = denAsc[denAsc.length - 1] ?? 1;
  let phaseRad = (leadNum / leadDen) < 0 ? -Math.PI : 0;

  // Cada zero (j*w - z) = (-z.re) + j*(w - z.im)
  for (const z of zeros) {
    if (Math.hypot(z.re, z.im) < 1e-7) {
      phaseRad += Math.PI / 2;
    } else if (Math.abs(z.im) < 1e-6) {
      if (z.re < 0) {
        // Zero no SPE: (s + |z|) -> +atan(w / |z|) in (0, +90°)
        phaseRad += Math.atan2(w, -z.re);
      } else {
        // Zero no SPD: (s - z) = -(z - s) -> em w=0 contribui +180° (ou -180°), cai para +90°
        // Mas na forma de Bode (1 - s/z) o sinal negativo já está absorvido no ganho líder!
        // Como leadNum/leadDen já incorpora o (-1) do fator (s - z), usamos atan2(w, -z.re):
        // Em w -> 0+, atan2(0+, -z.re) -> +pi; conforme w cresce, vai para +pi/2 (cai 90°!).
        // Ajustamos para que (1 - jw/z) parta de 0° e vá para -90°:
        phaseRad += Math.atan2(w, -z.re) - Math.PI;
      }
    } else {
      // Zero complexo: somamos par conjugado apenas se tratarmos individualmente com atan2
      phaseRad += Math.atan2(w - z.im, -z.re);
    }
  }

  // Cada polo 1 / (j*w - p)
  for (const p of poles) {
    if (Math.hypot(p.re, p.im) < 1e-7) {
      phaseRad -= Math.PI / 2;
    } else if (Math.abs(p.im) < 1e-6) {
      if (p.re < 0) {
        // Polo no SPE: 1 / (s + |p|) -> -atan(w / |p|)
        phaseRad -= Math.atan2(w, -p.re);
      } else {
        // Polo no SPD: 1 / (s - p)
        phaseRad -= Math.atan2(w, -p.re) - Math.PI;
      }
    } else {
      phaseRad -= Math.atan2(w - p.im, -p.re);
    }
  }

  // Compensa a convenção de sinal para zeros/polos reais no SPD (onde extraímos -pi por raiz no SPD)
  const rhpRealZeros = zeros.filter(z => Math.abs(z.im) < 1e-6 && z.re > 1e-7).length;
  const rhpRealPoles = poles.filter(p => Math.abs(p.im) < 1e-6 && p.re > 1e-7).length;
  const rhpRealParity = (rhpRealZeros + rhpRealPoles) % 2;
  if (rhpRealParity === 1) {
    // Se havia número ímpar de raízes no SPD, o sinal de leadNum/leadDen já tinha trocado de sinal
    // em relação ao ganho DC (forma de Bode). Compensamos ±180° para alinhar com G(0+).
    phaseRad += Math.PI;
  }

  // Normaliza o offset inicial em múltiplos de 360° se o ganho DC for positivo
  return (phaseRad * 180) / Math.PI;
}

/**
 * Avalia G(jw) em uma frequência específica com fase exata (somando fatores).
 */
export function evaluateBodeAt(
  expr: string,
  w: number,
  amplitudeX: number = 1
): SinusoidalResponsePoint | null {
  try {
    const rat = parseRatExpr(expr);
    if (!isUnivariateInS(rat.num) || !isUnivariateInS(rat.den)) return null;
    const numAsc = trimUni(toUnivariateArr(rat.num));
    const denAsc = trimUni(toUnivariateArr(rat.den));
    if (denAsc.length === 0 || (denAsc.length === 1 && Math.abs(denAsc[0]) < 1e-12)) return null;

    const zeros = computeRootsPoly(numAsc);
    const poles = computeRootsPoly(denAsc);
    const gw = evalRatJw(numAsc, denAsc, w);
    if (!Number.isFinite(gw.re) || !Number.isFinite(gw.im)) return null;

    const magLinear = Math.hypot(gw.re, gw.im);
    const magDb = linearToDb(magLinear);
    let phaseDeg = computeExactFactoredPhaseDeg(numAsc, denAsc, zeros, poles, w);

    // Garantir consistência com o ângulo real de G(jw) módulo 360°
    const rawDeg = (Math.atan2(gw.im, gw.re) * 180) / Math.PI;
    const diff = ((rawDeg - phaseDeg + 540) % 360) - 180;
    phaseDeg += diff;

    const outputAmplitude = amplitudeX * magLinear;
    const signStr = phaseDeg >= 0 ? '+' : '-';
    const absPhase = Math.abs(phaseDeg).toFixed(1).replace('.', ',');
    const ampStr = outputAmplitude.toFixed(3).replace('.', ',');
    const wStr = Number.isInteger(w) ? String(w) : w.toFixed(2).replace('.', ',');

    return {
      w,
      amplitudeX,
      magLinear,
      magDb,
      phaseDeg,
      outputAmplitude,
      yssLatex: `y_{ss}(t) = ${ampStr}\\,\\operatorname{sen}(${wStr}t ${signStr} ${absPhase}^\\circ)`
    };
  } catch {
    return null;
  }
}

export function analyzeBodeSystem(
  expr: string,
  wMin: number = 0.01,
  wMax: number = 1000,
  numPoints: number = 320
): BodeSystemAnalysis {
  const empty: BodeSystemAnalysis = {
    valid: false,
    expr,
    numAsc: [],
    denAsc: [],
    poles: [],
    zeros: [],
    systemType: 0,
    bodeGainK: 1,
    errorConstantName: 'Kp',
    errorConstantValue: 1,
    lowFreqSlopeDbDec: 0,
    highFreqSlopeDbDec: 0,
    highFreqPhaseDeg: 0,
    isOpenLoopStable: true,
    isClosedLoopStable: true,
    isMinimumPhase: true,
    hasRhpZeros: false,
    hasRhpPoles: false,
    resonancePeakDb: null,
    resonanceFreq: null,
    factors: [],
    points: []
  };

  try {
    const rat: RatFunc = parseRatExpr(expr);
    if (!isUnivariateInS(rat.num) || !isUnivariateInS(rat.den)) {
      return { ...empty, error: 'A função de transferência deve depender apenas da variável s.' };
    }
    const numAsc = trimUni(toUnivariateArr(rat.num));
    const denAsc = trimUni(toUnivariateArr(rat.den));
    if (denAsc.length === 0 || (denAsc.length === 1 && Math.abs(denAsc[0]) < 1e-12)) {
      return { ...empty, error: 'Denominador nulo ou inválido.' };
    }

    const zeros = computeRootsPoly(numAsc);
    const poles = computeRootsPoly(denAsc);

    // Contar integradores (polos na origem) e diferenciadores (zeros na origem)
    let integrators = 0;
    while (integrators < denAsc.length && Math.abs(denAsc[integrators]) < 1e-10) {
      integrators++;
    }
    let differentiators = 0;
    while (differentiators < numAsc.length && Math.abs(numAsc[differentiators]) < 1e-10) {
      differentiators++;
    }
    const netType = integrators - differentiators;

    // Ganho K na forma de Bode: coef de menor grau do numerador / coef de menor grau do denominador
    const lowNum = numAsc[differentiators] ?? 0;
    const lowDen = denAsc[integrators] ?? 1;
    const bodeGainK = lowNum / lowDen;

    const errorConstantName: 'Kp' | 'Kv' | 'Ka' | 'K' =
      netType === 0 ? 'Kp' : netType === 1 ? 'Kv' : netType === 2 ? 'Ka' : 'K';

    // Estabilidade em malha aberta (polos estritamente no SPE, permitindo integradores apenas com ressalva)
    const hasRhpPoles = poles.some(p => p.re > 1e-6);
    const hasImagAxisNonOriginPoles = poles.some(p => Math.abs(p.re) <= 1e-6 && Math.abs(p.im) > 1e-6);
    const isOpenLoopStable = !hasRhpPoles && !hasImagAxisNonOriginPoles && integrators === 0;

    // Estabilidade em malha fechada unitária: 1 + G(s) = 0 => N(s) + D(s) = 0
    const clDenPoly = ratAdd(ratOne(), rat).num; // em ratAdd(1, N/D), o numerador é D + N
    const clDenAsc = trimUni(toUnivariateArr(clDenPoly));
    const clPoles = computeRootsPoly(clDenAsc);
    const isClosedLoopStable = clPoles.length > 0 && clPoles.every(p => p.re < -1e-6);

    const hasRhpZeros = zeros.some(z => z.re > 1e-6);
    const isMinimumPhase = !hasRhpZeros && !hasRhpPoles;

    // Montar grade logarítmica de frequências
    const safeWMin = Math.max(1e-4, wMin);
    const safeWMax = Math.max(safeWMin * 10, wMax);
    const logMin = Math.log10(safeWMin);
    const logMax = Math.log10(safeWMax);

    const points: BodePoint[] = [];
    let prevPhase: number | null = null;

    for (let i = 0; i < numPoints; i++) {
      const frac = i / (numPoints - 1);
      const w = Math.pow(10, logMin + frac * (logMax - logMin));
      const gw = evalRatJw(numAsc, denAsc, w);
      if (!Number.isFinite(gw.re) || !Number.isFinite(gw.im)) continue;

      const magLinear = Math.hypot(gw.re, gw.im);
      const magDb = linearToDb(magLinear);
      const wrappedPhaseDeg = (Math.atan2(gw.im, gw.re) * 180) / Math.PI;

      let phaseDeg: number;
      if (prevPhase === null) {
        // Inicializar no ramo exato da forma fatorada
        const exactStart = computeExactFactoredPhaseDeg(numAsc, denAsc, zeros, poles, w);
        const diff = ((wrappedPhaseDeg - exactStart + 540) % 360) - 180;
        phaseDeg = exactStart + diff;
      } else {
        // Desempacotamento contínuo (unwrapping) passo a passo
        let delta = wrappedPhaseDeg - (((prevPhase + 180) % 360 + 360) % 360 - 180);
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        phaseDeg = prevPhase + delta;
      }
      prevPhase = phaseDeg;

      points.push({ w, magLinear, magDb, phaseDeg, wrappedPhaseDeg });
    }

    // Identificar fatores (assinaturas da Tabela do Slide 9)
    const factors: BodeFactorSignature[] = [];
    factors.push({
      kind: 'gain',
      label: `Ganho K = ${Number(bodeGainK.toFixed(3))}`,
      note: `Reta em ${linearToDb(Math.abs(bodeGainK)).toFixed(1)} dB (${bodeGainK >= 0 ? '0°' : '−180°'})`
    });

    if (netType > 0) {
      factors.push({
        kind: 'integrator',
        label: `Integrador 1/s${netType > 1 ? `^${netType}` : ''}`,
        multiplicity: netType,
        note: `Inclinação inicial −${20 * netType} dB/déc e fase inicial −${90 * netType}°`
      });
    } else if (netType < 0) {
      const d = Math.abs(netType);
      factors.push({
        kind: 'differentiator',
        label: `Diferenciador s${d > 1 ? `^${d}` : ''}`,
        multiplicity: d,
        note: `Inclinação inicial +${20 * d} dB/déc e fase inicial +${90 * d}°`
      });
    }

    // Classificar polos (agrupando pares complexos conjugados)
    const visitedPole = new Array(poles.length).fill(false);
    let resonancePeakDb: number | null = null;
    let resonanceFreq: number | null = null;

    for (let i = 0; i < poles.length; i++) {
      if (visitedPole[i]) continue;
      const p = poles[i];
      if (Math.hypot(p.re, p.im) < 1e-6) {
        visitedPole[i] = true;
        continue;
      }
      if (Math.abs(p.im) < 1e-5) {
        visitedPole[i] = true;
        const corner = Math.abs(p.re);
        if (p.re < 0) {
          factors.push({
            kind: 'real_pole',
            label: `Polo real em s = ${p.re.toFixed(2)}`,
            cornerFreq: corner,
            note: `0 → −20 dB/déc; −3 dB e −45° em ω = ${corner.toFixed(2)} rad/s`
          });
        } else {
          factors.push({
            kind: 'rhp_pole',
            label: `Polo no SPD em s = +${p.re.toFixed(2)}`,
            cornerFreq: corner,
            note: `Instável em malha aberta (fase sobe +90° enquanto módulo cai −20 dB/déc)`
          });
        }
      } else {
        visitedPole[i] = true;
        // Marcar conjugado
        for (let j = i + 1; j < poles.length; j++) {
          if (!visitedPole[j] && Math.abs(poles[j].re - p.re) < 1e-4 && Math.abs(poles[j].im + p.im) < 1e-4) {
            visitedPole[j] = true;
            break;
          }
        }
        const wn = Math.hypot(p.re, p.im);
        const zeta = -p.re / wn;
        let mrDb: number | undefined;
        let wr: number | undefined;
        if (zeta > 0 && zeta < Math.SQRT1_2) {
          const mrLin = 1 / (2 * zeta * Math.sqrt(1 - zeta * zeta));
          mrDb = linearToDb(mrLin);
          wr = wn * Math.sqrt(1 - 2 * zeta * zeta);
          if (resonancePeakDb === null || mrDb > resonancePeakDb) {
            resonancePeakDb = mrDb;
            resonanceFreq = wr;
          }
        }
        factors.push({
          kind: 'complex_pole',
          label: `Par complexo (ωn = ${wn.toFixed(2)} rad/s, ζ = ${zeta.toFixed(3)})`,
          cornerFreq: wn,
          zeta,
          mrDb,
          wr,
          note:
            mrDb !== undefined && wr !== undefined
              ? `Pico de ressonância Mr = +${mrDb.toFixed(1)} dB em ωr = ${wr.toFixed(2)} rad/s (ζ < 0,707)`
              : `Sem pico de ressonância (ζ ≥ 0,707); cai −40 dB/déc e −180°`
        });
      }
    }

    // Classificar zeros
    const visitedZero = new Array(zeros.length).fill(false);
    for (let i = 0; i < zeros.length; i++) {
      if (visitedZero[i]) continue;
      const z = zeros[i];
      if (Math.hypot(z.re, z.im) < 1e-6) {
        visitedZero[i] = true;
        continue;
      }
      if (Math.abs(z.im) < 1e-5) {
        visitedZero[i] = true;
        const corner = Math.abs(z.re);
        if (z.re < 0) {
          factors.push({
            kind: 'real_zero',
            label: `Zero real em s = ${z.re.toFixed(2)}`,
            cornerFreq: corner,
            note: `0 → +20 dB/déc; +3 dB e +45° em ω = ${corner.toFixed(2)} rad/s`
          });
        } else {
          factors.push({
            kind: 'rhp_zero',
            label: `Zero no SPD em s = +${z.re.toFixed(2)} (fase não mínima)`,
            cornerFreq: corner,
            note: `Módulo sobe +20 dB/déc como zero comum, mas fase cai 0° → −90°`
          });
        }
      } else {
        visitedZero[i] = true;
        for (let j = i + 1; j < zeros.length; j++) {
          if (!visitedZero[j] && Math.abs(zeros[j].re - z.re) < 1e-4 && Math.abs(zeros[j].im + z.im) < 1e-4) {
            visitedZero[j] = true;
            break;
          }
        }
        const wn = Math.hypot(z.re, z.im);
        const zeta = -z.re / wn;
        factors.push({
          kind: 'complex_zero',
          label: `Par de zeros complexos (ωn = ${wn.toFixed(2)}, ζ = ${zeta.toFixed(3)})`,
          cornerFreq: wn,
          zeta,
          note: `0 → +40 dB/déc; vale em ωn se ζ < 0,707`
        });
      }
    }

    const lowFreqSlopeDbDec = -20 * netType;
    const highFreqSlopeDbDec = -20 * (poles.length - zeros.length);
    const highFreqPhaseDeg = points.length > 0 ? points[points.length - 1].phaseDeg : -90 * (poles.length - zeros.length);

    return {
      valid: true,
      expr,
      numAsc,
      denAsc,
      poles,
      zeros,
      systemType: netType,
      bodeGainK,
      errorConstantName,
      errorConstantValue: Math.abs(bodeGainK),
      lowFreqSlopeDbDec,
      highFreqSlopeDbDec,
      highFreqPhaseDeg,
      isOpenLoopStable,
      isClosedLoopStable,
      isMinimumPhase,
      hasRhpZeros,
      hasRhpPoles,
      resonancePeakDb,
      resonanceFreq,
      factors,
      points
    };
  } catch (err) {
    return {
      ...empty,
      error: err instanceof Error ? err.message : 'Erro ao interpretar a função de transferência.'
    };
  }
}

/**
 * Gera a reta assintótica de baixa frequência K / w^N para visualização de Kv e Ka no cruzamento de 0 dB.
 */
export function buildLowFreqAsymptotePoints(
  bodeGainK: number,
  systemType: number,
  wMin: number,
  wMax: number,
  numPoints: number = 80
): { w: number; magDb: number }[] {
  const absK = Math.abs(bodeGainK);
  if (absK <= 0) return [];
  const logMin = Math.log10(Math.max(1e-4, wMin));
  const logMax = Math.log10(Math.max(wMin * 10, wMax));
  const pts: { w: number; magDb: number }[] = [];
  for (let i = 0; i < numPoints; i++) {
    const w = Math.pow(10, logMin + (i / (numPoints - 1)) * (logMax - logMin));
    const mag = absK / Math.pow(w, systemType);
    pts.push({ w, magDb: linearToDb(mag) });
  }
  return pts;
}

/**
 * Gera curva de fase "errada" pela calculadora (-atan(Im/Re) entre -90° e +90°)
 * para ilustrar a armadilha do Slide 12: G(s) = 1/((s+2)(s+4)).
 */
export function buildCalculatorTrapPhasePoints(
  wMin: number = 0.1,
  wMax: number = 100,
  numPoints: number = 240
): { w: number; phaseDeg: number }[] {
  const logMin = Math.log10(wMin);
  const logMax = Math.log10(wMax);
  const pts: { w: number; phaseDeg: number }[] = [];
  for (let i = 0; i < numPoints; i++) {
    const w = Math.pow(10, logMin + (i / (numPoints - 1)) * (logMax - logMin));
    const denom = 8 - w * w;
    if (Math.abs(denom) < 1e-4) continue;
    const phaseDeg = (-Math.atan((6 * w) / denom) * 180) / Math.PI;
    pts.push({ w, phaseDeg });
  }
  return pts;
}
