/**
 * patchContentType — PATCH accepts only application/json-patch+json (issue #143)
 *
 * Every PATCH route in the 25R2, 26R1 and 26R2 specs declares its request body as
 * application/json-patch+json only, and a live bMS (ASP.NET, [Consumes]) answers any other
 * Content-Type, or none, with 415 Unsupported Media Type. A charset parameter is fine.
 * The mock used to accept application/json too, which hid a client bug that failed on a
 * real bMS (n8n-bConnect-connector#105).
 *
 * Modes (environment variable BCONNECT_PATCH_CONTENT_TYPE):
 *   strict  (default) — PATCH without application/json-patch+json → 415 application/problem+json
 *   lenient           — previous behaviour: application/json is accepted on PATCH as well
 *
 * The guard runs after authentication: ASP.NET checks [Consumes] in a resource filter, after
 * the authorization filters, so a request without valid credentials still gets 401 first.
 */

import type { IncomingMessage } from 'http';
import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { sendProblem } from './bmsErrors';

export type PatchContentTypeMode = 'strict' | 'lenient';

export const JSON_PATCH_MEDIA_TYPE = 'application/json-patch+json';
const JSON_MEDIA_TYPES = ['application/json', JSON_PATCH_MEDIA_TYPE];

/**
 * Returns the configured mode. Unset or empty means strict;
 * an unrecognised value logs a warning and falls back to strict.
 */
export function getPatchContentTypeMode(): PatchContentTypeMode {
  const raw = process.env.BCONNECT_PATCH_CONTENT_TYPE?.trim().toLowerCase();
  if (!raw || raw === 'strict') { return 'strict'; }
  if (raw === 'lenient') { return 'lenient'; }
  console.warn(
    `[bconnect-mock] BCONNECT_PATCH_CONTENT_TYPE="${process.env.BCONNECT_PATCH_CONTENT_TYPE}" is not valid ` +
    `(expected "strict" or "lenient") — defaulting to strict`
  );
  return 'strict';
}

/** True if the Content-Type header names application/json-patch+json (parameters such as charset allowed) */
export function isJsonPatchContentType(header: string | undefined): boolean {
  const mediaType = header?.split(';')[0]?.trim().toLowerCase();
  return mediaType === JSON_PATCH_MEDIA_TYPE;
}

/**
 * The `type` option for express.json(): which request bodies to parse as JSON. In strict mode
 * a PATCH body is parsed only as application/json-patch+json, so an application/json PATCH with
 * a malformed body gets the bMS's 415, not a 400 for the JSON it would never have read.
 */
export function jsonBodyType(mode: PatchContentTypeMode): (req: IncomingMessage) => boolean {
  return (req: IncomingMessage) => {
    const types = mode === 'strict' && req.method === 'PATCH' ? [JSON_PATCH_MEDIA_TYPE] : JSON_MEDIA_TYPES;
    return Boolean((req as Request).is(types));
  };
}

/** Build the guard. In lenient mode it passes every request through. */
export function createPatchContentTypeGuard(mode: PatchContentTypeMode = getPatchContentTypeMode()): RequestHandler {
  if (mode === 'lenient') {
    return (_req: Request, _res: Response, next: NextFunction) => next();
  }
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'PATCH') { next(); return; }
    const contentType = req.headers['content-type'];
    if (isJsonPatchContentType(contentType)) { next(); return; }
    sendProblem(
      res,
      415,
      `PATCH requires Content-Type ${JSON_PATCH_MEDIA_TYPE}, got ${contentType ? `"${contentType}"` : 'none'} ` +
      '(BCONNECT_PATCH_CONTENT_TYPE=lenient accepts application/json)'
    );
  };
}
