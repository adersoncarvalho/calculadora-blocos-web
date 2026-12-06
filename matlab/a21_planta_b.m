%% Aula 21 - Atividade (Slide 19) - Planta B (Instavel em MF)
% G_B(s) = 100 / [s(s^2 + s + 25)], entrada r(t) = sen(5t)
clear; clc; close all;
s = tf('s');
G = 100 / (s * (s^2 + s + 25));

w = 5; % rad/s
Gw = evalfr(G, 1i*w);
fprintf('Em w = 5 rad/s: |G_B| = %.4f (%.2f dB) | fase = %.2f deg\n', abs(Gw), 20*log10(abs(Gw)), angle(Gw)*180/pi);

T = feedback(G, 1);
p = pole(T);
disp('Polos de malha fechada (observe parte real positiva -> instavel):');
disp(p);

figure('Name', 'Aula 21 - Planta B (Bode)');
margin(G); grid on;
title('Aula 21 - Planta B: G_B(s) = 100 / [s(s^2 + s + 25)]');
