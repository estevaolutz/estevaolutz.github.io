#!/bin/bash
# Captura rápida de uma cena: bash tools/shot.sh CENA QUADROS saida.png [--q=0|1|2] [--tema=N] [--touch]
# RES=1600x900 por padrão. --rapido só desenha os últimos quadros (a simulação roda inteira).
cd "$(dirname "$0")/.."
xvfb-run -a -s "-screen 0 1920x1080x24" godot --audio-driver Dummy --rendering-method gl_compatibility --path . --resolution ${RES:-1600x900} -- --test=$1 --frames=$2 --shot=$3 --rapido "${@:4}" 2>&1 | grep -E "SCRIPT ERROR|SHADER ERROR|res://"
