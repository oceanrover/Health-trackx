export interface FirebaseRuntimeConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  oAuthClientId: string;
  source?: 'default' | 'custom';
}

export const CI_DEFAULT_APK_SHA1 =
  '36:82:AF:7B:C0:B7:4D:09:6C:00:47:90:3C:4E:68:E3:B9:61:71:2E';

const CUSTOM_FIREBASE_STORAGE_KEY = 'aether_custom_firebase_config_v1';

function asNonEmptyString(val: unknown): string | undefined {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : undefined;
}

/**
 * Strips simple JS wrapper syntax like `const firebaseConfig = { ... };`
 * and unquoted keys so pasted Firebase console snippets parse cleanly as JSON.
 */
function normalizePastedSnippet(raw: string): string {
  let text = raw.trim();
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }
  text = text
    .replace(/\/\/.*$/gm, '')
    .replace(/,\s*([}\]])/g, '$1')
    .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
    .replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"');
  return text;
}

function collectOauthClients(clients: Record<string, unknown>[]): Record<string, unknown>[] {
  const result: Record<string, unknown>[] = [];
  for (const client of clients) {
    if (Array.isArray(client?.oauth_client)) {
      result.push(...(client.oauth_client as Record<string, unknown>[]));
    }
    const services = client?.services as Record<string, unknown> | undefined;
    const appinvite = services?.appinvite_service as Record<string, unknown> | undefined;
    if (Array.isArray(appinvite?.other_platform_oauth_client)) {
      result.push(...(appinvite.other_platform_oauth_client as Record<string, unknown>[]));
    }
  }
  return result;
}

function normalizeSha1Hex(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const hex = raw.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
  if (hex.length !== 40) return null;
  return hex.match(/.{2}/g)?.join(':') ?? null;
}

/**
 * Parses either:
 * 1) A Firebase Web config / firebase-applet-config.json snippet
 * 2) A full Android `google-services.json` file (matching com.aetherhealth.app when present)
 */
export function parseFirebaseConfigInput(
  rawInput: string,
  optionalWebClientId?: string,
  optionalFirestoreDatabaseId?: string,
  optionalExpectedSha1?: string | null
):
  | { ok: true; config: FirebaseRuntimeConfig; warning?: string }
  | { ok: false; error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste or import your Firebase config JSON or google-services.json first.' };
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    try {
      parsed = JSON.parse(normalizePastedSnippet(trimmed)) as Record<string, unknown>;
    } catch {
      return {
        ok: false,
        error: 'Invalid JSON or Firebase config snippet. Check quotes and brackets and try again.',
      };
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Firebase config must be a JSON object.' };
  }

  const manualClientId = asNonEmptyString(optionalWebClientId);
  const manualDbId = asNonEmptyString(optionalFirestoreDatabaseId);

  if (manualClientId && !manualClientId.includes('.apps.googleusercontent.com')) {
    return {
      ok: false,
      error:
        'Web OAuth Client ID should look like "123456789-xxxx.apps.googleusercontent.com" (from Authentication -> Sign-in method -> Google -> Web SDK configuration).',
    };
  }

  // Detect Android `google-services.json` format
  if ('project_info' in parsed && 'client' in parsed && Array.isArray(parsed.client)) {
    const projectInfo = parsed.project_info as Record<string, unknown>;
    const projectId = asNonEmptyString(projectInfo?.project_id);
    const storageBucket = asNonEmptyString(projectInfo?.storage_bucket);
    const messagingSenderId = asNonEmptyString(projectInfo?.project_number);

    const clients = parsed.client as Record<string, unknown>[];
    const matchedClient =
      clients.find((c) => {
        const ci = c?.client_info as Record<string, unknown> | undefined;
        const androidInfo = ci?.android_client_info as Record<string, unknown> | undefined;
        return androidInfo?.package_name === 'com.aetherhealth.app';
      }) ?? clients[0];

    if (!matchedClient) {
      return { ok: false, error: 'No Android client found inside google-services.json.' };
    }

    const clientInfo = matchedClient.client_info as Record<string, unknown> | undefined;
    const appId = asNonEmptyString(clientInfo?.mobilesdk_app_id);

    const apiKeys = Array.isArray(matchedClient.api_key)
      ? (matchedClient.api_key as Record<string, unknown>[])
      : [];
    const apiKey = asNonEmptyString(apiKeys[0]?.current_key);

    // Search matched client first, then any sibling client entries for client_type === 3 (Web Client)
    const matchedOauths = collectOauthClients([matchedClient]);
    const prioritizedOauths = [
      ...matchedOauths,
      ...collectOauthClients(clients.filter((c) => c !== matchedClient)),
    ];
    const androidOauths = matchedOauths.filter((o) => Number(o?.client_type) === 1);
    const hasAndroidOauthClient = androidOauths.length > 0;
    const registeredSha1s = androidOauths
      .map((o) => {
        const info = o?.android_info as Record<string, unknown> | undefined;
        return normalizeSha1Hex(info?.certificate_hash);
      })
      .filter((s): s is string => Boolean(s));

    const webClientEntry = prioritizedOauths.find((o) => Number(o?.client_type) === 3);
    const extractedWebClientId = asNonEmptyString(webClientEntry?.client_id);
    const oAuthClientId = manualClientId ?? extractedWebClientId ?? '';

    if (!projectId || !apiKey || !appId) {
      return {
        ok: false,
        error: 'google-services.json is missing project_id, api_key, or mobilesdk_app_id.',
      };
    }
    if (!oAuthClientId) {
      return {
        ok: false,
        error:
          'No Web OAuth Client ID (client_type: 3) found in google-services.json. Enable Google Sign-In in Firebase Console -> Authentication -> Sign-in method first, re-download google-services.json, or paste the Web Client ID separately.',
      };
    }

    const expectedSha1 = normalizeSha1Hex(optionalExpectedSha1);
    let warning: string | undefined;
    if (!hasAndroidOauthClient) {
      warning = `This google-services.json has no Android OAuth client (client_type: 1). Add SHA-1 ${expectedSha1 || CI_DEFAULT_APK_SHA1} to com.aetherhealth.app in Firebase Console -> Project Settings, then re-download google-services.json.`;
    } else if (expectedSha1 && registeredSha1s.length > 0 && !registeredSha1s.includes(expectedSha1)) {
      warning = `SHA-1 mismatch: this google-services.json registers ${registeredSha1s.join(', ')}, while your APK uses ${expectedSha1}. Add ${expectedSha1} in Firebase Console -> Project Settings if Google Sign-In fails.`;
    }

    return {
      ok: true,
      warning,
      config: {
        projectId,
        appId,
        apiKey,
        authDomain: `${projectId}.firebaseapp.com`,
        firestoreDatabaseId: manualDbId ?? '(default)',
        ...(storageBucket ? { storageBucket } : {}),
        ...(messagingSenderId ? { messagingSenderId } : {}),
        oAuthClientId,
        source: 'custom',
      },
    };
  }

  // Standard Firebase Web Config / firebase-applet-config.json format
  const projectId = asNonEmptyString(parsed.projectId);
  const appId = asNonEmptyString(parsed.appId);
  const apiKey = asNonEmptyString(parsed.apiKey);
  const authDomain =
    asNonEmptyString(parsed.authDomain) ?? (projectId ? `${projectId}.firebaseapp.com` : undefined);
  const firestoreDatabaseId =
    manualDbId ?? asNonEmptyString(parsed.firestoreDatabaseId) ?? '(default)';
  const storageBucket = asNonEmptyString(parsed.storageBucket);
  const messagingSenderId = asNonEmptyString(parsed.messagingSenderId);
  const oAuthClientId =
    manualClientId ??
    asNonEmptyString(parsed.oAuthClientId) ??
    asNonEmptyString(parsed.webClientId) ??
    asNonEmptyString(parsed.clientId) ??
    '';

  if (!projectId || !apiKey || !appId || !authDomain) {
    return {
      ok: false,
      error: 'Firebase config must include projectId, apiKey, and appId.',
    };
  }

  if (!oAuthClientId) {
    return {
      ok: false,
      error:
        'Missing Web OAuth Client ID (oAuthClientId). Copy the Web client ID from Firebase Console -> Authentication -> Sign-in method -> Google -> Web SDK configuration.',
    };
  }

  return {
    ok: true,
    config: {
      projectId,
      appId,
      apiKey,
      authDomain,
      firestoreDatabaseId,
      ...(storageBucket ? { storageBucket } : {}),
      ...(messagingSenderId ? { messagingSenderId } : {}),
      oAuthClientId,
      source: 'custom',
    },
  };
}

export function loadSavedCustomFirebaseConfig(): FirebaseRuntimeConfig | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CUSTOM_FIREBASE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FirebaseRuntimeConfig>;
    if (!parsed.projectId || !parsed.apiKey || !parsed.appId || !parsed.oAuthClientId) {
      return null;
    }
    return {
      projectId: parsed.projectId,
      appId: parsed.appId,
      apiKey: parsed.apiKey,
      authDomain: parsed.authDomain || `${parsed.projectId}.firebaseapp.com`,
      firestoreDatabaseId: parsed.firestoreDatabaseId || '(default)',
      storageBucket: parsed.storageBucket,
      messagingSenderId: parsed.messagingSenderId,
      oAuthClientId: parsed.oAuthClientId,
      source: 'custom',
    };
  } catch {
    return null;
  }
}

export function saveCustomFirebaseConfig(config: FirebaseRuntimeConfig): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(CUSTOM_FIREBASE_STORAGE_KEY, JSON.stringify({ ...config, source: 'custom' }));
}

export function clearCustomFirebaseConfig(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(CUSTOM_FIREBASE_STORAGE_KEY);
}
