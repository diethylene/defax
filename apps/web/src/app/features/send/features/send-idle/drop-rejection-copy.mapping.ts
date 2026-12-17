import type { DropzoneReason } from '@web/shared/components/dropzone/dropzone.type';

/** Inline rejection line shown under the drop surface for each reason. */
export const dropRejectionCopy = {
  'file-type': "This file can't be sent.",
  'file-too-large': "This file can't be sent.",
  'file-too-small': "This file can't be sent.",
  'too-many-files': 'Choose one file at a time.',
  'total-size-exceeded': "This file can't be sent.",
  duplicate: "This file can't be sent.",
  directory: "Folders can't be sent. Choose one file.",
  custom: "This file can't be sent.",
} satisfies Record<DropzoneReason, string>;
