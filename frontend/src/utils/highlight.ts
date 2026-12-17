import { classHighlighter, highlightCode } from "@lezer/highlight";
import { languageExtensions } from "../constants/editor";

export interface HighlightToken {
  text: string;
  classes: string;
}

export function highlightLines(code: string, language: string): HighlightToken[][] {
  const support = languageExtensions[language.toLowerCase()];
  if (!support) {
    return code.split("\n").map((text) => [{ text, classes: "" }]);
  }
  const lines: HighlightToken[][] = [[]];
  highlightCode(
    code,
    support.language.parser.parse(code),
    classHighlighter,
    (text, classes) => lines[lines.length - 1].push({ text, classes }),
    () => lines.push([])
  );
  return lines;
}
