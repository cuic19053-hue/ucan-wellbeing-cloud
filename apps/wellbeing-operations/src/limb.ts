import * as T from 'three'

export type Point=[number,number,number]

export function flexibleArm(parent:T.Object3D,finish:T.Material){
  const curve=new T.QuadraticBezierCurve3()
  const along=22,around=14
  curve.v2.y=1
  const mesh=new T.Mesh(new T.TubeGeometry(curve,along,.09,around),finish)
  const position=mesh.geometry.getAttribute('position') as T.BufferAttribute
  const normal=mesh.geometry.getAttribute('normal') as T.BufferAttribute
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  parent.add(mesh)
  const center=new T.Vector3(),tangent=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3()
  const target=new T.Vector3()
  const ring=Array.from({length:around+1},(_,i)=>[-Math.cos(2*Math.PI*i/around),Math.sin(2*Math.PI*i/around)])
  return (a:Point,b:Point,c:Point,ease:number)=>{
    curve.v0.lerp(target.set(...a),ease)
    curve.v1.lerp(target.set(...b),ease)
    curve.v2.lerp(target.set(...c),ease)
    up.set(0,0,1)
    for(let i=0;i<=along;i++){
      const t=i/along
      curve.getPoint(t,center)
      curve.getTangent(t,tangent)
      side.crossVectors(tangent,up).normalize()
      up.crossVectors(side,tangent).normalize()
      for(let j=0;j<=around;j++){
        const [cos,sin]=ring[j]
        const x=up.x*cos+side.x*sin,y=up.y*cos+side.y*sin,z=up.z*cos+side.z*sin
        const k=i*(around+1)+j
        normal.setXYZ(k,x,y,z)
        const r=.091+.011*t*t
        position.setXYZ(k,center.x+x*r,center.y+y*r,center.z+z*r)
      }
    }
    position.needsUpdate=true
    normal.needsUpdate=true
    return curve.v2
  }
}
