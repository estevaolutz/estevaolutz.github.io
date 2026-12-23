import asyncio,os
from playwright.async_api import async_playwright
D=os.path.dirname(os.path.abspath(__file__))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--allow-file-access-from-files'])
    for q,n,w,h in [('t=icone','icone-512',512,512),('t=fundo','icone-fundo',512,512),('t=frente','icone-frente',512,512),('t=capa&l=pt','destaque-pt',1024,500),('t=capa&l=en','destaque-en',1024,500)]:
        g=await b.new_page(viewport={'width':w,'height':h}); await g.goto('file://'+D+'/arte.html?'+q); await g.wait_for_timeout(900); await g.screenshot(path=f'{D}/{n}.png',omit_background='frente' in q); await g.close()
    await b.close()
asyncio.run(main())
