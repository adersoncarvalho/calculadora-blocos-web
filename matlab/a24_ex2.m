%% Aula 24 - Exercicio 2 (Slides 25 e 28) - Avanco de Fase (Centrado vs e <= 0.6)
% G(s) = 1 / [s(s+2)(s+8)], Mp <= 10%, ts <= 3 s
clear; clc; close all;
s = tf('s');
G = 1 / (s * (s + 2) * (s + 8));

Ca = 48.3 * (s + 1.16) / (s + 2.29); % (a) Centrado (K = 24.3)
Cb = 54.8 * (s + 1.57) / (s + 3.23); % (b) e_rampa <= 0.6 (K = 26.7)

Ta = feedback(Ca * G, 1);
Tb = feedback(Cb * G, 1);

ia = stepinfo(Ta); ib = stepinfo(Tb);
fprintf('(a) Centrado: Mp = %.2f%% | ts = %.2f s\n', ia.Overshoot, ia.SettlingTime);
fprintf('(b) e <= 0.6: Mp = %.2f%% | ts = %.2f s\n', ib.Overshoot, ib.SettlingTime);

figure('Name', 'Aula 24 - Exercicio 2 (Bode Item b)');
margin(Cb * G); grid on;
figure('Name', 'Aula 24 - Exercicio 2 (Degrau a vs b)');
step(Ta, 'r--', Tb, 'b'); grid on;
legend('(a) Centrado (ts = 3.49 s)', '(b) e <= 0.6 (ts = 2.27 s)');
title('Aula 24 - Exercicio 2: Centrado vs e <= 0.6');
