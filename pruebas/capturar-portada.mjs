// Regenera public/img/portada-{v,h}.webp (primer cuadro del 3D). Con 'npm run dev' abierto:
// npm i --no-save puppeteer-core sharp && node pruebas/capturar-portada.mjs
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
const out='public/img/';
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:'new',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--hide-scrollbars']});
for(const [n,w,h,dpr] of [['v',620,1000,1.4],['h',1320,600,1.5]]){
  const p=await b.newPage(); await p.setViewport({width:w,height:h,deviceScaleFactor:dpr});
  await p.goto('http://localhost:5273/',{waitUntil:'networkidle0'});
  await p.keyboard.press('Shift');
  await p.waitForFunction(()=>window.__peli,{timeout:120000});
  await p.addStyleTag({content:'header.menu,#rotulos,#puntos,#portada-logo,#velo,#portada-img{visibility:hidden!important}.rotulo{display:none!important}'});
  await new Promise(r=>setTimeout(r,6000));
  const png=await p.screenshot();
  const i=await sharp(png).webp({quality:72}).toFile(out+`portada-${n}.webp`);
  console.log(n,i.width,i.height,i.size);
  await p.close();
}
await b.close();
