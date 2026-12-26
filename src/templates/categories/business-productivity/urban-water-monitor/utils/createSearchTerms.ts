/*** List every lowercase prefix starting at a word, the closed set a local query can match. */
export function createSearchTerms(texts: readonly string[]): readonly string[] {
  const terms = texts.flatMap((text) => {
    const words = text.toLowerCase().split(' ');
    return words.flatMap((_word, start) => {
      const phrase = words.slice(start).join(' ');
      return Array.from({ length: phrase.length }, (_unused, end) =>
        phrase.slice(0, end + 1).trim(),
      );
    });
  });
  return [...new Set(terms)];
}
