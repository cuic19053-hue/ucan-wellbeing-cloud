import * as T from 'three'
import { vinylKnot } from './knot'
import { flexibleArm } from './limb'

export type Pose = 'breathe' | 'hug' | 'wave' | 'listen' | 'nod' | 'idle' | 'pet' | 'joy' | 'quiet' | 'tired' | 'upset' | 'hurt'
export type CharacterState = { pose: Pose, style: number, night: boolean, breath: number, reduced: boolean }
type At = [number, number, number]

export function renderFriend(canvas: HTMLCanvasElement, get: () => CharacterState, ready: () => void, lost: () => void, turn:{current:number}) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'low-power'})
  renderer.setPixelRatio(Math.min(window.devicePixelRatio + .3, 2))
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-2.29,2.29,2.29,-2.29,.1,30)
  camera.position.set(0,.38,10)
  camera.lookAt(0,0,0)
  const sun = new T.DirectionalLight(0xffeee5,1.82)
  sun.position.set(4,6,4)
  const bounce = new T.DirectionalLight(0xffe4ca,.49)
  bounce.position.set(-3,-3,3)
  const edge = new T.DirectionalLight(0xffdcb2,2.28)
  edge.position.set(2,4,-4)
  const sky = new T.HemisphereLight(0xe0efff,0xe7cbc7,1.74)
  scene.add(sun,bounce,edge,sky)
  const group = (parent:T.Object3D, at:At) => {
    const item = new T.Group()
    item.position.set(...at)
    parent.add(item)
    return item
  }
  const surface = (color:string, roughness=.63) => new T.MeshStandardMaterial({ color, roughness })
  const cream = surface('#faeee4',.4), red = surface('#eb030b',.33), black = surface('#1f0a09',.28)
  const sole=surface('#da0812',.34)
  const body=red.clone()
  body.vertexColors=true
  for(const finish of [red,body,sole,cream]){
    finish.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 n = normal.xy;
        vec2 a = (n - vec2(-0.54, 0.51)) * vec2(10., 7.);
        vec2 b = (n - vec2(0.38, 0.71)) * vec2(5.5, 13.);
        vec2 c = (n - vec2(-0.12, -0.64)) * vec2(4., 22.);
        float highlight = 0.86 * exp(-dot(a,a)) + 0.61 * exp(-dot(b,b)) + .042 * exp(-dot(c,c));
        float rim = pow(1.0-max(0.,normal.z),3.) * smoothstep(-.64,.68,n.y);
        outgoingLight *= mix(vec3(1.025,.86,.86),vec3(1.),smoothstep(.05,.25,diffuseColor.g));
        outgoingLight += vec3(1.,.89,.87) * (highlight + .14 * rim);
        #include <opaque_fragment>
      `)
    }
  }
  const shine = new T.MeshBasicMaterial({color:0xffffff})
  const ballGeom = new T.SphereGeometry(1,32,24)
  function oval(parent:T.Object3D, mat:T.Material, at:At, scale:At, tilt=0) {
    const item = new T.Mesh(ballGeom,mat)
    item.position.set(...at)
    item.scale.set(...scale)
    item.rotation.z = tilt
    parent.add(item)
    return item
  }
  function tube(parent:T.Object3D, mat:T.Material, points:At[], radius:number, closed=false) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)),closed)
    const item = new T.Mesh(new T.TubeGeometry(path,Math.max(28,points.length*10),radius,28,closed),mat)
    parent.add(item)
    if (!closed) for (const tip of [points[0],points[points.length-1]]) oval(parent,mat,tip,[radius,radius,radius])
    return item
  }
  const root=group(scene,[0,0,0])
  const knot=group(root,[0,.355,0])
  knot.add(new T.Mesh(vinylKnot(),body))
  const eyes:T.Group[]=[],sleepy:T.Group[]=[],arms:ReturnType<typeof flexibleArm>[]=[],hands:T.Group[]=[]
  const contacts:T.Mesh<T.PlaneGeometry,T.ShaderMaterial>[]=[]
  const fingers:T.Mesh[][]=[],feet:T.Group[]=[]
  const soleShape=new T.LatheGeometry([[0,-.223],[.332,-.223],[.401,-.216],[.432,-.197],[.445,-.162],[.445,-.094],[.437,-.053],[.417,-.026],[.381,-.017],[0,-.017]].map(([x,y])=>new T.Vector2(x,y)),64)
  const upperShape=new T.LatheGeometry([[0,-.078],[.41,-.078],[.424,-.041],[.423,.016],[.411,.077],[.382,.134],[.335,.182],[.26,.217],[.145,.237],[0,.241]].map(([x,y])=>new T.Vector2(x,y)),64)
  const smile=group(knot,[0,.024,.23])
  tube(smile,black,[[-.117,0,0],[-.086,-.054,.015],[0,-.078,.02],[.086,-.054,.015],[.117,0,0]],.031)
  const yawn=oval(knot,black,[0,-.014,.23],[.066,.083,.036])
  const cheer=group(knot,[0,-.041,.23])
  oval(cheer,black,[0,0,0],[.134,.113,.044])
  oval(cheer,surface('#ff9891'),[0,-.056,.032],[.082,.043,.018])
  for(const s of [-1,1]){
    const eye=group(knot,[s*.424,.121,.23])
    eyes.push(eye)
    oval(eye,black,[0,0,0],[.125,.161,.112])
    oval(eye,shine,[.035,.058,.101],[.032,.039,.015])
    oval(eye,shine,[-.046,.044,.103],[.013,.018,.01])
    const lid=group(knot,[s*.424,.104,.235])
    sleepy.push(lid)
    tube(lid,black,[[-.11,0,0],[-.06,-.049,.036],[0,-.062,.035],[.065,-.045,.036],[.11,0,0]],.026)
    arms.push(flexibleArm(knot,red))
    const hand=group(knot,[0,0,0])
    hands.push(hand)
    oval(hand,cream,[0,0,0],[.179,.169,.147])
    const tips=[]
    for(let i=0;i<3;i++){
      tips.push(oval(hand,cream,[(i-1)*.112,.16-.04*Math.abs(i-1),.005],[.081,.14,.083],(1-i)*.36))
    }
    fingers.push(tips)
    oval(hand,cream,[-s*.146,.038,.051],[.087,.126,.094],s*.67)
    const shadow=new T.Mesh(new T.PlaneGeometry(1.53,.262),new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms:{strength:{value:.62}},
      vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 vUv; uniform float strength; void main(){float d=length(2.*vUv-1.);gl_FragColor=vec4(.22,.06,.03,strength*(1.-smoothstep(.15,.98,d)));}'
    }))
    scene.add(shadow)
    contacts.push(shadow)
    const leg=group(root,[s*.466,-1.02,-.048])
    feet.push(leg)
    tube(leg,red,[[0,0,0],[s*.045,-.242,0],[s*.088,-.54,.02]],.164)
    const shoe=group(leg,[s*.165,-.823,.108])
    shoe.rotation.y=s*.57
    shoe.rotation.x=.046
    const base=new T.Mesh(soleShape,sole)
    base.position.z=.066
    base.scale.z=1.33
    shoe.add(base)
    const upper=new T.Mesh(upperShape,cream)
    upper.position.z=.066
    upper.scale.z=1.33
    shoe.add(upper)
    oval(shoe,cream,[0,.114,-.093],[.335,.23,.38])
    oval(shoe,cream,[0,.291,-.109],[.297,.091,.297])
    for(let j=0;j<2;j++)tube(shoe,cream,[[-.217,j*.054+.145,.343-.115*j],[-.08,j*.054+.19,.371-.115*j],[.08,j*.054+.19,.371-.115*j],[.217,j*.054+.145,.343-.115*j]],.044)
  }
  const headset=group(knot,[0,0,0])
  tube(headset,cream,[[-1.61,0,.12],[-1.46,.93,.12],[-.87,1.55,.12],[0,1.786,.12],[.87,1.55,.12],[1.46,.93,.12],[1.61,0,.12]],.068)
  for(const s of [-1,1]){
    oval(headset,cream,[s*1.61,.018,.197],[.193,.423,.33],s*.16)
    oval(headset,surface('#ffaf71'),[s*1.74,.04,.203],[.129,.357,.26],s*.16)
  }
  const pot=group(knot,[0,-.865,.47])
  const clay=surface('#e58a55',.48),leaf=surface('#74b344',.38),petal=surface('#ffbc24',.35)
  const planter=new T.Mesh(new T.CylinderGeometry(.31,.226,.41,48),clay)
  pot.add(planter)
  oval(pot,clay,[0,.194,0],[.347,.066,.347])
  oval(pot,surface('#773c21'),[0,.233,0],[.286,.029,.286])
  tube(pot,leaf,[[0,.234,0],[-.042,.405,.018],[.02,.516,0]],.028)
  for(const s of [-1,1])oval(pot,leaf,[s*.174,.357,.012],[.178,.071,.093],s*.48)
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3
    oval(pot,petal,[.02+.104*Math.cos(a),.533+.104*Math.sin(a),.045],[.08,.08,.073])
  }
  oval(pot,cream,[.02,.533,.104],[.076,.076,.07])
  const letter=group(knot,[0,-.707,.494])
  const paper=new T.Shape()
  paper.moveTo(-.43,.31)
  paper.lineTo(.43,.31).quadraticCurveTo(.49,.31,.49,.25)
  paper.lineTo(.49,-.25).quadraticCurveTo(.49,-.31,.43,-.31)
  paper.lineTo(-.43,-.31).quadraticCurveTo(-.49,-.31,-.49,-.25)
  paper.lineTo(-.49,.25).quadraticCurveTo(-.49,.31,-.43,.31)
  letter.add(new T.Mesh(new T.ExtrudeGeometry(paper,{depth:.049,bevelThickness:.022,bevelSize:.02,bevelSegments:4}),cream))
  const fold=surface('#dcaf93')
  for(const s of [-1,1]){
    tube(letter,fold,[[s*.466,.27,.071],[0,-.054,.071]],.008)
    tube(letter,fold,[[s*.451,-.27,.071],[s*.138,.043,.071]],.006)
    oval(letter,red,[s*.047,0,.09],[.072,.114,.064],-s*.69)
  }
  const startTime=performance.now()
  const pointer=new T.Vector2()
  const onPointer=(e:PointerEvent)=>{
    const box=canvas.getBoundingClientRect()
    if(!box.width||!box.height)return
    pointer.x=T.MathUtils.clamp((e.clientX-box.left)/box.width-.5,-1,1)
    pointer.y=T.MathUtils.clamp((e.clientY-box.top)/box.height-.5,-.8,.8)
  }
  let frame=0,last=-1, start=0, pose='', oldStyle=-1, oldNight=false, shown=false, hidden=false, reduced=false, lastTurn=0,velocity=0
  function resize(){
    const size=canvas.clientWidth
    hidden=!size
    if(size) renderer.setSize(size,size,false)
    last=-1
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  window.addEventListener('pointermove',onPointer)
  canvas.addEventListener('webglcontextlost',lost)
  function animate(){
    frame=requestAnimationFrame(animate)
    if(hidden)return
    const state=get()
    const time=(performance.now()-startTime)/1000
    const changed=pose!==state.pose || oldStyle!==state.style || oldNight!==state.night || reduced!==state.reduced
    const moved=turn.current!==lastTurn
    lastTurn=turn.current
    if(!changed && !moved && last>0 && (state.reduced || time-last<1/32)) return
    if(changed){start=time;pose=state.pose;oldStyle=state.style;oldNight=state.night;reduced=state.reduced}
    const frameTime=time-last
    last=time
    const t=state.reduced?0:time
    const delta=time-start
    const factor=state.reduced||!shown?1:1-Math.exp(-Math.min(.09,frameTime)*9.2)
    const ease=(a:number,b:number)=>T.MathUtils.lerp(a,b,factor)
    const joy=pose==='joy',tired=pose==='tired',quiet=pose==='quiet',upset=pose==='upset'
    const hug=pose==='hug'||pose==='hurt', pet=pose==='pet', wave=pose==='wave'||joy, listen=pose==='listen'||quiet, calm=pose==='breathe'||upset
    const breath=calm&&!state.reduced?upset?Math.sin(Math.min(1,delta/2.6)*Math.PI):state.breath:0
    const jump=wave&&!state.reduced?Math.sin(Math.min(1,delta/.52)*Math.PI):0
    const idle=pose==='idle'&&!reduced?Math.sin(t*1.91)*.018:0
    const blink=Math.max(0,1-Math.abs(t%4.22-4.08)/.115)
    const carry=(state.style===1||state.style===3)&&pose==='idle'
    const happy=carry&&state.style===1||pet||joy
    const shut=hug||happy||calm||quiet||tired||blink>.86||(state.style===2&&pose==='idle')
    smile.visible=!joy&&!tired
    yawn.visible=tired
    cheer.visible=joy
    eyes.forEach(eye=>{
      eye.visible=!shut
      eye.scale.y=1-blink*.94
    })
    sleepy.forEach(lid=>{
      lid.visible=shut
      lid.scale.y=happy?-1:1
    })
    for(const [obj,visible] of [[headset,state.style===2],[pot,carry&&state.style===1],[letter,carry&&state.style===3]] as const){
      obj.scale.setScalar(ease(obj.scale.x,visible?1:0))
      obj.visible=obj.scale.x>.015
    }
    root.position.y=.12*jump
    if(reduced){
      root.rotation.y=turn.current
      velocity=0
    }else if(turn.current){
      root.rotation.y=ease(root.rotation.y,turn.current)
      velocity=0
    }else{
      const dt=Math.min(.06,frameTime)
      const angle=root.rotation.y
      const phase=Math.exp(-10*dt)
      root.rotation.y=phase*(angle*Math.cos(11*dt)+(velocity+10*angle)*Math.sin(11*dt)/11)
      velocity=phase*(velocity*Math.cos(11*dt)-(10*velocity+221*angle)*Math.sin(11*dt)/11)
    }
    contacts.forEach((shadow,i)=>{
      const s=i?1:-1,angle=root.rotation.y
      shadow.position.set(s*.66*Math.cos(angle)+.11*Math.sin(angle),-2.064,-s*.66*Math.sin(angle)+.11*Math.cos(angle))
      shadow.material.uniforms.strength.value=.61-.39*jump
    })
    feet[0].rotation.z=-.29*jump
    feet[0].rotation.x=-.32*jump
    feet[1].rotation.z=.08*jump
    knot.scale.y=ease(knot.scale.y,1+breath*.04-(pet?.035:0))
    knot.position.y=ease(knot.position.y,.355+idle+breath*.045-(pet?.045:hug?.042:0))
    knot.rotation.z=ease(knot.rotation.z,tired?-.128:pet?-.11:listen?.086:wave?-.042-.046*jump:idle*.6)
    knot.rotation.y=ease(knot.rotation.y,state.reduced||turn.current?0:pointer.x*.255)
    knot.rotation.x=ease(knot.rotation.x,state.reduced?0:pointer.y*.17+(pose==='nod'?.12*Math.sin(delta*8):hug?.081:0))
    smile.scale.y=ease(smile.scale.y,listen?.75:wave?1.27:1)
    arms.forEach((arm,i)=>{
      const s=i?1:-1
      const raised=i===1&&!hug&&!pet&&!listen&&!calm&&!carry&&!tired
      const swing=wave&&!state.reduced?Math.sin(delta*11)*Math.exp(-delta*.94):0
      const sway=.025*Math.sin(t*2.13+i*4)
      const handsUp=hug||pet
      let shoulder:At=[s*1.585,-.195,0]
      let elbow:At=[s*1.911,-.31,.04]
      let palm:At=[s*1.952,-.64+sway,.19]
      let roll=s*2.88,tilt=-.27,turn=0,curl=1
      if(joy){
        shoulder=[1.52*s,-.167,.06]
        elbow=[1.98*s,-.057,.256]
        palm=[s*(1.905+swing*.112),.457+.09*jump,.379]
        roll=-s*(.233+.29*swing);curl=0;tilt=0
      }else if(tired&&i===1){
        shoulder=[1.004,-.23,.115]
        elbow=[.798,-.747,.71]
        palm=[.173,-.22,.543]
        roll=.78;curl=.62
      }else if(carry){
        const flower=state.style===1
        shoulder=[s*.956,-.19,.091]
        elbow=[s*(flower?1.01:1.06),-.85,.522]
        palm=[s*(flower?.337:.46),flower?-.859:-.79,flower?.704:.678]
        roll=s*1.39;turn=s*.27;tilt=.17;curl=.45
      }else if(handsUp){
        shoulder=[s*1.462,-.252,.03]
        elbow=[s*1.18,hug?-.66:-.32,.68]
        palm=[s*(hug?.723:.713),hug?-.444:-.06,.941]
        roll=s*(hug?.96:.3);turn=s*.14;tilt=-.13;curl=hug?.11:.68
      }else if(state.style===2&&pose==='idle'&&i===1){
        shoulder=[1.083,-.34,.082]
        elbow=[1.54,-.841,.538]
        palm=[1.623,-.18,.628]
        roll=-.42;turn=.65;curl=.37
      }else if(raised){
        shoulder=[1.606,-.185,0]
        elbow=[1.881,-.232,.119]
        palm=[1.987+swing*.148,.167+sway+.081*jump,.314]
        roll=-.27-.42*swing+.047*Math.sin(t*2.6);tilt=0;curl=0
      }else if(listen){
        shoulder=[s*1.25,-.35,.087]
        elbow=[s*.951,-.99,.458]
        palm=[s*.215,-.81,.59]
        roll=s*1.22;curl=.66
      }else if(calm){
        shoulder=[s*1.27,-.354,.12]
        elbow=[s*1.52,-.914,.37]
        palm=[s*1.003,-.812+.12*breath,.58]
        roll=s*1.25;curl=.42
      }
      const hand=hands[i]
      hand.position.copy(arm(shoulder,elbow,palm,factor))
      hand.rotation.set(ease(hand.rotation.x,tilt),ease(hand.rotation.y,turn),ease(hand.rotation.z,roll))
      hand.scale.setScalar(ease(hand.scale.x,hug?1.29:pet?1.08:1))
      fingers[i].forEach((finger,j)=>{
        finger.scale.y=ease(finger.scale.y,.145-.066*curl)
        finger.scale.x=ease(finger.scale.x,.084-.024*curl)
        finger.position.y=ease(finger.position.y,.166-.037*Math.abs(j-1)-.128*curl)
        finger.position.z=ease(finger.position.z,.008+.039*curl)
        finger.rotation.x=ease(finger.rotation.x,curl*1.06)
      })
    })
    sky.intensity=ease(sky.intensity,state.night?1.07:1.62)
    sun.intensity=ease(sun.intensity,state.night?1.16:1.83)
    renderer.render(scene,camera)
    if(!shown){shown=true;ready()}
  }
  animate()
  return ()=>{
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('pointermove',onPointer)
    canvas.removeEventListener('webglcontextlost',lost)
    scene.traverse(obj=>{
      if(obj instanceof T.Mesh || obj instanceof T.LineSegments){
        obj.geometry.dispose()
        obj.material.map?.dispose()
        obj.material.dispose()
      }
    })
    renderer.dispose()
  }
}
