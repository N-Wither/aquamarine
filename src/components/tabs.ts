import { css, html } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { AquamarineElement } from './aquamarine-element.js'

export interface AqTabChangeDetail {
  selected: string | null
  previousSelected: string | null
}

const generatedValues = new WeakMap<AqTabsPartElement, string>()

class AqTabsPartElement extends AquamarineElement {
  #internals = this.attachInternals()

  get selected(): boolean {
    return this.#internals.states.has('selected')
  }

  set selected(value: boolean) {
    if (value) this.#internals.states.add('selected')
    else this.#internals.states.delete('selected')
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    if (!(this.parentElement instanceof AqTabsElement)) this.selected = false
  }

  get value(): string | null {
    return this.getAttribute('value') ?? generatedValues.get(this) ?? null
  }

  set value(value: string | null) {
    if (value === null) this.removeAttribute('value')
    else this.setAttribute('value', value)
  }

  protected override render() {
    return html`<slot></slot>`
  }
}

/** Supplies the contents of a tab button. */
export class AqTabsLabelElement extends AqTabsPartElement {}

/** Supplies the contents of a tab panel. */
export class AqTabsPanelElement extends AqTabsPartElement {}

interface TabSlots {
  label: string
  panel: string
}

/** Pairs direct aq-tabs-label and aq-tabs-panel children by value. */
export class AqTabsElement extends AquamarineElement {
  static properties = {
    orientation: { type: String, reflect: true },
    selected: { type: String, reflect: true },
    label: { type: String },
  }

  declare orientation: 'horizontal' | 'vertical'
  declare selected: string | null
  declare label: string

  #tabs = new Map<string, TabSlots>()
  #active: string | null = null
  #hasUpdatedSelection = false
  #observer = new MutationObserver(records => {
    if (records.some(({ type, target }) =>
      type === 'childList' ? target === this : target.parentNode === this
    )) {
      this.#readTabs()
    }
  })

  constructor() {
    super()
    this.orientation = 'horizontal'
    this.selected = null
    this.label = 'Tabs'
  }

  override connectedCallback() {
    super.connectedCallback()
    this.#observer.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['value'],
    })
    this.#readTabs()
  }

  override disconnectedCallback() {
    this.#observer.disconnect()
    super.disconnectedCallback()
  }

  #readTabs() {
    const children = Array.from(this.children)
    const labels = children.filter(child => child instanceof AqTabsLabelElement)
    const panels = children.filter(child => child instanceof AqTabsPanelElement)
    const reserved = new Set([...labels, ...panels].map(child => child.getAttribute('value')))
    const labelSlots = this.#assignSlots(labels, 'label', reserved)
    const panelSlots = this.#assignSlots(panels, 'panel', reserved)

    this.#tabs.clear()
    for (const [value, label] of labelSlots) {
      const panel = panelSlots.get(value)
      if (panel !== undefined) this.#tabs.set(value, { label, panel })
    }
    this.requestUpdate()
  }

  #assignSlots(children: AqTabsPartElement[], prefix: string, reserved: Set<string | null>) {
    const slots = new Map<string, string>()
    let nextValue = 1

    for (const [index, child] of children.entries()) {
      let value = child.getAttribute('value')
      if (value === null) {
        while (reserved.has(String(nextValue))) nextValue++
        value = String(nextValue++)
        generatedValues.set(child, value)
      } else {
        generatedValues.delete(child)
      }

      const slot = `${prefix}-${index}`
      child.slot = slot
      if (!slots.has(value)) slots.set(value, slot)
    }

    return slots
  }

  protected override updated() {
    const previousSelected = this.#active
    this.#active = this.#getActive()
    const slots = this.#active === null ? undefined : this.#tabs.get(this.#active)
    for (const child of this.children) {
      if (child instanceof AqTabsPartElement) {
        child.selected = child.slot === slots?.label || child.slot === slots?.panel
      }
    }
    if (this.#hasUpdatedSelection && previousSelected !== this.#active) {
      this.dispatchEvent(new CustomEvent<AqTabChangeDetail>('tab-change', {
        detail: { selected: this.#active, previousSelected },
        bubbles: true,
        composed: true,
      }))
    }
    this.#hasUpdatedSelection = true
  }

  #getActive() {
    return this.selected !== null && this.#tabs.has(this.selected)
      ? this.selected
      : this.#tabs.keys().next().value ?? null
  }

  #handleKeydown(event: KeyboardEvent, index: number) {
    const vertical = this.orientation === 'vertical'
    const rtl = !vertical && this.matches(':dir(rtl)')
    const nextKey = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight'
    const previousKey = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft'
    const names = Array.from(this.#tabs.keys())
    let next: number

    if (event.key === nextKey) next = (index + 1) % names.length
    else if (event.key === previousKey) next = (index + names.length - 1) % names.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = names.length - 1
    else return

    event.preventDefault()
    this.selected = names[next]
    this._$<HTMLButtonElement>(`#tab-${next}`)?.focus()
  }

  protected override render() {
    const tabs = Array.from(this.#tabs)
    const active = this.#getActive()

    return html`
      <div class="base" part="base">
        <div class="tab-list" part="tab-list" role="tablist" aria-label=${this.label}
          aria-orientation=${this.orientation === 'vertical' ? 'vertical' : 'horizontal'}>
          ${repeat(tabs, ([name]) => name, ([name, slots], index) => html`
            <button type="button" part=${name === active ? 'tab tab-active' : 'tab'} role="tab" id="tab-${index}"
              aria-controls="panel-${index}" aria-selected=${name === active}
              tabindex=${name === active ? 0 : -1}
              @click=${() => { this.selected = name }}
              @keydown=${(event: KeyboardEvent) => this.#handleKeydown(event, index)}>
              <slot name=${slots.label}></slot>
            </button>
          `)}
        </div>
        <div class="panels">
          ${repeat(tabs, ([name]) => name, ([name, slots], index) => html`
            <div part="panel" role="tabpanel" id="panel-${index}" aria-labelledby="tab-${index}"
              tabindex="0" ?hidden=${name !== active}>
              <slot name=${slots.panel}></slot>
            </div>
          `)}
        </div>
      </div>
    `
  }

  static styles = css`
    :host {
      --aq-tabs-accent: var(--accent-color, var(--generic-accent-color, #0dbeb6));
      --aq-tabs-active-text: #111;
      --aq-tabs-padding: 0.65rem 1rem;
      --aq-tabs-divider-size: 0.1rem;
      --aq-tabs-focus-size: 2px;
      --aq-tabs-duration: 160ms;
      --aq-tabs-panel-offset: 0.25rem;
      display: block;
    }

    .base {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
    }

    .tab-list {
      display: flex;
      overflow: auto;
      border-block-end: var(--aq-tabs-divider-size) solid var(--aq-tabs-accent);
    }

    button {
      flex: none;
      font: inherit;
      color: inherit;
      background: transparent;
      border: 0;
      padding: var(--aq-tabs-padding);
      cursor: pointer;
      transition: background-color var(--aq-tabs-duration) ease, color var(--aq-tabs-duration) ease;
    }

    button:hover {
      color: var(--aq-tabs-accent);
    }

    button[aria-selected='true'] {
      background-color: var(--aq-tabs-accent);
      color: var(--aq-tabs-active-text);
    }

    @media (forced-colors: active) {
      button[aria-selected='true'] {
        forced-color-adjust: none;
        background-color: Highlight;
        color: HighlightText;
      }
    }

    :focus-visible {
      outline: var(--aq-tabs-focus-size) solid currentColor;
      outline-offset: calc(-1 * var(--aq-tabs-focus-size));
    }

    :host([orientation='vertical']) .base {
      grid-template-columns: fit-content(45%) minmax(0, 1fr);
    }

    :host([orientation='vertical']) .tab-list {
      flex-direction: column;
      border-block-end: 0;
      border-inline-end: var(--aq-tabs-divider-size) solid var(--aq-tabs-accent);
    }

    :host([orientation='vertical']) button {
      text-align: start;
      overflow-wrap: anywhere;
    }

    [role='tabpanel'] {
      padding: var(--aq-tabs-padding);
    }

    [role='tabpanel']:not([hidden]) {
      animation: panel-enter var(--aq-tabs-duration) ease-out;
    }

    @keyframes panel-enter {
      from { opacity: 0; translate: 0 var(--aq-tabs-panel-offset); }
    }

    @media (prefers-reduced-motion: reduce) {
      button { transition: none; }
      [role='tabpanel']:not([hidden]) { animation: none; }
    }
  `
}

customElements.define('aq-tabs-label', AqTabsLabelElement)
customElements.define('aq-tabs-panel', AqTabsPanelElement)
customElements.define('aq-tabs', AqTabsElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-tabs': AqTabsElement
    'aq-tabs-label': AqTabsLabelElement
    'aq-tabs-panel': AqTabsPanelElement
  }
}
