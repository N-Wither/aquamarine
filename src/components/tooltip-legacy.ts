import { html, css } from 'lit'
import tippy from 'tippy.js'
import type { Instance } from 'tippy.js'
import { TooltipElement } from './tooltip-base.js'

const tooltipStyle = css`
  .tippy-box[data-theme~='aquamarine'] {
    background: var(--element-background-color);
    color: var(--text-color);
    border-radius: 0;
    box-shadow: var(--generic-box-shadow);
  }
  .tippy-box[data-theme~='aquamarine'] .tippy-arrow {
    color: var(--element-background-color);
  }
  .tippy-box[data-theme~='aquamarine'] .tippy-arrow::before {
    filter: drop-shadow(var(--generic-box-shadow));
  }
  .tippy-box[data-animation='fade'][data-state='hidden'] {
    opacity: 0;
  }
  [data-tippy-root] {
    max-width: calc(100vw - 10px);
  }
  .tippy-box {
    position: relative;
    background-color: #333;
    color: #fff;
    border-radius: 4px;
    font-size: 14px;
    line-height: 1.4;
    white-space: normal;
    outline: 0;
    transition-property: transform, visibility, opacity;
  }
  .tippy-box[data-placement^='top'] > .tippy-arrow {
    bottom: 0;
  }
  .tippy-box[data-placement^='top'] > .tippy-arrow:before {
    bottom: -7px;
    left: 0;
    border-width: 8px 8px 0;
    border-top-color: initial;
    transform-origin: center top;
  }
  .tippy-box[data-placement^='bottom'] > .tippy-arrow {
    top: 0;
  }
  .tippy-box[data-placement^='bottom'] > .tippy-arrow:before {
    top: -7px;
    left: 0;
    border-width: 0 8px 8px;
    border-bottom-color: initial;
    transform-origin: center bottom;
  }
  .tippy-box[data-placement^='left'] > .tippy-arrow {
    right: 0;
  }
  .tippy-box[data-placement^='left'] > .tippy-arrow:before {
    border-width: 8px 0 8px 8px;
    border-left-color: initial;
    right: -7px;
    transform-origin: center left;
  }
  .tippy-box[data-placement^='right'] > .tippy-arrow {
    left: 0;
  }
  .tippy-box[data-placement^='right'] > .tippy-arrow:before {
    left: -7px;
    border-width: 8px 8px 8px 0;
    border-right-color: initial;
    transform-origin: center right;
  }
  .tippy-box[data-inertia][data-state='visible'] {
    transition-timing-function: cubic-bezier(0.54, 1.5, 0.38, 1.11);
  }
  .tippy-arrow {
    width: 16px;
    height: 16px;
    color: #333;
  }
  .tippy-arrow:before {
    content: '';
    position: absolute;
    border-color: transparent;
    border-style: solid;
  }
  .tippy-content {
    position: relative;
    padding: 5px 9px;
    z-index: 1;
  }
`

document.adoptedStyleSheets.push(tooltipStyle.styleSheet!)

export class LegacyTooltipElement extends TooltipElement {
  #instances: Instance[] = []
  #restoreSource?: () => void

  override render() {
    return this.target ? null : html`<slot></slot><slot name="tooltip" hidden></slot>`
  }

  override updated() {
    if (!this.isConnected) return
    this.#destroy()
    const source = this.sourceElement ?? this.tooltipContent
    const placeholder = source?.parentNode ? this.ownerDocument.createComment('aq-tooltip source') : null
    if (source && placeholder) source.before(placeholder)

    const targets = this.targets
    this.#instances = targets.map((target, index) => tippy(target, {
      placement: this.placement,
      trigger: this.trigger,
      appendTo: () => this.ownerDocument.body,
      interactive: this.interactive,
      theme: 'aquamarine',
      content: source ? index === 0 ? source : source.cloneNode(true) as Element : this.target ? this.innerHTML : '',
      allowHTML: true,
    }))
    this.#restoreSource = () => {
      if (source && placeholder?.parentNode) placeholder.replaceWith(source)
    }
  }

  override disconnectedCallback() {
    this.#destroy()
    super.disconnectedCallback()
  }

  #destroy() {
    this.#instances.forEach((instance) => instance.destroy())
    this.#instances = []
    this.#restoreSource?.()
    this.#restoreSource = undefined
  }

  override get tooltipContent() {
    return this.#instances[0]?.popper.querySelector('[slot="tooltip"]') ?? super.tooltipContent
  }
}
