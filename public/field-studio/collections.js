export function collectionForLink(query, proposals, crystals) {
  const set = query.get('set');
  if (!crystals && set === 'refined') return set;
  if (set === 'first' || set === 'new') return set;
  if (set === null) {
    const index = proposals.findIndex(option => option.id === query.get('look'));
    if (index >= 0) return index < 4 ? 'first' : index < 8 ? 'new' : 'refined';
  }
  return crystals ? 'new' : 'refined';
}

export function collectionOptions(proposals, set) {
  if (set === 'refined') return proposals.slice(8);
  return set === 'first' ? proposals.slice(0, 4) : proposals.slice(4, 8);
}
