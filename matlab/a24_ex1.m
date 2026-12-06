%% Aula 24 - Exercicio 1 (Slides 25 e 27) - Avanco de Fase Direto
% G(s) = 1 / [s(s+2)(s+5)], Mp <= 15%, ts <= 4 s, e_rampa <= 0.6
clear; clc; close all;
s = tf('s');
G = 1 / (s * (s + 2) * (s + 5));
C = 34.1 * (s + 2.01) / (s + 4.11);

L_p = 16.67 * G;
L_comp = C * G;

[Gm, Pm, Wcg, Wcp] = margin(L_comp);
T_comp = feedback(L_comp, 1);
info = stepinfo(T_comp);
fprintf('Avanco: MF = %.2f deg (wc = %.3f) | MG = %.2f dB\n', Pm, Wcp, 20*log10(Gm));
fprintf('Degrau: Mp = %.2f%% | ts(2%%) = %.2f s\n', info.Overshoot, info.SettlingTime);

figure('Name', 'Aula 24 - Exercicio 1 (Bode)');
margin(L_comp); grid on;
figure('Name', 'Aula 24 - Exercicio 1 (Degrau)');
step(feedback(L_p, 1), 'r--', T_comp, 'b'); grid on;
legend('So P (K = 16.67)', 'Avanco C(s)G(s)');
title('Aula 24 - Exercicio 1: Resposta ao Degrau');
