// Reports ("Report a problem", "Report your trainer", "Report this device"). They go by e-mail to the address in js/config.js (REPORT_EMAIL):
// the app opens the person's own mail program with the message ready, they only write what happened, and their reply address comes with
// the e-mail. No server. The details are only: the Bluetooth name of the device (e.g. "Tacx Flux"), its services, the protocol, the control
// features, the platform, the app version and the last connection steps. Without an address the app hides the report buttons.

/** The details the app adds by itself (device, protocol, platform, version). Never anything the person did not see on their own screen. */
export function reportLines({ name = '', services = [], protocol = '', features = null, native = false, version = '', lang = '', extra = [] } = {}) {
  const yn = (v) => (v ? 'yes' : 'no');
  const lines = [];
  lines.push(`BLE name: ${name || 'not connected'}`);
  lines.push(`BLE services: ${services.length ? services.join(', ') : 'unknown'}`);
  lines.push(`Protocol used: ${protocol || 'unknown'}`);
  if (features) lines.push(`ERG (target power) available: ${yn(features.power)}`, `Gradient (simulation) available: ${yn(features.simulation)}`, `Resistance control available: ${yn(features.resistance)}`);
  lines.push(`Platform: ${native ? 'Android app' : 'Web'}`, `App version: ${version}`);
  if (lang) lines.push(`Language: ${lang}`);
  return [...lines, ...extra.filter(Boolean)];
}
const titleOf = (kind, name) => (kind === 'device' ? `[Device] ${name || 'Unknown device'}` : kind === 'problem' ? '[Problem] Report from Spindro' : `[Trainer] ${name || 'My trainer'}`);

/** A ready e-mail: the person writes what happened at the top, the details are below a line. Returns { url, text }: `url` is the mailto: link,
 *  `text` the same message as plain text (for "Copy the report" when no mail program opens). Some mail programs refuse very long links:
 *  lines are dropped from the END of the automatic part (the least important last) until the link fits. */
export function buildMail({ to, subject, intro = 'Write here what happened:', autoLabel = 'Details added by the app', lines = [], max = 1900 }) {
  const head = `${intro}\n\n\n\n--- ${autoLabel} ---\n`;
  const make = (ls, cut) => `${head}${ls.join('\n')}${cut ? '\n…' : ''}`;
  const link = (body) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const ls = [...lines]; let body = make(ls, false);
  while (link(body).length > max && ls.length > 3) { ls.pop(); body = make(ls, true); }
  return { url: link(body), text: `To: ${to}\nSubject: ${subject}\n\n${make(lines, false)}` };
}

/** The mailto: link of a trainer or device report, for the address in js/config.js (REPORT_EMAIL). Without an address there is no report: ''. */
export function buildReportUrl({ name = '', services = [], protocol = '', features = null, kind = 'trainer', native = false, version = '', lang = '', email = '', intro, autoLabel, extra = [] } = {}) {
  if (!email) return '';
  const lines = reportLines({ name, services, protocol, features, native, version, lang, extra });
  return buildMail({ to: email, subject: titleOf(kind, name), intro, autoLabel, lines }).url;
}
