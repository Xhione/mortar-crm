/** "1 item", "3 items". */
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
