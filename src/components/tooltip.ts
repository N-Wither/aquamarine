import { html, css } from 'lit'
import { TooltipElement } from './tooltip-base.js'

declare global {
  interface Document {
    createElement(tagName: 'aq-tooltip', options?: ElementCreationOptions): AqTooltipElement
  }
  interface HTMLElementTagNameMap {
    'aq-tooltip': AqTooltipElement
  }
}

const placementAreas = {
  auto: 'top',
  left: 'left',
  'left-start': 'left span-bottom',
  'left-end': 'left span-top',
  right: 'right',
  'right-start': 'right span-bottom',
  'right-end': 'right span-top',
  top: 'top',
  'top-start': 'top span-right',
  'top-end': 'top span-left',
  bottom: 'bottom',
  'bottom-start': 'bottom span-right',
  'bottom-end': 'bottom span-left',
} as const

class AnchorTooltipElement extends TooltipElement {
  static override styles = [
    ...TooltipElement.styles,
    css`
      :host {
        --aq-tooltip-gap: 0.5rem;
        --aq-tooltip-padding: 0.3rem 0.5rem;
        --aq-tooltip-max-width: calc(100vw - 2 * 0.5rem);
        --aq-tooltip-font-size: 1rem;
        --aq-tooltip-line-height: 1.5;
        --aq-tooltip-fade-duration: 0.2s;
      }

      .tooltip {
        --_gap: var(--aq-tooltip-gap, 8px);

        position: fixed;
        position-anchor: auto;
        position-visibility: anchors-visible;
        inset: auto;
        margin: var(--_gap);
        border: 0;
        padding: var(--aq-tooltip-padding, 5px 9px);
        box-sizing: border-box;
        width: max-content;
        max-width: var(--aq-tooltip-max-width, calc(100vw - 2 * var(--_gap)));
        overflow-wrap: anywhere;
        font: inherit;
        font-size: var(--aq-tooltip-font-size, 16px);
        line-height: var(--aq-tooltip-line-height, 1.5);
        background: var(--element-background-color);
        color: var(--text-color);
        box-shadow: var(--generic-box-shadow);
        opacity: 0;
        pointer-events: none;
        transition-property: opacity, display, overlay;
        transition-duration: var(--aq-tooltip-fade-duration, 150ms);
        transition-timing-function: ease;
        transition-behavior: allow-discrete;
      }

      .tooltip:popover-open {
        opacity: 1;
      }

      .tooltip.interactive:popover-open {
        pointer-events: auto;
      }

      @starting-style {
        .tooltip:popover-open {
          opacity: 0;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .tooltip {
          transition-duration: 0s;
        }
      }
    `,
  ]

  #listeners?: AbortController
  #active?: HTMLElement
  #hideTimer?: ReturnType<typeof setTimeout>
  #restoreSource?: () => void

  get #popover() {
    return this._$<HTMLDivElement>('.tooltip')
  }

  override render() {
    return html`
      ${this.target ? null : html`<slot></slot>`}
      <div
        class=${this.interactive ? 'tooltip interactive' : 'tooltip'}
        popover="manual"
        role="tooltip"
        @mouseenter=${this.#cancelHide}
        @mouseleave=${this.#scheduleHide}
        @focusin=${this.#cancelHide}
        @focusout=${this.#scheduleHide}
      >
        <div class="source"></div>
        ${this.source ? null : html`
          <slot name="tooltip">${this.target ? html`<slot></slot>` : null}</slot>
        `}
      </div>
    `
  }

  override updated() {
    if (this.isConnected) this.#bind()
  }

  override disconnectedCallback() {
    this.#reset()
    super.disconnectedCallback()
  }

  #reset() {
    this.#listeners?.abort()
    this.#hide()
    this.#restoreSource?.()
    this.#restoreSource = undefined
  }

  #bind() {
    if (!this.isConnected) return
    this.#reset()
    const popover = this.#popover
    if (!popover) return

    const area = placementAreas[this.placement] ?? placementAreas.auto
    const side = area.split(' ')[0] as 'top' | 'bottom' | 'left' | 'right'
    const opposite = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[side]
    const fallbacks = new Set([area.replace(side, opposite), 'top', 'bottom', 'right', 'left'])
    fallbacks.delete(area)
    popover.style.setProperty('position-area', area)
    popover.style.setProperty('position-try-fallbacks', [...fallbacks].join(', '))

    const source = this.sourceElement
    const container = this._$<HTMLDivElement>('.source')
    if (source && container && source !== this && !source.contains(this)) {
      const placeholder = this.ownerDocument.createComment('aq-tooltip source')
      source.before(placeholder)
      container.append(source)
      this.#restoreSource = () => {
        if (source.parentNode === container && placeholder.parentNode) placeholder.replaceWith(source)
        else {
          if (source.parentNode === container) source.remove()
          placeholder.remove()
        }
      }
    }

    this.#listeners = new AbortController()
    const options = { signal: this.#listeners.signal }
    const triggers = new Set(this.trigger?.match(/\S+/g))
    for (const target of this.targets) {
      if (!(target instanceof HTMLElement)) continue
      for (const event of triggers) {
        if (event === 'manual') continue
        target.addEventListener(event, () => {
          if (event === 'click' && this.#active === target) this.#hide()
          else this.#show(target)
        }, options)
      }
      if (triggers.has('mouseenter')) {
        target.addEventListener('mouseleave', this.#scheduleHide, options)
      }
      if (triggers.has('focus')) {
        target.addEventListener('blur', this.#scheduleHide, options)
      }
      if (triggers.has('focusin')) {
        target.addEventListener('focusout', this.#scheduleHide, options)
      }
    }
    this.ownerDocument.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.#hide()
    }, options)
    if (triggers.has('click')) {
      this.ownerDocument.addEventListener('pointerdown', (event) => {
        const path = event.composedPath()
        if (this.#active && !path.includes(this.#active) && !path.includes(popover)) this.#hide()
      }, options)
    }
  }

  #show(target: HTMLElement) {
    this.#cancelHide()
    if (this.#active === target) return
    this.#hide()
    const popover = this.#popover
    if (!popover || !target.isConnected) return
    popover.showPopover({ source: target })
    if (popover.matches(':popover-open')) this.#active = target
  }

  #hide() {
    this.#cancelHide()
    this.#active = undefined
    const popover = this.#popover
    if (popover?.matches(':popover-open')) popover.hidePopover()
  }

  #cancelHide = () => {
    clearTimeout(this.#hideTimer)
  }

  #scheduleHide = () => {
    this.#cancelHide()
    if (!this.interactive) {
      this.#hide()
      return
    }

    this.#hideTimer = setTimeout(() => {
      if (!this.#popover?.matches(':hover, :focus-within') &&
          !this.#active?.matches(':hover, :focus-within')) this.#hide()
    }, 120)
  }
}

const supportsAnchorPositioning =
  CSS.supports('position-area', 'top span-right') &&
  CSS.supports('position-anchor', 'auto') &&
  CSS.supports('position-try-fallbacks', 'bottom, right') &&
  CSS.supports('position-visibility', 'anchors-visible') &&
  typeof HTMLElement.prototype.showPopover === 'function' &&
  typeof ToggleEvent !== 'undefined' && 'source' in ToggleEvent.prototype

export type AqTooltipElement = TooltipElement
export let AqTooltipElement: typeof TooltipElement

function registerTooltip(implementation: typeof TooltipElement) {
  AqTooltipElement = implementation
  customElements.define('aq-tooltip', implementation)
}

if (supportsAnchorPositioning) {
  registerTooltip(AnchorTooltipElement)
} else {
  void import('./tooltip-legacy.js').then(({ LegacyTooltipElement }) => {
    registerTooltip(LegacyTooltipElement)
  })
}
