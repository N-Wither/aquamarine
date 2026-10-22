import { LitElement } from 'lit';

/** The base class for all Aquamarine elements. */
export class AquamarineElement extends LitElement {
  /** All currently connected AquamarineElement instances, including subclasses. May be overridden by subclasses. */
  static readonly connectedInstances = new Set<AquamarineElement>();

  _queriedElementMap = new Map<string, Element>()

  override connectedCallback(): void {
    super.connectedCallback();
    //@ts-ignore
    this.constructor.connectedInstances.add(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    //@ts-ignore
    this.constructor.connectedInstances.delete(this);
  }

  /** Select a child element. */
  $<T extends keyof HTMLElementTagNameMap>(selector: T): HTMLElementTagNameMap[T]
  $(selector: string): Element | null
  $(selector: string) {
    return this.querySelector(selector)
  }

  /** Select an element in `renderRoot` . */
  _$<T extends keyof HTMLElementTagNameMap>(selector: T): HTMLElementTagNameMap[T]
  _$(selector: string): Element | null
  _$(selector: string) {
    return this.renderRoot.querySelector(selector)
  }

  _$$<T extends keyof HTMLElementTagNameMap>(selector: T): NodeListOf<HTMLElementTagNameMap[T]>
  _$$(selector: string): NodeListOf<Element>
  _$$(selector: string) {
    return this.renderRoot.querySelectorAll(selector)
  }
}
