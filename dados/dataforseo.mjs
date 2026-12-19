// Confere o acesso ao DataForSEO e mostra o saldo, sem gastar. Uso: node dados/dataforseo.mjs
import { saldo } from './lib/dataforseo.mjs'

const s = await saldo()
console.log(s === null ? 'Acesso ok, mas a resposta veio sem o saldo.' : `Acesso ok. Saldo do DataForSEO: US$ ${s.toFixed(2)}`)
