import { html, type PropertyDeclarations } from "lit";
import { AqToolbarDialogElement } from "./toolbar-dialog.js";

export class AqToolbarTocElement extends AqToolbarDialogElement {
  static properties: PropertyDeclarations = {
    autohide: {type: Boolean},
    pagewidth: {type: Number}
  }
  
  declare autohide: boolean
  /**If document width < `pagewidth` (in rem), show the ToC button, otherwise hide it. */
  declare pagewidth: number

  constructor() {
    super()
    this.autohide = false
    this.pagewidth = 75
  }

  override render() {
    return html`
      <button part="button" aria-label="Click to show/hide table of contents" @click=${this.#toggleDialog}>
        <div part="icon">
          <slot name="icon">toc</slot>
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

customElements.define('aq-toolbar-toc', AqToolbarTocElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-toolbar-toc': AqToolbarTocElement
  }
}
