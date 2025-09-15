
import * as React from 'react'
export const Card = ({className='',...p}:React.HTMLAttributes<HTMLDivElement>)=> <div className={`card ${className}`} {...p}/>
export const CardHeader = ({className='',...p}:React.HTMLAttributes<HTMLDivElement>)=> <div className={`card-header ${className}`} {...p}/>
export const CardTitle = ({className='',...p}:React.HTMLAttributes<HTMLHeadingElement>)=> <h3 className={`text-lg font-semibold ${className}`} {...p}/>
export const CardDescription = ({className='',...p}:React.HTMLAttributes<HTMLParagraphElement>)=> <p className={`text-sm text-neutral-500 ${className}`} {...p}/>
export const CardContent = ({className='',...p}:React.HTMLAttributes<HTMLDivElement>)=> <div className={`card-content ${className}`} {...p}/>
export const CardFooter = ({className='',...p}:React.HTMLAttributes<HTMLDivElement>)=> <div className={`card-footer ${className}`} {...p}/>
