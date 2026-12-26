import test from 'node:test'
import assert from 'node:assert/strict'
import { draft } from '../web/logic.mjs'
test('bilingual service reports preserve evidence and reject ambiguous work',async()=>{
 for (const text of ['Split de 12,000 BTU. Gotea. Falta revisar desagüe.', '12,000 BTU split. Leaks water. Still need to inspect drain.']){
   const r=await draft(text)
   assert.equal(r.state,'borrador')
   for(const field of Object.values(r.fields)) assert.equal(text.slice(field.start,field.end),field.text)
 }
 for(const s of ['Split. Leaks water. Already cleaned filter.', 'Split. Leaks water. Does not leak. Pending inspection.', 'Split. Split. Leaks water. Pending inspection.', 'Split. Gotea. Se limpió el filtro.'])
   assert.equal((await draft(s)).state,'revision')
})
test('negative observations and empty actions need a reviewer',async()=>{
 for (const text of ['Split. Leaks water? Pending inspection?', 'Split. Gotea? Queda revisar el drenaje?', 'Split. Gotea. Pendiente: nada.', 'Split. Leaks water. Pending inspection. Nothing pending.', 'Split. No noise. Need to check the drain.', 'Split. No water leaks. Pending inspection.', 'Split. Leaks water. Pending: nothing.', 'Split. Leaks water. Pending.']){
  assert.equal((await draft(text)).state,'revision',text)
 }
 assert.equal((await draft('Split. Not cooling. Pending inspection.')).state,'borrador')
})
