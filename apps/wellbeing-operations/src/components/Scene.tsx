import { useEffect, useRef, useState, type RefObject } from 'react'
import { Box, HandHeart, Moon, Sun, VolumeX } from 'lucide-react'
import { Levels } from './Design'
import type { CharacterState, Pose } from '../character'

export function Friend({pose,night,breath,style,onFail,turn}:{pose:Pose,night:boolean,breath:number,style:number,onFail:()=>void,turn:RefObject<number>}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const [ready,setReady]=useState(false)
  const state=useRef<CharacterState>({pose,night,breath,style,reduced:window.matchMedia('(prefers-reduced-motion: reduce)').matches})
  state.current={pose,night,breath,style,reduced:state.current.reduced}
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>{state.current.reduced=motion.matches}
    motion.addEventListener('change',change)
    let end:(()=>void)|undefined
    let cancelled=false
    import('../character').then(({renderFriend})=>{
      if(cancelled||!canvas.current)return
      end=renderFriend(canvas.current,()=>state.current,()=>setReady(true),onFail,turn)
    }).catch(()=>{if(!cancelled)onFail()})
    return ()=>{cancelled=true;motion.removeEventListener('change',change);end?.()}
  },[])
  return <><img src="/vinyl.webp" alt="" style={{opacity:ready?0:1}}/><canvas ref={canvas} style={{opacity:ready?1:0}}/></>
}
export function Avatar(){return <span className="avatar"><img src="/vinyl.webp" alt="联小暖"/></span>}

const heartPath = 'M0 9C-2 7-10 2-10-3.5C-10-9-3.2-11 0-5.4C3.2-11 10-9 10-3.5C10 2 2 7 0 9Z'
const floatingHearts = [
  { x: 17, y: 118, size: 1.06, tilt: -12, delay: -1.3 },
  { x: 61, y: 71, size: .61, tilt: 9, delay: -3.8 },
  { x: 346, y: 110, size: .86, tilt: 12, delay: -3.45 },
  { x: 311, y: 56, size: .54, tilt: -8, delay: -.45 },
]

function HeartDrift() {
  return <svg className="heart-fx drift" viewBox="0 0 400 400" aria-hidden="true">
    {floatingHearts.map(({x,y,size,tilt,delay})=>(
      <g key={x} transform={`translate(${x} ${y})`}>
        <g className="rising-heart" style={{animationDelay:delay+'s'}}>
          <path transform={`rotate(${tilt}) scale(${size})`} d={heartPath}/>
        </g>
      </g>
    ))}
  </svg>
}

function HeartBurst({x,y}:{x:number,y:number}) {
  return <svg className="heart-fx burst" viewBox="0 0 400 400" aria-hidden="true">
    <g transform={`translate(${x} ${y})`}>
      <circle className="touch-ring" r="46" fill="none" stroke="#fff7da" strokeWidth="2"/>
      {Array.from({length:12},(_,i)=>{
        const angle = i*30-12
        const sparkle = i%2===1
        return <g key={i} transform={`rotate(${angle})`}>
          <g className="ray" style={{animationDelay:(i%4)*36+'ms'}}>
            <path
              transform={`rotate(${-angle+(i%3-1)*14}) scale(${.63+(i%5)*.12})`}
              d={sparkle?'M0-11Q1-1 8 0Q1 1 0 11Q-1 1-8 0Q-1-1 0-11Z':heartPath}
              fill={sparkle?'#fff5b6':i%4?'#ff99a4':'#ff5266'}
              stroke="#fff8e9" strokeWidth="1.2"
            />
          </g>
        </g>
      })}
    </g>
  </svg>
}

function HeartHug() {
  return <svg className="heart-fx embrace" viewBox="0 0 400 400" aria-hidden="true">
    {[1,-1].map(side=><path key={side} transform={`translate(200 0) scale(${side} 1)`}
      d="M0 365C55 318 218 222 218 111C218 -3 76 -36 0 59"
      pathLength="1" strokeDasharray="1" strokeLinecap="round" fill="none"
    />)}
  </svg>
}

type SceneProps={pose:Pose,breath:number,sound:string,setSound:(s:string)=>void,notify:(s:string)=>void,page:number}
export function Scene({pose,breath,sound,setSound,notify,page}:SceneProps){
  const [dark,setDark]=useState(false)
  const [live,setLive]=useState(()=>new URLSearchParams(location.search).get('view')==='3d')
  const [reaction,setReaction]=useState<{id:number,action:Pose,word:string,x:number,y:number}|null>(null)
  const timer=useRef(0),hold=useRef(0),count=useRef(0),long=useRef(false)
  const turn=useRef(0)
  const grip=useRef<{id:number,start:number,drag:boolean}|null>(null)
  const release=()=>{
    clearTimeout(hold.current)
    if(grip.current?.drag)long.current=true
    grip.current=null
    turn.current=0
  }
  const react=(hug=false,x=200,y=164)=>{
    const index=count.current++%3
    const pet=live?y<108:index===1
    setReaction({
      id:count.current,x,y,
      action:hug?'hug':pet?'pet':'wave',
      word:hug?'给你一个长长的拥抱。':pet?'摸摸头，辛苦啦。':['嗨，我在呢！','很高兴见到你。','今天也给你一颗心！'][index],
    })
    clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>setReaction(null),2600)
  }
  useEffect(()=>()=>{clearTimeout(timer.current);clearTimeout(hold.current)},[])
  const actual=reaction?.action??pose
  const phrase=reaction?.word||(pose==='listen'?'我在听，慢慢说。':pose==='nod'?'嗯，我听到了。':'')
  useEffect(()=>{setReaction(null);clearTimeout(timer.current);release();long.current=false},[page,live])
  return <aside className={'scene'+(dark?' evening':'')+(page?' compact':'')}>
    <div className="landscape"/>
    <div className="scene-copy">
      <h1>联通连接了千家万户，<br/>也应该有人，<br/>关心那些<span>让连接发生的人<svg viewBox="0 0 250 16" preserveAspectRatio="none"><path d="M3 12Q96 -3 205 7T244 8 M53 14Q144 3 226 11" stroke="currentColor" strokeLinecap="round" strokeWidth="3" fill="none"/></svg></span>。</h1>
      <svg className="hand-heart" viewBox="0 0 57 52" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3"><path d="M20 18C13 -6 -5 6 10 26L28 44C24 27 48 19 39 8Q33 .5 20 18Z"/><path d="M46 25l7 -4 M45 32l7 1"/></svg>
    </div>
    <div className="friend-wrap">
      <div className="cast"/>
      <button className={'friend '+actual+(live?' webgl':'')} aria-label="和联小暖互动，长按拥抱"
        title={live?'摸摸头，拖动或按左右键转身，长按拥抱':'轻触打招呼，长按拥抱'}
        onKeyDown={e=>{
          if(!live||!['ArrowLeft','ArrowRight'].includes(e.key))return
          e.preventDefault()
          turn.current=e.key==='ArrowLeft'?-.88:.88
        }}
        onKeyUp={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')release()}}
        onBlur={release}
        onPointerDown={e=>{
          if(!e.isPrimary||e.button!==0)return
          long.current=false
          if(live){
            grip.current={id:e.pointerId,start:e.clientX,drag:false}
            e.currentTarget.setPointerCapture(e.pointerId)
          }
          hold.current=window.setTimeout(()=>{long.current=true;react(true)},620)
        }}
        onPointerMove={e=>{
          const held=grip.current
          if(!held||held.id!==e.pointerId||long.current)return
          const delta=e.clientX-held.start
          if(Math.abs(delta)<6&&!held.drag)return
          held.drag=true
          clearTimeout(hold.current)
          turn.current=Math.max(-1.19,Math.min(1.19,delta*2.55/e.currentTarget.clientWidth))
        }}
        onPointerLeave={()=>{if(!live)release()}}
        onPointerUp={release}
        onLostPointerCapture={release}
        onPointerCancel={release}
        onClick={e=>{
          if(e.detail===0)return react()
          if(long.current){long.current=false;return}
          const box=e.currentTarget.getBoundingClientRect()
          react(false,(e.clientX-box.left)*400/box.width,(e.clientY-box.top)*400/box.height)
        }}>
        {(actual==='hug'||actual==='hurt')&&<HeartHug key={reaction?.id??'hurt'}/>}
        {live?<Friend pose={actual} turn={turn} style={page} night={dark} breath={breath} onFail={()=>{setLive(false);notify('当前浏览器未能加载 3D，已切换高清形象')}}/>:(
          <span key={page} className="portrait">
            {page===0?<img src="/vinyl.webp" draggable={false} alt="挥着白手套的红色联通结小助手联小暖"/>:
              <span className="companion" role="img" aria-label={['','捧着花的联小暖','戴着耳机的联小暖','送信的联小暖'][page]} style={{backgroundPosition:(page-1)*50+'% center'}}/>}
          </span>
        )}
        <HeartDrift/>
        {reaction&&reaction.action!=='hug'&&<HeartBurst key={reaction.id} x={reaction.x} y={reaction.y}/>}
      </button>
      {phrase&&<span role="status" className="reaction">{phrase}</span>}
    </div>
    <div className="scene-tools">
      <button aria-label={dark?'切换晨光':'切换夜景'} title={dark?'切换晨光':'切换夜景'} onClick={()=>setDark(!dark)}>{dark?<Sun/>:<Moon/>}</button>
      <button aria-label={sound?'关闭环境声':'开启环境声'} className={sound?'playing':''} title={sound?'关闭环境声':'开启环境声'} onClick={()=>setSound(sound?'':'林间微风')}>{sound?<Levels/>:<VolumeX/>}</button>
      <button className="hug" onClick={()=>react(true)}><HandHeart/>抱抱我</button>
      <button title={live?'切换高清形象':'开启实时 3D 互动'} aria-label={live?'切换高清形象':'开启实时 3D 互动'} onClick={()=>setLive(!live)}><Box/>{live?'高清':'3D 互动'}</button>
    </div>
  </aside>
}
