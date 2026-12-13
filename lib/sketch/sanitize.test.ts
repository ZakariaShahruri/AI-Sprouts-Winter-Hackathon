import { describe, expect, it } from "vitest";

import { MOCK_SKETCH_SVG } from "@/lib/sketch/fixture";
import { SKETCH_MAX_CHARS, sanitizeSketch } from "@/lib/sketch/sanitize";

const wrap = (inner: string) => `<svg viewBox="0 0 120 120">${inner}</svg>`;

describe("sanitizeSketch", () => {
  it("accepts the fixture and normalises the root", () => {
    const out = sanitizeSketch(MOCK_SKETCH_SVG);
    expect(out).toMatch(
      /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 120 120">/,
    );
    expect(out).toContain("<rect");
  });

  it("accepts the model's own xmlns and relative path commands", () => {
    const out = sanitizeSketch(
      '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><g stroke="#205b43"><path d="M62 60v17l-5 3z"/></g></svg>',
    );
    expect(out).not.toBeNull();
    expect(out?.match(/xmlns/g)).toHaveLength(1);
  });

  it("rejects a foreign namespace", () => {
    expect(
      sanitizeSketch('<svg xmlns="http://evil.test/x"><circle r="3"/></svg>'),
    ).toBeNull();
  });

  it("forces the viewBox", () => {
    const out = sanitizeSketch(
      '<svg viewBox="0 0 999 999"><circle cx="5" cy="5" r="3"/></svg>',
    );
    expect(out).toContain('viewBox="0 0 120 120"');
    expect(out).not.toContain("999");
  });

  it.each([
    ["script element", wrap("<script>alert(1)</script>")],
    ["style element", wrap("<style>a{}</style>")],
    ["foreignObject", wrap("<foreignObject></foreignObject>")],
    ["use element", wrap('<use x="1"/>')],
    ["image element", wrap('<image x="1"/>')],
    ["text element", wrap("<text>hi</text>")],
    ["onload attribute", wrap('<circle onload="x()" r="3"/>')],
    ["onclick attribute", wrap('<circle onclick="x()" r="3"/>')],
    ["href attribute", wrap('<path href="javascript:x" d="M0 0"/>')],
    ["xlink:href", wrap('<path xlink:href="x" d="M0 0"/>')],
    ["style attribute", wrap('<circle style="fill:red" r="3"/>')],
    ["url( in fill", wrap('<circle fill="url(#a)" r="3"/>')],
    ["URL( uppercase", wrap('<circle fill="URL(#a)" r="3"/>')],
    ["function in fill", wrap('<circle fill="expression(x)" r="3"/>')],
    ["quote break", wrap('<circle r="3" fill="red"onclick="x"/>')],
    ["single-quoted attr", wrap("<circle r='3'/>")],
    ["comment", wrap("<!-- hi --><circle r='3'/>")],
    ["cdata", wrap("<![CDATA[x]]>")],
    ["text content", wrap('hello<circle r="3"/>')],
    ["mismatched close", "<svg><g></svg></g>"],
    ["unclosed", "<svg><g>"],
    ["two roots", wrap("") + wrap("")],
    ["wrong root", '<g><circle r="3"/></g>'],
    ["duplicate attribute", wrap('<circle r="3" r="4"/>')],
    ["entity in value", wrap('<circle fill="&#x6a;" r="3"/>')],
    ["not svg", "hello"],
    ["empty", ""],
  ])("rejects %s", (_name, input) => {
    expect(sanitizeSketch(input)).toBeNull();
  });

  it("allows a transform function but nothing else", () => {
    expect(
      sanitizeSketch(
        wrap('<g transform="rotate(10 60 60)"><circle r="3"/></g>'),
      ),
    ).not.toBeNull();
  });

  it("rejects non-strings", () => {
    expect(sanitizeSketch(undefined)).toBeNull();
    expect(sanitizeSketch(42)).toBeNull();
  });

  it("enforces the size cap", () => {
    const big = wrap(`<path d="${"M0 0 ".repeat(SKETCH_MAX_CHARS)}"/>`);
    expect(sanitizeSketch(big)).toBeNull();
  });

  it("enforces the element cap", () => {
    expect(sanitizeSketch(wrap('<circle r="1"/>'.repeat(61)))).toBeNull();
    expect(sanitizeSketch(wrap('<circle r="1"/>'.repeat(40)))).not.toBeNull();
  });
});
