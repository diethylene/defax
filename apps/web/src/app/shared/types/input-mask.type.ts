/** Turns raw input text into its masked form; idempotent, and the mask of a prefix is a prefix of the mask of the whole. */
export type InputMask = (raw: string) => string;
