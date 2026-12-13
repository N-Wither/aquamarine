import { css } from 'lit'
import { AquamarineElement } from './aquamarine-element.js'

type TooltipPlacement = 'auto' | `${'top' | 'bottom' | 'left' | 'right'}${'' | '-start' | '-end'}`

export class TooltipElement extends AquamarineElement {
  static properties = {
    placement: { type: String },
    trigger: { type: String },
    target: { type: String },
    interactive: { type: Boolean },
    source: { type: String },
    clone: { type: Boolean },
  }

  static styles = [css`
    :host {
      display: contents;
    }
  `]

  declare placement: TooltipPlacement
  declare trigger: string
  declare target?: string
  declare interactive: boolean
  declare source?: string
  declare clone: boolean

  constructor() {
    super()
    this.placement = 'auto'
    this.trigger = 'mouseenter focus'
    this.interactive = false
    this.clone = false
  }

  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }

  protected get targets() {
    if (!this.target) {
      return Array.from(this.children).filter((child) => child.slot !== 'tooltip')
    }

    const root = this.getRootNode() as Document | ShadowRoot
    const targets = Array.from(root.querySelectorAll(this.target))
    return targets.length ? targets : Array.from(this.ownerDocument.querySelectorAll(this.target))
  }

  protected get sourceElement() {
    if (!this.source) return null

    const root = this.getRootNode() as Document | ShadowRoot
    const source = root.querySelector(this.source) ?? this.ownerDocument.querySelector(this.source)
    return source && this.clone ? source.cloneNode(true) as Element : source
  }

  get tooltipContent() {
    return this.querySelector('[slot="tooltip"]')
  }
}
