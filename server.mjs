import { app } from './src/http.mjs'
const server = app(process.argv[2])
server.listen(4324, '127.0.0.1', () => console.log('Orbit Parte · http://127.0.0.1:4324'))
for (const sig of ['SIGTERM', 'SIGINT']) process.once(sig, () => server.close())
