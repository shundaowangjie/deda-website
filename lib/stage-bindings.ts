import { AsyncLocalStorage } from 'node:async_hooks'
type Binding = {readonly connectionString:string}
type Bindings = Partial<Record<'TRADE_WRITER_HD'|'TRADE_READER_HD'|'TRADE_BILL_HD',Binding>>
const roles = ['writer','bill','reader'] as const
type Role = typeof roles[number]
const connections = new AsyncLocalStorage<Record<Role,Binding>>()
export function withBindings<T>(env:Bindings, fn:()=>T):T {
  const map = {writer:env.TRADE_WRITER_HD,bill:env.TRADE_BILL_HD,reader:env.TRADE_READER_HD}
  if(roles.every(r=>map[r] === undefined)) return fn()
  if(roles.some(r=>!map[r]?.connectionString) || new Set(roles.map(r=>map[r]?.connectionString)).size!==3)
    throw new Error('blocked')
  return connections.run(map as Record<Role,Binding>,fn)
}
export const hasBindings = () => !!connections.getStore()
export function bindingFor(url:string){
  const map=connections.getStore()
  if(!map) return
  const u=new URL(url)
  const role=roles.find(r=>u.username==='deda_trade_'+r+'.xmzxralfmggiombozpcq')
  if(!role) throw new Error('blocked')
  return map[role].connectionString
}
