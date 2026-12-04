/**
 * Motor Numérico para Aulas 22, 23 e 24 (Resposta em Frequência):
 * - Aula 22: Gráfico Polar, Critério de Nyquist (Z = N + P) e Margens de Estabilidade (MG, MF, wc, w180)
 * - Aula 23: Relações Tempo <-> Frequência, Deficiência de Fase e Projeto de Controlador P via Bode
 * - Aula 24: Projeto Analítico (Direto) de Compensador de Avanço de Fase via Bode (Kmáx, Kc, Kerro, α, T)
 */

import { parseRatExpr } from '@/core/algebra/parser';
import { isUnivariateInS, toUnivariateArr, trimUni } from '@/core/algebra/polynomial';
import { ratAdd, ratOne } from '@/core/algebra/rational';
import { computeRootsPoly } from '@/core/analysis/stability';
import { analyzeBodeSystem, evaluateBodeAt, linearToDb } from './bodeEngine';

export interface PolarPoint {
  w: number;
  re: number;
  im: number;
  mag: number;
  phaseDeg: number;
}

export interface StabilityMarginsResult {
  valid: boolean;
  wc: number | null; // frequência de cruzamento de ganho (0 dB), rad/s
  phaseAtWc: number | null;
  phaseMarginDeg: number | null; // MF = 180 + phase(wc)
  w180: number | null; // frequência de cruzamento de fase (-180°), rad/s
  magAtW180: number | null;
  gainMarginLinear: number | null; // 1 / |L(jw180)|, Infinity se não cruzar -180°
  gainMarginDb: number | null; // -20*log10(|L(jw180)|), Infinity se não cruzar -180°
  openLoopRhpPolesP: number; // P no critério de Nyquist
  closedLoopRhpPolesZ: number; // Z = polos de MF no SPD
  nyquistEncirclementsN: number; // N = Z - P (voltas horárias em torno de -1)
  isClosedLoopStable: boolean;
}

export interface PDesignBodeResult {
  valid: boolean;
  error?: string;
  plantExpr: string;
  systemType: number;
  mpPercent: number;
  zeta: number;
  mfDesDeg: number;
  wc: number | null;
  gainK: number | null;
  gainDb: number | null;
  wnDes: number | null;
  wcDes: number | null;
  phaseAtWcDes: number | null;
  phiDefDeg: number | null;
  decision: 'P_BASTA' | 'AVANCO' | 'TIPO0_ALERTA' | 'INDISPONIVEL';
  decisionText: string;
  margins: StabilityMarginsResult | null;
  kErrorConst: number | null; // Kpos (tipo 0) ou Kvel (tipo 1)
  steadyStateError: number | null; // e_degrau (tipo 0) ou e_rampa (tipo 1)
  r1Ohm: number;
  r2Ohm: number | null;
  maxStepVolts12V: number | null;
}

export interface LeadDirectBodeResult {
  valid: boolean;
  error?: string;
  plantExpr: string;
  systemType: number;
  mpPercent: number;
  zeta: number;
  mfDesDeg: number;
  wn: number;
  wcDes: number;
  magGAtWc: number;
  magGDbAtWc: number;
  phaseGAtWc: number;
  phiDefDeg: number;
  kMax: number;
  kMax90: number;
  alphaC: number;
  kCentrado: number;
  kErro: number | null;
  chosenK: number;
  status: 'OK' | 'NAO_AVANCO' | 'ACIMA_90_KMAX' | 'INVIAVEL_KMAX';
  statusMessage: string;
  Mm: number | null;
  mmCosPhi: number | null;
  alpha: number | null;
  T: number | null;
  zc: number | null;
  pc: number | null;
  kOverAlpha: number | null;
  controllerExpr: string | null;
  controllerLatex: string | null;
  compensatedMargins: StabilityMarginsResult | null;
  // Circuito 2 Amp-Ops (Slide 22 da Aula 24)
  rStage1Ohm: number;
  r3Ohm: number;
  c1MicroF: number | null;
  c2MicroF: number | null;
  r4Ohm: number | null;
  maxStepVolts12V: number | null;
}

/**
 * Converte sobressinal percentual Mp (%) em fator de amortecimento ζ.
 */
export function mpToZeta(mpPercent: number): number {
  const mp = Math.max(1e-4, Math.min(99.9, mpPercent)) / 100;
  const lnMp = Math.log(mp);
  return -lnMp / Math.sqrt(Math.PI * Math.PI + lnMp * lnMp);
}

/**
 * Relação exata (sistema canônico 2ª ordem tipo 1): ζ -> MF (graus).
 */
export function zetaToPhaseMarginDeg(zeta: number): number {
  const z2 = zeta * zeta;
  const denom = Math.sqrt(Math.sqrt(1 + 4 * z2 * z2) - 2 * z2);
  return (Math.atan((2 * zeta) / denom) * 180) / Math.PI;
}

/**
 * Relação exata (sistema canônico 2ª ordem tipo 1): (ωn, ζ) -> ωc,des.
 */
export function wnZetaToWcDes(wn: number, zeta: number): number {
  const z2 = zeta * zeta;
  return wn * Math.sqrt(Math.sqrt(1 + 4 * z2 * z2) - 2 * z2);
}

/**
 * Calcula pontos do Gráfico Polar G(jw) para w > 0.
 */
export function computePolarPoints(
  expr: string,
  wMin: number = 0.05,
  wMax: number = 200,
  numPoints: number = 300
): PolarPoint[] {
  const analysis = analyzeBodeSystem(expr, wMin, wMax, numPoints);
  if (!analysis.valid) return [];
  return analysis.points.map(p => {
    const rad = (p.phaseDeg * Math.PI) / 180;
    return {
      w: p.w,
      re: p.magLinear * Math.cos(rad),
      im: p.magLinear * Math.sin(rad),
      mag: p.magLinear,
      phaseDeg: p.phaseDeg
    };
  });
}

/**
 * Busca por bisseção a frequência onde f(w) cruza zero entre [wLo, wHi].
 */
function bisectFreq(fn: (w: number) => number, wLo: number, wHi: number, iters: number = 40): number {
  let a = wLo;
  let b = wHi;
  let fa = fn(a);
  for (let i = 0; i < iters; i++) {
    const mid = Math.sqrt(a * b); // média geométrica (ideal para escala log)
    const fm = fn(mid);
    if (!Number.isFinite(fm)) break;
    if (fa * fm <= 0) {
      b = mid;
    } else {
      a = mid;
      fa = fm;
    }
  }
  return Math.sqrt(a * b);
}

/**
 * Calcula margens de ganho (MG), margem de fase (MF), ωc, ω180 e contagens de Nyquist (P, Z, N).
 */
export function computeStabilityMargins(
  expr: string,
  wMin: number = 1e-3,
  wMax: number = 1e4
): StabilityMarginsResult {
  const empty: StabilityMarginsResult = {
    valid: false,
    wc: null,
    phaseAtWc: null,
    phaseMarginDeg: null,
    w180: null,
    magAtW180: null,
    gainMarginLinear: null,
    gainMarginDb: null,
    openLoopRhpPolesP: 0,
    closedLoopRhpPolesZ: 0,
    nyquistEncirclementsN: 0,
    isClosedLoopStable: false
  };

  try {
    const analysis = analyzeBodeSystem(expr, wMin, wMax, 600);
    if (!analysis.valid || analysis.points.length < 2) return empty;

    const rat = parseRatExpr(expr);
    if (!isUnivariateInS(rat.num) || !isUnivariateInS(rat.den)) return empty;
    const clDenPoly = ratAdd(ratOne(), rat).num;
    const clPoles = computeRootsPoly(trimUni(toUnivariateArr(clDenPoly)));

    const openLoopRhpPolesP = analysis.poles.filter(p => p.re > 1e-6).length;
    const closedLoopRhpPolesZ = clPoles.filter(p => p.re > 1e-6).length;
    const nyquistEncirclementsN = closedLoopRhpPolesZ - openLoopRhpPolesP;
    const isClosedLoopStable = clPoles.length > 0 && clPoles.every(p => p.re < -1e-6);

    // 1. Encontrar cruzamento de ganho ωc (magDb cruza 0 dB)
    let wc: number | null = null;
    for (let i = 1; i < analysis.points.length; i++) {
      const p0 = analysis.points[i - 1];
      const p1 = analysis.points[i];
      if ((p0.magDb >= 0 && p1.magDb <= 0) || (p0.magDb <= 0 && p1.magDb >= 0)) {
        wc = bisectFreq(w => {
          const ev = evaluateBodeAt(expr, w);
          return ev ? ev.magDb : 0;
        }, p0.w, p1.w);
        break;
      }
    }

    let phaseAtWc: number | null = null;
    let phaseMarginDeg: number | null = null;
    if (wc !== null) {
      const ev = evaluateBodeAt(expr, wc);
      if (ev) {
        phaseAtWc = ev.phaseDeg;
        phaseMarginDeg = 180 + ev.phaseDeg;
      }
    }

    // 2. Encontrar cruzamento de fase ω180 (phaseDeg cruza -180°)
    let w180: number | null = null;
    for (let i = 1; i < analysis.points.length; i++) {
      const p0 = analysis.points[i - 1];
      const p1 = analysis.points[i];
      const d0 = p0.phaseDeg + 180;
      const d1 = p1.phaseDeg + 180;
      if ((d0 >= 0 && d1 <= 0) || (d0 <= 0 && d1 >= 0)) {
        w180 = bisectFreq(w => {
          const ev = evaluateBodeAt(expr, w);
          return ev ? ev.phaseDeg + 180 : 0;
        }, p0.w, p1.w);
        break;
      }
    }

    let magAtW180: number | null = null;
    let gainMarginLinear: number | null = Infinity;
    let gainMarginDb: number | null = Infinity;
    if (w180 !== null) {
      const ev = evaluateBodeAt(expr, w180);
      if (ev && ev.magLinear > 1e-12) {
        magAtW180 = ev.magLinear;
        gainMarginLinear = 1 / ev.magLinear;
        gainMarginDb = -ev.magDb;
      }
    }

    return {
      valid: true,
      wc,
      phaseAtWc,
      phaseMarginDeg,
      w180,
      magAtW180,
      gainMarginLinear,
      gainMarginDb,
      openLoopRhpPolesP,
      closedLoopRhpPolesZ,
      nyquistEncirclementsN,
      isClosedLoopStable
    };
  } catch {
    return empty;
  }
}

/**
 * Projeto do Controlador Proporcional P pelo Diagrama de Bode (Aula 23 — 6 Passos).
 */
export function designPByBode(params: {
  plantExpr: string;
  mpPercent: number;
  tsMax?: number | null;
  r1Ohm?: number;
}): PDesignBodeResult {
  const { plantExpr, mpPercent, tsMax = null, r1Ohm = 10000 } = params;
  const zeta = mpToZeta(mpPercent);
  const mfDesDeg = zetaToPhaseMarginDeg(zeta);
  const targetPhaseDeg = -180 + mfDesDeg;

  const base: PDesignBodeResult = {
    valid: false,
    plantExpr,
    systemType: 0,
    mpPercent,
    zeta,
    mfDesDeg,
    wc: null,
    gainK: null,
    gainDb: null,
    wnDes: null,
    wcDes: null,
    phaseAtWcDes: null,
    phiDefDeg: null,
    decision: 'INDISPONIVEL',
    decisionText: '',
    margins: null,
    kErrorConst: null,
    steadyStateError: null,
    r1Ohm,
    r2Ohm: null,
    maxStepVolts12V: null
  };

  const analysis = analyzeBodeSystem(plantExpr, 1e-3, 1e3, 600);
  if (!analysis.valid) {
    return { ...base, error: analysis.error || 'Planta inválida.' };
  }

  // Passo 3: achar ωc onde ∠G(jωc) = -180° + MFdes
  let wc: number | null = null;
  for (let i = 1; i < analysis.points.length; i++) {
    const p0 = analysis.points[i - 1];
    const p1 = analysis.points[i];
    const d0 = p0.phaseDeg - targetPhaseDeg;
    const d1 = p1.phaseDeg - targetPhaseDeg;
    if ((d0 >= 0 && d1 <= 0) || (d0 <= 0 && d1 >= 0)) {
      wc = bisectFreq(w => {
        const ev = evaluateBodeAt(plantExpr, w);
        return ev ? ev.phaseDeg - targetPhaseDeg : 0;
      }, p0.w, p1.w);
      break;
    }
  }

  let gainK: number | null = null;
  let gainDb: number | null = null;
  if (wc !== null) {
    const evWc = evaluateBodeAt(plantExpr, wc);
    if (evWc && evWc.magLinear > 1e-12) {
      gainK = 1 / evWc.magLinear;
      gainDb = linearToDb(gainK);
    }
  }

  // Passo 4b: se tsMax foi especificado, calcular ωn, ωc,des e φdef
  let wnDes: number | null = null;
  let wcDes: number | null = null;
  let phaseAtWcDes: number | null = null;
  let phiDefDeg: number | null = null;

  if (tsMax !== null && tsMax > 0) {
    wnDes = 4 / (zeta * tsMax);
    wcDes = wnZetaToWcDes(wnDes, zeta);
    const evDes = evaluateBodeAt(plantExpr, wcDes);
    if (evDes) {
      phaseAtWcDes = evDes.phaseDeg;
      phiDefDeg = mfDesDeg - (180 + evDes.phaseDeg);
    }
  } else if (wc !== null) {
    phiDefDeg = 0;
  }

  // Passo 6: margens e erro estacionário para L(s) = K * G(s)
  let margins: StabilityMarginsResult | null = null;
  let kErrorConst: number | null = null;
  let steadyStateError: number | null = null;

  if (gainK !== null) {
    const loopExpr = `(${gainK.toFixed(6)})*(${plantExpr})`;
    margins = computeStabilityMargins(loopExpr);
    kErrorConst = gainK * Math.abs(analysis.bodeGainK);
    if (analysis.systemType === 0) {
      steadyStateError = 1 / (1 + kErrorConst);
    } else if (analysis.systemType === 1) {
      steadyStateError = kErrorConst > 0 ? 1 / kErrorConst : Infinity;
    } else if (analysis.systemType === 2) {
      steadyStateError = kErrorConst > 0 ? 1 / kErrorConst : Infinity;
    }
  }

  // Decisão do Passo 0 e Passo 4
  let decision: PDesignBodeResult['decision'] = 'INDISPONIVEL';
  let decisionText = 'Não foi encontrado cruzamento de fase na faixa analisada.';

  if (analysis.systemType === 0 && steadyStateError !== null && steadyStateError > 0.02) {
    decision = 'TIPO0_ALERTA';
    decisionText = `Planta Tipo 0 com erro ao degrau de ${(steadyStateError * 100).toFixed(1)}% (> 2%): a fórmula da MF superestima o amortecimento. Recomenda-se PI com zero cancelando o polo lento (z_i = |s_lenta|/1,1).`;
  } else if (phiDefDeg !== null && phiDefDeg > 0.05) {
    decision = 'AVANCO';
    decisionText = `Deficiência de fase φ_def = +${phiDefDeg.toFixed(1)}° > 0 em ω_c,des = ${wcDes?.toFixed(2)} rad/s: o controlador P não basta; utilize compensador de avanço de fase ou PD.`;
  } else if (gainK !== null) {
    decision = 'P_BASTA';
    decisionText =
      tsMax !== null
        ? `φ_def = ${phiDefDeg?.toFixed(1)}° ≤ 0 (ω_c = ${wc?.toFixed(2)} ≥ ω_c,des = ${wcDes?.toFixed(2)} rad/s): o controlador P com K = ${gainK.toFixed(2)} atende.`
        : `Especificação apenas de Mp: cruzamento encontrado em ω_c = ${wc?.toFixed(2)} rad/s → controlador P com K = ${gainK.toFixed(2)} atende.`;
  }

  const r2Ohm = gainK !== null ? gainK * r1Ohm : null;
  const maxStepVolts12V = gainK !== null && gainK > 0 ? 12 / gainK : null;

  return {
    valid: true,
    plantExpr,
    systemType: analysis.systemType,
    mpPercent,
    zeta,
    mfDesDeg,
    wc,
    gainK,
    gainDb,
    wnDes,
    wcDes,
    phaseAtWcDes,
    phiDefDeg,
    decision,
    decisionText,
    margins,
    kErrorConst,
    steadyStateError,
    r1Ohm,
    r2Ohm,
    maxStepVolts12V
  };
}

/**
 * Projeto Analítico (Direto) do Compensador de Avanço de Fase pelo Diagrama de Bode (Aula 24 — 7 Passos).
 */
export function designLeadByBodeDirect(params: {
  plantExpr: string;
  mpPercent: number;
  tsMax?: number | null;
  tpMax?: number | null;
  eRampaMax?: number | null;
  rStage1Ohm?: number;
  r3Ohm?: number;
}): LeadDirectBodeResult {
  const {
    plantExpr,
    mpPercent,
    tsMax = 2,
    tpMax = null,
    eRampaMax = null,
    rStage1Ohm = 100000,
    r3Ohm = 10000
  } = params;

  const zeta = mpToZeta(mpPercent);
  const mfDesDeg = zetaToPhaseMarginDeg(zeta);
  const wn =
    tpMax !== null && tpMax > 0
      ? Math.PI / (tpMax * Math.sqrt(1 - zeta * zeta))
      : 4 / (zeta * (tsMax && tsMax > 0 ? tsMax : 2));
  const wcDes = wnZetaToWcDes(wn, zeta);

  const empty: LeadDirectBodeResult = {
    valid: false,
    plantExpr,
    systemType: 0,
    mpPercent,
    zeta,
    mfDesDeg,
    wn,
    wcDes,
    magGAtWc: 0,
    magGDbAtWc: 0,
    phaseGAtWc: 0,
    phiDefDeg: 0,
    kMax: 0,
    kMax90: 0,
    alphaC: 1,
    kCentrado: 0,
    kErro: null,
    chosenK: 0,
    status: 'NAO_AVANCO',
    statusMessage: '',
    Mm: null,
    mmCosPhi: null,
    alpha: null,
    T: null,
    zc: null,
    pc: null,
    kOverAlpha: null,
    controllerExpr: null,
    controllerLatex: null,
    compensatedMargins: null,
    rStage1Ohm,
    r3Ohm,
    c1MicroF: null,
    c2MicroF: null,
    r4Ohm: null,
    maxStepVolts12V: null
  };

  const analysis = analyzeBodeSystem(plantExpr, 1e-3, 1e3, 300);
  if (!analysis.valid) {
    return { ...empty, error: analysis.error || 'Planta inválida.' };
  }

  const ev = evaluateBodeAt(plantExpr, wcDes);
  if (!ev || ev.magLinear <= 1e-12) {
    return { ...empty, error: 'Não foi possível avaliar G(jωc,des).' };
  }

  const magG = ev.magLinear;
  const magGDb = ev.magDb;
  const phaseG = ev.phaseDeg;
  const phiDefDeg = mfDesDeg - (180 + phaseG);

  if (phiDefDeg <= 0) {
    return {
      ...empty,
      valid: true,
      systemType: analysis.systemType,
      magGAtWc: magG,
      magGDbAtWc: magGDb,
      phaseGAtWc: phaseG,
      phiDefDeg,
      status: 'NAO_AVANCO',
      statusMessage: `φ_def = ${phiDefDeg.toFixed(1)}° ≤ 0: sobra fase em ω_c,des = ${wcDes.toFixed(2)} rad/s. Não é caso de avanço de fase (use P ou atraso de fase).`
    };
  }

  const phiRad = (phiDefDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phiRad);
  const sinPhi = Math.sin(phiRad);

  const kMax = cosPhi / magG;
  const kMax90 = 0.9 * kMax;
  const alphaC = (1 - sinPhi) / (1 + sinPhi);
  const kCentrado = Math.sqrt(alphaC) / magG;

  // K_erro a partir de e_rampa (para plantas tipo 1: K_vel = K * |bodeGainK| = 1 / e_rampa)
  let kErro: number | null = null;
  if (eRampaMax !== null && eRampaMax > 0 && Math.abs(analysis.bodeGainK) > 1e-12) {
    if (analysis.systemType === 1) {
      kErro = 1 / (eRampaMax * Math.abs(analysis.bodeGainK));
    } else if (analysis.systemType === 0) {
      // Caso o usuário informe erro ao degrau máximo
      const kPosReq = 1 / eRampaMax - 1;
      kErro = kPosReq > 0 ? kPosReq / Math.abs(analysis.bodeGainK) : 0;
    }
  }

  const chosenK = kErro !== null ? Math.max(kCentrado, kErro) : kCentrado;

  if (chosenK >= kMax) {
    return {
      ...empty,
      valid: true,
      systemType: analysis.systemType,
      magGAtWc: magG,
      magGDbAtWc: magGDb,
      phaseGAtWc: phaseG,
      phiDefDeg,
      kMax,
      kMax90,
      alphaC,
      kCentrado,
      kErro,
      chosenK,
      status: 'INVIAVEL_KMAX',
      statusMessage: `Inviável com um único avanço: K = ${chosenK.toFixed(1)} ≥ K_máx = ${kMax.toFixed(1)}. Utilize compensador avanço-atraso (Lead-Lag).`
    };
  }

  const Mm = 1 / (chosenK * magG);
  const mmCosPhi = Mm * cosPhi;
  const alpha = (mmCosPhi - 1) / (Mm * Mm - mmCosPhi);
  const T = (Mm - cosPhi) / (wcDes * sinPhi);
  const zc = 1 / T;
  const pc = 1 / (alpha * T);
  const kOverAlpha = chosenK / alpha;

  const controllerExpr = `(${kOverAlpha.toFixed(4)})*(s+${zc.toFixed(4)})/(s+${pc.toFixed(4)})`;
  const controllerLatex = `C(s) = ${kOverAlpha.toFixed(1)}\\,\\dfrac{s + ${zc.toFixed(2)}}{s + ${pc.toFixed(2)}}`;

  const compLoopExpr = `(${controllerExpr})*(${plantExpr})`;
  const compensatedMargins = computeStabilityMargins(compLoopExpr);

  const c1MicroF = (T / rStage1Ohm) * 1e6;
  const c2MicroF = ((alpha * T) / rStage1Ohm) * 1e6;
  const r4Ohm = chosenK * r3Ohm;
  const maxStepVolts12V = 12 / kOverAlpha;

  const isAbove90 = chosenK > kMax90;
  const status: LeadDirectBodeResult['status'] = isAbove90 ? 'ACIMA_90_KMAX' : 'OK';
  const statusMessage = isAbove90
    ? `Atenção (regra do 0,9·Kmáx): K = ${chosenK.toFixed(1)} > 0,9·Kmáx = ${kMax90.toFixed(1)}. O avanço ainda fecha no papel, mas α cai (${alpha.toFixed(3)}) e K/α dispara (${kOverAlpha.toFixed(1)}). Prefira avanço-atraso.`
    : `Viável com um único avanço (K = ${chosenK.toFixed(1)} ≤ 0,9·Kmáx = ${kMax90.toFixed(1)}): MF exata = ${mfDesDeg.toFixed(1)}° em ω_c = ${wcDes.toFixed(2)} rad/s.`;

  return {
    valid: true,
    plantExpr,
    systemType: analysis.systemType,
    mpPercent,
    zeta,
    mfDesDeg,
    wn,
    wcDes,
    magGAtWc: magG,
    magGDbAtWc: magGDb,
    phaseGAtWc: phaseG,
    phiDefDeg,
    kMax,
    kMax90,
    alphaC,
    kCentrado,
    kErro,
    chosenK,
    status,
    statusMessage,
    Mm,
    mmCosPhi,
    alpha,
    T,
    zc,
    pc,
    kOverAlpha,
    controllerExpr,
    controllerLatex,
    compensatedMargins,
    rStage1Ohm,
    r3Ohm,
    c1MicroF,
    c2MicroF,
    r4Ohm,
    maxStepVolts12V
  };
}
