
import * as React from 'react'
type C = { open:boolean, setOpen:(v:boolean)=>void }
const Ctx = React.createContext<C|null>(null)
export function DropdownMenu({children}:{children:React.ReactNode}){ const [open,setOpen]=React.useState(false); return <div className='relative inline-block'><Ctx.Provider value={{open,setOpen}}>{children}</Ctx.Provider></div> }
export function DropdownMenuTrigger({asChild, children}:{asChild?:boolean, children:React.ReactNode}){
  const ctx=React.useContext(Ctx)!; const toggle=()=>ctx.setOpen(!ctx.open)
  return asChild? React.cloneElement(children as any, { onClick: toggle }): <button onClick={toggle}>{children}</button>
}
export function DropdownMenuContent({align='end', children}:{align?:'start'|'end', children:React.ReactNode}){
  const ctx=React.useContext(Ctx)!; if(!ctx.open) return null; return <div className={`absolute z-50 mt-2 w-40 rounded-md border bg-white shadow ${align==='end'?'right-0':''}`}>{children}</div>
}
export function DropdownMenuItem({onClick, children}:{onClick?:()=>void, children:React.ReactNode}){ return <div className='px-3 py-2 text-sm hover:bg-neutral-100 cursor-pointer' onClick={onClick}>{children}</div> }
