%% Aula 21 - Atividade (Slide 19) - Planta A
% G_A(s) = 20 / [(s+1)(s+10)], entrada r(t) = sen(5t)
clear; clc; close all;
s = tf('s');
G = 20 / ((s + 1) * (s + 10));

w = 5; % rad/s
Gw = evalfr(G, 1i*w);
mag = abs(Gw);
mag_dB = 20*log10(mag);
fase_deg = angle(Gw)*180/pi;

fprintf('Tipo 0 | Kp = %.4f (%.2f dB)\n', dcgain(G), 20*log10(dcgain(G)));
fprintf('Em w = %.1f rad/s: |G| = %.4f (%.2f dB) | fase = %.2f deg\n', w, mag, mag_dB, fase_deg);
fprintf('y_ss(t) = %.3f * sen(5t %+.1f deg)\n', mag, fase_deg);

figure('Name', 'Aula 21 - Planta A (Bode)');
bode(G, {0.1, 100}); grid on;
title('Aula 21 - Planta A: G_A(s) = 20 / [(s+1)(s+10)]');
