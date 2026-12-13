export const DEFAULT_ASIACELL_BEECELL_CONFIG = {
  baseUrl: 'https://bilunipal.tickhighs.com/beecell-asiacell',
  serviceId: '13237',
  timeoutMs: 20000,
  pollIntervalMs: 2500,
  pollTimeoutMs: 30000,
};

export function parseAsiacellBeecellConfig(raw) {
  if (!raw) return { ...DEFAULT_ASIACELL_BEECELL_CONFIG };
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_ASIACELL_BEECELL_CONFIG };
    }
    return {
      ...DEFAULT_ASIACELL_BEECELL_CONFIG,
      baseUrl:
        String(parsed.baseUrl || DEFAULT_ASIACELL_BEECELL_CONFIG.baseUrl).trim(),
      serviceId:
        String(parsed.serviceId || DEFAULT_ASIACELL_BEECELL_CONFIG.serviceId).trim(),
      timeoutMs: Math.max(
        15000,
        Number(parsed.timeoutMs) || DEFAULT_ASIACELL_BEECELL_CONFIG.timeoutMs,
      ),
      pollIntervalMs: Math.max(
        1000,
        Number(parsed.pollIntervalMs) || DEFAULT_ASIACELL_BEECELL_CONFIG.pollIntervalMs,
      ),
      pollTimeoutMs: Math.max(
        5000,
        Number(parsed.pollTimeoutMs) || DEFAULT_ASIACELL_BEECELL_CONFIG.pollTimeoutMs,
      ),
    };
  } catch {
    return { ...DEFAULT_ASIACELL_BEECELL_CONFIG };
  }
}
