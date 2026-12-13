import { AquamarineElement } from './aquamarine-element.js'
import { html, css } from 'lit'

declare global {
  interface HTMLElementTagNameMap {
    'aq-toolbar': AqToolbarElement
  }
}

export class AqToolbarElement extends AquamarineElement {
  static styles = css`
    :host {
      --toolbar-width: 3.6rem;
      --edge-gap: 2rem;

      display: block;
      position: fixed;
      z-index: 1000;
      width: var(--toolbar-width);
      inset-block-end: var(--edge-gap);
      inset-inline-end: var(--edge-gap);
      box-shadow: var(--generic-box-shadow);
    }
    @media (width < 75rem) {
      :host {
        --toolbar-width: 3rem;
        --edge-gap: 1rem;
      }
    }
  `

  override render() {
    return html`
    <slot></slot>
    `
  }

  connectedCallback(): void {
    super.connectedCallback()
    this.role = 'toolbar'
  }
}

export const toolbarItemStyle = css`
  :host {
    --background-color: var(--element-background-color);

    display: block;
    background-color: var(--background-color);
    width: 100%;
    height: var(--toolbar-width);
    overflow-y: hidden;
    position: relative;
  }
  @supports(transition-behavior: allow-discrete) {
    :host {
      transition-behavior: allow-discrete;
      @starting-style {
        height: 0;
      }
    }
  }
  :host, :host * {
    transition-duration: var(--transition-time-fast);
  }
  :host([closed]) {
    height: 0;
    display: none;
  }
  [part='icon'] {
    font-family: var(--icon-font);
    font-size: 1.5rem;
  }
  button[part=button] {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background-color: transparent;
    font-family: inherit;
    border: none;
    width: 100%;
    height: 100%;
    color: inherit;
    user-select: none;
  }
  button[part=button]:is(:hover, :focus) {
    background-color: var(--element-hover-background-color);
  }
  button[part=button]:active {
    box-shadow: inset var(--generic-box-shadow-inset);
  }
`

export class AqToolbarItemElement extends AquamarineElement {
  static styles = [toolbarItemStyle]

  override render() {
    return html`
      <button part="button">
        <div part="icon"></div>
      </button>
    `
  }

  show() {
    this.removeAttribute('closed')
  }

  hide() {
    this.setAttribute('closed', '')
  }
}

customElements.define('aq-toolbar', AqToolbarElement)
