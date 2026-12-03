/**
 * Crawlers, link unfurlers, monitors and command-line clients. A deliberately
 * simple user-agent check: it keeps the obvious machines out of the numbers
 * without pretending to be bot detection. Headless Chrome is NOT listed: it is
 * also what the automated browser tests drive.
 */
const BOT_PATTERN =
  /bot\b|bot[/\-_ ]|crawl|spider|slurp|facebookexternalhit|embedly|preview|lighthouse|pagespeed|monitor|uptime|curl\/|wget|python-requests|go-http-client|java\/|libwww|httpclient|okhttp|scrapy|headless.*crawler/i;

/** True when the request very likely did not come from a person browsing. */
export function isBot(userAgent: string | null | undefined): boolean {
  const agent = userAgent?.trim();
  if (!agent) return true;
  return BOT_PATTERN.test(agent);
}
