/** Where the logo links and how it is announced. */
export interface LogoTarget {
  /** Route the logo opens. */
  readonly route: '/send' | '/receive';
  /** Accessible name of the logo link. */
  readonly label: 'Switch to Send' | 'Switch to Receive';
}
