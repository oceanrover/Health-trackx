export const APP_VERSION = '2026.12.1';
export const APP_RELEASE_CHANNEL = 'Stable';
export const APP_VERSION_PATTERN_LABEL = 'YYYY.MM.BUILD';

export interface ParsedAppVersion {
  nums: number[];
  hasPrerelease: boolean;
  isCalVer: boolean;
}

export function parseAppVersion(raw: string): ParsedAppVersion {
  const cleaned = raw.trim().replace(/^v/i, '');
  const [corePart, prePart] = cleaned.split(/[-+]/, 2);
  const nums = corePart.split('.').map((seg) => {
    const parsed = Number.parseInt(seg.replace(/[^0-9]/g, ''), 10);
    return Number.isFinite(parsed) ? parsed : 0;
  });
  while (nums.length < 3) nums.push(0);
  const isCalVer = nums[0] >= 2020 && nums[1] >= 1 && nums[1] <= 12;
  return {
    nums,
    hasPrerelease: Boolean(prePart && !cleaned.includes('+')),
    isCalVer,
  };
}

export function compareAppVersions(a: string, b: string): number {
  const pa = parseAppVersion(a);
  const pb = parseAppVersion(b);
  const len = Math.max(pa.nums.length, pb.nums.length);
  for (let i = 0; i < len; i += 1) {
    const va = pa.nums[i] ?? 0;
    const vb = pb.nums[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  if (pa.hasPrerelease !== pb.hasPrerelease) {
    return pa.hasPrerelease ? -1 : 1;
  }
  return 0;
}

export function formatVersionTag(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return `v${APP_VERSION}`;
  return trimmed.startsWith('v') || trimmed.startsWith('V') ? trimmed : `v${trimmed}`;
}

export function formatDisplayVersion(version: string, build?: string): string {
  const clean = version.trim().replace(/^v/i, '') || APP_VERSION;
  if (build && build !== 'web' && build.trim()) {
    return `${clean} · Build ${build.trim()}`;
  }
  return `${clean} · ${APP_RELEASE_CHANNEL}`;
}

export function computeAndroidVersionCode(year: number, month: number, runNumber: number): number {
  const safeYear = Math.max(2024, Math.min(2099, Math.floor(year)));
  const safeMonth = Math.max(1, Math.min(12, Math.floor(month)));
  const safeBuild = Math.max(1, Math.min(999, Math.floor(runNumber)));
  return safeYear * 100000 + safeMonth * 1000 + safeBuild;
}
