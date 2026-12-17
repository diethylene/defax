/** Self-check states shown while no transfer is active. */
export type Readiness =
  | { readonly _tag: 'Checking' }
  | { readonly _tag: 'DirectPossible' }
  | { readonly _tag: 'RelayRequired' }
  | { readonly _tag: 'Offline' };
