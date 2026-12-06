%% Aula 23 - Exemplo 1 (Slides 18 a 25) - Projeto P pelo Bode
% G(s) = 1 / [s(s+4)(s+10)], Mp <= 10%
clear; clc; close all;
s = tf('s');
G = 1 / (s * (s + 4) * (s + 10));
K = 71.27;
L = K * G;

[Gm, Pm, Wcg, Wcp] = margin(L);
T = feedback(L, 1);
info = stepinfo(T);
fprintf('K = %.2f (%.2f dB) | wc = %.3f rad/s | MF = %.2f deg | MG = %.2f dB (w180 = %.2f)\n', K, 20*log10(K), Wcp, Pm, 20*log10(Gm), Wcg);
fprintf('Degrau: Mp = %.2f%% | ts(2%%) = %.2f s\n', info.Overshoot, info.SettlingTime);

figure('Name', 'Aula 23 - Exemplo 1 (Bode)');
margin(L); grid on;
figure('Name', 'Aula 23 - Exemplo 1 (Degrau)');
step(T); grid on; title('Resposta ao Degrau - Aula 23 Exemplo 1');
