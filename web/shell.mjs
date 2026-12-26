import {mount} from './tool.mjs'
import {app} from './meta.mjs'
const [id,name,es,en,detail,info,path]=app
const params=new URLSearchParams(location.search)
const lang=/^(es|en)$/.test(params.get('lang')) ? params.get('lang') : navigator.language.startsWith('en')?'en':'es'
const t=(a,b)=>lang==='es'?a:b
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const integrated=location.pathname.startsWith('/tools/')
const home=integrated?'/tools/':'https://orbi-suite-dc.vercel.app/tools/'
const caseURL=home+'?lang='+lang
document.documentElement.lang=lang
document.title=name+' · '+t('Piloto web','Web pilot')
const key='orbi-case-v1:'+id
document.querySelector('#layout').innerHTML=`
  <header><nav class="frame"><a class="brand" href="${caseURL}"><img src="./mark.svg" alt="" width="35" height="35">Orbi Suite</a>
  <span class="nav-split"></span><span class="nav-product">${name}</span>
  <div class="langs">${['es','en'].map(l=>`<a lang="${l}" aria-current="${lang===l}" href="?lang=${l}">${l.toUpperCase()}</a>`).join('')}</div></nav></header>
  <main class="frame"><div class="hero">
  <div><div class="kicker"><i></i>${name} <span>/</span> ${t('Piloto web','Web pilot')} 1.0</div>
    <h1>${t(es,en)}</h1><p>${t(detail,info)}</p></div>
  <svg class="art" viewBox="0 0 212 152" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1" opacity=".26" transform="rotate(-29 106 76)">
  <ellipse cx="106" cy="76" rx="104" ry="35"/><ellipse cx="106" cy="76" rx="91" ry="55"/><circle cx="106" cy="76" r="73" stroke-dasharray="3 5"/></g>
  <circle cx="106" cy="76" r="48" fill="white"/><circle cx="106" cy="76" r="40" fill="currentColor"/>
  <path d="${path}" transform="translate(82 52) scale(2)" fill="none" stroke="white" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="27" cy="92" r="5" fill="#0caf92"/><circle cx="179" cy="64" r="7" fill="currentColor"/></svg>
  </div>
  <div id="tool"></div>
  <aside class="case" hidden></aside>
  <footer><span>${t('Usa datos ficticios. Los resultados guardados se quedan en este navegador.', 'Use fictional data. Saved results stay in this browser.')}</span>
    <a href="${caseURL}">${t('Herramientas de Orbi','Orbi tools')} ↗</a></footer></main>
  <div id="notice" role="status"></div>`
let timer
function notify(text){
  const node=document.querySelector('#notice')
  clearTimeout(timer)
  node.textContent=text
  timer=setTimeout(()=>node.textContent='',4000)
}
const area=document.querySelector('.case')
function show(){
  let item
  try {item=JSON.parse(localStorage.getItem(key))}catch{}
  area.hidden=!item?.summary
  if(!area.hidden)area.innerHTML=`<div class="row"><strong>${t('Guardado en este caso','Saved in this case')}</strong>
    <button class="secondary" id="forget">${t('Quitar','Remove')}</button></div><p>${esc(item.summary)}</p>
    <div class="actions"><button class="secondary" id="copy">${t('Copiar resumen','Copy summary')}</button>
    ${integrated?`<a href="${caseURL}">${t('Ver expediente','View case')} →</a>`:`<small>${t('Para combinar herramientas, abre el caso dentro de Orbi Suite.', 'To combine tools, open the case in Orbi Suite.')}</small>`}</div>`
}
function save(summary,details={}){
  if(typeof summary!=='string'||!summary.trim())return
  try {
    localStorage.setItem(key,JSON.stringify({name,summary:summary.slice(0,2400),details,at:new Date().toISOString()}))
    show()
    notify(t('Resumen guardado en este navegador.','Summary saved in this browser.'))
    return true
  } catch {notify(t('No se pudo guardar. Revisa los permisos del navegador.','Unable to save. Check browser permissions.'));return false}
}
area.onclick=async event=>{
  if(event.target.id==='forget'){localStorage.removeItem(key);show()}
  if(event.target.id==='copy'){
    try{await navigator.clipboard.writeText(area.querySelector('p').textContent);notify(t('Copiado','Copied'))}
    catch{notify(t('Selecciona el texto para copiarlo.','Select the text to copy it.'))}
  }
}
show()
await mount(document.querySelector('#tool'),{t,lang,esc,save,notify})

// Bring results into view after a deliberate action on small screens.
document.addEventListener('click',event=>{
  if(!matchMedia('(max-width:800px)').matches)return
  const target=event.target.closest('[data-test=save]')?area:
    event.target.closest('[data-test=run], .chips button')?document.querySelector('[data-test=result]'):null
  if(target)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))
})
