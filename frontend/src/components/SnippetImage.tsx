import { forwardRef, useMemo, type CSSProperties } from "react";
import { highlightLines } from "../utils/highlight";

interface SnippetImageProps {
  title: string;
  body: string;
  language: string;
}

const CODE_COLOR = "#abb2bf";

const TOKEN_STYLES: [string, CSSProperties][] = [
  ["tok-comment", { color: "#7f848e", fontStyle: "italic" }],
  ["tok-keyword", { color: "#c678dd" }],
  ["tok-string", { color: "#98c379" }],
  ["tok-string2", { color: "#98c379" }],
  ["tok-number", { color: "#d19a66" }],
  ["tok-bool", { color: "#d19a66" }],
  ["tok-atom", { color: "#d19a66" }],
  ["tok-typeName", { color: "#e5c07b" }],
  ["tok-className", { color: "#e5c07b" }],
  ["tok-propertyName", { color: "#61afef" }],
  ["tok-operator", { color: "#56b6c2" }],
  ["tok-meta", { color: "#56b6c2" }],
  ["tok-heading", { color: "#e06c75", fontWeight: "bold" }],
  ["tok-link", { color: "#61afef", textDecoration: "underline" }],
  ["tok-definition", { color: "#e06c75" }],
];

function tokenStyle(classes: string): CSSProperties | undefined {
  const names = classes.split(" ");
  return TOKEN_STYLES.find(([name]) => names.includes(name))?.[1];
}

const DOT_COLORS = ["#ff5f56", "#ffbd2e", "#27c93f"];

export const SnippetImage = forwardRef<HTMLDivElement, SnippetImageProps>(function SnippetImage(
  { title, body, language },
  ref
) {
  const lines = useMemo(() => highlightLines(body, language), [body, language]);

  return (
    <div
      ref={ref}
      data-testid="snippet-image"
      style={{
        display: "inline-block",
        padding: 56,
        background: "linear-gradient(140deg, #a78bfa 0%, #60a5fa 100%)",
      }}
    >
      <div
        style={{
          minWidth: 480,
          borderRadius: 10,
          background: "#282c34",
          boxShadow: "0 20px 68px rgba(0, 0, 0, 0.55)",
        }}
      >
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, padding: "14px 16px" }}>
          {DOT_COLORS.map((color) => (
            <span key={color} style={{ width: 12, height: 12, borderRadius: "50%", background: color }} />
          ))}
          <span
            style={{
              position: "absolute",
              left: 80,
              right: 80,
              textAlign: "center",
              color: "#9da5b4",
              fontSize: 13,
              fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </span>
        </div>
        <pre
          style={{
            margin: 0,
            padding: "4px 20px 20px",
            color: CODE_COLOR,
            fontFamily: "Menlo, Monaco, 'SF Mono', Consolas, monospace",
            fontSize: 14,
            lineHeight: 1.6,
            whiteSpace: "pre",
          }}
        >
          {lines.map((tokens, i) => (
            <div key={i} style={{ minHeight: "1.6em" }}>
              {tokens.map((token, j) => (
                <span key={j} style={tokenStyle(token.classes)}>
                  {token.text}
                </span>
              ))}
            </div>
          ))}
        </pre>
      </div>
    </div>
  );
});
