import { describe, it, expect } from 'vitest';
import {
  analyzeBodeSystem,
  evaluateBodeAt,
  linearToDb,
  dbToLinear
} from '@/features/bode/bodeEngine';

describe('Motor de Diagrama de Bode (Aula 21)', () => {
  it('converte dB <-> ganho linear para os valores de referência (Slide 7)', () => {
    expect(linearToDb(10)).toBeCloseTo(20, 2);
    expect(linearToDb(2)).toBeCloseTo(6.02, 2);
    expect(linearToDb(1)).toBeCloseTo(0, 5);
    expect(linearToDb(Math.SQRT1_2)).toBeCloseTo(-3.01, 2);
    expect(linearToDb(0.5)).toBeCloseTo(-6.02, 2);
    expect(linearToDb(0.1)).toBeCloseTo(-20, 2);

    expect(dbToLinear(-20)).toBeCloseTo(0.1, 3);
    expect(dbToLinear(26)).toBeCloseTo(19.95, 1);
    expect(dbToLinear(-9)).toBeCloseTo(0.3548, 3);
    expect(dbToLinear(40)).toBeCloseTo(100, 2);
  });

  it('calcula exatamente o aquecimento G(s) = 40/((s+2)(s+10)) em w = 10 rad/s (Slide 3–4)', () => {
    const pt = evaluateBodeAt('40/((s+2)*(s+10))', 10, 1);
    expect(pt).not.toBeNull();
    expect(pt!.magLinear).toBeCloseTo(0.27735, 3);
    expect(pt!.magDb).toBeCloseTo(-11.14, 1);
    expect(pt!.phaseDeg).toBeCloseTo(-123.69, 1);
  });

  it('identifica corretamente o Bode real G(s) = 10*(s+3)/(s*(s+2)*(s^2+s+2)) (Slide 13)', () => {
    const analysis = analyzeBodeSystem('10*(s+3)/(s*(s+2)*(s^2+s+2))', 0.01, 100);
    expect(analysis.valid).toBe(true);
    expect(analysis.systemType).toBe(1);
    expect(analysis.errorConstantName).toBe('Kv');
    expect(analysis.bodeGainK).toBeCloseTo(7.5, 2);
    expect(analysis.lowFreqSlopeDbDec).toBe(-20);
    expect(analysis.highFreqSlopeDbDec).toBe(-60);
    expect(analysis.highFreqPhaseDeg).toBeCloseTo(-270, 0);
    expect(analysis.isMinimumPhase).toBe(true);
  });

  it('diferencia fase mínima G1=(1+s)/(1+0.1*s) de fase não mínima G2=(1-s)/(1+0.1*s) (Slide 17)', () => {
    const g1 = analyzeBodeSystem('(1+s)/(1+0.1*s)', 0.01, 1000);
    const g2 = analyzeBodeSystem('(1-s)/(1+0.1*s)', 0.01, 1000);

    expect(g1.isMinimumPhase).toBe(true);
    expect(g2.isMinimumPhase).toBe(false);
    expect(g2.hasRhpZeros).toBe(true);

    const p1 = evaluateBodeAt('(1+s)/(1+0.1*s)', 10);
    const p2 = evaluateBodeAt('(1-s)/(1+0.1*s)', 10);
    expect(p1!.magDb).toBeCloseTo(p2!.magDb, 3);
    expect(p1!.phaseDeg).toBeGreaterThan(0);
    expect(p2!.phaseDeg).toBeLessThan(-90);
  });

  it('valida Planta A e Planta B da Atividade (Slide 19) incluindo instabilidade em malha fechada da Planta B', () => {
    const plantaA = analyzeBodeSystem('20/((s+1)*(s+10))', 0.1, 100);
    expect(plantaA.systemType).toBe(0);
    expect(plantaA.bodeGainK).toBeCloseTo(2, 2);
    expect(plantaA.isClosedLoopStable).toBe(true);
    const aW5 = evaluateBodeAt('20/((s+1)*(s+10))', 5);
    expect(aW5!.magDb).toBeCloseTo(-9.1, 1);
    expect(aW5!.phaseDeg).toBeCloseTo(-105.26, 1);

    const plantaB = analyzeBodeSystem('100/(s*(s^2+s+25))', 0.1, 100);
    expect(plantaB.systemType).toBe(1);
    expect(plantaB.bodeGainK).toBeCloseTo(4, 2);
    expect(plantaB.isClosedLoopStable).toBe(false);
    const bW5 = evaluateBodeAt('100/(s*(s^2+s+25))', 5);
    expect(bW5!.magDb).toBeCloseTo(12.04, 1);
    expect(bW5!.phaseDeg).toBeCloseTo(-180, 1);
  });

  it('valida G3 vs G4 (ressonância) e G6 passa-tudo (Slide 20)', () => {
    const g3 = analyzeBodeSystem('25/(s^2+2*s+25)', 0.1, 100);
    const g4 = analyzeBodeSystem('25/(s^2+8*s+25)', 0.1, 100);
    expect(g3.resonancePeakDb).not.toBeNull();
    expect(g3.resonancePeakDb!).toBeCloseTo(8.14, 1);
    expect(g3.resonanceFreq!).toBeCloseTo(4.8, 1);
    expect(g4.resonancePeakDb).toBeNull();

    const g6At1 = evaluateBodeAt('(1-s)/(1+s)', 1);
    const g6At100 = evaluateBodeAt('(1-s)/(1+s)', 100);
    expect(g6At1!.magDb).toBeCloseTo(0, 4);
    expect(g6At100!.magDb).toBeCloseTo(0, 4);
    expect(g6At1!.phaseDeg).toBeCloseTo(-90, 1);
    expect(g6At100!.phaseDeg).toBeCloseTo(-178.85, 1);
  });
});
