/**
 * Sanitiser for model-written SVG doodles. It parses a tiny tag grammar and
 * rebuilds the markup from allow-listed pieces, so anything unexpected is
 * rejected (null) rather than repaired.
 */

export const SKETCH_MAX_CHARS = 4000;
export const SKETCH_MAX_ELEMENTS = 60;

const ELEMENTS = new Set([
  "svg",
  "g",
  "circle",
  "ellipse",
  "rect",
  "line",
  "polyline",
  "polygon",
  "path",
]);

const ATTRIBUTES = new Set([
  "viewBox",
  "fill",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "opacity",
  "transform",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "x",
  "y",
  "width",
  "height",
  "x1",
  "y1",
  "x2",
  "y2",
  "points",
  "d",
]);

/** Letters, digits and the punctuation numbers, colours and paths use. */
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const SAFE_VALUE = /^[A-Za-z0-9#.,\-+\s()%]*$/;
const TAG = /^<(\/?)([A-Za-z][A-Za-z0-9]*)([^<>]*?)(\/?)>/;
const ATTRIBUTE = /^\s+([A-Za-z][A-Za-z-]*)="([^"<>]*)"/;

type Node = { name: string; attrs: [string, string][]; children: Node[] };

function isSafeValue(value: string): boolean {
  if (!SAFE_VALUE.test(value)) return false;
  const lower = value.toLowerCase();
  // Functions are only allowed in transforms; url( is never allowed.
  if (lower.includes("url(") || lower.includes("javascript")) return false;
  return true;
}

function parseAttributes(source: string): [string, string][] | null {
  const attrs: [string, string][] = [];
  let rest = source;
  while (rest.trim() !== "") {
    const match = ATTRIBUTE.exec(rest);
    if (!match) return null;
    const whole = match[0];
    const name = match[1] ?? "";
    const value = match[2] ?? "";
    if (name === "xmlns" && value === SVG_NAMESPACE) {
      // Dropped here; the root gets its own namespace when rebuilt.
      rest = rest.slice(whole.length);
      continue;
    }
    if (!ATTRIBUTES.has(name) || !isSafeValue(value)) return null;
    if (attrs.some(([existing]) => existing === name)) return null;
    if (value.includes("(") && name !== "transform") return null;
    attrs.push([name, value]);
    rest = rest.slice(whole.length);
  }
  return attrs;
}

function parse(input: string): Node | null {
  const root: Node = { name: "#root", attrs: [], children: [] };
  const stack: Node[] = [root];
  let count = 0;
  let position = 0;

  while (position < input.length) {
    if (input.charAt(position) !== "<") {
      // Text between tags must be blank.
      if (!/\s/.test(input.charAt(position))) return null;
      position += 1;
      continue;
    }
    const match = TAG.exec(input.slice(position));
    if (!match) return null;
    const whole = match[0];
    const closing = match[1] ?? "";
    const name = match[2] ?? "";
    const attrSource = match[3] ?? "";
    const selfClosing = match[4] ?? "";
    position += whole.length;
    if (!ELEMENTS.has(name)) return null;

    if (closing) {
      if (attrSource.trim() !== "" || selfClosing) return null;
      const open = stack.pop();
      if (!open || open.name !== name || stack.length === 0) return null;
      continue;
    }

    count += 1;
    if (count > SKETCH_MAX_ELEMENTS) return null;
    const attrs = parseAttributes(attrSource);
    if (!attrs) return null;
    const node: Node = { name, attrs, children: [] };
    stack[stack.length - 1]?.children.push(node);
    if (!selfClosing) stack.push(node);
  }

  if (stack.length !== 1 || root.children.length !== 1) return null;
  const only = root.children[0];
  return only?.name === "svg" ? only : null;
}

function serialize(node: Node, isRoot: boolean): string {
  const attrs = node.attrs
    .filter(([name]) => !isRoot || name === "viewBox")
    .map(([name, value]) => ` ${name}="${value}"`)
    .join("");
  const rootAttrs = isRoot
    ? ` xmlns="${SVG_NAMESPACE}" viewBox="0 0 120 120"`
    : attrs;
  const inner = node.children.map((child) => serialize(child, false)).join("");
  return `<${node.name}${rootAttrs}>${inner}</${node.name}>`;
}

/** Returns clean SVG markup, or null if the input isn't a safe doodle. */
export function sanitizeSketch(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const text = input.trim();
  if (text.length === 0 || text.length > SKETCH_MAX_CHARS) return null;
  const tree = parse(text);
  if (!tree) return null;
  return serialize(tree, true);
}
