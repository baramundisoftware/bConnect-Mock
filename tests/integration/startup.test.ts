/**
 * Starting the real entry point (src/index.ts) as a process: a port that can't be used
 * must end the process with exit code 1 and a message, not "Server started" and exit 0.
 */

import { spawn } from 'child_process';
import net from 'net';
import path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = path.resolve(__dirname, '../..');
const ENTRY = path.join(ROOT, 'src/index.ts');

interface RunResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

function runEntry(env: Record<string, string>, timeoutMs = 20_000): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', ENTRY], {
      cwd: ROOT,
      env: { ...process.env, RATE_LIMIT_ENABLED: 'false', ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`entry point still running after ${timeoutMs} ms\n${stdout}${stderr}`));
    }, timeoutMs);
    child.on('error', reject);
    child.on('exit', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

describe('startup on a port that is already in use', () => {
  let blocker: net.Server;
  let port: number;

  beforeAll(async () => {
    blocker = net.createServer();
    await new Promise<void>((resolve) => blocker.listen(0, '127.0.0.1', resolve));
    port = (blocker.address() as net.AddressInfo).port;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => blocker.close(() => resolve()));
  });

  it('exits with code 1 and names the port, without "Server started"', async () => {
    const result = await runEntry({ PORT: String(port), BIND_ADDRESS: '127.0.0.1' });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      `Could not start: port ${port} on 127.0.0.1 is already in use (EADDRINUSE)`
    );
    expect(result.stdout).not.toContain('Server started');
  }, 30_000);
});
