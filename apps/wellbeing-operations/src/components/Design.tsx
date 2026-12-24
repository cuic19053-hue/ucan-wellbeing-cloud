import { useLayoutEffect, useRef, type ReactNode, type CSSProperties } from 'react'

const objects = ['flower','sprout','moon','heart','trees','rain','wave','pinwheel','letter','calendar','lock','journal'] as const
export type Keepsake = typeof objects[number]

export function Art({name}:{name:Keepsake}){
  const index=objects.indexOf(name)
  return <span className={'art art-'+name} aria-hidden="true"
    style={{backgroundPosition:(index%4)*100/3+'% '+Math.floor(index/4)*50+'%'}}/>
}

export function PageHeading({title,icon,children,extra}:{title:string,icon:Keepsake,children:ReactNode,extra:ReactNode}){
  return <header className="page-heading">
    <div className="row"><h2><span className="ink-line">{title}</span><Art name={icon}/></h2>{extra}</div>
    <p>{children}</p>
  </header>
}

export function Rail({children,active,kind,label}:{children:ReactNode,active:number,kind:'nav'|'modes'|'worktabs',label:string}){
  const ref=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const row=ref.current!
    const anchor=row.querySelectorAll('button')[active]
    const update=()=>{
      if(!anchor?.offsetWidth)return
      row.style.setProperty('--left',anchor.offsetLeft+'px')
      row.style.setProperty('--width',anchor.offsetWidth+'px')
    }
    update()
    const observer=new ResizeObserver(update)
    observer.observe(row)
    row.querySelectorAll('button').forEach(item=>observer.observe(item))
    return ()=>observer.disconnect()
  },[active])
  const Tag=kind==='nav'?'nav':'div'
  return <Tag className={kind+' rail'} ref={ref} aria-label={label} role={kind==='nav'?undefined:'group'}>
    <span className="marker" aria-hidden="true"/>{children}
  </Tag>
}

export const delay=(i:number)=>({'--delay':Math.min(i,7)*32+'ms'} as CSSProperties)
export function Levels(){
  return <span aria-hidden="true" className="levels"><i/><i/><i/><i/><i/></span>
}
