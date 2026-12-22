import { createHash, createHmac, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';
import { connect as connectSocket, type Socket } from 'node:net';
import type { SqlValue } from '../db';

/**
 * A small PostgreSQL client (wire protocol 3.0): parameterised queries,
 * SQL scripts and SCRAM-SHA-256 login. It has no TLS, so `config.ts` only lets it reach this machine or
 * a container on the same private Docker network.
 */
export interface PgConfig {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly password: string;
  readonly database: string;
  /** Schema used for unqualified names (default: the server's search_path). */
  readonly schema?: string;
}

export type PgRow = Record<string, SqlValue>;

export interface PgResult {
  readonly rows: PgRow[];
  /** Rows written (or returned) by the statement. */
  readonly changes: number;
}

export class PgError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = 'PgError';
  }
}

const PROTOCOL_VERSION = 196608;
const CONNECT_TIMEOUT_MS = 10_000;
const KEEP_ALIVE_MS = 30_000;
const HEADER_BYTES = 5;
/** int8, int2, int4, float4, float8, numeric: returned as numbers, as D1 does. */
const NUMERIC_TYPE_OIDS = new Set([20, 21, 23, 700, 701, 1700]);

const int16 = (value: number): Buffer => {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16BE(value);
  return buffer;
};

const int32 = (value: number): Buffer => {
  const buffer = Buffer.alloc(4);
  buffer.writeInt32BE(value);
  return buffer;
};

const cstring = (value: string): Buffer => {
  // A NUL would end the string early and let the rest be read as other protocol fields.
  if (value.includes('\0')) throw new Error('NUL characters are not allowed in SQL or settings');
  return Buffer.from(`${value}\0`, 'utf8');
};

const message = (type: string, ...parts: Buffer[]): Buffer => {
  const body = Buffer.concat(parts);
  return Buffer.concat([Buffer.from(type, 'latin1'), int32(body.length + 4), body]);
};

const bindMessage = (values: readonly SqlValue[]): Buffer =>
  message(
    'B',
    cstring(''),
    cstring(''),
    int16(0), // every parameter is sent as text
    int16(values.length),
    ...values.flatMap((value) => {
      if (value === null) return [int32(-1)];
      const text = Buffer.from(String(value), 'utf8');
      return [int32(text.length), text];
    }),
    int16(0), // every column comes back as text
  );

const readCString = (body: Buffer, start: number): { value: string; next: number } => {
  const end = body.indexOf(0, start);
  return { value: body.toString('utf8', start, end), next: end + 1 };
};

const parseError = (body: Buffer): PgError => {
  const fields: Record<string, string> = {};
  let offset = 0;
  while (body[offset]) {
    const type = String.fromCharCode(body[offset] ?? 0);
    const { value, next } = readCString(body, offset + 1);
    fields[type] = value;
    offset = next;
  }
  return new PgError(fields['M'] ?? 'PostgreSQL error', fields['C'] ?? '');
};

interface Column {
  readonly name: string;
  readonly typeOid: number;
}

const parseColumns = (body: Buffer): Column[] => {
  const columns: Column[] = [];
  let offset = 2;
  for (let i = body.readUInt16BE(0); i > 0; i -= 1) {
    const { value, next } = readCString(body, offset);
    columns.push({ name: value, typeOid: body.readUInt32BE(next + 6) });
    offset = next + 18;
  }
  return columns;
};

const parseRow = (body: Buffer, columns: readonly Column[]): PgRow => {
  const row: PgRow = {};
  let offset = 2;
  for (const { name, typeOid } of columns) {
    const length = body.readInt32BE(offset);
    offset += 4;
    if (length < 0) {
      row[name] = null;
      continue;
    }
    const text = body.toString('utf8', offset, offset + length);
    row[name] = NUMERIC_TYPE_OIDS.has(typeOid) ? Number(text) : text;
    offset += length;
  }
  return row;
};

const hmac = (key: Buffer, data: string): Buffer => createHmac('sha256', key).update(data).digest();

/** SCRAM-SHA-256 client (RFC 5802 / 7677), without channel binding because there is no TLS. */
class Scram {
  private readonly nonce = randomBytes(18).toString('base64');
  private serverSignature = Buffer.alloc(0);

  constructor(private readonly password: string) {}

  first(): string {
    return `n,,n=,r=${this.nonce}`;
  }

  final(serverFirst: string): string {
    const [, nonce = '', salt = '', iterations = ''] =
      /^r=([^,]+),s=([^,]+),i=(\d+)/.exec(serverFirst) ?? [];
    if (!nonce.startsWith(this.nonce)) throw new Error('Invalid SCRAM challenge from the server');
    const salted = pbkdf2Sync(
      this.password.normalize('NFKC'),
      Buffer.from(salt, 'base64'),
      Number(iterations),
      32,
      'sha256',
    );
    const withoutProof = `c=biws,r=${nonce}`;
    const authMessage = `n=,r=${this.nonce},${serverFirst},${withoutProof}`;
    const clientKey = hmac(salted, 'Client Key');
    const signature = hmac(createHash('sha256').update(clientKey).digest(), authMessage);
    const proof = Buffer.from(clientKey.map((byte, index) => byte ^ (signature[index] ?? 0)));
    this.serverSignature = hmac(hmac(salted, 'Server Key'), authMessage);
    return `${withoutProof},p=${proof.toString('base64')}`;
  }

  verify(serverFinal: string): void {
    const given = Buffer.from(/^v=([^,]+)/.exec(serverFinal)?.[1] ?? '', 'base64');
    if (
      given.length !== this.serverSignature.length ||
      !timingSafeEqual(given, this.serverSignature)
    ) {
      throw new Error('The server failed SCRAM verification');
    }
  }
}

interface Pending {
  readonly resolve: (result: PgResult) => void;
  readonly reject: (error: Error) => void;
  columns: Column[];
  rows: PgRow[];
  changes: number;
  error?: Error;
}

/** One connection. It runs one query at a time; `postgres.ts` hands connections out. */
export class PgConnection {
  private buffer = Buffer.alloc(0);
  private pending: Pending | undefined;
  private ready = false;
  private isClosed = false;
  private readonly scram: Scram;

  private constructor(
    private readonly socket: Socket,
    private readonly config: PgConfig,
  ) {
    this.scram = new Scram(config.password);
    socket.on('data', (chunk: Buffer) => this.receive(chunk));
    socket.on('error', (error) => this.fail(error));
    socket.on('close', () => this.fail(new Error('The PostgreSQL connection was closed')));
  }

  static async connect(config: PgConfig): Promise<PgConnection> {
    const socket = connectSocket({ host: config.host, port: config.port });
    // Finds out about a database host that went away without closing the connection.
    socket.setKeepAlive(true, KEEP_ALIVE_MS);
    const connection = new PgConnection(socket, config);
    const timer = setTimeout(
      () => connection.fail(new Error('Timed out connecting to PostgreSQL')),
      CONNECT_TIMEOUT_MS,
    );
    try {
      // Resolves on the first ReadyForQuery, after the login messages in `handle`.
      await connection.start(() => connection.startupMessage());
      connection.ready = true;
      return connection;
    } finally {
      clearTimeout(timer);
    }
  }

  get closed(): boolean {
    return this.isClosed;
  }

  /** Runs one statement with `$1`-style parameters. */
  query(sql: string, values: readonly SqlValue[] = []): Promise<PgResult> {
    return this.start(() =>
      Buffer.concat([
        message('P', cstring(''), cstring(sql), int16(0)),
        bindMessage(values),
        message('D', Buffer.from('P'), cstring('')),
        message('E', cstring(''), int32(0)),
        message('S'),
      ]),
    );
  }

  /** Runs a script of several statements without parameters, as one implicit transaction. */
  async script(sql: string): Promise<void> {
    await this.start(() => message('Q', cstring(sql)));
  }

  async close(): Promise<void> {
    if (this.isClosed) return;
    const done = new Promise<void>((resolve) => this.socket.once('close', () => resolve()));
    this.socket.end(message('X'));
    await done;
  }

  private start(build: () => Buffer): Promise<PgResult> {
    return new Promise((resolve, reject) => {
      if (this.isClosed) throw new Error('The PostgreSQL connection is closed');
      if (this.pending) throw new Error('The PostgreSQL connection is busy');
      const data = build();
      this.pending = { resolve, reject, columns: [], rows: [], changes: 0 };
      this.socket.write(data);
    });
  }

  private startupMessage(): Buffer {
    const { user, database, schema } = this.config;
    const settings = {
      user,
      database,
      client_encoding: 'UTF8',
      ...(schema === undefined ? {} : { search_path: schema }),
    };
    const body = Buffer.concat([
      int32(PROTOCOL_VERSION),
      ...Object.entries(settings).flatMap(([name, value]) => [cstring(name), cstring(value)]),
      Buffer.from([0]),
    ]);
    return Buffer.concat([int32(body.length + 4), body]);
  }

  private fail(error: Error): void {
    this.isClosed = true;
    this.socket.destroy();
    const pending = this.pending;
    this.pending = undefined;
    pending?.reject(pending.error ?? error);
  }

  private receive(chunk: Buffer): void {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    try {
      while (this.buffer.length >= HEADER_BYTES) {
        const end = 1 + this.buffer.readInt32BE(1);
        if (this.buffer.length < end) return;
        const type = String.fromCharCode(this.buffer[0] ?? 0);
        const body = this.buffer.subarray(HEADER_BYTES, end);
        this.buffer = this.buffer.subarray(end);
        this.handle(type, body);
      }
    } catch (error) {
      this.fail(error instanceof Error ? error : new Error(String(error)));
    }
  }

  private handle(type: string, body: Buffer): void {
    if (type === 'R') return this.authenticate(body);
    const pending = this.pending;
    if (!pending) return; // Notices and parameter changes between queries.
    if (type === 'T') pending.columns = parseColumns(body);
    else if (type === 'D') pending.rows.push(parseRow(body, pending.columns));
    else if (type === 'C') {
      pending.changes = Number(/ (\d+)$/.exec(readCString(body, 0).value)?.[1] ?? 0);
    } else if (type === 'E') {
      pending.error = parseError(body);
      // A failed login ends the connection without a ReadyForQuery.
      if (!this.ready) this.fail(pending.error);
    } else if (type === 'Z') {
      this.pending = undefined;
      if (pending.error) pending.reject(pending.error);
      else pending.resolve({ rows: pending.rows, changes: pending.changes });
    }
  }

  private authenticate(body: Buffer): void {
    const kind = body.readInt32BE(0);
    const data = body.toString('utf8', 4);
    if (kind === 0) return;
    if (kind === 10 && data.split('\0').includes('SCRAM-SHA-256')) {
      const first = Buffer.from(this.scram.first(), 'utf8');
      this.socket.write(message('p', cstring('SCRAM-SHA-256'), int32(first.length), first));
    } else if (kind === 11) {
      this.socket.write(message('p', Buffer.from(this.scram.final(data), 'utf8')));
    } else if (kind === 12) {
      this.scram.verify(data);
    } else {
      throw new Error('Unsupported PostgreSQL login method (SCRAM-SHA-256 is required)');
    }
  }
}
