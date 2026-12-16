import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTION_COOLDOWN_MS,
  DEFAULT_MAX_TEXT_LENGTH,
  GENERIC_SERVICE_ERROR,
  isCooldownActive,
  isSafeHttpUrl,
  isSafeImageSrc,
  isWhitespaceOnly,
  sanitizeBoundedText,
  sanitizeExternalUrl,
  sanitizeImageSrc,
  toSafeErrorMessage,
} from './inputSecurity';

test('isWhitespaceOnly rejects empty and whitespace-only strings', () => {
  assert.equal(isWhitespaceOnly(''), true);
  assert.equal(isWhitespaceOnly('   \n\t  '), true);
  assert.equal(isWhitespaceOnly(null), true);
  assert.equal(isWhitespaceOnly('Morning Walk'), false);
});

test('sanitizeBoundedText trims, removes control chars, and enforces max length <= 1000 by default', () => {
  const longText = 'A'.repeat(1500);
  const sanitized = sanitizeBoundedText(`  ${longText}  `);
  assert.equal(sanitized.length, DEFAULT_MAX_TEXT_LENGTH);

  const withControl = 'Hello\u0000\u0007 World';
  assert.equal(sanitizeBoundedText(withControl, 50), 'Hello World');
});

test('isSafeHttpUrl & sanitizeExternalUrl allow http/https and block javascript/data XSS URIs', () => {
  assert.equal(isSafeHttpUrl('https://github.com/oceanrover/Health-trackx/releases'), true);
  assert.equal(isSafeHttpUrl('http://localhost:3000'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpUrl('vbscript:msgbox(1)'), false);

  assert.equal(
    sanitizeExternalUrl('javascript:alert(1)', 'https://github.com/oceanrover/Health-trackx'),
    'https://github.com/oceanrover/Health-trackx'
  );
});

test('isSafeImageSrc allows safe raster data URLs and HTTPS URLs while blocking SVG/HTML XSS payloads', () => {
  assert.equal(isSafeImageSrc('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeImageSrc('https://lh3.googleusercontent.com/a/avatar'), true);
  assert.equal(isSafeImageSrc('data:image/svg+xml;base64,PHN2ZyBvbmxvYWQ9YWxlcnQoMSk+PC9zdmc+'), false);
  assert.equal(isSafeImageSrc('javascript:alert(1)'), false);
  assert.equal(sanitizeImageSrc('data:text/html;base64,PGI+'), null);
});

test('isCooldownActive enforces 3-second cooldown after last completion', () => {
  assert.equal(isCooldownActive(null, 5000), false);
  assert.equal(isCooldownActive(1000, 3999, ACTION_COOLDOWN_MS), true);
  assert.equal(isCooldownActive(1000, 4000, ACTION_COOLDOWN_MS), false);
});

test('toSafeErrorMessage returns generic user-friendly message without leaking internal errors', () => {
  assert.equal(toSafeErrorMessage(), GENERIC_SERVICE_ERROR);
  assert.equal(
    toSafeErrorMessage('Cloud sync temporarily unavailable. Try again.'),
    'Cloud sync temporarily unavailable. Try again.'
  );
});
