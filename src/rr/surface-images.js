import * as T from 'three'
import {asset} from './asset.js'

// Half-size base mip on handhelds. These are distant panoramas and the
// architecture atlases, all addressed in continuous UV coordinates.
// Leave road markings, near foliage, signage, paint and instruments alone.
// The number is the width of the reduced file in surface/half, made by
// art/lands/half.py: a phone downloads what it shows, a third of the bytes.
const compact=new Map([['luce.webp',3072],['tramonto.webp',3072],['aretes.webp',4096],['treeline.webp',1024],
  ['villages.webp',1536],['stella.webp',1024],['bridges.webp',768],['forte.webp',768],['tunnels.webp',1024]])

export function handheld(coarse,width,height){
  return !!coarse&&Math.min(width,height)>0&&Math.min(width,height)<=960
}
export function mipSize(file,w,h,small,maxSide){
  let shift=small&&compact.has(file)?1:0
  while(Math.max(w,h)/2**shift>maxSide&&shift<12)shift++
  return [Math.max(1,w>>shift),Math.max(1,h>>shift)]
}

const normal=new T.TextureLoader()
// The atlases keep their logical names; the shipped files are 4:4:4 AVIF, less than half the bytes.
const path=file=>asset('./surface/'+file.replace(/\.(png|webp)$/,'.avif'))
export function materialImage(file,bank){
  if(!bank||!compact.has(file))return normal.loadAsync(path(file))
  return bank.load(file)
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,16))

// Do not use a 2D canvas as a conversion step. Several atlases store
// roughness or occlusion in alpha, independent of the RGB data.
// Retain the reduced source so WebGL can restore it after a context loss.
export class SurfaceImages {
  constructor(touch,index,maxSide,redraw,source=new T.ImageLoader()){
    this.touch=touch
    this.small=touch&&index<=1
    this.maxSide=maxSide||8192
    this.redraw=redraw
    this.source=source
    this.items=[]
  }
  async sample(file,small){
    // Phones fetch the pictures below at the size they are shown in.
    if(small&&compact.has(file)&&this.maxSide>=4096)try{
      const image=await this.source.loadAsync(path('half/'+file))
      if(image.width===compact.get(file))return {image,flipY:true}
    }catch{}
    const original=await this.source.loadAsync(path(file))
    const {width:w,height:h}=original
    const [x,y]=mipSize(file,w,h,small,this.maxSide)
    if((x!==w||y!==h)&&typeof createImageBitmap==='function'){
      try{
        const resized=await createImageBitmap(original,{
          imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none',
          resizeWidth:x,resizeHeight:y,resizeQuality:'high'
        })
        if(resized.width===x&&resized.height===y)return {image:resized,flipY:false}
        resized.close?.()
      }catch{}
    }
    return {image:original,flipY:true}
  }
  async load(file){
    const small=this.small
    const data=await this.sample(file,small)
    const texture=new T.Texture(data.image)
    texture.flipY=data.flipY
    texture.needsUpdate=true
    this.items.push({file,texture,small})
    return texture
  }
  select(index){
    const small=this.touch&&index<=1
    if(small===this.small)return
    this.small=small
    // Scrubbing through presets must not enqueue full texture sets.
    clearTimeout(this.timer)
    this.timer=setTimeout(()=>this.refresh(),550)
  }
  async refresh(){
    if(this.pending)return
    this.pending=true
    try{
      for(;;){
        const small=this.small
        for(const entry of this.items){
          if(small!==this.small)break
          if(entry.small===small)continue
          let data
          try{data=await this.sample(entry.file,small)}
          catch{continue} // Keep the resident version if connectivity drops.
          if(small!==this.small){data.image.close?.();break}
          const t=entry.texture,old=t.image
          t.dispose()
          t.image=data.image
          t.flipY=data.flipY
          t.needsUpdate=true
          entry.small=small
          old.close?.()
          this.redraw?.()
          await tick()
        }
        if(small===this.small)break
      }
    }finally{this.pending=false}
  }
}
