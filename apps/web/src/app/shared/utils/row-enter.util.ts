/**
 * Row classes with the entrance animation and its delay.
 * @param base Base classes for the row element.
 * @param stagger Whether rows enter one after another.
 * @param delayMs Delay in milliseconds for the row when stagger is on.
 * @returns Row class and delay, with a null delay when stagger is off.
 */
export const rowEnter = (
  base: string,
  stagger: boolean,
  delayMs: number,
): { readonly rowClass: string; readonly delay: number | null } => ({
  rowClass: stagger ? `${base} row-enter` : base,
  delay: stagger ? delayMs : null,
});
