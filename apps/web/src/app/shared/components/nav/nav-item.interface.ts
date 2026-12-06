/** One link in the navigation bar. */
export interface NavItem {
  /** Visible label. */
  label: string;
  /** Router path the link points at. */
  route: string;
  /** Whether only an exact path match counts as active. Defaults to true. */
  exact?: boolean;
}
