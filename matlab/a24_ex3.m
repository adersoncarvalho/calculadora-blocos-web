%% Aula 24 - Exercicio 3 (Slides 26 e 29) - Planta Tipo 0 (Triagem -> Atraso)
% G(s) = 10 / [(s+1)(s+4)(s+10)], Mp <= 10%, ts <= 2 s, eP <= 2%
clear; clc; close all;
s = tf('s');
G = 10 / ((s + 1) * (s + 4) * (s + 10));

w_des = 2.442;
Gw = evalfr(G, 1i*w_des);
phi_def = 58.6 - (180 + angle(Gw)*180/pi);
fprintf('Em wc,des = %.3f: |G| = %.4f (%.2f dB) | fase = %.2f deg | phi_def = %.2f deg\n', ...
    w_des, abs(Gw), 20*log10(abs(Gw)), angle(Gw)*180/pi, phi_def);

L_p = 196 * G; % K pelo erro (eP <= 2%)
[Gm, Pm] = margin(L_p);
fprintf('So P com K = 196: MF = %.2f deg (INSTAVEL!) -> usar Atraso de Fase\n', Pm);

figure('Name', 'Aula 24 - Exercicio 3 (Bode K = 196)');
margin(L_p); grid on;
