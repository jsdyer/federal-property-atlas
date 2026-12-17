export function folded(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
}
// Quoted text must occur in one field and end on a whole word.
export function phrase(query) {
  return /^"([^"]+)"$/.exec(query.trim())?.[1].trim() || "";
}
export function phraseTest(value) {
  const words = folded(value).replace(/\s+/g, " ");
  return row => {
    const field = row.search.replace(/[^\S\n]+/g, " ");
    let i = field.indexOf(words);
    while (i !== -1 && words) {
      if (!/[\p{L}\p{N}]/u.test(field[i-1] || "") &&
          !/[\p{L}\p{N}]/u.test(field[i+words.length] || "")) return true;
      i = field.indexOf(words, i+1);
    }
    return false;
  };
}
export function selectRows(records, query, kind, status, owner, special) {
  const terms=folded(query).split(/\s+/).filter(Boolean);
  const test = phrase(query) ? phraseTest(phrase(query)) : row => terms.every(term=>row.search.includes(term));
  return records.filter(row => (!kind || row.kind===kind) && (!status || row.status===status)
    && (!owner || row.owner===owner) && special(row) && test(row));
}
export function quote(value) { return '"'+String(value??'').replaceAll('"','""')+'"'; }
export function currency(value) { return new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'}).format(value); }
export function knownSum(values) {
  return values.some(v=>Number.isFinite(v)) ? values.reduce((t,v)=>t+(Number.isFinite(v)?v:0),0) : null;
}
