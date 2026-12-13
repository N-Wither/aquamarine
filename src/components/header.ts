import { css, html } from 'lit'
import { AquamarineElement } from './aquamarine-element.js'

export class AqPageHeaderElement extends AquamarineElement {
  static override properties = {
    hasNavigation: { state: true },
    navigationOpen: { type: Boolean, attribute: 'navigation-open', reflect: true },
  }

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'watchscroll']
  }

  static styles = css`
:host {
  --header-height: 3.6rem;
  --header-shrinked-height: 2.8rem;
  --header-current-height: var(--header-height);
  --header-top: 0;
  --header-width: 100vw;
  --header-full-height: 100%;
  --header-content-gap: 1rem;
  --header-content-padding-inline: 0.5rem;
  --header-shadow-color: #00000033;
  --header-shadow-offset: 0.2rem;
  --header-shadow-blur: 0.4rem;
  --header-background-color: white;
  --header-nav-drawer-width: 20rem;
  --header-nav-drawer-padding: 0rem;
  --header-nav-backdrop-color: rgb(0 0 0 / 45%);
  --header-nav-overlay-z-index: 1001;
  --header-nav-drawer-duration: var(--transition-time-fast, 0.2s);
  --header-nav-drawer-ease-in: cubic-bezier(0.16, 1, 0.3, 1);
  --header-nav-drawer-ease-out: cubic-bezier(0.4, 0, 0.7, 0.5);
  --header-nav-toggle-size: 2rem;
  --content-top-border: var(--border-width-normal) solid var(--generic-accent-color);
}

:host {
  display: block;
  position: sticky;
  z-index: 99;
  top: var(--header-top);
  width: var(--header-width);
  box-sizing: border-box;
  height: var(--header-current-height);
  box-shadow: var(--generic-box-shadow, var(--header-shadow-color) var(--header-shadow-offset) var(--header-shadow-offset) var(--header-shadow-blur));
  background-color: var(--element-background-color, var(--header-background-color));
  transition: height var(--transition-time-medium, 0.5s);
  border-top: var(--content-top-border);
}

:host([shrinked]) {
  --header-current-height: var(--header-shrinked-height);
}

header {
  height: var(--header-full-height);
}

[part=header-content] {
  display: flex;
  gap: var(--header-content-gap);
  height: var(--header-full-height);
  padding-inline: var(--header-content-padding-inline);
}

slot[name=title] {
  display: flex;
  align-items: center;
}

[part=nav-toggle] {
  display: none;
  transition: var(--transition-time-fast);
}

[part=nav-backdrop] {
  display: none;
}

.nav-drawer-viewport,
[part=nav-drawer] {
  display: contents;
}

.icon {
  font-family: var(--icon-font);
}

@media (width <= 48rem) {
  :host([navigation-open]) {
    z-index: var(--header-nav-overlay-z-index);
  }

  [part=nav-toggle]:not([hidden]) {
    display: grid;
    place-items: center;
    align-self: center;
    margin-inline-start: auto;
    inline-size: var(--header-nav-toggle-size);
    block-size: var(--header-nav-toggle-size);
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
    font-size: 1.5rem;
    height: 100%;
    aspect-ratio: 1 / 1;
    width: calc-size(auto, size);
  }

  [part=nav-toggle]:is(:hover, :focus-within) {
    background-color: var(--element-hover-background-color);
  }

  .nav-drawer-viewport {
    display: flex;
    justify-content: end;
    position: absolute;
    inset-block-start: 100%;
    inset-inline: 0;
    block-size: max(0px, calc(100dvh - var(--header-top) - var(--header-current-height)));
    transition: block-size var(--transition-time-medium, 0.5s);
    overflow-x: clip;
    pointer-events: none;
    height: calc(100vh - var(--header-current-height));
  }

  [part=nav-backdrop] {
    display: block;
    position: absolute;
    inset: 0;
    background-color: var(--header-nav-backdrop-color);
    opacity: 0;
  }

  :host([navigation-open]) [part=nav-backdrop] {
    opacity: 1;
    pointer-events: auto;
  }

  [part=nav-drawer] {
    display: none;
    position: relative;
    interactivity: inert;
    box-sizing: border-box;
    inline-size: min(100%, var(--header-nav-drawer-width));
    overflow: auto;
    overscroll-behavior: contain;
    padding: var(--header-nav-drawer-padding);
    background-color: var(--element-background-color, var(--header-background-color));
    box-shadow: var(--generic-box-shadow, var(--header-shadow-color) var(--header-shadow-offset) var(--header-shadow-offset) var(--header-shadow-blur));
  }

  [part=nav-drawer][data-open] {
    display: block;
    interactivity: auto;
    pointer-events: auto;
  }

  ::slotted(nav[slot=nav]) {
    flex-direction: column;
  }
}

@media (width <= 48rem) and (prefers-reduced-motion: no-preference) {
  [part=nav-backdrop] {
    transition: opacity var(--header-nav-drawer-duration) ease-out;
  }

  [part=nav-drawer] {
    --header-nav-drawer-offset: 100%;
    --header-nav-drawer-easing: var(--header-nav-drawer-ease-out);

    translate: var(--header-nav-drawer-offset);
    transition:
      translate var(--header-nav-drawer-duration) var(--header-nav-drawer-easing),
      display var(--header-nav-drawer-duration) allow-discrete;
  }

  [part=nav-drawer]:dir(rtl) {
    --header-nav-drawer-offset: -100%;
  }

  [part=nav-drawer][data-open] {
    --header-nav-drawer-easing: var(--header-nav-drawer-ease-in);

    translate: 0;
  }

  @starting-style {
    [part=nav-drawer][data-open] {
      translate: var(--header-nav-drawer-offset);
    }
  }
}
  `

  declare private hasNavigation: boolean
  declare private navigationOpen: boolean

  private scrollWindow: Window | null = null

  constructor() {
    super()
    this.hasNavigation = false
    this.navigationOpen = false
  }

  private updateNavigation(event: Event): void {
    const slot = event.currentTarget as HTMLSlotElement
    this.hasNavigation = slot.assignedElements().length > 0
    if (!this.hasNavigation) this.navigationOpen = false
  }

  private toggleNavigation(): void {
    this.navigationOpen = !this.navigationOpen
  }

  private closeNavigationOnEscape(event: KeyboardEvent): void {
    const toggle = this._$<HTMLButtonElement>('[part=nav-toggle]')
    if (event.key !== 'Escape' || event.defaultPrevented || !this.navigationOpen || !toggle?.checkVisibility()) return

    event.preventDefault()
    this.closeNavigation()
  }

  private closeNavigation(): void {
    this.navigationOpen = false
    this._$<HTMLButtonElement>('[part=nav-toggle]')?.focus()
  }

  private readonly updateScrollState = (): void => {
    this.toggleAttribute('shrinked', this.hasAttribute('watchscroll') &&
      (this.scrollWindow?.scrollY ?? 0) > 0)
  }

  private syncScrollListener(): void {
    this.scrollWindow?.removeEventListener('scroll', this.updateScrollState)
    this.scrollWindow = this.isConnected && this.hasAttribute('watchscroll')
      ? this.ownerDocument.defaultView
      : null
    this.scrollWindow?.addEventListener('scroll', this.updateScrollState, { passive: true })
    this.updateScrollState()
  }

  override connectedCallback(): void {
    super.connectedCallback()
    this.syncScrollListener()
  }

  override disconnectedCallback(): void {
    this.scrollWindow?.removeEventListener('scroll', this.updateScrollState)
    this.scrollWindow = null
    super.disconnectedCallback()
  }

  override attributeChangedCallback(name: string, oldValue: string | null, value: string | null): void {
    super.attributeChangedCallback(name, oldValue, value)
    if (name === 'watchscroll') this.syncScrollListener()
  }

  override render() {
    return html`
    <header>
      <div part="banner-top">
        <slot name="banner-top"></slot>
      </div>
      <div part="header-content" @keydown=${this.closeNavigationOnEscape}>
        <slot name="title"></slot>
        <button
          type="button"
          part="nav-toggle"
          aria-label="Navigation"
          aria-controls="nav-drawer"
          aria-expanded=${this.navigationOpen}
          ?hidden=${!this.hasNavigation}
          @click=${this.toggleNavigation}
        ><span aria-hidden="true" class="icon">${this.navigationOpen ? 'close' : 'menu'}</span></button>
        <div class="nav-drawer-viewport">
          <div part="nav-backdrop" aria-hidden="true" @click=${this.closeNavigation}></div>
          <div id="nav-drawer" part="nav-drawer" ?data-open=${this.navigationOpen}>
            <slot name="nav" @slotchange=${this.updateNavigation}></slot>
          </div>
        </div>
      </div>
      <div part="banner-bottom">
        <slot name="banner-bottom"></slot>
      </div>
    </header>
    `
  }
}

customElements.define('aq-header', AqPageHeaderElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-header': AqPageHeaderElement
  }
}
