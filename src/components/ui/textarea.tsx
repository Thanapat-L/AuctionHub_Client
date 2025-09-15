
import * as React from 'react'
export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({className='',...p},ref)=>(
  <textarea ref={ref} className={`min-h-[90px] w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm ${className}`} {...p}/>
))
Textarea.displayName='Textarea'
