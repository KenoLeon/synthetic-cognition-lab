// Keno's report-run go, as recorded in STATE.md. The only accepted form is a line that starts exactly
//   Report-run go (Keno): YYYY-MM-DD
// at column 0 (no indent, bullet or bold), with a real calendar date equal to the --keno-go date, followed
// by the end of the line or whitespace. Anything else (a line that only mentions "Report-run go" and a
// date somewhere, a bullet, another wording, an impossible date) is refused.
export const GO_PREFIX = 'Report-run go (Keno): ';

export const validDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
  && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;

// One line: returns its date if it is an exact go line, else null.
export function goLineDate(line) {
  const m = /^Report-run go \(Keno\): (\d{4}-\d{2}-\d{2})(?=\s|$)/.exec(line);
  return m && validDate(m[1]) ? m[1] : null;
}

// The whole STATE.md text: true if some line is an exact go line for `date`.
export function reportRunGoOk(stateText, date) {
  if (!validDate(date)) return false;
  return stateText.split(/\r?\n/).some((l) => goLineDate(l) === date);
}
