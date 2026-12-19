import { codeToHtml } from 'shiki'
import dedent from 'ts-dedent'
import { AquamarineElement } from './aquamarine-element.js'
import { css, html, nothing, PropertyDeclarations, type PropertyValues } from 'lit'
import './tooltip.js'
import { createLocalizer, LanguageMap } from '../utils/localize.js'

export class AqCodeBlockElement extends AquamarineElement {
  static properties: PropertyDeclarations = {
    src: { type: String },
    sourceText: { attribute: false },
    language: { type: String },
    name: { type: String },
  }

  static connectedInstances = new Set<AqCodeBlockElement>()

  static lang: LanguageMap = {
    default: {
      'copy_to_clipboard': "Copy to Clipboard"
    },
    'zh-cn': {
      'copy_to_clipboard': '复制到剪贴板'
    }
  }

  static styles = css`
    :host {
      display: block;
      background-color: var(--element-background-color);
      overflow: auto;
      margin-block-end: 0.5rem;
    }

    :host {
      --codeblock-linenumber-width: 3rem;
      --codeblock-max-height: 50rem;
    }

    [part='header'] {
      font-family: var(--generic-monospace-font, monospace);
      font-weight: normal;
      background-color: var(--element-background-color);
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      inset-block-start: 0;
      inset-inline-start: 0;
      transition: var(--transition-time-fast);
      border-block-end: var(--border-width-thin) solid var(--generic-accent-color);
    }

    [part='title-wrap'] {
      display: flex;
    }

    .title-element {
      padding: 0.3rem;
    }

    [part='lang'] {
      background-color: var(--generic-accent-color);
      color: var(--text-color-on-accent);
    }

    [part='copy'] {
      font-family: var(--icon-font);
      background-color: transparent;
      border: none;
      display: block;
      font-size: inherit;
      height: 100%;
      aspect-ratio: 1 / 1;
      transition: var(--transition-time-fast);
      user-select: none;
    }

    [part='copy']:is(:hover, :focus) {
      color: var(--generic-accent-color);
    }

    [part='code'] {
      font-family: var(--generic-monospace-font, monospace);
      font-weight: normal;
      font-size: 0.8em;
    }

    [part='code'] pre {
      margin-block: 0;
      overflow: auto;
      scrollbar-width: thin;
      max-height: var(--codeblock-max-height);
      scrollbar-color: var(--generic-accent-color) var(--element-background-color);
    }

    [part='code'] pre:focus {
      outline-color: var(--generic-accent-color);
    }

    [part='code'] .line::before {
      content: attr(data-line);
      display: inline-flex;
      justify-content: flex-end;
      width: var(--codeblock-linenumber-width);
      padding-inline-end: 1rem;
    }

    [slot='tooltip'] {
      font-family: var(--generic-sans-font, sans-serif);
    }
  `

  static readableNames: Record<string, string> = {
    js: 'JavaScript',
    javascript: 'JavaScript',
    html: 'HTML',
    css: 'CSS',
    json: 'JSON',
    yaml: 'YAML',
    text: 'Plain Text',
    ts: 'TypeScript',
    typescript: 'TypeScript',
    jsx: 'JSX',
    tsx: 'TSX',
    php: 'PHP',
    python: 'Python',
    ruby: 'Ruby',
    java: 'Java',
    csharp: 'C#',
    go: 'Go',
    rust: 'Rust',
  }

  static getReadableName(lang: string) {
    return AqCodeBlockElement.readableNames[lang] ?? lang
  }

  static {
    document.addEventListener('theme-change', () => {
      AqCodeBlockElement.connectedInstances.forEach((e) => {
        e.renderCode(e.sourceText)
      })
    })
  }

  declare src: string
  declare language: string
  declare name: string
  declare sourceText: string
  #renderVersion = 0
  #highlight = Promise.resolve()

  constructor() {
    super()
    this.src = ''
    this.sourceText = ''
    this.language = 'text'
    this.name = ''
  }

  #getColorScheme() {
    return window.getComputedStyle(this).colorScheme
  }

  #localize = createLocalizer(AqCodeBlockElement.lang, 'document')

  override render() {
    return html`
      <div part="header">
        <div part="title-wrap">
          <div class="title-element" part="lang">
            ${AqCodeBlockElement.getReadableName(this.language)}
          </div>
          <div class="title-element" part="title">
            <slot name="title"
              >${this.src != ''
                ? this.src
                : this.name != ''
                  ? this.name
                  : nothing}</slot
            >
          </div>
        </div>
        <aq-tooltip>
          <button part="copy" @click=${this.copy} aria-label="Copy to clipboard">
            content_copy
          </button>
          <div slot="tooltip">${this.#localize('copy_to_clipboard')}</div>
        </aq-tooltip>
      </div>
      <div part="code"></div>
    `
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('sourceText')) {
      this.#highlight = this.renderCode(this.sourceText)
    }
  }

  async renderCodeRemote(src: string) {
    const previous = this.sourceText
    try {
      const text = await (await fetch(src)).text()
      if (this.sourceText !== previous) return
      this.sourceText = text
      await this.updateComplete
      await this.#highlight
    } catch (err) {
      console.error(err)
    }
  }

  async renderCode(code: string) {
    const version = ++this.#renderVersion
    return Promise.resolve(code)
      .then((text) => {
        return codeToHtml(text, {
          lang: this.language,
          theme:
            this.#getColorScheme() == 'dark' ? 'synthwave-84' : 'snazzy-light',
        })
      })
      .then((html) => {
        if (version === this.#renderVersion) this.#setCodeContent(html)
      })
      .catch((err) => {
        console.error(err)
      })
  }

  #setCodeContent(html: string) {
    const codeArea = this._$('[part=code]') as HTMLDivElement
    if (codeArea.childElementCount > 0) {
      codeArea.replaceChildren()
    }
    codeArea.innerHTML = html
    const lines = this._$$('.line') as NodeListOf<HTMLSpanElement>
    lines.forEach((e, i) => {
      e.dataset.line = (i + 1).toString()
    })
  }

  copy() {
    navigator.clipboard.writeText(this.sourceText)
  }

  connectedCallback(): void {
    super.connectedCallback()
    if (this.hasUpdated) return
    if (this.src != '') {
      this.renderCodeRemote(this.src)
    } else {
      if (!this.sourceText) this.sourceText = dedent(this.innerHTML)
      this.replaceChildren()
    }
  }
}

customElements.define('aq-code-block', AqCodeBlockElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-code-block': AqCodeBlockElement
  }
}
