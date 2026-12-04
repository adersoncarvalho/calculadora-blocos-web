import { describe, it, expect } from 'vitest';
import {
  computeStabilityMargins,
  designPByBode,
  designLeadByBodeDirect,
  mpToZeta,
  zetaToPhaseMarginDeg
} from '@/features/bode/frequencyDesignEngine';
import { evaluateBodeAt } from '@/features/bode/bodeEngine';

describe('Bateria Completa P3 (Aulas 21–24) — Conferida no Scilab 2027.0.0', () => {
  it('Aula 22: valida Nyquist (P, Z, N), margens MG/MF, tarefa K=12,24,48,120 e K exato para MF=45°', () => {
    // Slide 11: L = K/[(s+1)(s+2)(s+5)], Kcrit = 126
    const mStable = computeStabilityMargins('100/((s+1)*(s+2)*(s+5))');
    expect(mStable.openLoopRhpPolesP).toBe(0);
    expect(mStable.closedLoopRhpPolesZ).toBe(0);
    expect(mStable.nyquistEncirclementsN).toBe(0);
    expect(mStable.isClosedLoopStable).toBe(true);

    const mUnstable = computeStabilityMargins('200/((s+1)*(s+2)*(s+5))');
    expect(mUnstable.openLoopRhpPolesP).toBe(0);
    expect(mUnstable.closedLoopRhpPolesZ).toBe(2);
    expect(mUnstable.nyquistEncirclementsN).toBe(2);
    expect(mUnstable.isClosedLoopStable).toBe(false);

    // Slide 12: L = K/(s-1), P = 1 -> estável para K > 1 com N = -1
    const mRhp = computeStabilityMargins('2/(s-1)');
    expect(mRhp.openLoopRhpPolesP).toBe(1);
    expect(mRhp.closedLoopRhpPolesZ).toBe(0);
    expect(mRhp.nyquistEncirclementsN).toBe(-1);
    expect(mRhp.isClosedLoopStable).toBe(true);

    const mRhpUnstable = computeStabilityMargins('0.5/(s-1)');
    expect(mRhpUnstable.isClosedLoopStable).toBe(false);
    expect(mRhpUnstable.closedLoopRhpPolesZ).toBe(1);

    // Slide 17 (tarefa_margens.sce): K = 12, 24, 48, 120 conferidos no Scilab
    const expectedTarefa = [
      { k: 12, wc: 0.576, mf: 70.65, mg: 26.02 },
      { k: 24, wc: 1.055, mf: 56.15, mg: 20.0 },
      { k: 48, wc: 1.77, mf: 38.46, mg: 13.98 },
      { k: 120, wc: 3.104, mf: 15.55, mg: 6.02 }
    ];
    for (const row of expectedTarefa) {
      const m = computeStabilityMargins(`${row.k}/(s*(s+2)*(s+10))`);
      expect(m.wc!).toBeCloseTo(row.wc, 2);
      expect(m.phaseMarginDeg!).toBeCloseTo(row.mf, 1);
      expect(m.gainMarginDb!).toBeCloseTo(row.mg, 1);
      expect(m.w180!).toBeCloseTo(4.472, 2);
    }

    // K exato para MF = 45°: w^2 + 12w - 20 = 0 => wc = -6 + sqrt(56) = 1.4833, K = 37.33
    const m45 = computeStabilityMargins('37.33/(s*(s+2)*(s+10))');
    expect(m45.wc!).toBeCloseTo(1.483, 2);
    expect(m45.phaseMarginDeg!).toBeCloseTo(45.0, 1);

    // Planta de 2ª ordem tem MG = Infinity (Aula 23 Slide 13)
    const m2nd = computeStabilityMargins('10/(s*(s+3))');
    expect(m2nd.w180).toBeNull();
    expect(m2nd.gainMarginDb).toBe(Infinity);
  });

  it('Aula 23: valida Exemplos 1–2 e Exercícios 1, 2 e 3 (incluindo PI no Tipo 0)', () => {
    expect(mpToZeta(10)).toBeCloseTo(0.591, 2);
    expect(zetaToPhaseMarginDeg(mpToZeta(10))).toBeCloseTo(58.59, 1);

    // Exemplo 1 e 2
    const ex1 = designPByBode({ plantExpr: '1/(s*(s+4)*(s+10))', mpPercent: 10 });
    expect(ex1.wc!).toBeCloseTo(1.63, 1);
    expect(ex1.gainK!).toBeCloseTo(71.3, 0);
    expect(ex1.margins!.gainMarginDb!).toBeCloseTo(17.9, 0);
    expect(ex1.margins!.w180!).toBeCloseTo(6.32, 1);

    const ex2a = designPByBode({ plantExpr: '1/(s*(s+4)*(s+10))', mpPercent: 10, tsMax: 4 });
    expect(ex2a.phiDefDeg!).toBeCloseTo(-7.5, 0);
    expect(ex2a.decision).toBe('P_BASTA');

    const ex2b = designPByBode({ plantExpr: '1/(s*(s+4)*(s+10))', mpPercent: 10, tsMax: 2 });
    expect(ex2b.phiDefDeg!).toBeCloseTo(13.7, 0);
    expect(ex2b.decision).toBe('AVANCO');

    // Exercício 1 (Slide 29): G = 1/[s(s+2)(s+5)], Mp <= 15%
    const pEx1 = designPByBode({ plantExpr: '1/(s*(s+2)*(s+5))', mpPercent: 15 });
    expect(pEx1.zeta).toBeCloseTo(0.517, 2);
    expect(pEx1.mfDesDeg).toBeCloseTo(53.17, 1);
    expect(pEx1.wc!).toBeCloseTo(0.969, 2);
    expect(pEx1.gainK!).toBeCloseTo(10.97, 1);
    expect(pEx1.margins!.gainMarginDb!).toBeCloseTo(16.09, 1);
    expect(pEx1.margins!.w180!).toBeCloseTo(3.162, 2);
    expect(designPByBode({ plantExpr: '1/(s*(s+2)*(s+5))', mpPercent: 15, tsMax: 4 }).phiDefDeg!).toBeCloseTo(16.68, 1);
    expect(designPByBode({ plantExpr: '1/(s*(s+2)*(s+5))', mpPercent: 15, tsMax: 8 }).phiDefDeg!).toBeCloseTo(-7.8, 0);

    // Exercício 2 (Slide 30): G = 1/[s(s+2)(s+8)], Mp <= 10%
    const pEx2 = designPByBode({ plantExpr: '1/(s*(s+2)*(s+8))', mpPercent: 10 });
    expect(pEx2.wc!).toBeCloseTo(0.925, 2);
    expect(pEx2.gainK!).toBeCloseTo(16.44, 1);
    expect(pEx2.margins!.gainMarginDb!).toBeCloseTo(19.76, 1);
    expect(pEx2.margins!.w180!).toBeCloseTo(4.0, 2);
    expect(designPByBode({ plantExpr: '1/(s*(s+2)*(s+8))', mpPercent: 10, tsMax: 6 }).phiDefDeg!).toBeCloseTo(-3.4, 0);
    expect(designPByBode({ plantExpr: '1/(s*(s+2)*(s+8))', mpPercent: 10, tsMax: 3 }).phiDefDeg!).toBeCloseTo(19.25, 1);

    // Exercício 3 (Slide 31): Tipo 0 -> alerta com P, e PI com zi = 1/1.1 atende
    const pEx3 = designPByBode({ plantExpr: '10/((s+1)*(s+4)*(s+10))', mpPercent: 10 });
    expect(pEx3.decision).toBe('TIPO0_ALERTA');
    expect(pEx3.wc!).toBeCloseTo(2.82, 1);
    expect(pEx3.gainK!).toBeCloseTo(15.2, 0);
    expect(pEx3.steadyStateError!).toBeCloseTo(0.208, 2);

    // PI com zi = 1/1.1 aplicado como planta aumentada (s+0.90909)/s * G
    const piEx3 = designPByBode({ plantExpr: '10*(s+0.90909)/(s*(s+1)*(s+4)*(s+10))', mpPercent: 10 });
    expect(piEx3.wc!).toBeCloseTo(1.76, 1);
    expect(piEx3.gainK!).toBeCloseTo(7.97, 1);
    expect(piEx3.margins!.gainMarginDb!).toBeCloseTo(17.2, 1);
  });

  it('Aula 24: valida Exemplo Resolvido e Exercícios 1, 2 (itens a–d) e 3 conferidos no Scilab', () => {
    // Exemplo Resolvido (e <= 0.4)
    const leadEx = designLeadByBodeDirect({
      plantExpr: '1/(s*(s+4)*(s+10))',
      mpPercent: 10,
      tsMax: 2,
      eRampaMax: 0.4
    });
    expect(leadEx.status).toBe('OK');
    expect(leadEx.wcDes).toBeCloseTo(2.442, 2);
    expect(leadEx.phiDefDeg).toBeCloseTo(13.72, 1);
    expect(leadEx.kMax).toBeCloseTo(114.5, 0);
    expect(leadEx.kCentrado).toBeCloseTo(92.5, 0);
    expect(leadEx.alpha!).toBeCloseTo(0.593, 2);
    expect(leadEx.T!).toBeCloseTo(0.357, 2);
    expect(leadEx.zc!).toBeCloseTo(2.80, 1);
    expect(leadEx.pc!).toBeCloseTo(4.72, 1);
    expect(leadEx.kOverAlpha!).toBeCloseTo(168.5, 0);
    expect(leadEx.compensatedMargins!.phaseMarginDeg!).toBeCloseTo(58.6, 0);
    expect(leadEx.compensatedMargins!.gainMarginDb!).toBeCloseTo(15.2, 0);
    expect(leadEx.c1MicroF!).toBeCloseTo(3.57, 1);
    expect(leadEx.c2MicroF!).toBeCloseTo(2.12, 1);

    // Exercício 1 (Slide 27): G = 1/[s(s+2)(s+5)], Mp<=15%, ts<=4s, e<=0.6
    const a24Ex1 = designLeadByBodeDirect({
      plantExpr: '1/(s*(s+2)*(s+5))',
      mpPercent: 15,
      tsMax: 4,
      eRampaMax: 0.6
    });
    expect(a24Ex1.status).toBe('OK');
    expect(a24Ex1.wcDes).toBeCloseTo(1.498, 2);
    expect(a24Ex1.phiDefDeg).toBeCloseTo(16.68, 1);
    expect(a24Ex1.kMax).toBeCloseTo(18.7, 0);
    expect(a24Ex1.kCentrado).toBeCloseTo(14.5, 0);
    expect(a24Ex1.alpha!).toBeCloseTo(0.489, 2);
    expect(a24Ex1.T!).toBeCloseTo(0.498, 2);
    expect(a24Ex1.zc!).toBeCloseTo(2.01, 1);
    expect(a24Ex1.pc!).toBeCloseTo(4.11, 1);
    expect(a24Ex1.kOverAlpha!).toBeCloseTo(34.1, 0);
    expect(a24Ex1.compensatedMargins!.gainMarginDb!).toBeCloseTo(14.8, 0);
    expect(a24Ex1.c1MicroF!).toBeCloseTo(4.98, 1);
    expect(a24Ex1.c2MicroF!).toBeCloseTo(2.44, 1);

    // Ex 1c: e <= 0.5 -> Kerro = 20 > 18.7 (inviável)
    expect(
      designLeadByBodeDirect({ plantExpr: '1/(s*(s+2)*(s+5))', mpPercent: 15, tsMax: 4, eRampaMax: 0.5 }).status
    ).toBe('INVIAVEL_KMAX');

    // Exercício 2 (Slide 28): G = 1/[s(s+2)(s+8)], Mp<=10%, ts<=3s
    const a24Ex2a = designLeadByBodeDirect({ plantExpr: '1/(s*(s+2)*(s+8))', mpPercent: 10, tsMax: 3 });
    expect(a24Ex2a.status).toBe('OK');
    expect(a24Ex2a.chosenK).toBeCloseTo(24.3, 0);
    expect(a24Ex2a.zc!).toBeCloseTo(1.16, 1);
    expect(a24Ex2a.pc!).toBeCloseTo(2.29, 1);
    expect(a24Ex2a.kOverAlpha!).toBeCloseTo(48.3, 0);

    const a24Ex2b = designLeadByBodeDirect({ plantExpr: '1/(s*(s+2)*(s+8))', mpPercent: 10, tsMax: 3, eRampaMax: 0.6 });
    expect(a24Ex2b.status).toBe('OK');
    expect(a24Ex2b.zc!).toBeCloseTo(1.57, 1);
    expect(a24Ex2b.pc!).toBeCloseTo(3.23, 1);
    expect(a24Ex2b.kOverAlpha!).toBeCloseTo(54.8, 0);

    const a24Ex2c = designLeadByBodeDirect({ plantExpr: '1/(s*(s+2)*(s+8))', mpPercent: 10, tsMax: 3, eRampaMax: 0.5 });
    expect(a24Ex2c.status).toBe('ACIMA_90_KMAX');
    expect(a24Ex2c.kOverAlpha!).toBeCloseTo(382, -1);

    const a24Ex2d = designLeadByBodeDirect({ plantExpr: '1/(s*(s+2)*(s+8))', mpPercent: 10, tsMax: 3, eRampaMax: 0.4 });
    expect(a24Ex2d.status).toBe('INVIAVEL_KMAX');

    // Exercício 3 (Slide 29): Tipo 0 com phi_def < 0 -> NÃO é avanço
    const a24Ex3 = designLeadByBodeDirect({
      plantExpr: '10/((s+1)*(s+4)*(s+10))',
      mpPercent: 10,
      tsMax: 2,
      eRampaMax: 0.02
    });
    expect(a24Ex3.phiDefDeg).toBeCloseTo(-8.54, 1);
    expect(a24Ex3.status).toBe('NAO_AVANCO');

    // Verificação pontual de G(jw) em frequência de cruzamento
    const pt = evaluateBodeAt('1/(s*(s+4)*(s+10))', 2.442);
    expect(pt!.magDb).toBeCloseTo(-41.42, 1);
    expect(pt!.phaseDeg).toBeCloseTo(-135.1, 0);
  });
});
