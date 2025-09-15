
import * as React from 'react'
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(({className='',...p},ref)=>(
  <input ref={ref} className={`h-10 w-full rounded-md border border-neutral-300 bg-white px-3 text-sm ${className}`} {...p}/>
))
Input.displayName='Input'
