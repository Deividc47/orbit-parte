import {extract} from '../src/extract.mjs'
import {split,project,review} from '../src/parts.mjs'
export async function draft(text){
  if(!text.trim())return review('separar')
  if(/[?¿]|\b(?:nothing pending|no work left|nothing to do|sin pendientes?|nada pendiente|no queda|pendiente[s]?\s*[:.-]?\s*(?:nada|ningun[oa]?|no))\b/i.test(text))return review('duda')
  const parts=split(text)
  const english=/\b(?:leaks?|leaking|vibrates?|does not|not cooling|pending|still need|need to|next step|must|air conditioner|follow up|noisy|won't)\b/i
  if(!english.test(text)) return extract(text,'reglas')
  const equipment=/\b(?:split|air conditioner|window unit|condenser|chiller|fan coil|mini-split|cassette|BTU|air handler|central AC|AC unit)\b/i
  const issue=/\b(?:leaks?|leaking|dripping|vibrates?|vibration|noisy|noise|not cooling|does not (?:start|cool|work)|won't (?:start|cool)|freezes?|blows warm air)\b/i
  const pending=/^(?:still need to|pending|need to|next step|must|return to|follow up|needs? (?:a|to))\b/i
  if(/\b(no leaks?|no pending|nothing left|two units?|does not leak|not leaking|maybe|might|ignore|already fixed|not required|no longer)\b/i.test(text))return review('duda')
  if((text.match(/\b(?:split|air conditioner|window unit|condenser|chiller|fan coil|cassette|air handler|AC unit)\b/gi)||[]).length>1)return review('varios')
  const single=pattern=>{
    const found=parts.flatMap((p,i)=>pattern.test(p.text)?[i+1]:[])
    return found.length===1?found[0]:null
  }
  if(/\b(?:no|without|not|never|doesn't|isn't)\s+(?!cooling\b|cool\b|start\b|work\b)(?:\w+\s+){0,2}(?:leaks?|noise|vibration|noisy|dripping|vibrates?|leaking|freezes?)\b/i.test(text))return review('duda')
  const todo=single(pending)
  if(todo){
    const action=parts[todo-1].text.replace(pending,'')
    if(!/[a-z]/i.test(action)||/\b(no|not|nothing|none|n\/a|nil|never)\b/i.test(action))return review('duda')
  }
  if(todo && /\b(already|completed|finished|done|cleaned|repaired|checked|replaced)\b/i.test(parts[todo-1].text))return review('realizado')
  return project(parts,{equipo:single(equipment),incidencia:single(issue),pendiente:todo})
}
