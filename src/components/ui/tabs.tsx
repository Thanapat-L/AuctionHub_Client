
import * as React from 'react'
type C = { value:string, setValue:(v:string)=>void }
const Ctx = React.createContext<C|null>(null)
export function Tabs({defaultValue, className='', children}:{defaultValue:string, className?:string, children:React.ReactNode}){
  const [value,setValue]=React.useState(defaultValue)
  return <div className={className}><Ctx.Provider value={{value,setValue}}>{children}</Ctx.Provider></div>
}
export function TabsList(p:React.HTMLAttributes<HTMLDivElement>){
  return <div className={`inline-flex rounded-md border bg-white ${p.className||''}`}>{p.children}</div>
}
export function TabsTrigger({value, children, className='', ...rest}:{value:string, children:React.ReactNode, className?:string} & React.ButtonHTMLAttributes<HTMLButtonElement>){
  const ctx=React.useContext(Ctx)!; const active=ctx.value===value
  return <button className={`px-3 py-2 text-sm ${active?'bg-neutral-900 text-white':'text-neutral-700 hover:bg-neutral-100'} ${className}`} onClick={()=>ctx.setValue(value)} {...rest}>{children}</button>
}
export function TabsContent({value, children}:{value:string, children:React.ReactNode}){
  const ctx=React.useContext(Ctx)!; if(ctx.value!==value) return null; return <div className='mt-3'>{children}</div>
}
