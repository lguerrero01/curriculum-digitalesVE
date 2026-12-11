const allowed = new Set(['p', 'br', 'strong', 'em', 'u', 'ul', 'li']);
const discarded = new Set(['script', 'style', 'template', 'iframe', 'object', 'svg', 'math']);
const markup = /<!--|<\/?[a-z][\w:-]*(?=[\s/>])[^>]*>/i;

export function escapeText(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export const singleLine = (text: string): string => text.replace(/[\r\n]+/g, ' ');

export function richFragment(html: string): DocumentFragment {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content;
}

export function sanitizeRich(html: string, inline = false): string {
  if (!html.trim()) return '';
  if (!markup.test(html)) {
    const text = escapeText(inline ? singleLine(html) : html.replace(/\r\n?|\n/g, '\n')).replaceAll('\n', '<br>');
    return '<p>' + text + '</p>';
  }

  function serialize(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      return escapeText(inline ? singleLine(text) : text);
    }
    if (!(node instanceof Element)) return '';
    const tag = ({ b: 'strong', i: 'em', ol: 'ul', div: 'p' } as Record<string, string>)[node.localName] ?? node.localName;
    if (discarded.has(tag)) return '';
    if (tag === 'br') return inline ? ' ' : '<br>';
    const content = Array.from(node.childNodes, serialize).join('');
    if (inline && (tag === 'p' || tag === 'ul' || tag === 'li')) return content + ' ';
    return allowed.has(tag) ? '<' + tag + '>' + content + '</' + tag + '>' : content;
  }

  const content = Array.from(richFragment(html).childNodes, serialize).join('');
  if (!content.trim()) return '';
  if (inline) return '<p>' + content.trim() + '</p>';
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

export const richList = (values: string[]): string[] => values.filter(value => !isRichEmpty(value));
