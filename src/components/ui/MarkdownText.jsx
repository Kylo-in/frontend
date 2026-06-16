// src/components/ui/MarkdownText.jsx
//
// Lightweight, zero-dependency markdown renderer for chat message bubbles.
// The bot emits a small, predictable subset of markdown — bold (**text**),
// inline code (`code`), unordered lists (- / *) and ordered lists (1.),
// plus blank-line paragraphs. Rendering that subset is enough to stop raw
// "**" and "-" from leaking into the UI without pulling in a full markdown
// dependency tree (and it plays nicely with our inline-styled bubbles).

import React from "react";

// ── Inline: **bold**, *italic*, `code` ──────────────────────────────────────
function renderInline(text, keyPrefix) {
  // Split on bold, italic and inline-code while keeping the delimiters.
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.filter(Boolean).map((tok, i) => {
    const key = `${keyPrefix}-${i}`;
    if (tok.startsWith("**") && tok.endsWith("**")) {
      return <strong key={key} style={{ fontWeight: 700 }}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith("`") && tok.endsWith("`")) {
      return (
        <code key={key} style={{
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
          fontSize: "0.9em", background: "rgba(0,0,0,0.06)",
          padding: "1px 4px", borderRadius: 4,
        }}>{tok.slice(1, -1)}</code>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
      return <em key={key}>{tok.slice(1, -1)}</em>;
    }
    return <React.Fragment key={key}>{tok}</React.Fragment>;
  });
}

// ── Block: paragraphs + bullet / numbered lists ─────────────────────────────
export default function MarkdownText({ children }) {
  const text = typeof children === "string" ? children : String(children ?? "");
  const lines = text.split("\n");

  const blocks = [];
  let list = null;        // { ordered: bool, items: [] }
  let para = [];          // buffer of plain text lines

  const flushPara = () => {
    if (para.length) {
      blocks.push({ type: "p", text: para.join("\n") });
      para = [];
    }
  };
  const flushList = () => {
    if (list) { blocks.push({ type: "list", ...list }); list = null; }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+\.\s+(.*)$/);

    if (bullet || numbered) {
      flushPara();
      const ordered = Boolean(numbered);
      const item = (bullet ? bullet[1] : numbered[1]);
      if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] }; }
      list.items.push(item);
    } else if (line.trim() === "") {
      flushList();
      flushPara();
    } else {
      flushList();
      para.push(line);
    }
  }
  flushList();
  flushPara();

  return (
    <>
      {blocks.map((b, bi) => {
        if (b.type === "list") {
          const Tag = b.ordered ? "ol" : "ul";
          return (
            <Tag key={bi} style={{ margin: "4px 0", paddingLeft: 20 }}>
              {b.items.map((it, ii) => (
                <li key={ii} style={{ margin: "2px 0" }}>{renderInline(it, `${bi}-${ii}`)}</li>
              ))}
            </Tag>
          );
        }
        // paragraph — preserve single newlines as <br/>
        const parts = b.text.split("\n");
        return (
          <p key={bi} style={{ margin: bi === 0 ? "0 0 0" : "6px 0 0" }}>
            {parts.map((line, li) => (
              <React.Fragment key={li}>
                {renderInline(line, `${bi}-${li}`)}
                {li < parts.length - 1 && <br />}
              </React.Fragment>
            ))}
          </p>
        );
      })}
    </>
  );
}
