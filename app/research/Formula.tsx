import { memo } from "react";
import { renderToString } from "katex";

// Only author-supplied TeX enters this component. KaTeX emits both HTML and MathML.
export const Formula = memo(function Formula({ tex }: { tex: string }) {
  const html = renderToString(tex, { displayMode: true, trust: false, throwOnError: true });
  return <div className="derivation" dangerouslySetInnerHTML={{ __html: html }} />;
});
