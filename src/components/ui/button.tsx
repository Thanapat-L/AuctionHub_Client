
import * as React from 'react'
type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default'|'outline'|'secondary'|'ghost', size?: 'sm'|'md'|'icon', className?: string }
export function Button({ variant='default', size='md', className='', ...rest }: Props){
  const v = variant==='default'?'btn-default':variant==='outline'?'btn-outline':variant==='secondary'?'btn-secondary':'btn-ghost'
  const s = size==='sm'?'h-8 px-3 text-xs': size==='icon'?'h-10 w-10 p-0':''
  return <button className={`btn ${v} ${s} ${className}`} {...rest}/>
}
