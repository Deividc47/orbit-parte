import {draft} from './web/logic.mjs'
export function mount(root,{t,esc,save}){
  const examples=[
   t('Split de 12,000 BTU. Gotea por el frente. Se lavó el filtro. Queda revisar desagüe.', '12,000 BTU split. Leaks water at the front. Filter cleaned. Still need to inspect the drain.'),
   t('Aire de ventana. Vibra al arrancar. Se limpió el filtro.', 'Window unit. Vibrates on startup. Cleaned the filter.'),
   t('Split. Chiller. Gotea. Falta revisar el drenaje.', 'Split. Chiller. Leaks water. Pending drain inspection.')]
  root.innerHTML=`<div class="grid"><form class="panel stack">
   <h2>${t('Notas de la visita','Visit notes')}</h2>
   <label>${t('Una observación por frase','One observation per sentence')}<textarea name="note" required rows="6" maxlength="1200">${examples[0]}</textarea></label>
   <div class="chips">${[t('Visita completa','Complete note'),t('Sin pendiente','No next step'),t('Dos equipos','Two units')].map((s,i)=>`<button type="button" data-i="${i}">${s}</button>`).join('')}</div>
   <small>${t('Las reglas locales identifican frases de la nota. Comprueba cada cita antes de guardar.', 'Local rules identify phrases in your note. Check each excerpt before saving.')}</small>
   <button class="primary" data-test="run">${t('Preparar parte','Draft report')} →</button>
   </form><section aria-live="polite" class="panel stack" data-test="result"></section></div>`
  const form=root.querySelector('form'),note=form.elements.note,result=root.querySelector('[data-test=result]')
  const labels={equipo:t('Equipo','Equipment'),incidencia:t('Incidencia','Issue'),pendiente:t('Trabajo pendiente','Outstanding work')}
  async function run(){
    const text=note.value
    let output
    try{output=await draft(text)}catch{output={state:'revision'}}
    if(note.value!==text)return
    if(output.state!=='borrador'){
      const hint=output.reason==='varios'?t('Separa cada equipo en un parte distinto.','Use a separate report for each unit.'):
        t('Describe el equipo, la incidencia y lo que queda por hacer en frases separadas. No cuentes las tareas terminadas como pendientes.', 'Use separate sentences for the unit, the issue and the next step. Leave completed work out of the pending tasks.')
      result.innerHTML=`<h2>${t('Revisar la nota','Review the note')}</h2><p class="warning">${hint}</p>`
      return
    }
    const fields=Object.entries(output.fields)
    result.innerHTML=`<div class="row"><h2>${t('Parte de servicio','Service report')}</h2><span class="badge">${t('Borrador','Draft')}</span></div>
    ${fields.map(([key,f])=>`<div class="evidence"><small>${labels[key]}</small><strong>${esc(f.text)}</strong>
      <button type="button" data-source="${key}">${t('Ver en la nota','Show in note')} ↗</button></div>`).join('')}
    <button class="secondary" data-test="save">${t('Confirmar y guardar parte','Confirm and save report')}</button>`
    result.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>{
      const span=output.fields[b.dataset.source];note.focus();note.setSelectionRange(span.start,span.end)
    })
    result.querySelector('[data-test=save]').onclick=()=>save(fields.map(([k,f])=>labels[k]+' · '+f.text).join('\n'))
  }
  form.onsubmit=e=>{e.preventDefault();run()}
  form.oninput=()=>result.textContent=t('Revisa el parte tras editar la nota.','Review the report after editing the note.')
  form.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{note.value=examples[+b.dataset.i];run()})
  return run()
}
