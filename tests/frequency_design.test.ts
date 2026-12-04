import { describe, it, expect } from 'vitest';
import {
  computeStabilityMargins,
  designPByBode,
  designLeadByBodeDirect,
  mpToZeta,
  zetaToPhaseMarginDeg
} from '@/features/bode/frequencyDesignEngine';

describe('Motor de Frequência — Aulas 22, 23 e 24', () => {
  it('Aula 22: valida Nyquist (P, Z, N) e margens MG/MF dos exemplos dos slides', () => {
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

    // Slide 14: L = 24/[s(s+2)(s+10)] -> MG = 20 dB (w180 = 4.47), MF = 56° (wc = 1.06)
    const m24 = computeStabilityMargins('24/(s*(s+2)*(s+10))');
    expect(m24.gainMarginDb!).toBeCloseTo(20, 0);
    expect(m24.w180!).toBeCloseTo(4.47, 1);
    expect(m24.phaseMarginDeg!).toBeCloseTo(56, 0);
    expect(m24.wc!).toBeCloseTo(1.06, 1);
  });

  it('Aula 23: valida relações Mp -> zeta -> MF e Projeto P (Exemplos 1 e 2)', () => {
    expect(mpToZeta(10)).toBeCloseTo(0.591, 2);
    expect(zetaToPhaseMarginDeg(mpToZeta(10))).toBeCloseTo(58.6, 1);

    const ex1 = designPByBode({ plantExpr: '1/(s*(s+4)*(s+10))', mpPercent: 10 });
    expect(ex1.valid).toBe(true);
    expect(ex1.wc!).toBeCloseTo(1.63, 1);
    expect(ex1.gainK!).toBeCloseTo(71.3, 0);
    expect(ex1.margins!.gainMarginDb!).toBeCloseTo(17.9, 0);
    expect(ex1.margins!.w180!).toBeCloseTo(6.32, 1);
    expect(ex1.decision).toBe('P_BASTA');

    const ex2a = designPByBode({ plantExpr: '1/(s*(s+4)*(s+10))', mpPercent: 10, tsMax: 4 });
    expect(ex2a.phiDefDeg!).toBeCloseTo(-7.5, 0);
    expect(ex2a.decision).toBe('P_BASTA');

    const ex2b = designPByBode({ plantExpr: '1/(s*(s+4)*(s+10))', mpPercent: 10, tsMax: 2 });
    expect(ex2b.phiDefDeg!).toBeCloseTo(13.7, 0);
    expect(ex2b.decision).toBe('AVANCO');
  });

  it('Aula 24: valida Avanço de Fase pelo Método Direto (Exemplo Resolvido e Exercícios 1–3)', () => {
    // Exemplo Resolvido (Slides 13–17)
    const leadEx = designLeadByBodeDirect({
      plantExpr: '1/(s*(s+4)*(s+10))',
      mpPercent: 10,
      tsMax: 2,
      eRampaMax: 0.4
    });
    expect(leadEx.valid).toBe(true);
    expect(leadEx.status).toBe('OK');
    expect(leadEx.wcDes).toBeCloseTo(2.44, 1);
    expect(leadEx.phiDefDeg).toBeCloseTo(13.7, 0);
    expect(leadEx.kMax).toBeCloseTo(114.5, 0);
    expect(leadEx.kCentrado).toBeCloseTo(92.5, 0);
    expect(leadEx.kErro!).toBeCloseTo(100, 1);
    expect(leadEx.alpha!).toBeCloseTo(0.594, 2);
    expect(leadEx.T!).toBeCloseTo(0.357, 2);
    expect(leadEx.zc!).toBeCloseTo(2.80, 1);
    expect(leadEx.pc!).toBeCloseTo(4.72, 1);
    expect(leadEx.kOverAlpha!).toBeCloseTo(168.5, 0);
    expect(leadEx.compensatedMargins!.phaseMarginDeg!).toBeCloseTo(58.6, 0);
    expect(leadEx.compensatedMargins!.gainMarginDb!).toBeCloseTo(15.2, 0);

    // Erro 0.3 -> Kerro = 133 > Kmax -> inviável
    const leadInviavel = designLeadByBodeDirect({
      plantExpr: '1/(s*(s+4)*(s+10))',
      mpPercent: 10,
      tsMax: 2,
      eRampaMax: 0.3
    });
    expect(leadInviavel.status).toBe('INVIAVEL_KMAX');

    // Exercício 3 (Slide 29): Tipo 0 com phi_def < 0 -> NÃO é avanço
    const ex3 = designLeadByBodeDirect({
      plantExpr: '10/((s+1)*(s+4)*(s+10))',
      mpPercent: 10,
      tsMax: 2,
      eRampaMax: 0.02
    });
    expect(ex3.phiDefDeg).toBeCloseTo(-8.5, 0);
    expect(ex3.status).toBe('NAO_AVANCO');
  });
});
