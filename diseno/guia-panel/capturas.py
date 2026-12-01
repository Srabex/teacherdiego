import re, json, urllib.request
from playwright.sync_api import sync_playwright
B="http://localhost:8787"; S="/home/claude/guia/img/"
def post(path, data):
    req=urllib.request.Request(B+path, data=json.dumps(data).encode(), headers={"Content-Type":"application/json"}); urllib.request.urlopen(req).read()
# prospectos de ejemplo
import subprocess
ok=json.loads(subprocess.check_output(["node","-e","import('/home/claude/teacherdiego/worker/ubicacion.js').then(m=>console.log(JSON.stringify(m.PREGUNTAS.map(p=>[p.id,p.ok,p.ops.length]))))"]))
def resp(frac): return {i:(o if (k%100)<frac*100 else (o+1)%n) for k,(i,o,n) in enumerate(ok) for _ in [0]} 
def resp2(m): return {i:(o if k%m else (o+1)%n) for k,(i,o,n) in enumerate(ok)}
MARCA="""(([sel, n, lado]) => { const el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el) return false;
  const r = el.getBoundingClientRect(); const b = document.createElement('div');
  b.textContent = n; b.className='marca-guia';
  Object.assign(b.style,{position:'fixed',zIndex:99999,width:'34px',height:'34px',borderRadius:'50%',background:'#C8102E',color:'#fff',font:'700 18px Poppins,sans-serif',display:'grid',placeItems:'center',boxShadow:'0 0 0 4px #fff, 0 4px 12px rgba(0,0,0,.3)'});
  const x = lado==='izq' ? r.left-44 : lado==='arriba' ? r.left + r.width/2 - 17 : r.right+10; const y = lado==='arriba' ? r.top-44 : r.top + r.height/2 - 17;
  b.style.left = Math.max(4,x)+'px'; b.style.top = Math.max(4,y)+'px';
  const c = document.createElement('div'); Object.assign(c.style,{position:'fixed',zIndex:99998,left:(r.left-5)+'px',top:(r.top-5)+'px',width:(r.width+10)+'px',height:(r.height+10)+'px',border:'3px solid #C8102E',borderRadius:'12px'}); c.className='marca-guia';
  (el.closest('dialog[open]') || document.body).append(c, b); return true; })"""
with sync_playwright() as p:
    br=p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg=br.new_context(viewport={"width":1280,"height":800}, device_scale_factor=2, locale="es-MX").new_page()
    def marcar(sel,n,lado="der"): assert pg.evaluate(MARCA,[sel,n,lado]), sel
    def limpiar(): pg.evaluate("document.querySelectorAll('.marca-guia').forEach(x=>x.remove())")
    def foto(nombre, **kw): pg.wait_for_timeout(250); pg.screenshot(path=S+nombre+".png", **kw); limpiar()
    # 1 entrar
    pg.goto(B+"/entrar"); pg.fill("#correo","teacherdiegoramirez@gmail.com")
    marcar("#correo",1,"der"); marcar("#paso-correo button[type=submit]",2,"der"); foto("01-entrar")
    pg.fill("#correo","diego@demo.mx"); pg.click("#paso-correo button[type=submit]"); pg.wait_for_selector("#dev:not([hidden])")
    code=re.search(r"\d{6}", pg.inner_text("#dev")).group(0)
    pg.evaluate("document.querySelector('#dev').hidden=true; document.querySelector('#a-correo').textContent='teacherdiegoramirez@gmail.com'")
    pg.fill("#codigo","482915"); marcar("#codigo",3,"der"); foto("02-codigo")
    pg.fill("#codigo",code); pg.click("#paso-codigo button[type=submit]"); pg.wait_for_selector("#lista-alumnos .fila")
    # 3 panel alumnos
    marcar('[data-tab=alumnos]',1,"arriba"); marcar('[data-tab=contenido]',2,"arriba"); marcar('[data-tab=asesorias]',3,"arriba"); marcar('[data-tab=prospectos]',4,"arriba"); marcar('[data-tab=pagos]',5,"arriba")
    marcar(pg.locator("text=Ver como alumno").element_handle(),6,"izq"); foto("03-panel")
    # 4 ficha
    marcar("#buscar",1,"izq"); marcar("#nuevo-alumno",2,"izq"); foto("04-alumnos")
    pg.click("[data-alumno='1']"); pg.wait_for_selector("#f-alumno")
    marcar("[data-acc=pago]",1,"arriba"); foto("05-ficha")
    pg.click("[data-acc=pago]"); pg.wait_for_selector("#f-pago")
    marcar("#f-pago [name=concepto]",1,"izq"); marcar("#f-pago [name=nivel]",2,"der"); marcar("#f-pago [name=monto]",3,"izq"); marcar("#f-pago [name=metodo]",4,"der"); marcar("#f-pago button",5,"der"); foto("06-pago")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    # contenido
    pg.click("[data-tab=contenido]"); pg.wait_for_selector(".mod-admin")
    marcar("#nivel-admin a",1,"izq"); marcar(".mod-admin:nth-of-type(2) [data-nuevo-video]",2,"arriba"); foto("07-contenido")
    pg.locator(".mod-admin").nth(1).locator("[data-nuevo-video]").click(); pg.wait_for_selector("#f-video")
    pg.evaluate("""() => { const i = document.querySelector('#f-video [name=archivo]'); const f = document.createElement('div'); f.id='falso-archivo';
      f.innerHTML = '<span style="border:1px solid #bbb;border-radius:6px;padding:4px 10px;background:#f3f3f3;margin-right:8px">Elegir archivo</span>Ningún archivo seleccionado';
      f.style.cssText = 'font:14px Poppins,sans-serif;padding:8px 10px;border:1px solid var(--linea);border-radius:10px;background:#fff'; i.style.display='none'; i.after(f); }""")
    pg.fill("#f-video [name=titulo]", "Clase · Estructura del inglés")
    marcar("#f-video [name=titulo]",1,"izq"); marcar("#falso-archivo",2,"izq"); foto("08-subir-clase")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    pg.locator(".mod-admin").nth(2).locator("[data-leccion]").first.click(); pg.wait_for_selector("#texto")
    marcar("#texto",1,"izq"); marcar("#previa",2,"arriba"); foto("09-editar-actividad")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200)
    # asesorias
    pg.click("[data-tab=asesorias]"); pg.wait_for_selector("[data-asesoria]")
    f="[data-asesoria='basico']"
    marcar(f+" [name=dia]",1,"izq"); marcar(f+" [name=liga]",2,"izq"); marcar(f+" button",3,"der"); foto("10-asesorias")
    # prospectos
    pg.click("[data-tab=prospectos]"); pg.wait_for_selector("#prospectos .fila")
    marcar("#bajar-csv",1,"izq"); marcar("#prospectos .btn-wa",2,"izq"); foto("11-prospectos")
    # pagos
    pg.click("[data-tab=pagos]"); pg.wait_for_timeout(500); foto("12-pagos")
    # ver como alumno
    pg.goto(B+"/clases#/n/basico/clase"); pg.wait_for_selector(".asesoria")
    pg.evaluate("document.querySelector('#hola').textContent='Hi, Diego!'")
    marcar(".niveles-tabs a",1,"izq"); marcar(".pestanas.alumno",2,"izq"); foto("13-alumno")
    br.close()
print("ok")
