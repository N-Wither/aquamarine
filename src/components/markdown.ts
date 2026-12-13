import MarkdownIt from 'markdown-it'
import dedent from 'ts-dedent'
import { AquamarineElement } from './aquamarine-element.js'
import { css, html, PropertyDeclarations } from 'lit'

export class AqMarkdownElement extends AquamarineElement {
  static properties: PropertyDeclarations = {
    src: { type: String },
  }

  static styles = css`
    :host {
      display: block;
    }
  `

  declare src: string
  sourceText = ''
  #parser = new MarkdownIt()

  constructor() {
    super()
    this.src = ''
  }

  override render() {
    return html`<slot></slot>`
  }

  async renderMdAsync(src: string) {
    fetch(src)
      .then((r) => r.text())
      .then((text) => {
        this.sourceText = text
        this.innerHTML = this.#parser.render(text)
      })
      .catch((err) => {
        console.error(err)
      })
  }

  renderMd(text: string) {
    this.innerHTML = this.#parser.render(text)
  }

  connectedCallback(): void {
    super.connectedCallback()
    if (this.src != '') {
      try {
        this.renderMdAsync(new URL(this.src).href)
      } catch (e) {
        console.error(e)
      }
    } else {
      this.sourceText = dedent(this.innerHTML)
      this.replaceChildren()
      this.renderMd(this.sourceText)
    }
  }
}

customElements.define('aq-markdown', AqMarkdownElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-markdown': AqMarkdownElement
  }
}
