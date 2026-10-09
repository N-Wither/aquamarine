import { css, html } from 'lit'
import { AquamarineElement } from '../aquamarine-element.js'
import { customElement } from 'lit/decorators.js'

@customElement('aq-header')
export class AqPageHeaderElement extends AquamarineElement {
  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, 'watchscroll']
  }

  static styles = css`
:host {
  --header-height: 3.6rem;
  --header-shrinked-height: 2.8rem;
  --header-top: 0;
  --header-width: 100vw;
  --header-full-height: 100%;
  --header-content-gap: 1rem;
  --header-content-padding-inline: 0.5rem;
  --header-shadow-color: #00000033;
  --header-shadow-offset: 0.2rem;
  --header-shadow-blur: 0.4rem;
  --header-background-color: white;
  --content-top-border: var(--border-width-normal) solid var(--generic-accent-color);
}

:host {
  display: block;
  position: sticky;
  top: var(--header-top);
  width: var(--header-width);
  height: var(--header-height);
  box-shadow: var(--generic-box-shadow, var(--header-shadow-color) var(--header-shadow-offset) var(--header-shadow-offset) var(--header-shadow-blur));
  background-color: var(--element-background-color, var(--header-background-color));
}

header {
  height: var(--header-full-height);
}

[part=header-content] {
  border-top: var(--content-top-border);
  display: flex;
  gap: var(--header-content-gap);
  height: var(--header-full-height);
  padding-inline: var(--header-content-padding-inline);
}

slot[name=title] {
  display: flex;
  align-items: center;
}

:host([shrinked]) {
  height: var(--header-shrinked-height);
}
  `

  private scrollWindow: Window | null = null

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
    <link rel="stylesheet" href=${new URL('./header.css', import.meta.url).href}>
    <header>
      <div part="banner-top">
        <slot name="banner-top"></slot>
      </div>
      <div part="header-content">
        <slot name="title"></slot>
        <slot name="nav"></slot>
      </div>
      <div part="banner-bottom">
        <slot name="banner-bottom"></slot>
      </div>
    </header>
    `
  }
}
