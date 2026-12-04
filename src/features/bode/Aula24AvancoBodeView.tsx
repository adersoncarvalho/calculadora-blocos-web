'use client';

import React, { useMemo, useState } from 'react';
import { MathView } from '@/components/MathView';
import { InteractiveTimeChart } from '@/components/InteractiveTimeChart';
import { parseRatExpr } from '@/core/algebra/parser';
import { ratToLatex } from '@/core/algebra/rational';
import { buildClosedLoopTf, simulateInputResponseRK4 } from '@/features/controllers/controllersData';
import { BodeChartSvg } from './BodeChartSvg';
import { AlgebraicStepsAccordion } from './AlgebraicStepsAccordion';
import { AULA24_ALGEBRAIC_EXERCISES } from './p3AlgebraicStepsData';
import { analyzeBodeSystem } from './bodeEngine';
import { designLeadByBodeDirect } from './frequencyDesignEngine';

type SubTab24 = 'teoria' | 'projetista' | 'exercicios';

const PRESETS_A24 = [
  {
    label: 'Exemplo Resolvido (e ≤ 0,4)',
    expr: '1/(s*(s+4)*(s+10))',
    latex: '\\dfrac{1}{s(s+4)(s+10)}',
    mp: 10,
    ts: 2,
    err: '0.4'
  },
  {
    label: 'Exemplo Centrado (sem req. erro)',
    expr: '1/(s*(s+4)*(s+10))',
    latex: '\\dfrac{1}{s(s+4)(s+10)}',
    mp: 10,
    ts: 2,
    err: ''
  },
  {
    label: 'Exemplo Inviável (e ≤ 0,3)',
    expr: '1/(s*(s+4)*(s+10))',
    latex: '\\dfrac{1}{s(s+4)(s+10)}',
    mp: 10,
    ts: 2,
    err: '0.3'
  },
  {
    label: 'Exercício 1 (Mp≤15%, ts≤4s, e≤0,6)',
    expr: '1/(s*(s+2)*(s+5))',
    latex: '\\dfrac{1}{s(s+2)(s+5)}',
    mp: 15,
    ts: 4,
    err: '0.6'
  },
  {
    label: 'Exercício 2b (Mp≤10%, ts≤3s, e≤0,6)',
    expr: '1/(s*(s+2)*(s+8))',
    latex: '\\dfrac{1}{s(s+2)(s+8)}',
    mp: 10,
    ts: 3,
    err: '0.6'
  },
  {
    label: 'Exercício 3 — Tipo 0 (Atraso)',
    expr: '10/((s+1)*(s+4)*(s+10))',
    latex: '\\dfrac{10}{(s+1)(s+4)(s+10)}',
    mp: 10,
    ts: 2,
    err: '0.02'
  }
];

const KNEE_TABLE = [
  { ratio: 'Kc (centrado)', ex: '150', ex1: '26', ex2: '48' },
  { ratio: '0,85 · Kmáx', ex: '160', ex1: '30', ex2: '59' },
  { ratio: '0,90 · Kmáx (limite prático)', ex: '183', ex1: '36', ex2: '72' },
  { ratio: '0,95 · Kmáx', ex: '251', ex1: '52', ex2: '112' },
  { ratio: '0,99 · Kmáx', ex: '794', ex1: '187', ex2: '433' },
  { ratio: '1,00 · Kmáx', ex: 'α = 0 → ∞ (PD ideal)', ex1: '—', ex2: '—' }
];

export const Aula24AvancoBodeView: React.FC = () => {
  const [subTab, setSubTab] = useState<SubTab24>('teoria');
  const [plantExpr, setPlantExpr] = useState<string>('1/(s*(s+4)*(s+10))');
  const [mpPercent, setMpPercent] = useState<number>(10);
  const [tsMax, setTsMax] = useState<number>(2);
  const [errStr, setErrStr] = useState<string>('0.4');
  const [showExAnswers, setShowExAnswers] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCode = (id: string, code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const errNum = errStr.trim() ? parseFloat(errStr.replace(',', '.')) : null;
  const design = useMemo(
    () =>
      designLeadByBodeDirect({
        plantExpr,
        mpPercent,
        tsMax,
        eRampaMax: errNum && Number.isFinite(errNum) && errNum > 0 ? errNum : null
      }),
    [plantExpr, mpPercent, tsMax, errNum]
  );

  const plantLatex = useMemo(() => {
    const preset = PRESETS_A24.find(p => p.expr === plantExpr.trim());
    if (preset) return preset.latex;
    try {
      return ratToLatex(parseRatExpr(plantExpr)).replace(/\\frac\{/g, '\\dfrac{');
    } catch {
      return plantExpr;
    }
  }, [plantExpr]);

  const bodeK1 = useMemo(() => analyzeBodeSystem(plantExpr, 0.1, 100, 240), [plantExpr]);

  const bodeKG = useMemo(() => {
    if (!design.valid || design.chosenK <= 0) return null;
    return analyzeBodeSystem(`(${design.chosenK.toFixed(4)})*(${plantExpr})`, 0.1, 100, 240);
  }, [design, plantExpr]);

  const bodeComp = useMemo(() => {
    if (!design.valid || !design.controllerExpr) return null;
    return analyzeBodeSystem(`(${design.controllerExpr})*(${plantExpr})`, 0.1, 100, 240);
  }, [design, plantExpr]);

  const stepComparison = useMemo(() => {
    if (!design.valid || !design.controllerExpr) return null;
    try {
      const G = parseRatExpr(plantExpr);
      const Tp = buildClosedLoopTf(G, parseRatExpr(design.chosenK.toFixed(4)));
      const Tc = buildClosedLoopTf(G, parseRatExpr(design.controllerExpr));
      const tMax = Math.max(6, tsMax * 3);
      const simP = simulateInputResponseRK4(Tp, () => 1, tMax, 240);
      const simC = simulateInputResponseRK4(Tc, () => 1, tMax, 240);
      if (!simP || !simC) return null;
      const yFinalC = simC.y[simC.y.length - 1];
      const yPeakC = Math.max(...simC.y);
      const mpC = yFinalC > 1e-4 ? Math.max(0, ((yPeakC - yFinalC) / yFinalC) * 100) : 0;
      return { t: simC.t, r: simC.t.map(() => 1), yP: simP.y, yC: simC.y, mpC };
    } catch {
      return null;
    }
  }, [design, plantExpr, tsMax]);

  const scilabCode = useMemo(() => {
    return `// Compensador de Avanço de Fase pelo Bode — Método Direto (Aula 24 - avanco_bode.sce)
s = poly(0, 's');
G = syslin('c', ${plantExpr});
wc = ${design.wcDes.toFixed(4)}; // rad/s
Gw = abs(horner(G.num, %i*wc) / horner(G.den, %i*wc));
phG = ${design.phaseGAtWc.toFixed(2)}; // graus (fase contínua)
MFdes = ${design.mfDesDeg.toFixed(2)};
phid = MFdes - (180 + phG);
c = cosd(phid); sn = sind(phid);

Kmax = c / Gw;
alfac = (1 - sn) / (1 + sn);
Kc = sqrt(alfac) / Gw;
K = ${design.chosenK.toFixed(3)};
if K > 0.9*Kmax then mprintf("Alerta: K > 0.9*Kmax -> prefira avanco-atraso\\n"); end

Mm = 1 / (K * Gw);
alfa = (Mm*c - 1) / (Mm^2 - Mm*c);
T = (Mm - c) / (wc * sn);
Gc = syslin('c', (T*s + 1) / (alfa*T*s + 1));
L = Gc * K * G;
show_margins(L);`;
  }, [plantExpr, design]);

  const cardStyle: React.CSSProperties = {
    background: 'var(--card-bg)',
    border: '1px solid var(--card-border)',
    borderRadius: '8px',
    padding: '16px 18px'
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <section style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Aula 24 • Projeto de Compensador de Avanço de Fase pelo Diagrama de Bode
            </span>
            <h2 style={{ margin: '2px 0 0 0', fontSize: '1.18rem', color: 'var(--text)' }}>
              Método Analítico (Direto): Duas Leituras no Bode e Duas Fórmulas (α e T)
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {(
              [
                ['teoria', 'Método em 7 Passos & Fórmulas'],
                ['projetista', 'Projetista Interativo de Avanço (Bode)'],
                ['exercicios', 'Exercícios 1, 2 e 3 (Gabaritos)']
              ] as [SubTab24, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                style={{
                  padding: '7px 13px',
                  borderRadius: '5px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: subTab === id ? 'var(--primary)' : 'var(--code-bg)',
                  color: subTab === id ? '#fff' : 'var(--text)',
                  border: `1px solid ${subTab === id ? 'var(--primary)' : 'var(--card-border)'}`
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SUB-ABA 1: TEORIA E FÓRMULAS */}
      {subTab === 'teoria' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <section style={cardStyle}>
            <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
              Slides 4 a 10 • Estrutura do Compensador e Fórmulas Diretas de α e T
            </div>
            <div style={{ padding: '10px 14px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', margin: '10px 0' }}>
              <MathView math="G_c(s) = \dfrac{Ts + 1}{\alpha Ts + 1} = \dfrac{1}{\alpha}\,\dfrac{s + z_c}{s + p_c}, \qquad 0 < \alpha < 1, \qquad z_c = \dfrac{1}{T}, \qquad p_c = \dfrac{1}{\alpha T}" block />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '4px' }}>Os 3 Ganhos no Ponto ωc,des (Passo 3)</div>
                <MathView math="K_{\max} = \dfrac{\cos\varphi_{\text{def}}}{|G(j\omega_{c,\text{des}})|}" block />
                <MathView math="\alpha_c = \dfrac{1 - \operatorname{sen}\varphi_{\text{def}}}{1 + \operatorname{sen}\varphi_{\text{def}}}, \quad K_c = \dfrac{\sqrt{\alpha_c}}{|G(j\omega_{c,\text{des}})|}" block />
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Escolha <MathView math="K = \max(K_c, K_{\text{erro}})" inline />, respeitando a regra prática <MathView math="K \le 0{,}9\,K_{\max}" inline />.
                </div>
              </div>

              <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '4px' }}>Fórmulas Diretas de α e T (Passos 4 e 5)</div>
                <MathView math="M_m = \dfrac{1}{K\,|G(j\omega_{c,\text{des}})|}, \qquad \varphi_m = \varphi_{\text{def}}" block />
                <MathView math="\alpha = \dfrac{M_m\cos\varphi_m - 1}{M_m^2 - M_m\cos\varphi_m}, \qquad T = \dfrac{M_m - \cos\varphi_m}{\omega_{c,\text{des}}\operatorname{sen}\varphi_m}" block />
                <div style={{ fontSize: '0.78rem', color: '#d97706', fontWeight: 600, marginTop: '4px' }}>
                  Viabilidade: <MathView math="M_m\cos\varphi_m > 1 \;\Longleftrightarrow\; K < K_{\max}" inline />.
                </div>
              </div>
            </div>
          </section>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '16px' }}>
            {/* Por que parar em 0,9 Kmax */}
            <section style={cardStyle}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>
                Slide 11 • Por que Parar em 0,9·Kmáx (Joelho do Esforço)
              </div>
              <p style={{ margin: '6px 0 10px 0', fontSize: '0.81rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                Acima de <MathView math="0{,}9\,K_{\max}" inline />, <MathView math="\alpha \to 0" inline /> e o ganho de alta frequência <MathView math="\dfrac{K}{\alpha}" inline /> explode (amplificando ruído e saturando o atuador):
              </p>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ background: 'var(--code-bg)', textAlign: 'left' }}>
                    <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>K / Kmáx</th>
                    <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Exemplo (K/α)</th>
                    <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Ex. 1</th>
                    <th style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>Ex. 2</th>
                  </tr>
                </thead>
                <tbody>
                  {KNEE_TABLE.map(r => (
                    <tr key={r.ratio} style={{ background: r.ratio.includes('0,90') ? 'rgba(217,119,6,0.12)' : undefined }}>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)', fontWeight: 600 }}>{r.ratio}</td>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>{r.ex}</td>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>{r.ex1}</td>
                      <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--card-border)' }}>{r.ex2}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            {/* Ligação LGR x Bode + Circuito 2 Amp-Ops */}
            <section style={cardStyle}>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                Slides 21 e 22 • Ligação com LGR e Circuito com 2 Amp-Ops
              </div>
              <div style={{ padding: '10px 12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', fontSize: '0.81rem', lineHeight: 1.6, marginTop: '8px' }}>
                <div><strong>Bissetriz no LGR ↔ Avanço Centrado (K = Kc) no Bode.</strong></div>
                <div><strong>PD real (N = 10):</strong> <MathView math="p_c = (N+1)z_c \iff \alpha = \dfrac{1}{11} \Rightarrow \varphi_{\max} = 56{,}4^\circ" inline />.</div>
                <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px solid var(--card-border)' }}>
                  <strong>Implementação Analógica (2 Amp-Ops inversores):</strong>
                  <div style={{ marginTop: '4px' }}>
                    Estágio 1 (<MathView math="R_1 = R_2 = R" inline />): <MathView math="C_1 = \dfrac{T}{R}" inline /> e <MathView math="C_2 = \dfrac{\alpha T}{R}" inline />.
                  </div>
                  <div style={{ marginTop: '2px' }}>
                    Estágio 2 (ganho + correção de sinal): <MathView math="\dfrac{R_4}{R_3} = K" inline />.
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* SUB-ABA 2: PROJETISTA INTERATIVO DE AVANÇO PELO BODE */}
      {subTab === 'projetista' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <section style={cardStyle}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}>
              {PRESETS_A24.map(p => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setPlantExpr(p.expr);
                    setMpPercent(p.mp);
                    setTsMax(p.ts);
                    setErrStr(p.err);
                  }}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '4px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: plantExpr === p.expr && mpPercent === p.mp && tsMax === p.ts && errStr === p.err ? 'var(--primary)' : 'var(--code-bg)',
                    color: plantExpr === p.expr && mpPercent === p.mp && tsMax === p.ts && errStr === p.err ? '#fff' : 'var(--text)',
                    border: '1px solid var(--card-border)'
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '10px', alignItems: 'end' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', gridColumn: 'span 2' }}>
                <strong>Planta G(s)</strong>
                <input
                  type="text"
                  value={plantExpr}
                  onChange={e => setPlantExpr(e.target.value)}
                  style={{ padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--card-border)', background: 'var(--code-bg)', color: 'var(--text)', fontFamily: 'monospace' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                <strong>Mp máximo (%)</strong>
                <input
                  type="number"
                  step="1"
                  min={1}
                  max={60}
                  value={mpPercent}
                  onChange={e => setMpPercent(Math.max(1, parseFloat(e.target.value) || 10))}
                  style={{ padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--card-border)', background: 'var(--code-bg)', color: 'var(--text)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                <strong>ts máximo (s)</strong>
                <input
                  type="number"
                  step="0.2"
                  min={0.2}
                  value={tsMax}
                  onChange={e => setTsMax(Math.max(0.2, parseFloat(e.target.value) || 2))}
                  style={{ padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--card-border)', background: 'var(--code-bg)', color: 'var(--text)' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem' }}>
                <strong>Erro máx. (opcional)</strong>
                <input
                  type="text"
                  value={errStr}
                  placeholder="Vazio = centrado"
                  onChange={e => setErrStr(e.target.value)}
                  style={{ padding: '7px 10px', borderRadius: '4px', border: '1px solid var(--card-border)', background: 'var(--code-bg)', color: 'var(--text)' }}
                />
              </label>
            </div>
          </section>

          {design.valid && (
            <>
              <div
                style={{
                  ...cardStyle,
                  borderLeft: `4px solid ${
                    design.status === 'OK' ? '#10b981' : design.status === 'ACIMA_90_KMAX' ? '#d97706' : '#ef4444'
                  }`
                }}
              >
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text)' }}>{design.statusMessage}</div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>PASSO 1–2 (ωc,des · φdef)</div>
                  <div style={{ fontSize: '1.02rem', fontWeight: 800, color: 'var(--primary)' }}>
                    ωc,des = {design.wcDes.toFixed(2)} rad/s
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    φdef = {design.phiDefDeg.toFixed(1)}° · MFdes = {design.mfDesDeg.toFixed(1)}°
                  </div>
                </div>
                <div style={cardStyle}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>PASSO 3 (Kmáx · Kc · K)</div>
                  <div style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text)' }}>
                    K = {design.chosenK.toFixed(1)} (teto {design.kMax.toFixed(1)})
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Kc = {design.kCentrado.toFixed(1)} · 0,9·Kmáx = {design.kMax90.toFixed(1)}
                  </div>
                </div>
                {design.alpha !== null && design.T !== null && (
                  <>
                    <div style={cardStyle}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>PASSO 5 (α · T · zc · pc)</div>
                      <div style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text)' }}>
                        α = {design.alpha.toFixed(3)} · T = {design.T.toFixed(3)} s
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        zc = {design.zc?.toFixed(2)} · pc = {design.pc?.toFixed(2)}
                      </div>
                    </div>
                    <div style={cardStyle}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 700 }}>2 AMP-OPS (R = 100 kΩ, R₃ = 10 kΩ)</div>
                      <div style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>
                        C₁ = {design.c1MicroF?.toFixed(2)} µF · C₂ = {design.c2MicroF?.toFixed(2)} µF
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        R₄ = {design.r4Ohm ? `${(design.r4Ohm / 1000).toFixed(0)} kΩ` : '—'} · Δe ≤ {design.maxStepVolts12V?.toFixed(3)} V
                      </div>
                    </div>
                  </>
                )}
              </div>

              {design.controllerLatex && (
                <section style={{ ...cardStyle, background: 'var(--code-bg)' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '4px' }}>
                    Compensador Projetado (Método Direto)
                  </div>
                  <MathView math={design.controllerLatex} block />
                  {design.compensatedMargins && (
                    <div style={{ fontSize: '0.8rem', textAlign: 'center', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Verificação na malha compensada: <strong>MF = {design.compensatedMargins.phaseMarginDeg?.toFixed(1)}°</strong> em{' '}
                      <strong>ωc = {design.compensatedMargins.wc?.toFixed(2)} rad/s</strong> ·{' '}
                      <strong>MG = {design.compensatedMargins.gainMarginDb?.toFixed(1)} dB</strong> em{' '}
                      <strong>ω₁₈₀ = {design.compensatedMargins.w180?.toFixed(2)} rad/s</strong>.
                    </div>
                  )}
                </section>
              )}

              {/* Memorial Algébrico Passo a Passo Dinâmico — Passos 0 a 6 separados */}
              {(() => {
                const mpDec = (mpPercent / 100).toFixed(2);
                const z = design.zeta;
                const z2 = z * z;
                const z4 = z2 * z2;
                const rFactor = Math.sqrt(Math.sqrt(1 + 4 * z4) - 2 * z2);
                const phiRad = (design.phiDefDeg * Math.PI) / 180;
                const cosPhi = Math.cos(phiRad);
                const sinPhi = Math.sin(phiRad);
                const stepBox: React.CSSProperties = {
                  padding: '10px 14px',
                  borderRadius: '6px',
                  borderLeft: '3px solid var(--primary)',
                  background: 'var(--code-bg)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  overflowX: 'auto'
                };
                const subLabel: React.CSSProperties = {
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color: 'var(--text-muted)',
                  marginTop: '4px'
                };
                return (
                  <section style={cardStyle}>
                    <div style={{ fontSize: '0.73rem', fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                      Memorial Algébrico Passo a Passo (Calculado em Tempo Real)
                    </div>
                    <h3 style={{ margin: '3px 0 12px 0', fontSize: '1.0rem', color: 'var(--text)' }}>
                      Desenvolvimento algébrico completo para <MathView math={`G(s) = ${plantLatex}`} inline />
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {/* PASSO 0 */}
                      <div style={stepBox}>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 0 — Triagem do Tipo da Planta</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Planta identificada como <strong>Tipo {design.systemType}</strong>{' '}
                          {design.systemType >= 1
                            ? '(possui integrador na origem → fórmulas de MF e ωc válidas diretamente).'
                            : '(sem polo na origem → só use a fórmula de MF se o erro ao degrau final for ≤ 2% ou após incluir PI).'}
                        </div>
                      </div>

                      {/* PASSO 1 */}
                      <div style={stepBox}>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 1 — Especificações na Frequência</div>

                        <div style={subLabel}>1.1 Fator de amortecimento (ζ)</div>
                        <MathView
                          math={`\\zeta = \\dfrac{-\\ln(M_p)}{\\sqrt{\\pi^2 + \\ln^2(M_p)}} = \\dfrac{-\\ln(${mpDec})}{\\sqrt{\\pi^2 + \\ln^2(${mpDec})}} = ${z.toFixed(3)}`}
                          block
                        />

                        <div style={subLabel}>1.2 Margem de Fase desejada (MFdes)</div>
                        <MathView
                          math={`MF_{\\text{des}} = \\arctan\\!\\left(\\dfrac{2\\zeta}{\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2}}\\right) = \\arctan\\!\\left(\\dfrac{2(${z.toFixed(3)})}{\\sqrt{\\sqrt{1+4(${z.toFixed(3)})^4}-2(${z.toFixed(3)})^2}}\\right) = \\arctan\\!\\left(\\dfrac{${(2 * z).toFixed(3)}}{${rFactor.toFixed(3)}}\\right) = ${design.mfDesDeg.toFixed(1)}^\\circ`}
                          block
                        />

                        <div style={subLabel}>1.3 Frequência natural (ωn)</div>
                        <MathView
                          math={`\\omega_n = \\dfrac{4}{\\zeta\\,t_s} = \\dfrac{4}{${z.toFixed(3)} \\cdot ${tsMax}} = ${design.wn.toFixed(3)}\\text{ rad/s}`}
                          block
                        />

                        <div style={subLabel}>1.4 Frequência de cruzamento desejada (ωc,des)</div>
                        <MathView
                          math={`\\omega_{c,\\text{des}} = \\omega_n\\sqrt{\\sqrt{1+4\\zeta^4}-2\\zeta^2} = ${design.wn.toFixed(3)} \\cdot ${rFactor.toFixed(3)} = ${design.wcDes.toFixed(3)}\\text{ rad/s}`}
                          block
                        />
                      </div>

                      {/* PRIMEIRO BODE (K = 1): acima do Passo 2, pois dele saem |G| e ∠G em ωc,des */}
                      {bodeK1.valid && (
                        <BodeChartSvg
                          title={
                            <span>
                              1º Bode — Planta Pura (<MathView math="K = 1" inline />): leia aqui{' '}
                              <MathView math={`|G(j${design.wcDes.toFixed(2)})| = ${design.magGDbAtWc.toFixed(2)}\\text{ dB}`} inline /> e{' '}
                              <MathView math={`\\angle G(j${design.wcDes.toFixed(2)}) = ${design.phaseGAtWc.toFixed(1)}^\\circ`} inline /> para o Passo 2
                            </span>
                          }
                          series={[
                            {
                              id: 'k1-lead',
                              label: <MathView math={`G(s) = ${plantLatex}\\;(K = 1)`} inline />,
                              color: '#0284c7',
                              points: bodeK1.points
                            }
                          ]}
                          wMin={0.1}
                          wMax={100}
                          markers={[{ w: design.wcDes, label: `ωc,des = ${design.wcDes.toFixed(2)}`, color: '#d97706' }]}
                          highlightW={design.wcDes}
                        />
                      )}

                      {/* PASSO 2 */}
                      <div style={stepBox}>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 2 — Leituras no Bode de G(jω) com K = 1 e Deficiência de Fase</div>

                        <div style={subLabel}>2.1 Módulo de G(jωc,des)</div>
                        <MathView
                          math={`|G(j${design.wcDes.toFixed(3)})| = ${design.magGAtWc.toFixed(5)} \\quad \\Longleftrightarrow \\quad 20\\log_{10}(${design.magGAtWc.toFixed(5)}) = ${design.magGDbAtWc.toFixed(2)}\\text{ dB}`}
                          block
                        />

                        <div style={subLabel}>2.2 Fase de G(jωc,des)</div>
                        <MathView
                          math={`\\angle G(j${design.wcDes.toFixed(3)}) = ${design.phaseGAtWc.toFixed(1)}^\\circ`}
                          block
                        />

                        <div style={subLabel}>2.3 Deficiência de Fase (φdef)</div>
                        <MathView
                          math={`\\varphi_{\\text{def}} = MF_{\\text{des}} - \\bigl[180^\\circ + \\angle G(j\\omega_{c,\\text{des}})\\bigr] = ${design.mfDesDeg.toFixed(1)}^\\circ - \\bigl[180^\\circ + (${design.phaseGAtWc.toFixed(1)}^\\circ)\\bigr] = ${design.phiDefDeg.toFixed(1)}^\\circ`}
                          block
                        />
                      </div>

                      {/* PASSO 3 */}
                      {design.phiDefDeg > 0 && (
                        <div style={stepBox}>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 3 — Escolha do Ganho K (Kmáx, Kc e Kerro)</div>

                          <div style={subLabel}>3.1 Ganho teto teórico (Kmáx) e limite prático (0,9·Kmáx)</div>
                          <MathView
                            math={`K_{\\max} = \\dfrac{\\cos(\\varphi_{\\text{def}})}{|G(j\\omega_{c,\\text{des}})|} = \\dfrac{\\cos(${design.phiDefDeg.toFixed(1)}^\\circ)}{${design.magGAtWc.toFixed(5)}} = \\dfrac{${cosPhi.toFixed(4)}}{${design.magGAtWc.toFixed(5)}} = ${design.kMax.toFixed(1)}`}
                            block
                          />
                          <MathView
                            math={`0{,}9\\,K_{\\max} = 0{,}9 \\cdot ${design.kMax.toFixed(1)} = ${design.kMax90.toFixed(1)}`}
                            block
                          />

                          <div style={subLabel}>3.2 Avanço centrado (αc e Kc)</div>
                          <MathView
                            math={`\\alpha_c = \\dfrac{1 - \\operatorname{sen}(\\varphi_{\\text{def}})}{1 + \\operatorname{sen}(\\varphi_{\\text{def}})} = \\dfrac{1 - ${sinPhi.toFixed(4)}}{1 + ${sinPhi.toFixed(4)}} = ${design.alphaC.toFixed(3)}`}
                            block
                          />
                          <MathView
                            math={`K_c = \\dfrac{\\sqrt{\\alpha_c}}{|G(j\\omega_{c,\\text{des}})|} = \\dfrac{\\sqrt{${design.alphaC.toFixed(3)}}}{${design.magGAtWc.toFixed(5)}} = ${design.kCentrado.toFixed(1)}`}
                            block
                          />

                          <div style={subLabel}>3.3 Seleção final de K</div>
                          <MathView
                            math={
                              design.kErro !== null
                                ? `K_{\\text{erro}} = ${design.kErro.toFixed(2)} \\;\\Rightarrow\\; K = \\max(K_c,\\,K_{\\text{erro}}) = \\max(${design.kCentrado.toFixed(1)};\\,${design.kErro.toFixed(2)}) = ${design.chosenK.toFixed(2)}`
                                : `\\text{Sem requisito de erro} \\;\\Rightarrow\\; K = K_c = ${design.chosenK.toFixed(2)}`
                            }
                            block
                          />
                        </div>
                      )}

                      {/* PASSO 4 */}
                      {design.Mm !== null && design.mmCosPhi !== null && (
                        <div style={stepBox}>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 4 — Módulo Imposto (Mm) e Condição de Viabilidade</div>

                          <div style={subLabel}>4.1 Módulo imposto ao compensador</div>
                          <MathView
                            math={`M_m = \\dfrac{1}{K\\,|G(j\\omega_{c,\\text{des}})|} = \\dfrac{1}{${design.chosenK.toFixed(2)} \\cdot ${design.magGAtWc.toFixed(5)}} = ${design.Mm.toFixed(3)}`}
                            block
                          />

                          <div style={subLabel}>4.2 Fase imposta e teste de viabilidade (Mm·cos φm &gt; 1)</div>
                          <MathView
                            math={`\\varphi_m = \\varphi_{\\text{def}} = ${design.phiDefDeg.toFixed(1)}^\\circ`}
                            block
                          />
                          <MathView
                            math={`M_m\\cos(\\varphi_m) = ${design.Mm.toFixed(3)} \\cdot ${cosPhi.toFixed(4)} = ${design.mmCosPhi.toFixed(3)} > 1\\;\\checkmark`}
                            block
                          />
                        </div>
                      )}

                      {/* PASSO 5 */}
                      {design.Mm !== null && design.mmCosPhi !== null && design.alpha !== null && design.T !== null && design.zc !== null && design.pc !== null && design.kOverAlpha !== null && (
                        <div style={stepBox}>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 5 — Cálculo Direto de α, T, Zero (zc), Polo (pc) e C(s)</div>

                          <div style={subLabel}>5.1 Fator de atenuação (α)</div>
                          <MathView
                            math={`\\alpha = \\dfrac{M_m\\cos\\varphi_m - 1}{M_m^2 - M_m\\cos\\varphi_m} = \\dfrac{${design.mmCosPhi.toFixed(3)} - 1}{${design.Mm.toFixed(3)}^2 - ${design.mmCosPhi.toFixed(3)}} = \\dfrac{${(design.mmCosPhi - 1).toFixed(3)}}{${(design.Mm * design.Mm - design.mmCosPhi).toFixed(3)}} = ${design.alpha.toFixed(3)}`}
                            block
                          />

                          <div style={subLabel}>5.2 Constante de tempo (T)</div>
                          <MathView
                            math={`T = \\dfrac{M_m - \\cos\\varphi_m}{\\omega_{c,\\text{des}}\\operatorname{sen}\\varphi_m} = \\dfrac{${design.Mm.toFixed(3)} - ${cosPhi.toFixed(4)}}{${design.wcDes.toFixed(3)} \\cdot ${sinPhi.toFixed(4)}} = ${design.T.toFixed(3)}\\text{ s}`}
                            block
                          />

                          <div style={subLabel}>5.3 Zero (zc), Polo (pc) e Ganho de Alta Frequência (K/α)</div>
                          <MathView
                            math={`z_c = \\dfrac{1}{T} = \\dfrac{1}{${design.T.toFixed(3)}} = ${design.zc.toFixed(2)}\\text{ rad/s}`}
                            block
                          />
                          <MathView
                            math={`p_c = \\dfrac{1}{\\alpha\\,T} = \\dfrac{1}{${design.alpha.toFixed(3)} \\cdot ${design.T.toFixed(3)}} = ${design.pc.toFixed(2)}\\text{ rad/s}`}
                            block
                          />
                          <MathView
                            math={`\\dfrac{K}{\\alpha} = \\dfrac{${design.chosenK.toFixed(2)}}{${design.alpha.toFixed(3)}} = ${design.kOverAlpha.toFixed(1)} \\;\\Rightarrow\\; C(s) = ${design.kOverAlpha.toFixed(1)}\\,\\dfrac{s + ${design.zc.toFixed(2)}}{s + ${design.pc.toFixed(2)}}`}
                            block
                          />
                        </div>
                      )}

                      {/* PASSO 6 */}
                      {design.compensatedMargins && (
                        <div style={{ ...stepBox, borderLeftColor: '#10b981' }}>
                          <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>Passo 6 — Verificação de Margens (MF e MG) e Degrau</div>

                          <div style={subLabel}>6.1 Margem de Fase e Frequência de Cruzamento Compensadas</div>
                          <MathView
                            math={`\\omega_c = ${design.compensatedMargins.wc?.toFixed(2) ?? '—'}\\text{ rad/s}, \\qquad MF = ${design.compensatedMargins.phaseMarginDeg?.toFixed(1) ?? '—'}^\\circ`}
                            block
                          />

                          <div style={subLabel}>6.2 Margem de Ganho (MG ≥ 6 dB)</div>
                          <MathView
                            math={
                              design.compensatedMargins.gainMarginDb !== null && Number.isFinite(design.compensatedMargins.gainMarginDb)
                                ? `\\omega_{180} = ${design.compensatedMargins.w180?.toFixed(2)}\\text{ rad/s}, \\qquad MG = ${design.compensatedMargins.gainMarginDb.toFixed(1)}\\text{ dB}`
                                : `MG = \\infty`
                            }
                            block
                          />
                        </div>
                      )}

                      {/* PASSO BÔNUS (OPCIONAL — NÃO COBRADO NA P3) */}
                      {design.T !== null && design.alpha !== null && design.kOverAlpha !== null && (
                        <details
                          style={{
                            padding: '10px 14px',
                            borderRadius: '6px',
                            border: '1px dashed var(--card-border)',
                            background: 'var(--code-bg)',
                            fontSize: '0.8rem'
                          }}
                        >
                          <summary style={{ cursor: 'pointer', fontWeight: 700, color: 'var(--text-muted)' }}>
                            Passo Bônus (Opcional — Não cobrado na P3): Componentes do Circuito com 2 Amp-Ops
                          </summary>
                          <div style={{ marginTop: '8px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                            Este cálculo é apenas complementar para montagem física em bancada (traduzir <MathView math="T, \alpha, K" inline /> em capacitores/resistores reais e verificar o limite de saturação ±12 V do amp-op).
                          </div>
                          <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px', overflowX: 'auto' }}>
                            <MathView
                              math={`C_1 = \\dfrac{T}{R} = ${design.c1MicroF?.toFixed(2)}\\,\\mu\\text{F}, \\quad C_2 = \\dfrac{\\alpha\\,T}{R} = ${design.c2MicroF?.toFixed(2)}\\,\\mu\\text{F} \\quad (R = 100\\text{ k}\\Omega)`}
                              block
                            />
                            <MathView
                              math={`R_4 = K\\,R_3 = ${((design.r4Ohm ?? 0) / 1000).toFixed(1)}\\text{ k}\\Omega \\;(R_3 = 10\\text{ k}\\Omega), \\quad \\Delta e \\le \\dfrac{12}{${design.kOverAlpha.toFixed(1)}} = ${design.maxStepVolts12V?.toFixed(3)}\\text{ V}`}
                              block
                            />
                          </div>
                        </details>
                      )}
                    </div>
                  </section>
                );
              })()}

              {bodeKG && bodeComp && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '14px' }}>
                  <BodeChartSvg
                    title={
                      <span>
                        2º Bode — O Bode Compensado (Antes × Depois): <MathView math={`G(s) = ${plantLatex}`} inline />
                      </span>
                    }
                    series={[
                      { id: 'kg', label: `K·G(s) (só P, K = ${design.chosenK.toFixed(1)})`, color: '#94a3b8', dashed: true, strokeWidth: 1.6, points: bodeKG.points },
                      { id: 'comp', label: 'C(s)·G(s) (Avanço)', color: '#0d9488', points: bodeComp.points }
                    ]}
                    wMin={0.1}
                    wMax={100}
                    markers={[{ w: design.wcDes, label: `ωc = ${design.wcDes.toFixed(2)}`, color: '#d97706' }]}
                  />

                  {stepComparison && (
                    <InteractiveTimeChart
                      title={`Degrau em Malha Fechada (Avanço: Mp = ${stepComparison.mpC.toFixed(1)}%)`}
                      xValues={stepComparison.t}
                      inputType="step"
                      height={330}
                      series={[
                        { id: 'r', label: 'Referência', values: stepComparison.r, color: '#94a3b8', dashed: true, strokeWidth: 1.3 },
                        { id: 'p', label: `Só P (K = ${design.chosenK.toFixed(1)})`, values: stepComparison.yP, color: '#d97706', dashed: true, strokeWidth: 1.7 },
                        { id: 'c', label: 'Com Avanço C(s)', values: stepComparison.yC, color: '#0d9488', strokeWidth: 2.3 }
                      ]}
                    />
                  )}
                </div>
              )}

              {design.alpha !== null && (
                <section style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <strong style={{ fontSize: '0.88rem' }}>Script Scilab (avanco_bode.sce)</strong>
                    <button
                      type="button"
                      onClick={() => copyCode('scilab-a24', scilabCode)}
                      style={{ padding: '4px 10px', fontSize: '0.75rem', fontWeight: 600, borderRadius: '4px', cursor: 'pointer', background: 'var(--code-bg)', color: 'var(--primary)', border: '1px solid var(--card-border)' }}
                    >
                      {copiedId === 'scilab-a24' ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>
                  <pre style={{ margin: 0, padding: '10px 12px', borderRadius: '6px', background: '#0f172a', color: '#e2e8f0', fontSize: '0.76rem', overflowX: 'auto', lineHeight: 1.45 }}>
                    {scilabCode}
                  </pre>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* SUB-ABA 3: EXERCÍCIOS 1, 2 E 3 (SLIDES 25–29) */}
      {subTab === 'exercicios' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <section style={cardStyle}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div>
              <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase' }}>
                Slides 25 a 29 • Exercícios para Casa com Gabaritos
              </div>
              <h3 style={{ margin: '3px 0 0 0', fontSize: '1.05rem' }}>Projeto de Avanço pelo Método Direto e Triagem de Viabilidade</h3>
            </div>
            <button
              type="button"
              onClick={() => setShowExAnswers(prev => !prev)}
              style={{
                padding: '6px 12px',
                borderRadius: '5px',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                background: showExAnswers ? '#0d9488' : 'var(--code-bg)',
                color: showExAnswers ? '#fff' : 'var(--primary)',
                border: '1px solid var(--card-border)'
              }}
            >
              {showExAnswers ? 'Ocultar gabaritos' : 'Revelar gabaritos'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '14px' }}>
            <div style={{ padding: '12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', fontSize: '0.82rem', lineHeight: 1.55 }}>
              <strong>Exercício 1:</strong> <MathView math="G(s) = \dfrac{1}{s(s+2)(s+5)}" inline />, <MathView math="M_p \le 15\%,\; t_s \le 4\text{ s}" inline />
              <ul style={{ margin: '6px 0', paddingLeft: '18px' }}>
                <li>a) Calcule <MathView math="\varphi_{\text{def}}, K_{\max}, K_c" inline />.</li>
                <li>b) Para <MathView math="e_{\text{rampa}} \le 0{,}6" inline />, projete <MathView math="C(s)" inline /> e o circuito (<MathView math="R = 100\text{ k}\Omega, R_3 = 10\text{ k}\Omega" inline />).</li>
                <li>c) É possível <MathView math="e_{\text{rampa}} \le 0{,}5" inline /> com um avanço?</li>
              </ul>
              {showExAnswers && (
                <div style={{ marginTop: '8px', padding: '8px', background: 'var(--card-bg)', borderRadius: '5px', border: '1px solid var(--card-border)' }}>
                  <div><strong>a)</strong> <MathView math="\omega_{c,\text{des}} = 1{,}498,\; \varphi_{\text{def}} = 16{,}7^\circ,\; K_{\max} = 18{,}7,\; K_c = 14{,}5" inline />.</div>
                  <div style={{ marginTop: '4px' }}><strong>b)</strong> <MathView math="K = 16{,}67 \le 16{,}8,\; C(s) = 34{,}1\,\dfrac{s+2{,}01}{s+4{,}11}" inline />; <MathView math="MF = 53{,}2^\circ,\; MG = 14{,}8\text{ dB},\; M_p = 14{,}8\%,\; t_s = 3{,}70\text{ s}" inline />; <MathView math="C_1 = 4{,}98\,\mu\text{F},\; C_2 = 2{,}44\,\mu\text{F},\; R_4 = 167\text{ k}\Omega" inline />.</div>
                  <div style={{ marginTop: '4px' }}><strong>c)</strong> <MathView math="K_{\text{erro}} = 20 > K_{\max} = 18{,}7" inline />: <strong>inviável</strong> (avanço-atraso).</div>
                </div>
              )}
            </div>

            <div style={{ padding: '12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', fontSize: '0.82rem', lineHeight: 1.55 }}>
              <strong>Exercício 2:</strong> <MathView math="G(s) = \dfrac{1}{s(s+2)(s+8)}" inline />, <MathView math="M_p \le 10\%,\; t_s \le 3\text{ s}" inline />
              <ul style={{ margin: '6px 0', paddingLeft: '18px' }}>
                <li>a) Avanço centrado (sem requisito de erro).</li>
                <li>b–c–d) Compare <MathView math="e_{\text{rampa}} \le 0{,}6,\; 0{,}5" inline /> e <MathView math="0{,}4" inline />.</li>
              </ul>
              {showExAnswers && (
                <div style={{ marginTop: '8px', padding: '8px', background: 'var(--card-bg)', borderRadius: '5px', border: '1px solid var(--card-border)' }}>
                  <div><MathView math="\omega_{c,\text{des}} = 1{,}628,\; \varphi_{\text{def}} = 19{,}3^\circ,\; K_{\max} = 32{,}4,\; K_c = 24{,}3" inline />.</div>
                  <div style={{ marginTop: '4px' }}><strong>a) Centrado:</strong> <MathView math="C(s) = 48{,}3\,\dfrac{s+1{,}16}{s+2{,}29}" inline /> (<MathView math="t_s = 3{,}49\text{ s}" inline />, cauda lenta).</div>
                  <div style={{ marginTop: '4px' }}><strong>b) e ≤ 0,6:</strong> <MathView math="K = 26{,}7,\; C(s) = 54{,}8\,\dfrac{s+1{,}57}{s+3{,}23}" inline /> (<MathView math="M_p = 9{,}2\%,\; t_s = 2{,}27\text{ s}" inline />).</div>
                  <div style={{ marginTop: '4px' }}><strong>c) e ≤ 0,5:</strong> <MathView math="K = 32{,}0 = 0{,}99 K_{\max}" inline /> (<MathView math="K/\alpha" inline /> sobe para <strong>382</strong> → usar avanço-atraso). <strong>d) e ≤ 0,4:</strong> <MathView math="K = 40 > K_{\max}" inline /> (inviável).</div>
                </div>
              )}
            </div>

            <div style={{ padding: '12px', background: 'var(--code-bg)', borderRadius: '6px', border: '1px solid var(--card-border)', fontSize: '0.82rem', lineHeight: 1.55 }}>
              <strong>Exercício 3 (Tipo 0):</strong> <MathView math="G(s) = \dfrac{10}{(s+1)(s+4)(s+10)}" inline />, <MathView math="M_p \le 10\%,\; t_s \le 2\text{ s},\; e_P \le 2\%" inline />
              <ul style={{ margin: '6px 0', paddingLeft: '18px' }}>
                <li>a–b) Calcule <MathView math="K_{\text{erro}}" inline />, leia <MathView math="|G|, \angle G" inline /> em <MathView math="\omega_{c,\text{des}}" inline /> e calcule <MathView math="\varphi_{\text{def}}" inline />.</li>
                <li>c) Avanço resolve? Que compensador o método indica?</li>
              </ul>
              {showExAnswers && (
                <div style={{ marginTop: '8px', padding: '8px', background: 'var(--card-bg)', borderRadius: '5px', border: '1px solid var(--card-border)' }}>
                  <div><strong>a–b)</strong> <MathView math="K_{\text{pos}} = 49 \Rightarrow K = 196" inline />; em <MathView math="\omega_{c,\text{des}} = 2{,}44" inline />: <MathView math="|G| = -22{,}1\text{ dB},\; \angle G = -112{,}9^\circ \Rightarrow \varphi_{\text{def}} = -8{,}5^\circ" inline />.</div>
                  <div style={{ marginTop: '4px' }}><strong>c)</strong> <MathView math="\varphi_{\text{def}} < 0" inline /> (sobra fase, não é avanço). Com só P (<MathView math="K = 196" inline />), a malha fecha <strong>instável</strong> (<MathView math="MF = -23^\circ" inline />). Como <MathView math="\operatorname{Re} < 1" inline /> e <MathView math="\varphi < 0" inline /> (<MathView math="\alpha = 15{,}6 > 1" inline />), o método indica <strong>atraso de fase</strong>.</div>
                </div>
              )}
            </div>
          </div>
        </section>

        <AlgebraicStepsAccordion
          sectionTitle="Passo a Passo Algébrico Completo — Exercícios 1, 2 e 3 (Aula 24)"
          exercises={AULA24_ALGEBRAIC_EXERCISES}
          defaultOpenAll
        />
        </div>
      )}
    </div>
  );
};
