import React from "react";

/**
 * Lightweight, XSS-safe React token highlighter for untrusted repository code.
 * Renders pure React text spans — never uses dangerouslySetInnerHTML.
 */

const KEYWORDS = new Set([
  "import", "from", "export", "default", "return", "const", "let", "var",
  "function", "class", "def", "async", "await", "if", "else", "elif", "for",
  "while", "try", "except", "catch", "finally", "with", "as", "raise", "throw",
  "new", "type", "interface", "extends", "implements", "True", "False", "None",
  "true", "false", "null", "undefined", "self", "pass", "yield", "lambda",
  "and", "or", "not", "in", "is", "switch", "case", "break", "continue",
  "struct", "impl", "fn", "pub", "use", "match", "package", "func", "SELECT",
  "FROM", "WHERE", "INSERT", "UPDATE", "DELETE", "CREATE", "TABLE",
]);

const TOKEN_COLORS_LIGHT = {
  comment: "text-[#6d7a8f] italic",
  string: "text-[#24634a]",
  keyword: "text-[#5b48cc] font-medium",
  number: "text-[#b34c34]",
  decorator: "text-[#1d6b85]",
  heading: "text-[#3f30a3] font-semibold",
  plain: "text-[#263247]",
};

const TOKEN_COLORS_DARK = {
  comment: "text-[#8b9ab2] italic",
  string: "text-[#7dd3ae]",
  keyword: "text-[#c4baff] font-medium",
  number: "text-[#f8b09c]",
  decorator: "text-[#7dd3e8]",
  heading: "text-[#c4baff] font-semibold",
  plain: "text-[#e6ecf5]",
};

const LINE_TOKEN_REGEX =
  /(\/\/.*$|#.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|@[A-Za-z_][A-Za-z0-9_.]*|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;

export function highlightLine(
  line: string,
  language: string | null,
  darkMode: boolean
): React.ReactNode {
  const palette = darkMode ? TOKEN_COLORS_DARK : TOKEN_COLORS_LIGHT;

  if (!line) return " ";

  if (language === "markdown") {
    if (/^\s*#{1,6}\s/.test(line)) {
      return <span className={palette.heading}>{line}</span>;
    }
    return <span className={palette.plain}>{line}</span>;
  }

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  LINE_TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = LINE_TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }

    const token = match[0];
    let cls = palette.plain;

    if (
      (token.startsWith("//") && language !== "python") ||
      (token.startsWith("#") &&
        (language === "python" || language === "bash" || language === "yaml" || language === "toml" || language === "dockerfile"))
    ) {
      cls = palette.comment;
      // Treat the rest of the line as comment
      parts.push(
        <span key={match.index} className={cls}>
          {line.slice(match.index)}
        </span>
      );
      return parts;
    } else if (token.startsWith("#") && !["python", "bash", "yaml", "toml", "dockerfile"].includes(language ?? "")) {
      cls = palette.plain;
    } else if (
      (token.startsWith('"') && token.endsWith('"')) ||
      (token.startsWith("'") && token.endsWith("'")) ||
      (token.startsWith("`") && token.endsWith("`"))
    ) {
      cls = palette.string;
    } else if (token.startsWith("@")) {
      cls = palette.decorator;
    } else if (/^\d/.test(token)) {
      cls = palette.number;
    } else if (KEYWORDS.has(token)) {
      cls = palette.keyword;
    }

    parts.push(
      cls === palette.plain ? (
        token
      ) : (
        <span key={match.index} className={cls}>
          {token}
        </span>
      )
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }

  return parts.length ? parts : " ";
}
