%% Aula 23 - Exercicio 3 (Slides 28 e 31) - Planta Tipo 0: P vs PI
% G(s) = 10 / [(s+1)(s+4)(s+10)], Mp <= 10%, eP <= 2%
clear; clc; close all;
s = tf('s');
G = 10 / ((s + 1) * (s + 4) * (s + 10));

% Item (a): P puro pela MF
Lp = 15.2 * G;
Tp = feedback(Lp, 1);

% Itens (b-c): PI com zi = 1/1.1 = 0.909 e Kc = 7.97
Cpi = 7.97 * (s + 0.909) / s;
Lpi = Cpi * G;
Tpi = feedback(Lpi, 1);

infoP = stepinfo(Tp);
infoPI = stepinfo(Tpi);
fprintf('P puro (K=15.2): Mp = %.2f%% | y_final = %.3f (eP = %.1f%%)\n', infoP.Overshoot, dcgain(Tp), (1-dcgain(Tp))*100);
fprintf('PI (Kc=7.97):    Mp = %.2f%% | ts = %.2f s | y_final = %.3f\n', infoPI.Overshoot, infoPI.SettlingTime, dcgain(Tpi));

figure('Name', 'Aula 23 - Exercicio 3 (Bode PI)');
margin(Lpi); grid on;
figure('Name', 'Aula 23 - Exercicio 3 (Degrau P vs PI)');
step(Tp, 'r--', Tpi, 'b'); grid on;
legend('So P (K = 15.2)', 'PI (Kc = 7.97, zi = 0.909)');
title('Aula 23 - Exercicio 3: Planta Tipo 0 (P vs PI)');
