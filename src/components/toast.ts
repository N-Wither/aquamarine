import { css, html, nothing, type PropertyValues } from 'lit'
import { AquamarineElement } from './aquamarine-element.js'
import './icon.js'

export interface ToastOptions {
  type?: 'info' | 'warn' | 'error' | 'success'
  position?: 'top-left' | 'top' | 'top-right' | 'left' | 'right' | 'bottom-left' | 'bottom' | 'bottom-right'
  /** Milliseconds. Set to zero to keep the toast open. */
  duration?: number
  icon?: string
  closable?: boolean
}

export class AqToastElement extends AquamarineElement {
  static properties = {
    type: { reflect: true },
    position: { reflect: true },
    duration: { type: Number },
    icon: {},
    closable: { type: Boolean }
  }

  declare type?: ToastOptions['type']
  declare position: NonNullable<ToastOptions['position']>
  declare duration: number
  declare icon?: string
  declare closable: boolean

  constructor() {
    super()
    this.position = 'top'
    this.duration = 3000
    this.closable = false
  }

  static styles = css`
    :host {
      --edge: var(--toast-edge, 1rem);
      --gap: var(--toast-gap, .5rem);
      --stack: 0px;
      --distance: calc(100% + var(--edge) + var(--stack, 0px));
      --x: 0px;
      --y: 0px;
      position: fixed;
      z-index: var(--toast-z-index, 10000);
      max-width: min(var(--toast-width, 26rem), 100vw - 2 * var(--edge));
      transform: translateY(var(--stack));
      transition-property: transform;
      /* Override the global * duration on the shadow host. */
      transition-duration: var(--toast-stack-duration, .24s) !important;
      transition-timing-function: var(--toast-stack-easing, cubic-bezier(.22, 1, .36, 1));
    }
    :host([position^=top]) {
      top: var(--edge);
      --y: calc(-1 * var(--distance));
    }
    :host([position^=bottom]) {
      bottom: var(--edge);
      transform: translateY(calc(-1 * var(--stack)));
      --y: var(--distance);
    }
    :host([position$=left]) { left: var(--edge); --x: calc(-100% - var(--edge)); }
    :host([position$=right]) { right: var(--edge); --x: calc(100% + var(--edge)); }
    :host([position=top]), :host([position=bottom]) {
      left: 50%;
      translate: -50% 0;
      width: max-content;
    }
    :host([position=left]), :host([position=right]) {
      top: 50%;
      translate: 0 -50%;
    }
    :host([type=info]) { --accent: var(--accent-info-color); }
    :host([type=warn]) { --accent: var(--accent-warn-color); }
    :host([type=error]) { --accent: var(--accent-danger-color); }
    :host([type=success]) { --accent: var(--accent-safe-color); }
    [part=panel] {
      display: flex;
      align-items: center;
      gap: var(--gap);
      padding: var(--toast-padding, .75rem 1rem);
      overflow-wrap: anywhere;
      background: var(--accent, var(--element-background-color));
      color: var(--text-color);
      box-shadow: var(--generic-box-shadow);
      transition: translate var(--toast-enter-duration, .28s)
        var(--toast-enter-easing, cubic-bezier(.22, 1, .36, 1));
    }
    :host(:is([type=info],[type=warn],[type=error],[type=success])) [part=panel] {
      color: var(--text-color-on-accent);
    }
    @starting-style {
      [part=panel] { translate: var(--x) var(--y); }
    }
    :host([closing]) [part=panel] {
      translate: var(--x) var(--y);
      transition-duration: var(--toast-exit-duration, .18s);
      transition-timing-function: var(--toast-exit-easing, cubic-bezier(.4, 0, 1, 1));
    }
    @media (prefers-reduced-motion: reduce) {
      :host, [part=panel] { transition: none; }
    }
    slot[name=icon] {
      font-size: var(--toast-icon-size, 1.5em);
      line-height: 1;
    }
    button {
      --target: var(--toast-close-target, 2.75rem);
      display: grid;
      place-items: center;
      min-inline-size: var(--target);
      min-block-size: var(--target);
      margin-block: -.5rem;
      margin-inline-end: -.5rem;
      padding: 0;
      border: none;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: var(--toast-close-size, 1.75em);
      line-height: 1;
      cursor: pointer;
      transition-duration: var(--transition-time-fast, 0.2s);
    }
    button:hover { background: var(--element-hover-background-color); }
  `

  static #active = new Set<AqToastElement>()
  static #layout() {
    for (const group of Map.groupBy(this.#active, item => item.position).values()) {
      const centered = ['left', 'right'].includes(group[0].position)
      const heights = group.map(item => item.offsetHeight)
      let offset = centered ? -heights.reduce((a, b) => a + b, 0) / 2 : 0
      group.forEach((item, i) => {
        const gaps = centered ? i - (group.length - 1) / 2 : i
        const pixels = offset + (centered ? heights[i] / 2 : 0)
        item.style.setProperty('--stack', `calc(${pixels}px + ${gaps} * var(--gap))`)
        offset += heights[i]
      })
    }
  }
  static #observer = new ResizeObserver(() => AqToastElement.#layout())
  #timer?: number

  override connectedCallback() {
    super.connectedCallback()
    this.removeAttribute('closing')
    AqToastElement.#active.add(this)
    AqToastElement.#observer.observe(this)
    this.requestUpdate('duration')
  }

  override disconnectedCallback() {
    clearTimeout(this.#timer)
    AqToastElement.#observer.unobserve(this)
    AqToastElement.#active.delete(this)
    AqToastElement.#layout()
    super.disconnectedCallback()
  }

  override updated(changed: PropertyValues<this>) {
    if (!this.isConnected) return
    if (changed.has('position')) AqToastElement.#layout()
    if (changed.has('duration')) {
      clearTimeout(this.#timer)
      if (this.duration > 0) this.#timer = window.setTimeout(() => this.close(), this.duration)
    }
  }

  async close() {
    if (!this.isConnected || this.hasAttribute('closing')) return
    clearTimeout(this.#timer)
    this.setAttribute('closing', '')
    const animations = this._$('[part=panel]')?.getAnimations() ?? []
    await Promise.allSettled(animations.map(animation => animation.finished))
    if (this.hasAttribute('closing')) this.remove()
  }

  override render() {
    return html`<div part="panel">
      <slot name="icon">${this.icon ? html`<aq-icon .name=${this.icon}></aq-icon>` : nothing}</slot>
      <div role=${this.type === 'error' ? 'alert' : 'status'}><slot></slot></div>
      ${this.closable ? html`<button part="close" type="button" aria-label="Close" @click=${this.close}>&times;</button>` : nothing}
    </div>`
  }
}

customElements.define('aq-toast', AqToastElement)

export function toast(message: string, options: ToastOptions = {}) {
  const element = document.createElement('aq-toast')
  Object.assign(element, options)
  element.textContent = message
  document.body.append(element)
  return element
}

declare global {
  interface HTMLElementTagNameMap {
    'aq-toast': AqToastElement
  }
  interface Window {
    toast: typeof toast
  }
}

window.toast = toast
