import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from 'three'

export function vinylKnot(){
  const half = [
    [-1.607,0],[-1.492,.274],[-1.215,.388],[-.931,.26],
    [-.53,-.447],[-.19,-.856],[.151,-1.211],[.446,-1.34],[.731,-1.218],[.849,-.931],[.728,-.65],
    [0,0],[-.728,.65],[-.849,.931],[-.731,1.218],[-.446,1.34],[-.151,1.211],
    [.19,.856],[.53,.447],[.931,-.26],[1.215,-.388],[1.492,-.274]
  ]
  const path=new CatmullRomCurve3([...half,...half.map(([x,y])=>[-x,y])].map(([x,y])=>new Vector3(x,y,0)),true)
  const step=.021, width=193, height=165, depth=29, plane=width*height
  const radius=.232
  const distance=new Float32Array(plane).fill(.17)
  for(const point of path.getPoints(2000)){
    const x=point.x/step+(width-1)/2, y=point.y/step+(height-1)/2
    for(let j=Math.ceil(y-14);j<=y+14;j++){
      if(j<0||j>=height)continue
      const dy=(y-j)*step
      for(let i=Math.ceil(x-14);i<=x+14;i++){
        const idx=i+j*width
        const dx=(x-i)*step
        distance[idx]=Math.min(distance[idx],dx*dx+dy*dy-radius*radius)
      }
    }
  }
  for(let i=0;i<plane;i++){
    const x=Math.max(0,Math.abs(i%width-(width-1)*.5)*step-.52)
    const y=(Math.floor(i/width)-(height-1)*.5)*step-.038
    distance[i]=Math.min(distance[i],x*x+y*y-.053)
  }
  const scratch=new Float32Array(plane)
  for(let pass=0;pass<5;pass++){
    for(let i=1;i<plane-1;i++)scratch[i]=(distance[i-1]+2*distance[i]+distance[i+1])*.25
    for(let i=width;i<plane-width;i++)distance[i]=(scratch[i-width]+2*scratch[i]+scratch[i+width])*.25
  }
  const field=new Float32Array(plane*depth)
  for(let z=0;z<depth;z++){
    const d=(z-(depth-1)/2)*step
    for(let i=0;i<plane;i++)field[i+z*plane]=distance[i]+d*d-.001
  }
  const vertices:number[]=[],indices:number[]=[]
  const cells=new Int32Array(field.length)
  const steps=[1,width,plane]
  const offsets=[0,1,width,width+1,plane,plane+1,plane+width,plane+width+1]
  for(let z=0;z<depth-1;z++)for(let y=0;y<height-1;y++)for(let x=0;x<width-1;x++){
    const idx=x+y*width+z*plane
    const inside=field[idx]<0
    let mask=0
    for(let c=0;c<8;c++)if(field[idx+offsets[c]]<0)mask|=1<<c
    if(!mask||mask===255)continue
    let sx=0,sy=0,sz=0,count=0
    for(let axis=0;axis<3;axis++){
      const bit=1<<axis
      for(let c=0;c<8;c++){
        if(c&bit)continue
        const start=idx+offsets[c]
        const a=field[start],b=field[start+steps[axis]]
        if((a<0)===(b<0))continue
        const alpha=a/(a-b)
        sx+=axis===0?alpha:c&1
        sy+=axis===1?alpha:(c>>1)&1
        sz+=axis===2?alpha:(c>>2)&1
        count++
      }
    }
    const v=cells[idx]=vertices.length/3
    vertices.push((x+sx/count-(width-1)/2)*step,(y+sy/count-(height-1)/2)*step,(z+sz/count-(depth-1)/2)*step)
    for(let axis=0;axis<3;axis++){
      if(inside===(field[idx+steps[axis]]<0))continue
      const u=steps[(axis+(inside?1:2))%3],w=steps[(axis+(inside?2:1))%3]
      const prev=cells[idx-u-w]
      indices.push(v,cells[idx-u],prev,v,prev,cells[idx-w])
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  const gradients=new Float32Array(vertices.length)
  const albedo=new Float32Array(vertices.length)
  for(let v=0;v<vertices.length;v+=3){
    const x=vertices[v],y=vertices[v+1],z=vertices[v+2]
    const u=x/step+(width-1)*.5,w=y/step+(height-1)*.5
    const at=Math.floor(u)+Math.floor(w)*width
    const du=u%1,dw=w%1
    const fieldAt=(k:number)=>(1-dw)*((1-du)*distance[k]+du*distance[k+1])+dw*((1-du)*distance[k+width]+du*distance[k+width+1])
    const n=new Vector3(fieldAt(at+1)-fieldAt(at-1),fieldAt(at+width)-fieldAt(at-width),4*z*step).normalize()
    n.toArray(gradients,v)
    const towardCenter=Math.max(0,1-(x*x+y*y)*.52)
    const inner=1-.35*towardCenter*Math.pow(1-Math.abs(n.z),2)
    const face=z>0?Math.exp(-((Math.abs(x)-.424)**2/.023+(y-.09)**2/.036)):0
    const contact=z>0?Math.exp(-(x*x/.025+(y+.078)**2/.003)):0
    const light=inner*(1-.58*face-.37*contact)*(.96+.04*y/1.5)
    albedo.fill(light,v,v+3)
  }
  geometry.setAttribute('normal',new Float32BufferAttribute(gradients,3))
  geometry.setAttribute('color',new Float32BufferAttribute(albedo,3))
  return geometry
}
