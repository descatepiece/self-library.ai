import net from 'net';
import { appConfig } from '../lib/config';
import { createLogger } from '../lib/logger';

const log = createLogger('clamav');

export interface ScanResult {
  clean: boolean;
  signature?: string;
  skipped: boolean;
}

export interface MalwareScanner {
  scan(buffer: Buffer): Promise<ScanResult>;
}

export function parseClamHost(raw: string): { host: string; port: number } {
  const [host, portStr] = raw.split(':');
  return { host: host || '127.0.0.1', port: portStr ? Number(portStr) : 3310 };
}

function interpretClamResponse(text: string): ScanResult {
  const trimmed = text.trim();
  if (trimmed.includes('FOUND')) {
    const found = trimmed.match(/(.+?)\s+FOUND/);
    return {
      clean: false,
      skipped: false,
      signature: found?.[1]?.replace(/^stream:\s*/i, '').trim() || 'malware',
    };
  }
  if (trimmed.includes('OK')) {
    return { clean: true, skipped: false };
  }
  throw new Error(`Unexpected ClamAV response: ${trimmed || '(empty)'}`);
}

/**
 * ClamAV clamd INSTREAM client. Used only when CLAMAV_ENABLED=true.
 */
export class ClamAvScanner implements MalwareScanner {
  constructor(
    private readonly host: string,
    private readonly port: number,
    private readonly timeoutMs = 30_000,
  ) {}

  scan(buffer: Buffer): Promise<ScanResult> {
    return new Promise((resolve, reject) => {
      const socket = net.connect(this.port, this.host);
      let response = '';
      let settled = false;

      const finish = (err?: Error, result?: ScanResult) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        socket.destroy();
        if (err) reject(err);
        else resolve(result!);
      };

      const timer = setTimeout(() => {
        finish(new Error('ClamAV scan timed out'));
      }, this.timeoutMs);

      socket.on('connect', () => {
        socket.write('zINSTREAM\0');
        const chunkSize = 8192;
        for (let offset = 0; offset < buffer.length; offset += chunkSize) {
          const chunk = buffer.subarray(offset, Math.min(offset + chunkSize, buffer.length));
          const header = Buffer.alloc(4);
          header.writeUInt32BE(chunk.length, 0);
          socket.write(header);
          socket.write(chunk);
        }
        const end = Buffer.alloc(4);
        end.writeUInt32BE(0, 0);
        socket.write(end);
      });

      socket.on('data', (data) => {
        response += data.toString('utf8');
        if (response.includes('\0') || response.includes('OK') || response.includes('FOUND')) {
          try {
            finish(undefined, interpretClamResponse(response.replace(/\0/g, ' ')));
          } catch (err) {
            finish(err as Error);
          }
        }
      });

      socket.on('error', (err) => finish(err));
      socket.on('end', () => {
        if (settled) return;
        try {
          finish(undefined, interpretClamResponse(response.replace(/\0/g, ' ')));
        } catch (err) {
          finish(err as Error);
        }
      });
    });
  }
}

export class NoopScanner implements MalwareScanner {
  async scan(): Promise<ScanResult> {
    return { clean: true, skipped: true };
  }
}

let _scanner: MalwareScanner | null = null;

export function getMalwareScanner(): MalwareScanner {
  if (_scanner) return _scanner;
  if (!appConfig.clamavEnabled) {
    _scanner = new NoopScanner();
    log.info('ClamAV disabled; scan step will be skipped');
    return _scanner;
  }
  const { host, port } = parseClamHost(appConfig.clamavHost);
  _scanner = new ClamAvScanner(host, port);
  log.info({ host, port }, 'ClamAV scanner enabled');
  return _scanner;
}

export function setMalwareScanner(scanner: MalwareScanner | null): void {
  _scanner = scanner;
}
