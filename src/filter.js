export function headerMatches(headers, spec) {
  if (!spec) return true;
  const [k, v] = String(spec).split('=');
  const got = headers[String(k).toLowerCase()];
  return Array.isArray(got) ? got.includes(v) : String(got || '') === v;
}

