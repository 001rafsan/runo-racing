import {Vector4} from 'three'
import {contactFrame} from './damage-core.js'

// A motorcycle has no large sheet panels to fold. It keeps its shape, falls
// on its side (moto.js) and still throws sparks and chips. This stands in
// for PanelDamage with the same calls and no worker, trim or lens records.
export class FramePanels{
  bike=true
  disposed=false
  damaged=false
  hotScar=new Vector4()
  wave=new Vector4()
  constructor(car){this.car=car}
  get geometry(){return this.car?.shell.geometry}
  advance(){}
  repair(){this.hotScar.set(0,0,0,0);this.damaged=false}
  attach(car){this.car=car;return !this.disposed}
  detach(){this.car=null}
  dispose(){this.disposed=true;this.car=null}
  strike(hit,fresh=true){
    const f=contactFrame(hit)
    if(!fresh)f.settled=true
    this.damaged=true
    return f
  }
}
