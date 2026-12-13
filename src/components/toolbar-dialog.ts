import { css, html, type PropertyDeclarations } from "lit";
import { AqToolbarItemElement, toolbarItemStyle } from "./toolbar.js";

export class AqToolbarDialogElement extends AqToolbarItemElement {
  static styles = [
    toolbarItemStyle,
    css`
      :host {
        overflow: visible;
      }
      :host([closed]) {
        overflow: hidden;
      }
      dialog[part=toc-container] {
        width: 20rem;
        background-color: transparent;
        border: none;
        padding: 0;
        text-align: inherit;
        position: absolute;
        translate: calc(-100% - 1rem) -100%;
        opacity: 0
      }
      dialog[part=toc-container]:open {
        opacity: 1;
      }
      @supports(transition-behavior: allow-discrete) {
        dialog[part=toc-container] {
          transition-behavior: allow-discrete;
        }
        @starting-style {
          dialog[part=toc-container]:open {
            opacity: 0;
          }
        }
      }
      @media (width <= 30rem) {
        dialog[part=toc-container] {
          position: fixed;
          translate: 0 0;
          inset: 0;
        }
      }
      button[part=dialog-close] {
        font-family: var(--icon-font);
        font-size: inherit;
        background-color: transparent;
        border: none;
        position: absolute;
        inset-block-start: 0;
        inset-inline-end: 0;
      }
      button[part=dialog-close]:is(:hover, :focus) {
        background-color: var(--accent-danger-color-translucent);
      }
    `
  ]

  static properties: PropertyDeclarations = {
    autohide: {type: Boolean},
    pagewidth: {type: Number}
  }

  /**If document width < 75rem, show the ToC button, otherwise hide it. */
  declare autohide: boolean
  declare pagewidth: number

  constructor() {
    super()
    this.autohide = false
    this.pagewidth = 75
  }

  override render() {
    return html`
      <button part="button" aria-label="Click to show/hide dialog" @click=${this.#toggleDialog}>
        <div part="icon">
          <slot name="icon"></slot>
        </div>
      </button>
      <dialog part="toc-container">
        <form method="dialog">
          <button part="dialog-close">close</button>
        </form>
        <slot></slot>
      </dialog>
    `
  }

  #ob = new ResizeObserver((entries) => {
    const entry = entries[0]
    const fontSize = Number(getComputedStyle(document.documentElement).fontSize.replace('px', ''))
    if (entry.borderBoxSize[0].inlineSize < fontSize * this.pagewidth) {
      if (this.hasAttribute('closed')) this.show()
    } else if (this.hasAttribute('closed') == false) this.hide()
  })

  get #dialog(): HTMLDialogElement {
    return this.renderRoot.querySelector('dialog') as HTMLDialogElement
  }

  #toggleDialog() {
    this.#dialog.open ? this.#dialog.close() : this.#dialog.show()
  }

  override hide() {
    super.hide()
    this.#dialog.close()
  }

  connectedCallback(): void {
    super.connectedCallback()
    if (this.autohide == true) {
      this.#ob.observe(document.documentElement)
    }
  }

  disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#ob.disconnect()
  }
}

customElements.define('aq-toolbar-dialog', AqToolbarDialogElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-toolbar-dialog': AqToolbarDialogElement
  }
}
