
import * as React from 'react'
type C = { open:boolean, setOpen:(v:boolean)=>void }
const Ctx = React.createContext<C|null>(null)
export function Sheet({children}:{children:React.ReactNode}){ const [open,setOpen]=React.useState(false); return <Ctx.Provider value={{open,setOpen}}>{children}</Ctx.Provider> }
export function SheetTrigger({asChild, children}:{asChild?:boolean, children:React.ReactNode}){
  const ctx=React.useContext(Ctx)!; const open=()=>ctx.setOpen(true)
  return asChild? React.cloneElement(children as any, { onClick: open }): <button onClick={open}>{children}</button>
}
export function SheetContent({side='right', className='', children}:{side?:'right'|'left', className?:string, children:React.ReactNode}){
  const ctx=React.useContext(Ctx)!; if(!ctx.open) return null
  return <div className={`sheet ${side==='left'?'left-0':'right-0'} ${className}`}>
    <div className='p-2 border-b flex justify-end'><button className='btn btn-outline' onClick={()=>ctx.setOpen(false)}>Close</button></div>
    {children}
  </div>
}
export function SheetHeader({children}:{children:React.ReactNode}){ return <div className='p-4 border-b'>{children}</div> }
export function SheetTitle({children}:{children:React.ReactNode}){ return <h3 className='text-lg font-semibold'>{children}</h3> }
