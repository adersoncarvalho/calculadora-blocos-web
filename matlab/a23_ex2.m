%% Aula 23 - Exercicio 2 (Slides 27 e 30) - Projeto P pelo Bode
% G(s) = 1 / [s(s+2)(s+8)], Mp <= 10%
clear; clc; close all;
s = tf('s');
G = 1 / (s * (s + 2) * (s + 8));
K = 16.44;
L = K * G;

[Gm, Pm, Wcg, Wcp] = margin(L);
T = feedback(L, 1);
info = stepinfo(T);
fprintf('K = %.2f (%.2f dB) | wc = %.3f rad/s | MF = %.2f deg | MG = %.2f dB\n', K, 20*log10(K), Wcp, Pm, 20*log10(Gm));
fprintf('Degrau: Mp = %.2f%% | ts(2%%) = %.2f s\n', info.Overshoot, info.SettlingTime);

figure('Name', 'Aula 23 - Exercicio 2 (Bode)');
margin(L); grid on;
figure('Name', 'Aula 23 - Exercicio 2 (Degrau)');
step(T); grid on; title('Resposta ao Degrau - Aula 23 Exercicio 2');
