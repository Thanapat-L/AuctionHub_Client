
import * as React from 'react'
type Props = React.HTMLAttributes<HTMLSpanElement> & { variant?: 'default'|'secondary'|'destructive' }
export function Badge({variant='default', className='', ...p}:Props){
  const v = variant==='default'?'badge-default':variant==='secondary'?'badge-secondary':'badge-destructive'
  return <span className={`badge ${v} ${className}`} {...p}/>
}
