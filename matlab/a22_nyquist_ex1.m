%% Aula 22 - Exemplo 1 (Slide 11) - K critico por Nyquist
% L(s) = K / [(s+1)(s+2)(s+5)], P = 0
clear; clc; close all;
s = tf('s');
G = 1 / ((s + 1) * (s + 2) * (s + 5));

[Gm, Pm, Wcg, Wcp] = margin(G);
fprintf('w_180 = %.3f rad/s | K_crit = %.2f\n', Wcg, Gm);

K_teste = 200; % > 126 -> envolve -1 (instavel)
figure('Name', 'Aula 22 - Nyquist Ex 1');
nyquist(K_teste * G); grid on;
title(sprintf('Nyquist de L(s) com K = %d (K_crit = %.0f)', K_teste, Gm));
