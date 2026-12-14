/** Name and size of the file being verified. */
export interface FileSummary {
  /** File name shown to the user. */
  readonly name: string;
  /** File size in bytes. */
  readonly size: number;
}
