const allowed = new Set(['p', 'br', 'strong', 'em', 'u', 'ul', 'li']);
const discarded = new Set(['script', 'style', 'template', 'iframe', 'object', 'svg', 'math']);
const markup = /<!--|<\/?[a-z][\w:-]*(?=[\s/>])[^>]*>/i;

export function escapeText(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export function richFragment(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

export function sanitizeRich(html: string): string {
  if (!markup.test(html)) {
    const text = html.replace(/\u00a0|&nbsp;/gi, ' ');
    return text.trim() ? '<p>' + escapeText(text).replace(/\r\n?|\n/g, '<br>') + '</p>' : '';
  }

  function serialize(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      return escapeText(text.replaceAll('\u00a0', ' '));
    }
    if (!(node instanceof Element)) return '';
    const tag = ({ b: 'strong', i: 'em', ol: 'ul', div: 'p' } as Record<string, string>)[node.localName] ?? node.localName;
    if (discarded.has(tag)) return '';
    if (tag === 'br') return '<br>';
    const content = Array.from(node.childNodes, serialize).join('');
    return allowed.has(tag) ? '<' + tag + '>' + content + '</' + tag + '>' : content;
  }

  const content = Array.from(richFragment(html).childNodes, serialize).join('');
  if (!content.trim() || isRichEmpty(content)) return '';
  return markup.test(content) ? content : '<p>' + content + '</p>';
}

export function richToPlain(html: string): string {
  function read(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? '').replaceAll('\u00a0', ' ');
    if (node.nodeName === 'BR') return '\n';
    const text = Array.from(node.childNodes, read).join('');
    if (node.nodeName === 'LI') return text.trim() ? '\n• ' + text.trimStart() + '\n' : '';
    if (node.nodeName === 'P' || node.nodeName === 'UL') return '\n' + text + '\n';
    return text;
  }
  return read(richFragment(html)).replace(/\n[ \t]*\n+/g, '\n').trim();
}

export const isRichEmpty = (html: string): boolean => !html || !richFragment(html).textContent?.trim();

export function richEntries(html: string): string[] {
  const fragment = richFragment(html);
  const items = fragment.querySelectorAll('li');
  const blocks: NodeListOf<Element> = items.length ? items : fragment.querySelectorAll('p');
  if (!blocks.length) return fragment.textContent?.trim() ? [html] : [];

  return Array.from(blocks, block => {
    const entry = block.cloneNode(true) as Element;
    entry.querySelectorAll('ul, ol').forEach(list => list.remove());
    entry.querySelectorAll('p').forEach(paragraph => {
      if (paragraph.previousSibling) paragraph.before(document.createElement('br'));
      paragraph.replaceWith(...paragraph.childNodes);
    });
    return entry.textContent?.trim() ? entry.innerHTML : '';
  }).filter(Boolean);
}
