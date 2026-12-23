extends RefCounted
## Tabela português → inglês (ver core/tx.gd). Mudou uma frase em português no código? Mude a chave aqui também.
const EN := {
	# menu e ajustes
	"Defenda o setor. Destrua as naves inimigas.": "Defend the sector. Destroy the enemy ships.",
	"1P": "1P", "2P": "2P", "Ajustes": "Settings", "Controle": "Controls", "Recordes": "High scores", "Recorde: %s": "Best: %s",
	"Música: ligada": "Music: on", "Música: desligada": "Music: off", "Efeitos: ligados": "Effects: on", "Efeitos: desligados": "Effects: off",
	"Vibração: ligada": "Vibration: on", "Vibração: desligada": "Vibration: off", "Dificuldade: normal": "Difficulty: normal", "Dificuldade: fácil": "Difficulty: easy",
	"Fácil: 5 vidas cada · 2 jogadores dividem os poderes · 3 continues": "Easy: 5 lives each · 2 players share power-ups · 3 continues",
	"Qualidade gráfica: leve": "Graphics quality: low", "Qualidade gráfica: média": "Graphics quality: medium", "Qualidade gráfica: alta": "Graphics quality: high", "Qualidade gráfica: automática": "Graphics quality: auto",
	"Qualidade gráfica: automática (%s)": "Graphics quality: auto (%s)", "leve": "low", "média": "medium", "alta": "high",
	"Para aparelhos simples: sem brilho extra nem efeitos caros": "For basic devices: no extra glow or heavy effects", "Equilíbrio entre beleza e desempenho": "A balance of looks and performance",
	"Todos os efeitos (aparelhos mais rápidos)": "All effects (faster devices)", "Ajusta sozinha conforme o desempenho do aparelho": "Adjusts itself to how fast your device is",
	"Gráfico: automático": "Graphics: auto", "Gráfico: leve": "Graphics: low", "Gráfico: médio": "Graphics: medium", "Gráfico: pesado": "Graphics: high",
	"Tela cheia": "Full screen", "Sair da tela cheia": "Exit full screen", "Volume da música": "Music volume", "Volume dos efeitos": "Effects volume", "Brilho": "Glow", "Espessura do traço": "Line thickness", "Voltar": "Back",
	# como jogar
	"Como jogar": "How to play", "Toque e arraste para mover a nave — enquanto o dedo está na tela, ela atira · dois toques rápidos = bomba": "Touch and drag to move your ship. It fires while your finger is on the screen · double tap = bomb",
	"Setas ou WASD movem · Espaço atira · B bomba · P pausa · F tela cheia · N música · M efeitos\n2 jogadores: J1 WASD · Espaço · Q (bomba) — J2 setas · Enter · ponto (bomba) — cada joystick é um jogador\nJoystick: esquiva para a esquerda (LB) e para a direita (RB), sem limite · as armas só gastam quando você atira · configure os botões em \"Controle\" — ou arraste o dedo/mouse": "Arrows or WASD to move · Space to fire · B bomb · P pause · F full screen · N music · M effects\n2 players: P1 WASD · Space · Q (bomb) | P2 arrows · Enter · period (bomb) | one controller per player\nController: dodge left (LB) and right (RB) as often as you like · weapons only use ammo when you fire · set up buttons in \"Controls\", or just drag with a finger or the mouse",
	"Bônus": "Power-ups", "Tiro triplo": "Triple shot", "Tiro rápido": "Rapid fire", "Laser": "Laser", "Mísseis": "Missiles", "Onda": "Wave", "Escudo": "Shield", "Drones": "Drones", "Refletor": "Reflector", "Bomba": "Bomb", "Vida": "Life", "Vida extra": "Extra life", "Canhão": "Cannon",
	# controles
	"Trocar botões do joystick": "Change controller buttons", "Esconder botões": "Hide buttons", "Nenhum controle encontrado — ligue o joystick e aperte qualquer botão": "No controller found. Turn it on and press any button",
	"Alavanca analógica": "Analog stick", "Eixo horizontal": "Horizontal axis", "Eixo vertical": "Vertical axis", "Inverter ↔": "Invert ↔", "Inverter ↕": "Invert ↕", "Zona morta": "Dead zone", "Voltar ao padrão": "Restore defaults", "Pronto": "Done",
	"Toque: arraste o dedo para andar e atirar · dois toques rápidos soltam a bomba\n\n": "Touch: drag your finger to move and fire · double tap to drop a bomb\n\n",
	"Teclado: setas ou WASD movem · Espaço atira · B bomba · P pausa · F tela cheia\n\n": "Keyboard: arrows or WASD to move · Space to fire · B bomb · P pause · F full screen\n\n",
	"Joystick: direcional ou alavanca movem · X atira · Quadrado bomba\nLB e RB esquivam · Start pausa": "Controller: D-pad or stick to move · Cross to fire · Square for bomb\nLB and RB to dodge · Start to pause",
	"Trocar": "Change", "nenhum": "none", "Atirar": "Fire", "Esquiva ◀ esquerda": "Dodge ◀ left", "Esquiva ▶ direita": "Dodge ▶ right", "Pausa / Start": "Pause / Start", "Cima": "Up", "Baixo": "Down", "Esquerda": "Left", "Direita": "Right",
	"X": "Cross", "Círculo": "Circle", "Quadrado": "Square", "Triângulo": "Triangle", "LB": "LB", "RB": "RB", "LT": "LT", "RT": "RT", "Select": "Select", "Start": "Start", "L3": "L3", "R3": "R3", "Home": "Home",
	"Direcional ↑": "D-pad ↑", "Direcional ↓": "D-pad ↓", "Direcional ←": "D-pad ←", "Direcional →": "D-pad →", "Botão %s": "Button %s", "Eixo %s": "Axis %s",
	"Ligue o joystick e aperte um botão dele primeiro.": "Turn on the controller and press one of its buttons first.",
	"Aperte no joystick o botão (ou direção) para %s…  (Esc cancela)": "Press the button (or direction) for %s…  (Esc cancels)", "Configuração padrão restaurada.": "Default settings restored.",
	"%s — %s botões, %s eixos": "%s | %s buttons, %s axes", " (saiu de %s)": " (removed from %s)", "Nada apertado — tente de novo.": "Nothing pressed. Try again.",
	# pausa, fim e continuar
	"Pausa": "Paused", "Continuar": "Continue", "Voltar ao menu": "Back to menu", "Pausar (P)": "Pause (P)",
	"Fim de jogo": "Game over", "Novo recorde no placar! Escreva o nome de quem fez:": "New high score! Enter your name:", "Nome": "Name", "J1": "P1", "J2": "P2", "Jogar de novo": "Play again", "Novo recorde!": "New record!",
	"Continuar?": "Continue?", "Encerrar o jogo": "End game",
	"Volte na onda %s com %s vidas — resta 1 continue": "Return on wave %s with %s lives. 1 continue left", "Volte na onda %s com %s vidas — restam %s continues": "Return on wave %s with %s lives. %s continues left",
	"Volte na onda %s com %s vidas cada — resta 1 continue": "Return on wave %s with %s lives each. 1 continue left", "Volte na onda %s com %s vidas cada — restam %s continues": "Return on wave %s with %s lives each. %s continues left",
	# recordes
	"Melhor de cada um": "Best by player", "Pontos": "Score", "Modo": "Mode", "Data": "Date", "Melhor": "Best", "1 jog.": "1 player", "2 jog.": "2 players", " · fácil": " · easy", " · %s cont.": " · %s cont.", "Nenhum recorde ainda": "No scores yet",
	# partida
	"%s acabou": "%s empty", "J%s pegou uma vida da J%s": "P%s took a life from P%s", "ONDA %s": "WAVE %s", "ZONA %s": "ZONE %s", "ZONA": "ZONE", "ESQUADRILHA!": "SQUADRON!", " (as duas)": " (both)", " (J%s)": " (P%s)",
	"Rápido %s": "Rapid %s", "Triplo %s": "Triple %s", "RECORDE %s": "BEST %s", "FÚRIA!": "RAGE!", " — FÚRIA": " · RAGE", "MODO LEVE": "LOW GRAPHICS", "CONTINUE": "CONTINUE", "%s qps": "%s fps", " · leve": " · low", "erro: %s": "error: %s",
	"ALERTA  ·  NAVE-MÃE": "WARNING  ·  MOTHERSHIP",
	"Órbita": "Orbit", "Cinturão de Asteroides": "Asteroid Belt", "Nebulosa": "Nebula", "Cânion": "Canyon",
	# setor 3D
	"SETOR 3D": "3D SECTOR", "SETOR 3D · %s": "3D SECTOR · %s", "Chefe do setor": "Sector boss", "ESCUDO DESTRUÍDO!": "SHIELD DESTROYED!", "PORTAL": "PORTAL", "PORTAL DE VOLTA": "RETURN PORTAL",
	"ARMAS": "WEAPONS", "VOO": "FLIGHT", "ALERTA": "WARNING", "VEL %s": "SPD %s", "ALT %s": "ALT %s", "J1 PILOTA · J2 ARTILHEIRO": "P1 PILOT · P2 GUNNER",
	"Hiperespaço": "Hyperspace", "Túnel de Luz": "Tunnel of Light", "Campo de Destroços": "Debris Field",
	# travessia lateral (fora do fluxo normal)
	"TRAVESSIA": "CROSSING", "TRAVESSIA COMPLETA": "CROSSING COMPLETE", "TRAVESSIA LATERAL": "SIDE CROSSING", "Estação Orbital": "Orbital Station", "Caverna do Asteroide": "Asteroid Cave", "Mar de Plasma": "Sea of Plasma", "Rio do Cânion": "Canyon River",
	# naves-mãe
	"Cruzador": "Cruiser", "Colmeia": "Hive", "Fortaleza": "Fortress", "Arraia": "Stingray", "Mineradora": "Excavator", "Hidra": "Hydra", "Guardião": "Guardian", "Leviatã": "Leviathan", "Olho": "Eye",
	"Carcará": "Caracara", "Basilisco": "Basilisk", "Quimera": "Chimera", "Mantícora": "Manticore", "Kraken": "Kraken", "Grifo": "Griffin", "Golias": "Goliath", "Ciclope": "Cyclops", "Fênix": "Phoenix", "Escaravelho": "Scarab", "Sentinela": "Sentinel", "Tritão": "Triton", "Ouroboros": "Ouroboros", "Gárgula": "Gargoyle", "Nautilus": "Nautilus", "Ceifador": "Reaper",
	"do Vazio": "of the Void", "da Aurora": "of the Aurora", "de Cobalto": "of Cobalt", "das Cinzas": "of Ashes", "do Eclipse": "of the Eclipse", "da Tempestade": "of the Storm", "de Obsidiana": "of Obsidian", "do Abismo": "of the Abyss", "de Plasma": "of Plasma", "das Marés": "of the Tides", "do Zênite": "of the Zenith", "de Quartzo": "of Quartz", "da Nebulosa": "of the Nebula", "do Inverno": "of Winter", "de Ferro-Rubro": "of Red Iron", "do Último Sol": "of the Last Sun",
}
