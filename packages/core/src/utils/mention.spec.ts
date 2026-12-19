import {
  detectMentionTrigger,
  filterMentionOptions,
  findMentionAt,
  nextEnabledMention,
} from './mention';

/**
 * The @mention model shared by `empty-tortilla-mention` and `empty-tortilla-rich-text`. The
 * mention field's own spec drives the same rules through a textarea; this pins the functions.
 */
describe('utils/mention', () => {
  describe('detectMentionTrigger', () => {
    it('finds a trigger at the start of the text and the query up to the caret', () => {
      expect(detectMentionTrigger('@ad', 3, ['@'])).toEqual({ index: 0, query: 'ad' });
    });

    it('finds a trigger after whitespace, including a no-break space', () => {
      expect(detectMentionTrigger('hi @a', 5, ['@'])).toEqual({ index: 3, query: 'a' });
      expect(detectMentionTrigger(' @a', 3, ['@'])).toEqual({ index: 1, query: 'a' });
    });

    it('ignores a trigger mid-word, so an email address never opens the list', () => {
      expect(detectMentionTrigger('ada@example', 11, ['@'])).toBeNull();
    });

    it('ends the query at a space, unless spaces are allowed, and always at a newline', () => {
      expect(detectMentionTrigger('@ada l', 6, ['@'])).toBeNull();
      expect(detectMentionTrigger('@ada l', 6, ['@'], true)).toEqual({ index: 0, query: 'ada l' });
      expect(detectMentionTrigger('@ada\nl', 6, ['@'], true)).toBeNull();
    });

    it('uses the trigger nearest the caret and accepts several trigger characters', () => {
      expect(detectMentionTrigger('@a #b', 5, ['@', '#'])).toEqual({ index: 3, query: 'b' });
    });
  });

  describe('findMentionAt', () => {
    const people = [
      { value: 'ada', label: 'Ada Lovelace' },
      { value: 'alan', label: 'Alan Turing' },
      { value: 'al', label: 'Al' },
    ];

    it('finds the mention the caret sits in, anywhere from after the trigger to its end', () => {
      for (const caret of [6, 7, 9]) {
        expect(findMentionAt('Ping @ada thanks', caret, ['@'], people)).toEqual({
          index: 5,
          end: 9,
          option: people[0],
        });
      }
    });

    it('is nothing before the trigger, past the end, or when the text is only being typed', () => {
      expect(findMentionAt('Ping @ada thanks', 5, ['@'], people)).toBeNull();
      expect(findMentionAt('Ping @ada thanks', 10, ['@'], people)).toBeNull();
      expect(findMentionAt('Ping @ad', 8, ['@'], people)).toBeNull();
      expect(findMentionAt('Ping @adam', 7, ['@'], people)).toBeNull();
    });

    it('prefers the longest value when one prefixes another', () => {
      expect(findMentionAt('@alan', 2, ['@'], people)?.option.value).toBe('alan');
      expect(findMentionAt('@al x', 2, ['@'], people)?.option.value).toBe('al');
    });

    it('needs the trigger at a word boundary and stops at a newline', () => {
      expect(findMentionAt('ada@ada', 5, ['@'], people)).toBeNull();
      expect(findMentionAt('@ada\nx', 6, ['@'], people)).toBeNull();
    });
  });

  describe('filterMentionOptions', () => {
    const options = [
      { value: 'ada', label: 'Ada Lovelace', description: 'Maths' },
      { value: 'alan', label: 'Alan Turing', description: 'Logic' },
      { value: 'grace', label: 'Grace Hopper', description: 'COBOL' },
    ];

    it('matches value, label and description; description can be excluded', () => {
      expect(filterMentionOptions(options, 'logic').map((o) => o.value)).toEqual(['alan']);
      expect(filterMentionOptions(options, 'logic', { searchDescription: false })).toEqual([]);
    });

    it('returns everything for an empty query or under manualFilter, capped by maxResults', () => {
      expect(filterMentionOptions(options, '')).toHaveLength(3);
      expect(filterMentionOptions(options, 'zzz', { manualFilter: true })).toHaveLength(3);
      expect(filterMentionOptions(options, '', { maxResults: 2 })).toHaveLength(2);
    });
  });

  describe('nextEnabledMention', () => {
    const options = [{ value: 'a' }, { value: 'b', disabled: true }, { value: 'c' }];

    it('walks forward and back, wrapping and skipping disabled options', () => {
      expect(nextEnabledMention(options, 1, 1)).toBe(2);
      expect(nextEnabledMention(options, 3, 1)).toBe(0);
      expect(nextEnabledMention(options, 1, -1)).toBe(0);
      expect(nextEnabledMention(options, -1, -1)).toBe(2);
    });

    it('returns -1 when nothing is enabled', () => {
      expect(nextEnabledMention([{ value: 'x', disabled: true }], 0, 1)).toBe(-1);
      expect(nextEnabledMention([], 0, 1)).toBe(-1);
    });
  });
});
