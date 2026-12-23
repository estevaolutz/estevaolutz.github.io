# Ajusta o projeto gerado pelo Capacitor: nome em português, ícones, ID do AdMob, categoria de jogo e versão.
import re,os,subprocess,json
A='android/app/src/main/'; VC,VN=1,'1.0.0'; ADMOB='ca-app-pub-3940256099942544~3347511713'   # ID de TESTE do Google; trocar pelo real antes da loja
assert ADMOB in open('www/anuncios.config.js').read(),'ID do app diferente em www/anuncios.config.js'
def im(*a): subprocess.run(['convert',*a],check=True)
for d,s,f in [('mdpi',48,108),('hdpi',72,162),('xhdpi',96,216),('xxhdpi',144,324),('xxxhdpi',192,432)]:
    m=f'{A}res/mipmap-{d}/'; im('loja/icone-512.png','-resize',f'{s}x{s}',m+'ic_launcher.png'); im('loja/icone-512.png','-resize',f'{s}x{s}','(','-size',f'{s}x{s}','xc:black','-fill','white','-draw',f'circle {s/2},{s/2} {s/2},0',')','-alpha','off','-compose','CopyOpacity','-composite',m+'ic_launcher_round.png')
    im('loja/icone-frente.png','-resize',f'{f}x{f}',m+'ic_launcher_foreground.png'); im('loja/icone-fundo.png','-resize',f'{f}x{f}',m+'ic_launcher_background.png')
for x in ('ic_launcher','ic_launcher_round'): open(f'{A}res/mipmap-anydpi-v26/{x}.xml','w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@mipmap/ic_launcher_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\n')
os.makedirs(A+'res/values-pt',exist_ok=True); open(A+'res/values-pt/strings.xml','w').write('<?xml version="1.0" encoding="utf-8"?>\n<resources><string name="app_name">Batalha Naval</string><string name="title_activity_main">Batalha Naval</string></resources>\n')
# tela de abertura: papel da carta com o ícone, no lugar do logotipo do Capacitor
for r,_,fs in os.walk(A+'res'):
    for f in fs:
        if f=='splash.png':
            w,h=subprocess.check_output(['identify','-format','%w %h',r+'/'+f]).split(); w,h=int(w),int(h); k=min(w,h)//2; im('-size',f'{w}x{h}','xc:#0f4c60','(','loja/icone-frente.png','-resize',f'{k}x{k}',')','-gravity','center','-composite',r+'/'+f)
M=A+'AndroidManifest.xml'; t=open(M).read()
if 'gms.ads.APPLICATION_ID' not in t: t=re.sub(r'(<application\b[^>]*?)>',r'\1\n        android:appCategory="game">\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="%s"/>'%ADMOB,t,count=1,flags=re.S)
t=t.replace('android:allowBackup="true"','android:allowBackup="true"'); open(M,'w').write(t)
g='android/app/build.gradle'; t=open(g).read(); t=re.sub(r'versionCode \d+',f'versionCode {VC}',t); t=re.sub(r'versionName "[^"]*"',f'versionName "{VN}"',t); open(g,'w').write(t)
