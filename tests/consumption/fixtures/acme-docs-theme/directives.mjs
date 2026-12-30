/** `:::recipe` becomes a section, and a Markua `{blurb, class: focus}` becomes a focus box. */
export default function acmeDirectives() {
  const visit = (node) => {
    if (node.type === 'containerDirective') {
      if (node.name === 'recipe') {
        node.data = { hName: 'section', hProperties: { className: ['acme-recipe'] } };
      } else if (node.name === 'generic' && node.attributes?.class === 'focus') {
        node.data = { hName: 'aside', hProperties: { className: ['acme-focus'] } };
      }
    }
    node.children?.forEach(visit);
  };
  return visit;
}
