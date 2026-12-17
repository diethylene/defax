import * as Schema from 'effect/Schema';
import { describe, expect, it } from 'vitest';
import { type ReceiveCodeFields, ReceiveCodeFieldsSchema } from './receive-code-fields.model';

/** Standard schema adapter for the receive code fields. */
const ReceiveCodeStandardSchema = Schema.toStandardSchemaV1(ReceiveCodeFieldsSchema);

/** Valid receive code fields used as the base in tests. */
const validFields: ReceiveCodeFields = { pin: '123456', word1: 'apple', word2: 'orca' };

/**
 * Validates fields with the model schema and returns the issue messages.
 * @param fields Field values to validate.
 * @returns Issue messages in schema order.
 */
const issueMessagesFor = async (fields: ReceiveCodeFields): Promise<readonly string[]> => {
  const result = await ReceiveCodeStandardSchema['~standard'].validate(fields);
  const issues = 'issues' in result ? result.issues : undefined;
  return (issues ?? []).map((issue) => (typeof issue.message === 'string' ? issue.message : ''));
};

describe('ReceiveCodeFieldsSchema', () => {
  describe('success', () => {
    it('accepts words from the PGP list', async () => {
      expect(await issueMessagesFor(validFields)).toEqual([]);
    });
  });

  describe('invariants', () => {
    it('rejects an empty word with its message', async () => {
      expect(await issueMessagesFor({ ...validFields, word1: '' })).toEqual(['Enter a code word.']);
    });

    it('rejects an unfinished word with its message', async () => {
      expect(await issueMessagesFor({ ...validFields, word1: 'adr' })).toEqual([
        'Finish the word, or pick a suggestion.',
      ]);
    });

    it('rejects an unknown word with its message', async () => {
      expect(await issueMessagesFor({ ...validFields, word1: 'notaword' })).toEqual([
        'Not a code word. Check the spelling.',
      ]);
    });
  });
});
