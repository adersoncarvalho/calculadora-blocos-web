%% Aula 22 - Tarefa (Slide 17) - Achar K exato para MF = 45 deg
% L(s) = K / [s(s+2)(s+10)]
clear; clc; close all;
s = tf('s');
G = 1 / (s * (s + 2) * (s + 10));

K_list = [12, 24, 37.33, 48, 120];
fprintf('   K    | MG (dB) | MF (deg) | wc (rad/s) | Mp (%%)\n');
fprintf('----------------------------------------------------\n');
for K = K_list
    L = K * G;
    [Gm, Pm, ~, Wcp] = margin(L);
    info = stepinfo(feedback(L, 1));
    fprintf('%7.2f | %7.2f | %8.2f | %10.3f | %6.2f\n', K, 20*log10(Gm), Pm, Wcp, info.Overshoot);
end

figure('Name', 'Aula 22 - Margens com K = 37.33 (MF = 45 deg)');
margin(37.33 * G); grid on;
