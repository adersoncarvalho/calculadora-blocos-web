%% Aula 24 - Exemplo Resolvido (Slide 23) - Avanco de Fase Direto
% G(s) = 1 / [s(s+4)(s+10)], Mp <= 10%, ts <= 2 s, e_rampa <= 0.4
clear; clc; close all;
s = tf('s');
G = 1 / (s * (s + 4) * (s + 10));
K = 100;
T_lead = 0.3569;
alfa = 0.5935;
Gc = (T_lead * s + 1) / (alfa * T_lead * s + 1);

L_p = K * G;
L_comp = Gc * K * G;

[Gm, Pm, Wcg, Wcp] = margin(L_comp);
T_comp = feedback(L_comp, 1);
info = stepinfo(T_comp);
fprintf('Avanco: MF = %.2f deg (wc = %.3f) | MG = %.2f dB\n', Pm, Wcp, 20*log10(Gm));
fprintf('Degrau: Mp = %.2f%% | ts(2%%) = %.2f s\n', info.Overshoot, info.SettlingTime);

figure('Name', 'Aula 24 - Exemplo 1 (Bode)');
margin(L_comp); grid on;
figure('Name', 'Aula 24 - Exemplo 1 (Degrau)');
step(feedback(L_p, 1), 'r--', T_comp, 'b'); grid on;
legend('So P (K = 100)', 'Avanco Gc*K*G');
title('Aula 24 - Exemplo 1: Resposta ao Degrau');
