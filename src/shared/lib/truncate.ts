/** 긴 글자를 정해진 길이에서 자르고 말줄임표를 붙인다. */
export function truncate(text: string, maxLength: number): string {
  return text.length <= maxLength ? text : `${text.slice(0, maxLength)}…`
}
