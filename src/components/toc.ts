import { createLocalizer, LanguageMap } from '../utils/localize.js'
import { AquamarineElement } from './aquamarine-element.js'
import { html, css } from 'lit'

function makeEntry(
  depth: number,
  content: string,
  href: string,
): AqTocEntryElement {
  const entry = document.createElement('aq-toc-entry') as AqTocEntryElement
  entry.setAttribute('depth', Math.min(depth, 4).toString())
  entry.href = '#' + href
  entry.append(new Text(content))
  return entry
}

function getId(el: HTMLElement, index: number): string {
  return el.id == '' ? `heading-${index}` : el.id
}

export class AqTocElement extends AquamarineElement {
  static styles = css`
    :host {
      --background-color: var(--element-background-color);
    }

    :host {
      display: block;
      position: relative;
      background-color: var(--background-color);
      padding: 0.5rem;
      padding-block-start: 0;
      box-shadow: var(--generic-box-shadow);
      max-height: 60vh;
      overflow: auto;
      scrollbar-color: var(--generic-accent-color) var(--element-background-color);
    }

    div[part='title'] {
      position: sticky;
      top: 0;
      background-color: var(--element-background-color);
    }

    slot[name='title'] {
      display: block;
      font-weight: bold;
      font-size: 1.25rem;
      padding-block-start: 1rem;
    }

    hr {
      border-style: solid;
      border-width: 0.05rem;
      border-color: var(--generic-border-color);
    }
  `

  static properties = {
    detecttarget: {type: String}
  }

  static lang: LanguageMap = {
    default: {
      toc: 'Table of Contents'
    },
    'zh-cn': {
      toc: '目录'
    }
  }

  /** The target element to detect headings in */
  declare detecttarget: string

  constructor() {
    super()
    this.detecttarget = ''
  }

  #headings: HTMLHeadingElement[] = []
  #visibleHeadings = new Set<Element>()
  #localize = createLocalizer(AqTocElement.lang, 'document')

  #updateActiveEntries = () => {
    const tocEntries = Array.from(this.children).filter((e) => e instanceof AqTocEntryElement)
    let nearestHeading: HTMLHeadingElement | undefined
    if (this.#visibleHeadings.size == 0) {
      let nearestDistance = Infinity
      for (const heading of this.#headings) {
        const distance = Math.abs(heading.getBoundingClientRect().top)
        if (distance < nearestDistance) {
          nearestDistance = distance
          nearestHeading = heading
        }
      }
    }
    for (const entry of tocEntries) {
      const active = this.#headings.some((heading) =>
        entry.href == '#' + heading.id &&
        (this.#visibleHeadings.has(heading) || heading == nearestHeading),
      )
      entry.toggleAttribute('active', active)
    }
  }

  #onScroll = () => {
    if (this.#visibleHeadings.size == 0) {
      this.#updateActiveEntries()
    }
  }

  #observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.intersectionRatio > 0) {
        this.#visibleHeadings.add(entry.target)
      } else {
        this.#visibleHeadings.delete(entry.target)
      }
    }
    this.#updateActiveEntries()
  })

  override render() {
    return html`
      <div part="title">
        <slot name="title">${this.#localize('toc')}</slot>
        <hr>
      </div>
      <nav>
        <slot></slot>
      </nav>
    `
  }

  connectedCallback() {
    super.connectedCallback()
    this.role = 'doc-toc'
    const target = this.detecttarget == '' ? document.documentElement : this.ownerDocument.querySelector(this.detecttarget)
    if (target == null) {
      console.warn(`Element not found: ${this.detecttarget}`)
      return
    }
    const headings = target.querySelectorAll(
      'h1, h2, h3, h4, h5, h6',
    ) as NodeListOf<HTMLHeadingElement>
    this.#headings = Array.from(headings)
    this.ownerDocument.addEventListener('scroll', this.#onScroll, { capture: true, passive: true })
    headings.forEach((heading, i) => {
      if (heading.id == '') {
        heading.id = getId(heading, i + 1)
      }
      this.appendChild(
        makeEntry(
          Number(heading.tagName.slice(1)),
          heading.textContent,
          getId(heading, i + 1),
        ),
      )
      this.#observer.observe(heading)
    })
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.#observer.disconnect()
    this.#visibleHeadings.clear()
    this.ownerDocument.removeEventListener('scroll', this.#onScroll, true)
  }
}

export class AqTocEntryElement extends AquamarineElement {
  static styles = css`
    :host {
      --border-width: var(--border-width-normal);
      --border-inactive-color: var(--generic-border-color);
      --border-active-color: var(--generic-accent-color);
      --hover-background-color: var(--element-hover-background-color);
      --basic-padding: 0.25rem;
      --padding-multiplier: 1;
    }
    :host([depth='1']) {
      font-weight: 700;
    }
    :host([depth='2']) {
      font-weight: 500;
      --padding-multiplier: 3;
    }
    :host([depth='3']) {
      --padding-multiplier: 4;
    }
    :host([depth='4']) {
      --padding-multiplier: 5;
    }
    :host {
      display: block;
      border-inline-start: var(--border-width) solid
        var(--border-inactive-color);
      transition: var(--transition-time-fast);
    }
    :host([active]) {
      border-color: var(--border-active-color);
    }

    :host(:is(:hover, :focus-within)) {
      background-color: var(--hover-background-color);
      border-color: var(--border-active-color);
    }

    a[part=link] {
      display: block;
      text-decoration: none;
      color: var(--generic-text-color);
      padding: var(--basic-padding);
      padding-inline-start: calc(var(--basic-padding) * var(--padding-multiplier));
    }
  `

  static properties = {
    href: {type: String}
  }

  declare href: string

  constructor() {
    super()
    this.href = ''
  }

  override render() {
    return html` <a href=${this.href} part="link"><slot></slot></a> `
  }
}

customElements.define('aq-toc', AqTocElement)
customElements.define('aq-toc-entry', AqTocEntryElement)

declare global {
  interface HTMLElementTagNameMap {
    'aq-toc': AqTocElement
    'aq-toc-entry': AqTocEntryElement
  }
}
