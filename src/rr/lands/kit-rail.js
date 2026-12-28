// Coaches for the railway on the viaduct, in our own colours.
import {Form,MATT,STEEL,GLASS,LAMP} from './form.js'
const {abs,min,max}=Math
// 19.4 m over the couplers, floor 1.1 m above the rail. nose: a cab end
// towards -z. fast: a long smooth nose.
export function coach(nose,fast,skin,band,line){
  const f=new Form(),L=9.6,W=1.62
  const side=[[W*.86,.42],[W,.95],[W*1.03,1.5],[W*1.03,1.95],[W*.98,2.75],[W*.80,3.35],[W*.42,3.66],[0,3.74]]
  const ring=(k,drop,back)=>side.map(([x,y])=>[x*k,.42+(y-.42)*drop,back])
  // Cross-sections from the cab to the other end.
  const cuts=nose?(fast?[[.30,.26,-L],[.52,.42,-L+.6],[.76,.62,-L+1.9],[.93,.84,-L+3.6],[1,1,-L+5.6]]:[[.90,.86,-L],[.97,.97,-L+.35],[1,1,-L+.9]]):[[1,1,-L]]
  const rows=[...cuts.map(([k,d,z])=>ring(k,d,z)),ring(1,1,L)]
  for(const s of [-1,1])for(let j=1;j<rows.length;j++)for(let i=1;i<side.length;i++){
    const P=(r,q)=>[s*r[q][0],r[q][1],r[q][2]]
    const [a,b,c,d]=[P(rows[j-1],i-1),P(rows[j],i-1),P(rows[j],i),P(rows[j-1],i)]
    f.paint(i===2?band:i===1?[.30,.31,.33]:i===5||i===6||i===7?skin.map(v=>v*.92):skin,STEEL)
    if(s>0)f.quad(b,a,d,c);else f.quad(a,b,c,d)
  }
  // Windows, doors and the line of colour above them.
  const from=nose?(fast?-L+6.2:-L+1.7):-L+.7
  for(const s of [-1,1]){
    f.paint([.06,.08,.10],GLASS)
    const n=6,step=(L-.6-from)/n
    for(let i=0;i<n;i++){
      const z=from+step*(i+.5),w=step*.36,x=s*(W*1.03+.012),X=s*(W*.99+.012)
      f.quad([x,1.75,z+s*w],[x,1.75,z-s*w],[X,2.62,z-s*w],[X,2.62,z+s*w])
    }
    f.paint(line,MATT);{const x=s*(W*.96+.02);f.quad([x,2.80,L],[x,2.80,from-.6],[x-s*.07,2.98,from-.6],[x-s*.07,2.98,L])}
    f.paint([.40,.42,.44],STEEL);for(const z of [from+step*1.5-step/2,from+step*4.5-step/2])for(const e of [-.62,0,.62])f.box(s*W*1.035,.95,z+e,.02,1.95,.03,{sides:'lr'})
  }
  if(nose){
    f.paint([.05,.07,.09],GLASS)
    if(fast)f.quad([-.62,2.12,-L+2.55],[.62,2.12,-L+2.55],[.85,2.98,-L+3.9],[-.85,2.98,-L+3.9])
    else{f.quad([1.2,1.62,-L-.02],[-1.2,1.62,-L-.02],[-1.05,2.75,-L-.02],[1.05,2.75,-L-.02]);f.paint(band,MATT).quad([1.35,1.0,-L-.02],[-1.35,1.0,-L-.02],[-1.3,1.4,-L-.02],[1.3,1.4,-L-.02])}
    f.paint([1,.97,.88],LAMP);for(const s of [-1,1])f.box(s*(fast?.42:1.02),fast?.72:1.1,-L+(fast?.32:-.03),.28,.14,.06,{sides:'f'})
  }
  f.paint([.12,.12,.13],MATT).box(0,-.05,0,2.5,.5,2*L-3)
  for(const z of [-6.6,6.6])for(const s of [-1,1])for(const e of [-1.05,1.05])f.tube([[s*.72-.06,-.05+.38-.33,z+e,.38],[s*.72+.06,-.05+.38-.33,z+e,.38]],10,{cap:true})
  f.paint([.45,.47,.48],STEEL).box(0,3.72,2,1.5,.32,4.2)
  if(!nose){f.paint([.35,.36,.37],STEEL);f.bar([-.7,3.8,-3],[-.05,4.6,-2.2],.05);f.bar([.7,3.8,-3],[.05,4.6,-2.2],.05);f.bar([-.05,4.6,-2.2],[-.05,5.0,-3.1],.05);f.bar([-.8,5.0,-3.1],[.8,5.0,-3.1],.07)}
  return f
}
export const COACH=19.4
export const liveries={
  alp:[true,[.90,.91,.92],[.90,.91,.92],[.88,.36,.50]],
  city:[false,[.66,.69,.71],[.02,.38,.26],[.78,.10,.14]]
}
