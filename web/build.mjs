import {mkdir,copyFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {prepare} from './prepare.mjs'
const out=resolve('dist-web')
await mkdir(out,{recursive:true})
for(const f of ['index.html','base.css','tool.mjs','shell.mjs','mark.svg','dm.woff2','dm-sans.txt','meta.mjs'])
  await copyFile('web/'+f,out+'/'+f)
await copyFile('web/tool.css',out+'/tool.css').catch(async e=>{
  if(e.code!=='ENOENT') throw e
  await writeFile(out+'/tool.css','')
})
await prepare(out)
await writeFile(out+'/vercel.json',JSON.stringify({outputDirectory:'.',headers:[{source:'/(.*)',headers:[
  {key:'X-Content-Type-Options',value:'nosniff'},
  {key:'Referrer-Policy',value:'no-referrer'},
  {key:'Content-Security-Policy',value:"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; img-src 'self' data:; worker-src 'self' blob:"}
]}]},null,2))
console.log('Web build ready in dist-web')
