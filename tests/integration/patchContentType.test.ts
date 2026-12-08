/**
 * PATCH accepts only application/json-patch+json (#143). Every PATCH route in the 25R2, 26R1
 * and 26R2 specs declares that media type only, and a live bMS answers anything else with 415.
 * BCONNECT_PATCH_CONTENT_TYPE=lenient restores the old behaviour (application/json accepted).
 */

import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app';
import { ProfileMode, BmsVersion } from '../../src/profiles/ProfileManager';
import { getPatchContentTypeMode, isJsonPatchContentType } from '../../src/middleware/patchContentType';
import type { Express } from 'express';

const JSON_PATCH = 'application/json-patch+json';
const VARIABLES = '/bconnect/variables/v2.0/VariableInstances';
const OPS = [{ op: 'replace', path: '/value', value: 'x' }];

function withEnv<T>(vars: Record<string, string | undefined>, fn: () => T): T {
  const previous = Object.fromEntries(Object.keys(vars).map((k) => [k, process.env[k]]));
  for (const [k, v] of Object.entries(vars)) {
    if (v === undefined) { delete process.env[k]; } else { process.env[k] = v; }
  }
  try { return fn(); } finally {
    for (const [k, v] of Object.entries(previous)) {
      if (v === undefined) { delete process.env[k]; } else { process.env[k] = v; }
    }
  }
}

function app(vars: Record<string, string | undefined> = {}): Express {
  return withEnv({ BCONNECT_MODULE_ROUTING: 'strict', BCONNECT_PATCH_CONTENT_TYPE: undefined, ...vars },
    () => createApp(ProfileMode.STANDARD_READWRITE, BmsVersion.BMS_26R2));
}

async function firstVariableInstance(a: Express): Promise<string> {
  const res = await request(a).get(VARIABLES);
  return (res.body.data as Array<{ id: string }>)[0]?.id ?? '';
}

beforeAll(() => {
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterAll(() => { vi.restoreAllMocks(); });

describe('isJsonPatchContentType', () => {
  it('accepts the media type with parameters and in any case', () => {
    expect(isJsonPatchContentType(JSON_PATCH)).toBe(true);
    expect(isJsonPatchContentType('application/json-patch+json; charset=utf-8')).toBe(true);
    expect(isJsonPatchContentType('Application/JSON-Patch+JSON')).toBe(true);
  });

  it('rejects other media types and a missing header', () => {
    expect(isJsonPatchContentType('application/json')).toBe(false);
    expect(isJsonPatchContentType('application/merge-patch+json')).toBe(false);
    expect(isJsonPatchContentType('text/plain')).toBe(false);
    expect(isJsonPatchContentType(undefined)).toBe(false);
  });
});

describe('getPatchContentTypeMode', () => {
  it('defaults to strict; lenient on request; strict with a warning for anything else', () => {
    expect(withEnv({ BCONNECT_PATCH_CONTENT_TYPE: undefined }, getPatchContentTypeMode)).toBe('strict');
    expect(withEnv({ BCONNECT_PATCH_CONTENT_TYPE: ' Lenient ' }, getPatchContentTypeMode)).toBe('lenient');
    expect(withEnv({ BCONNECT_PATCH_CONTENT_TYPE: 'loose' }, getPatchContentTypeMode)).toBe('strict');
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('BCONNECT_PATCH_CONTENT_TYPE="loose"'));
  });
});

describe('PATCH Content-Type, strict (default)', () => {
  const strict = app();

  it('answers application/json with 415 problem details, as the bMS does (the issue\'s reproduction)', async () => {
    const id = await firstVariableInstance(strict);
    const res = await request(strict).patch(`${VARIABLES}/${id}`).set('Content-Type', 'application/json').send(OPS);
    expect(res.status).toBe(415);
    expect(res.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(res.body).toMatchObject({ type: 'https://httpstatuses.io/415', title: 'Unsupported Media Type', status: 415 });
    expect(res.body.traceId).toMatch(/^00-[0-9a-f]{32}-[0-9a-f]{16}-00$/);
    expect(res.headers['x-bconnect-mock-reason']).toContain('application/json-patch+json');
  });

  it('accepts application/json-patch+json, also with a charset', async () => {
    const id = await firstVariableInstance(strict);
    for (const type of [JSON_PATCH, `${JSON_PATCH}; charset=utf-8`]) {
      const res = await request(strict).patch(`${VARIABLES}/${id}`).set('Content-Type', type).send(JSON.stringify(OPS));
      expect(res.status, type).toBe(200);
      expect(res.body.value, type).toBe('x');
    }
  });

  it('answers a missing Content-Type and other media types with 415', async () => {
    const id = await firstVariableInstance(strict);
    const none = await request(strict).patch(`${VARIABLES}/${id}`);
    expect(none.status).toBe(415);
    expect(none.headers['x-bconnect-mock-reason']).toContain('got none');
    for (const type of ['text/plain', 'application/merge-patch+json']) {
      const res = await request(strict).patch(`${VARIABLES}/${id}`).set('Content-Type', type).send(JSON.stringify(OPS));
      expect(res.status, type).toBe(415);
    }
  });

  it('answers 415, not 400, for a malformed application/json body: the bMS never reads it', async () => {
    const id = await firstVariableInstance(strict);
    const res = await request(strict).patch(`${VARIABLES}/${id}`).set('Content-Type', 'application/json').send('{not json');
    expect(res.status).toBe(415);
  });

  it('applies before the resource lookup: 415 also for an unknown ID', async () => {
    const res = await request(strict)
      .patch(`${VARIABLES}/b0000001-ffff-ffff-ffff-000000000001`).set('Content-Type', 'application/json').send(OPS);
    expect(res.status).toBe(415);
  });

  it('leaves unknown routes to the routing guard (404) and other methods alone', async () => {
    const unknown = await request(strict).patch('/bconnect/variables/v2.0/NoSuchThing/1').set('Content-Type', 'application/json').send(OPS);
    expect(unknown.status).toBe(404);
    const post = await request(strict).post('/bconnect/endpoints/v2.0/WindowsEndpoints').set('Content-Type', 'application/json').send({ displayName: 'x' });
    expect(post.status).not.toBe(415);
  });

  it('answers without credentials with 401 first, as ASP.NET authorizes before checking [Consumes]', async () => {
    // apiKeyGuard reads REQUIRE_API_KEY per request
    const previous = process.env.REQUIRE_API_KEY;
    process.env.REQUIRE_API_KEY = 'k';
    try {
      const id = '00000000-0000-0000-0000-000000000001';
      const res = await request(strict).patch(`${VARIABLES}/${id}`).set('Content-Type', 'application/json').send(OPS);
      expect(res.status).toBe(401);
      const authed = await request(strict).patch(`${VARIABLES}/${id}`).set('X-Api-Key', 'k').set('Content-Type', 'application/json').send(OPS);
      expect(authed.status).toBe(415);
    } finally {
      if (previous === undefined) { delete process.env.REQUIRE_API_KEY; } else { process.env.REQUIRE_API_KEY = previous; }
    }
  });

  it('applies under lenient module routing too', async () => {
    const unprefixed = app({ BCONNECT_MODULE_ROUTING: 'lenient' });
    const id = await firstVariableInstance(unprefixed);
    const res = await request(unprefixed).patch(`/v2.0/VariableInstances/${id}`).set('Content-Type', 'application/json').send(OPS);
    expect(res.status).toBe(415);
  });
});

describe('PATCH Content-Type, BCONNECT_PATCH_CONTENT_TYPE=lenient', () => {
  const lenient = app({ BCONNECT_PATCH_CONTENT_TYPE: 'lenient' });

  it('accepts application/json as before', async () => {
    const id = await firstVariableInstance(lenient);
    const res = await request(lenient).patch(`${VARIABLES}/${id}`).set('Content-Type', 'application/json').send(OPS);
    expect(res.status).toBe(200);
    expect(res.body.value).toBe('x');
  });

  it('answers a malformed application/json body with 400, as before', async () => {
    const id = await firstVariableInstance(lenient);
    const res = await request(lenient).patch(`${VARIABLES}/${id}`).set('Content-Type', 'application/json').send('{not json');
    expect(res.status).toBe(400);
  });
});
