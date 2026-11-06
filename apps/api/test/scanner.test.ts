import net from 'net';
import { afterAll, describe, expect, it } from 'vitest';
import { ClamAvScanner, parseClamHost } from '../src/providers/scanner';

function startFakeClamd(onPayload?: (payload: Buffer) => string) {
  const server = net.createServer((socket) => {
    let buf = Buffer.alloc(0);
    let collected = Buffer.alloc(0);
    let instream = false;

    socket.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      if (!instream) {
        const marker = Buffer.from('zINSTREAM\0');
        const idx = buf.indexOf(marker);
        if (idx === -1) return;
        instream = true;
        buf = buf.subarray(idx + marker.length);
      }
      while (buf.length >= 4) {
        const size = buf.readUInt32BE(0);
        if (size === 0) {
          const reply = onPayload ? onPayload(collected) : 'stream: OK\0';
          socket.write(reply);
          socket.end();
          return;
        }
        if (buf.length < 4 + size) break;
        collected = Buffer.concat([collected, buf.subarray(4, 4 + size)]);
        buf = buf.subarray(4 + size);
      }
    });
  });

  return new Promise<{ server: net.Server; port: number }>((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('no port');
      resolve({ server, port: address.port });
    });
  });
}

describe('ClamAvScanner', () => {
  const servers: net.Server[] = [];

  afterAll(() => {
    for (const server of servers) server.close();
  });

  it('parses host:port', () => {
    expect(parseClamHost('clamav:3310')).toEqual({ host: 'clamav', port: 3310 });
  });

  it('marks a clean stream as clean', async () => {
    const { server, port } = await startFakeClamd();
    servers.push(server);
    const scanner = new ClamAvScanner('127.0.0.1', port, 2000);
    const result = await scanner.scan(Buffer.from('notes about elasticity'));
    expect(result.clean).toBe(true);
    expect(result.skipped).toBe(false);
  });

  it('returns the malware signature when FOUND', async () => {
    const { server, port } = await startFakeClamd(() => 'stream: Eicar-Test-Signature FOUND\0');
    servers.push(server);
    const scanner = new ClamAvScanner('127.0.0.1', port, 2000);
    const result = await scanner.scan(Buffer.from('EICAR'));
    expect(result.clean).toBe(false);
    expect(result.signature).toContain('Eicar');
  });
});
