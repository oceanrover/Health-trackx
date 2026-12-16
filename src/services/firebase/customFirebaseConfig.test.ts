import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CI_DEFAULT_APK_SHA1,
  parseFirebaseConfigInput,
} from './customFirebaseConfig';

test('parses JS-style Firebase web config snippet with separate Web OAuth Client ID and optional DB ID', () => {
  const snippet = `
    const firebaseConfig = {
      apiKey: "TEST_ONLY_KEY_123",
      authDomain: "my-health-app.firebaseapp.com",
      projectId: "my-health-app",
      storageBucket: "my-health-app.firebasestorage.app",
      messagingSenderId: "99887766",
      appId: "1:99887766:web:abcdef1234",
    };
  `;

  const result = parseFirebaseConfigInput(
    snippet,
    '99887766-webclient.apps.googleusercontent.com',
    'custom-db'
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.config.projectId, 'my-health-app');
    assert.equal(result.config.firestoreDatabaseId, 'custom-db');
    assert.equal(result.config.oAuthClientId, '99887766-webclient.apps.googleusercontent.com');
  }
});

test('parses Android google-services.json and extracts client_type 3 Web Client ID even from sibling client entry', () => {
  const googleServicesJson = JSON.stringify({
    project_info: {
      project_number: '11223344',
      project_id: 'aether-custom',
      storage_bucket: 'aether-custom.firebasestorage.app',
    },
    client: [
      {
        client_info: {
          mobilesdk_app_id: '1:11223344:android:9999aaaa',
          android_client_info: { package_name: 'com.aetherhealth.app' },
        },
        oauth_client: [
          {
            client_id: '11223344-android.apps.googleusercontent.com',
            client_type: 1,
          },
        ],
        api_key: [{ current_key: 'TEST_ONLY_ANDROID_KEY' }],
      },
      {
        client_info: {
          mobilesdk_app_id: '1:11223344:android:otherpkg',
          android_client_info: { package_name: 'com.other.app' },
        },
        services: {
          appinvite_service: {
            other_platform_oauth_client: [
              {
                client_id: '11223344-web.apps.googleusercontent.com',
                client_type: 3,
              },
            ],
          },
        },
        api_key: [{ current_key: 'TEST_ONLY_OTHER_KEY' }],
      },
    ],
  });

  const result = parseFirebaseConfigInput(googleServicesJson);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.config.projectId, 'aether-custom');
    assert.equal(result.config.apiKey, 'TEST_ONLY_ANDROID_KEY');
    assert.equal(result.config.oAuthClientId, '11223344-web.apps.googleusercontent.com');
    assert.equal(result.config.firestoreDatabaseId, '(default)');
    assert.equal(result.warning, undefined);
  }
});

test('warns cleanly when google-services.json has Web Client ID (type 3) but lacks Android SHA-1 client (type 1)', () => {
  const noAndroidShaJson = JSON.stringify({
    project_info: { project_id: 'just-drake-8klwk' },
    client: [
      {
        client_info: {
          mobilesdk_app_id: '1:156981656265:android:13f2bb0df952f6e589eb18',
          android_client_info: { package_name: 'com.aetherhealth.app' },
        },
        oauth_client: [
          {
            client_id: '156981656265-15er9jujd5pknao28qm449h8b0sn7mu1.apps.googleusercontent.com',
            client_type: 3,
          },
        ],
        api_key: [{ current_key: 'TEST_ONLY_ANDROID_KEY_2' }],
      },
    ],
  });

  const result = parseFirebaseConfigInput(noAndroidShaJson);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.match(result.warning ?? '', /client_type: 1/i);
    assert.match(result.warning ?? '', new RegExp(CI_DEFAULT_APK_SHA1));
  }
});

test('warns when google-services.json certificate_hash does not match active APK SHA-1', () => {
  const mismatchJson = JSON.stringify({
    project_info: { project_id: 'just-drake-8klwk' },
    client: [
      {
        client_info: {
          mobilesdk_app_id: '1:156981656265:android:13f2bb0df952f6e589eb18',
          android_client_info: { package_name: 'com.aetherhealth.app' },
        },
        oauth_client: [
          {
            client_id: '156981656265-h41.apps.googleusercontent.com',
            client_type: 1,
            android_info: {
              package_name: 'com.aetherhealth.app',
              certificate_hash: 'e07735bda471f22c911f8936dad2780d6b6fdac7',
            },
          },
          {
            client_id: '156981656265-web.apps.googleusercontent.com',
            client_type: 3,
          },
        ],
        api_key: [{ current_key: 'TEST_ONLY_ANDROID_KEY_3' }],
      },
    ],
  });

  const mismatch = parseFirebaseConfigInput(mismatchJson, undefined, undefined, CI_DEFAULT_APK_SHA1);
  assert.equal(mismatch.ok, true);
  if (mismatch.ok) {
    assert.match(mismatch.warning ?? '', /SHA-1 mismatch/i);
    assert.match(mismatch.warning ?? '', /E0:77:35:BD/);
  }

  const matched = parseFirebaseConfigInput(
    mismatchJson,
    undefined,
    undefined,
    'E0:77:35:BD:A4:71:F2:2C:91:1F:89:36:DA:D2:78:0D:6B:6F:DA:C7'
  );
  assert.equal(matched.ok, true);
  if (matched.ok) {
    assert.equal(matched.warning, undefined);
  }
});

test('rejects google-services.json cleanly when Web Client ID (client_type 3) is absent', () => {
  const incompleteJson = JSON.stringify({
    project_info: { project_id: 'aether-no-web' },
    client: [
      {
        client_info: {
          mobilesdk_app_id: '1:111:android:222',
          android_client_info: { package_name: 'com.aetherhealth.app' },
        },
        oauth_client: [{ client_id: '111-android.apps.googleusercontent.com', client_type: 1 }],
        api_key: [{ current_key: 'TEST_ONLY_NO_WEB_KEY' }],
      },
    ],
  });

  const result = parseFirebaseConfigInput(incompleteJson);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.error, /Web OAuth Client ID/i);
  }
});

test('rejects invalid Web OAuth Client ID strings early and exports CI SHA-1 constant', () => {
  assert.match(CI_DEFAULT_APK_SHA1, /^([0-9A-F]{2}:){19}[0-9A-F]{2}$/);
  const result = parseFirebaseConfigInput(
    '{"projectId":"p1","apiKey":"k1","appId":"1:2:web:3"}',
    'not-a-valid-client-id'
  );
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.error, /\.apps\.googleusercontent\.com/);
  }
});
