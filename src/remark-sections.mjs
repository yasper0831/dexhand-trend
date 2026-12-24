// English section headings for the English reports (## / ### headings of a body).
import { SECTION_EN } from './i18n.ts';

function textOf(node) {
  if (!node) return '';
  if (node.type === 'text' || node.type === 'inlineCode') return node.value;
  return (node.children || []).map(textOf).join('');
}

export default function remarkSectionHeadings() {
  return (tree) => {
    const walk = (node) => {
      if (node?.type === 'heading') {
        const en = SECTION_EN[textOf(node).trim()];
        if (en) node.children = [{ type: 'text', value: en }];
      }
      for (const child of node?.children || []) walk(child);
    };
    walk(tree);
  };
}
