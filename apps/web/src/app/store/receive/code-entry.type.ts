/** Validity of one receive code field after it loses focus. */
export type CodeFieldValidity = 'empty' | 'incomplete' | 'invalid' | 'valid';

/** Per-field validity of the receive code being typed. */
export interface CodeEntry {
  /** Validity of the PIN field. */
  readonly pin: CodeFieldValidity;
  /** Validity of the first word field. */
  readonly word1: CodeFieldValidity;
  /** Validity of the second word field. */
  readonly word2: CodeFieldValidity;
}
