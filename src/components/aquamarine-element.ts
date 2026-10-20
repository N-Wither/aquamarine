import { LitElement } from 'lit';

/** The base class for all Aquamarine elements. */
export class AquamarineElement extends LitElement {
  /** All currently connected AquamarineElement instances, including subclasses. */
  static readonly connectedInstances = new Set<AquamarineElement>();

  _queriedElementMap = new Map<string, Element>()

  override connectedCallback(): void {
    super.connectedCallback();
    AquamarineElement.connectedInstances.add(this);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    AquamarineElement.connectedInstances.delete(this);
  }
}
