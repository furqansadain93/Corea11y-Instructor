// Text to sign: turns a short English sentence into a list of dictionary signs.
// No AI: spelling fix, simple word forms, multi-word signs, whole-phrase
// signs, fingerspelled names, and a strict check that every sign exists.
// Word-order rules come from the dictionary's "grammar" section and must be
// confirmed by a Deaf tester.

export const MAX_CHARS = 50;

const FUNCTION_WORDS = new Set([
  'a', 'an', 'the', 'to', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'of', 'do', 'does', 'did',
  'please', 'and', 'can', 'could', 'will', 'would', 'shall', 'should', 'at', 'in', 'on',
]);
const NEGATIONS = new Set(['not', 'no', 'never', 'dont', 'doesnt', 'didnt', 'cant', 'cannot', 'wont', 'isnt', 'arent', 'wasnt', 'werent']);
const QUESTION_WORDS = new Set(['what', 'where', 'who', 'when', 'why', 'how', 'which']);
const QUESTION_STARTERS = new Set(['do', 'does', 'did', 'can', 'could', 'is', 'are', 'will', 'would', 'shall', 'should', 'may']);
const IRREGULAR = {
  went: 'go', gone: 'go', goes: 'go', going: 'go', liked: 'like', likes: 'like', liking: 'like',
  wanted: 'want', wants: 'want', wanting: 'want', played: 'play', plays: 'play', playing: 'play',
  me: 'i', mine: 'my', schools: 'school', parks: 'park', names: 'name',
};
// Extra words the spell checker knows (so it does not "correct" them into signs).
const COMMON = ['we', 'you', 'he', 'she', 'they', 'it', 'us', 'them', 'your', 'his', 'her', 'our', 'their', 'with', 'for', 'but', 'or', 'there', 'here', 'this', 'that', 'yes', 'sorry', 'understand'];

// Edit distance; swapping two neighbouring letters counts as one edit.
function levenshtein(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// Build lookup tables from the dictionary (library/dictionary.json).
export function indexDictionary(dict) {
  const word = new Map(); // single word -> sign id
  const multi = new Map(); // "play ground" -> sign id (2-3 words)
  for (const s of dict.signs || []) {
    for (const w of s.words || []) {
      const k = w.toLowerCase().trim();
      if (k.includes(' ')) multi.set(k, s.id); else word.set(k, s.id);
    }
  }
  const phrases = new Map();
  for (const p of dict.phrases || []) for (const s of p.sentences || []) phrases.set(normalise(s).join(' '), p.id);
  // Words with more than one sign (e.g. aunt = khala or phuppi): never guessed.
  const ambiguous = new Map();
  const byId = new Map([...(dict.signs || []), ...(dict.phrases || [])].map((x) => [x.id, x]));
  for (const [w, opts] of Object.entries(dict.ambiguous || {})) {
    ambiguous.set(w.toLowerCase(), opts.map((id) => ({ id, word: byId.get(id)?.words?.[0] || id })));
  }
  const ids = new Set([...(dict.signs || []).map((s) => s.id), ...(dict.phrases || []).map((p) => p.id)]);
  const letters = new Set(Object.keys(dict.fingerspelling || {}).map((l) => l.toUpperCase()));
  const vocab = new Set([...word.keys(), ...[...multi.keys(), ...ambiguous.keys()].flatMap((k) => k.split(' ')), ...FUNCTION_WORDS, ...NEGATIONS, ...QUESTION_WORDS, ...Object.keys(IRREGULAR), ...COMMON]);
  return { dict, word, multi, phrases, ids, letters, vocab, ambiguous };
}

// Lower-case words without punctuation; "don't" -> "dont".
export function normalise(text) {
  return text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
}

function tokensWithCase(text) {
  return text.replace(/[’']/g, '').replace(/[^A-Za-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
}

function lemma(w, idx) {
  if (IRREGULAR[w]) return IRREGULAR[w];
  if (idx.word.has(w) || FUNCTION_WORDS.has(w) || w.length < 4) return w;
  for (const [suffix, add] of [['ing', ''], ['ing', 'e'], ['ed', ''], ['ed', 'e'], ['es', ''], ['s', '']]) {
    if (w.endsWith(suffix)) {
      const base = w.slice(0, -suffix.length) + add;
      if (idx.word.has(base)) return base;
    }
  }
  return w;
}

function spellFix(w, idx) {
  if (idx.vocab.has(w) || /\d/.test(w)) return w;
  let best = null;
  let bestD = Infinity;
  let tie = false;
  for (const v of idx.vocab) {
    if (Math.abs(v.length - w.length) > 2) continue;
    const d = levenshtein(w, v);
    if (d < bestD) { best = v; bestD = d; tie = false; } else if (d === bestD) tie = true;
  }
  // Short words are never corrected: "sun" must not become "son".
  const limit = w.length <= 4 ? 0 : w.length <= 7 ? 1 : 2;
  return best && bestD <= limit && !tie ? best : w;
}

/**
 * Translate a sentence. Returns:
 * { ok, input, corrected, tokens: [{ text, kind: 'sign'|'spell'|'dropped'|'missing'|'phrase', id }],
 *   signs: [id | 'FS:ALI'], face: null|'wh-question'|'yes-no-question', missing: [words],
 *   corrections: [{ from, to }], placeholders: [ids], message }
 */
export function translate(input, idx) {
  const out = { ok: false, input, corrected: '', tokens: [], signs: [], face: null, missing: [], ambiguous: [], corrections: [], placeholders: [], message: '' };
  const text = (input || '').trim();
  if (!text) { out.message = 'Type a sentence first.'; return out; }
  if (text.length > MAX_CHARS) { out.message = `Too long: ${text.length} characters (maximum ${MAX_CHARS}). Split it into shorter sentences.`; return out; }

  const raw = tokensWithCase(text);
  const lower = raw.map((w) => w.toLowerCase());
  // Names are found before spelling is fixed, so "Ali" is never "corrected".
  // After "my name is" / "I am" a word is a name and is spelled; elsewhere a
  // capitalised word is a name unless it is a sign ("I like Lahore" signs LAHORE).
  const isName = lower.map((w, i) => (
    (i > 0 && lower[i - 1] === 'name')
    || (i > 1 && lower[i - 1] === 'is' && lower[i - 2] === 'name')
    || (i > 1 && lower[i - 1] === 'am' && lower[i - 2] === 'i' && !idx.word.has(w))
  ) || (i > 0 && /^[A-Z]/.test(raw[i]) && !idx.vocab.has(w)));
  const fixed = lower.map((w, i) => (isName[i] ? w : spellFix(w, idx)));
  fixed.forEach((w, i) => { if (w !== lower[i]) out.corrections.push({ from: raw[i], to: w }); });
  const lemmas = fixed.map((w) => lemma(w, idx));
  let corrected = text;
  for (const c of out.corrections) corrected = corrected.replace(new RegExp(`\\b${c.from}\\b`), c.to);
  corrected = sentenceCase(corrected);
  out.corrected = /[.?!]$/.test(corrected) ? corrected : `${corrected}.`;

  // Whole-phrase signs (recorded as one sentence: most natural).
  const phraseId = idx.phrases.get(fixed.join(' '));
  if (phraseId) {
    out.tokens = [{ text: out.corrected, kind: 'phrase', id: phraseId }];
    out.signs = [phraseId];
    finish(out, idx);
    return out;
  }

  const isQuestion = /\?\s*$/.test(text) || QUESTION_WORDS.has(fixed[0]) || QUESTION_STARTERS.has(fixed[0]);
  const hasWh = fixed.some((w) => QUESTION_WORDS.has(w));
  if (isQuestion) out.face = hasWh ? 'wh-question' : 'yes-no-question';

  const g = idx.dict.grammar || {};
  let negated = false;

  for (let i = 0; i < fixed.length; i++) {
    // Longest multi-word sign first ("play ground"), also written together ("playground").
    let matched = false;
    for (const n of [4, 3, 2]) {
      if (i + n > fixed.length) continue;
      const span = lemmas.slice(i, i + n);
      const id = idx.multi.get(span.join(' ')) || idx.word.get(span.join(''));
      const amb = !id && idx.ambiguous.get(span.join(' '));
      if (amb) {
        out.tokens.push({ text: raw.slice(i, i + n).join(' '), kind: 'ambiguous' });
        out.ambiguous.push({ word: span.join(' '), options: amb });
        i += n - 1;
        matched = true;
        break;
      }
      if (id) {
        out.tokens.push({ text: raw.slice(i, i + n).join(' '), kind: 'sign', id });
        i += n - 1;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    const w = lemmas[i];
    const original = raw[i];
    if (NEGATIONS.has(fixed[i])) {
      negated = true;
      const neg = g.negationSign && idx.ids.has(g.negationSign) ? g.negationSign : null;
      if (neg) out.tokens.push({ text: original, kind: 'sign', id: neg, negation: true });
      else { out.tokens.push({ text: original, kind: 'missing' }); out.missing.push('not'); }
      continue;
    }
    const id = idx.word.get(w);
    if (id) { out.tokens.push({ text: original, kind: 'sign', id, wh: QUESTION_WORDS.has(w) }); continue; }
    const amb = idx.ambiguous.get(w) || idx.ambiguous.get(fixed[i]);
    if (amb) {
      out.tokens.push({ text: original, kind: 'ambiguous' });
      out.ambiguous.push({ word: fixed[i], options: amb });
      continue;
    }
    if (FUNCTION_WORDS.has(w) || (i === 0 && QUESTION_STARTERS.has(w))) { out.tokens.push({ text: original, kind: 'dropped' }); continue; }
    // Names: capitalised (not the first word) or after "name is" / "I am".
    if (isName[i] && [...w.toUpperCase()].every((c) => idx.letters.has(c))) {
      out.tokens.push({ text: original, kind: 'spell', id: `FS:${w.toUpperCase()}` });
      continue;
    }
    out.tokens.push({ text: original, kind: 'missing' });
    out.missing.push(w);
  }

  // Sign order (placeholder rules until confirmed by a Deaf tester).
  let signs = out.tokens.filter((t) => t.kind === 'sign' || t.kind === 'spell');
  if (g.questionWordLast && out.face === 'wh-question') {
    const wh = signs.filter((t) => t.wh);
    signs = [...signs.filter((t) => !t.wh), ...wh];
  }
  if (g.negationLast && negated) {
    const neg = signs.filter((t) => t.negation);
    signs = [...signs.filter((t) => !t.negation), ...neg];
  }
  out.signs = signs.map((t) => t.id);
  // PSL signers end a question with the question sign (drawing "?" in the air),
  // as well as the question face. Which questions get it is set in the
  // dictionary's grammar (checked with PSL videos: yes/no questions).
  const qFor = g.questionSignFor || [];
  if (out.face && g.questionSign && qFor.includes(out.face) && idx.ids.has(g.questionSign) && out.signs[out.signs.length - 1] !== g.questionSign) {
    out.signs.push(g.questionSign);
    out.tokens.push({ text: '?', kind: 'sign', id: g.questionSign });
  }
  finish(out, idx);
  return out;
}

function finish(out, idx) {
  out.missing = [...new Set(out.missing)];
  if (out.ambiguous.length) {
    out.ok = false;
    out.message = out.ambiguous.map((a) => (a.options.length > 1
      ? `"${a.word}" has more than one sign in PSL: ${a.options.map((o) => `"${o.word}"`).join(' or ')}. Type the one you mean.`
      : `"${a.word}": only ${`"${a.options[0].word}"`} is in the library. Type that if it's what you mean.`)).join(' ');
    if (out.missing.length) out.message += ` Also no sign for ${out.missing.map((m) => `"${m}"`).join(', ')}.`;
    return;
  }
  if (out.missing.length) {
    out.ok = false;
    const said = (m) => { const c = out.corrections.find((x) => x.to === m); return c ? `"${c.from}" (read as "${m}")` : `"${m}"`; };
    out.message = `Can't sign this yet: no sign for ${out.missing.map(said).join(', ')}. Try rephrasing, or record ${out.missing.length > 1 ? 'these signs' : 'this sign'}.`;
    return;
  }
  if (!out.signs.length) { out.ok = false; out.message = 'Nothing to sign.'; return; }
  // Final check in code: every sign and letter must exist.
  for (const s of out.signs) {
    const okSign = s.startsWith('FS:') ? [...s.slice(3)].every((c) => idx.letters.has(c)) : idx.ids.has(s);
    if (!okSign) { out.ok = false; out.message = `Internal check failed: ${s} is not in the dictionary.`; return; }
  }
  const byId = new Map([...(idx.dict.signs || []), ...(idx.dict.phrases || [])].map((s) => [s.id, s]));
  out.placeholders = out.signs.filter((s) => !s.startsWith('FS:') && byId.get(s)?.placeholder);
  if (out.signs.some((s) => s.startsWith('FS:')) && idx.dict.fingerspellingPlaceholder) out.placeholders.push('fingerspelling');
  out.ok = true;
  out.message = '';
}

// What the avatar will sign, written out from the signs themselves (not AI).
export function willSign(result) {
  const parts = result.signs.map((s) => (s.startsWith('FS:') ? `${[...s.slice(3)].join('-')} (spelled)` : s === 'QUESTION-MARK' ? '? (question sign)' : s));
  const face = result.face === 'wh-question' ? ' (question face: "where/what…?")' : result.face === 'yes-no-question' ? ' (question face: yes/no)' : '';
  return parts.join(' · ') + face;
}

function sentenceCase(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
