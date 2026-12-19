# AGENTS.md
Read `readme.md` for project description. 

Agents shall not edit `readme.md` without user's explicit instruction.

## Dev instructions
### General
- Flat style, no rounded corners in default theme.

### Styles (`.css` files)
- Most colors, numbers should be defined in CSS variables.
- Allows the use of modern css features.

### Web Components (`.ts` files)
- Allows the use of new features from Chrome 140 and later versions, use `esnext` as target for TypeScript compiling.
- Typescript Decorators are available.
- If a component is designed to be used solely within its parent component, it should be defined in the same file as the parent component.
- All external libraries such as Lit should be compiled to `/dist/vendor`.
- All components should extend `AquamarineElement`.
