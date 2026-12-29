/** Plain prose in which _{…} and ^{…} mark the few scripts that Unicode lacks. */
export function Rich({ text }: { text: string }) {
  return text
    .split(/([_^]\{[^{}]*\})/)
    .map((part, i) =>
      i % 2 === 0 ? (
        part
      ) : part[0] === "_" ? (
        <sub key={i}>{part.slice(2, -1)}</sub>
      ) : (
        <sup key={i}>{part.slice(2, -1)}</sup>
      ),
    );
}
