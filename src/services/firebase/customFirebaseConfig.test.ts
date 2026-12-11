import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFirebaseConfigInput } from './customFirebaseConfig';

test('parses JS-style Firebase web config snippet with separate Web OAuth Client ID', () => {
  const snippet = `
    const firebaseConfig = {
      apiKey: "AIzaFakeKey123",
      authDomain: "my-health-app.firebaseapp.com",
      projectId: "my-health-app",
      storageBucket: "my-health-app.firebasestorage.app",
      messagingSenderId: "99887766",
      appId: "1:99887766:web:abcdef1234",
    };
  `;

  const result = parseFirebaseConfigInput(
    snippet,
    '99887766-webclient.apps.googleusercontent.com'
  );
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.config.projectId, 'my-health-app');
    assert.equal(result.config.firestoreDatabaseId, '(default)');
    assert.equal(result.config.oAuthClientId, '99887766-webclient.apps.googleusercontent.com');
  }
});

test('parses Android google-services.json and extracts client_type 3 Web Client ID', () => {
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
          {
            client_id: '11223344-web.apps.googleusercontent.com',
            client_type: 3,
          },
        ],
        api_key: [{ current_key: 'AIzaCustomAndroidKey' }],
      },
    ],
  });

  const result = parseFirebaseConfigInput(googleServicesJson);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.config.projectId, 'aether-custom');
    assert.equal(result.config.apiKey, 'AIzaCustomAndroidKey');
    assert.equal(result.config.oAuthClientId, '11223344-web.apps.googleusercontent.com');
    assert.equal(result.config.firestoreDatabaseId, '(default)');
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
        api_key: [{ current_key: 'AIzaNoWebClient' }],
      },
    ],
  });

  const result = parseFirebaseConfigInput(incompleteJson);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.match(result.error, /Web OAuth Client ID/i);
  }
});
