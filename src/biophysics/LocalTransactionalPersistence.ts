import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const PERSISTENCE_SCHEMA_VERSION = 1;

interface SqliteStatement {
  get: (...params: unknown[]) => any;
  all: (...params: unknown[]) => any[];
  run: (...params: unknown[]) => { lastInsertRowid?: number | bigint };
}

interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
  close: () => void;
}

interface JournalRecord {
  schemaVersion: number;
  sequence: number;
  eventId: string;
  eventType: string;
  payload: unknown;
  checksum: string;
  recordedAt: string;
}

interface SnapshotRecord {
  schemaVersion: number;
  sequence: number;
  checksum: string;
  payload: unknown;
  updatedAt: string;
}

export interface LocalPersistenceOptions {
  forceFallback?: boolean;
  sqlitePath?: string;
  snapshotPath?: string;
  journalPath?: string;
}

export interface PersistenceEventResult {
  sequence: number;
  duplicate: boolean;
  checksum: string;
}

export interface LocalRecoveryStatus {
  backend: 'sqlite' | 'json-journal';
  schemaVersion: number;
  sqliteAvailable: boolean;
  fallbackReason: string | null;
  recovered: boolean;
  lastRecoveryAt: string;
  lastSequence: number;
  replayedEvents: number;
  duplicateEvents: number;
  quarantinedLines: number;
  snapshotCount: number;
  lastError: string | null;
}

export class LocalTransactionalPersistence {
  private readonly rootPath: string;
  private readonly sqlitePath: string;
  private readonly snapshotPath: string;
  private readonly journalPath: string;
  private readonly forceFallback: boolean;
  private db: SqliteDatabase | null = null;
  private backend: 'sqlite' | 'json-journal' = 'json-journal';
  private readonly fallbackEvents = new Map<string, JournalRecord>();
  private readonly fallbackSnapshots = new Map<string, SnapshotRecord>();
  private status: LocalRecoveryStatus;

  constructor(rootPath: string, options: LocalPersistenceOptions = {}) {
    this.rootPath = rootPath;
    this.sqlitePath = options.sqlitePath ?? path.join(rootPath, 'organic_brain_persistence.sqlite');
    this.snapshotPath = options.snapshotPath ?? path.join(rootPath, 'organic_brain_persistence.snapshots.json');
    this.journalPath = options.journalPath ?? path.join(rootPath, 'organic_brain_persistence.journal.jsonl');
    this.forceFallback = options.forceFallback === true;
    this.status = {
      backend: 'json-journal',
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      sqliteAvailable: false,
      fallbackReason: null,
      recovered: false,
      lastRecoveryAt: new Date().toISOString(),
      lastSequence: 0,
      replayedEvents: 0,
      duplicateEvents: 0,
      quarantinedLines: 0,
      snapshotCount: 0,
      lastError: null,
    };
    fs.mkdirSync(this.rootPath, { recursive: true });
    this.initialize();
  }

  getPaths(): { sqlitePath: string; snapshotPath: string; journalPath: string } {
    return {
      sqlitePath: this.sqlitePath,
      snapshotPath: this.snapshotPath,
      journalPath: this.journalPath,
    };
  }

  getRecoveryStatus(): LocalRecoveryStatus {
    return JSON.parse(JSON.stringify(this.status)) as LocalRecoveryStatus;
  }

  recordEvent(eventId: string | undefined, eventType: string, payload: unknown): PersistenceEventResult {
    const id = eventId ?? crypto.randomUUID();
    return this.backend === 'sqlite'
      ? this.recordSqliteEvent(id, eventType, payload)
      : this.recordFallbackEvent(id, eventType, payload);
  }

  saveSnapshot<T>(name: string, payload: T): PersistenceEventResult {
    const checksum = this.checksum(payload);
    const eventId = 'snapshot:' + name + ':' + checksum;
    const eventPayload = { name, snapshot: payload };
    if (this.backend === 'sqlite') {
      return this.saveSqliteSnapshot(name, payload, checksum, eventId, eventPayload);
    }
    const result = this.recordEvent(eventId, 'snapshot', eventPayload);
    const record: SnapshotRecord = {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      sequence: result.sequence,
      checksum,
      payload,
      updatedAt: new Date().toISOString(),
    };

    this.fallbackSnapshots.set(name, record);
    this.writeFallbackSnapshotEnvelope();
    this.status.snapshotCount = this.fallbackSnapshots.size;
    return result;
  }

  loadSnapshot<T>(name: string): SnapshotRecord | null {
    if (this.backend === 'sqlite') {
      const row = this.db?.prepare(
        'SELECT schema_version, sequence, checksum, payload, updated_at FROM snapshots WHERE name = ?',
      ).get(name);
      if (!row) return null;
      const payload = JSON.parse(String(row.payload)) as T;
      const checksum = this.checksum(payload);
      if (checksum !== String(row.checksum)) {
        this.status.lastError = 'Snapshot checksum mismatch: ' + name;
        return null;
      }
      return {
        schemaVersion: Number(row.schema_version),
        sequence: Number(row.sequence),
        checksum,
        payload,
        updatedAt: String(row.updated_at),
      };
    }

    const record = this.fallbackSnapshots.get(name);
    if (!record) return null;
    if (this.checksum(record.payload) !== record.checksum) {
      this.status.lastError = 'Snapshot checksum mismatch: ' + name;
      return null;
    }
    return JSON.parse(JSON.stringify(record)) as SnapshotRecord;
  }

  close(): void {
    this.db?.close();
    this.db = null;
  }

  private initialize(): void {
    if (!this.forceFallback) {
      try {
        this.initializeSqlite();
        return;
      } catch (error) {
        this.status.fallbackReason = error instanceof Error ? error.message : String(error);
        this.status.lastError = this.status.fallbackReason;
        this.db = null;
      }
    } else {
      this.status.fallbackReason = 'Forced JSON+journal fallback for verification.';
    }
    this.backend = 'json-journal';
    this.recoverFallback();
  }

  private initializeSqlite(): void {
    const require = createRequire(import.meta.url);
    const sqlite = require('node:sqlite') as { DatabaseSync?: new (filename: string) => SqliteDatabase };
    if (!sqlite.DatabaseSync) throw new Error('node:sqlite DatabaseSync is unavailable.');
    this.db = new sqlite.DatabaseSync(this.sqlitePath);
    this.db.exec(
      'PRAGMA journal_mode = WAL; ' +
      'PRAGMA synchronous = FULL; ' +
      'CREATE TABLE IF NOT EXISTS metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL); ' +
      'CREATE TABLE IF NOT EXISTS events (' +
      'sequence INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT NOT NULL UNIQUE, ' +
      'event_type TEXT NOT NULL, payload TEXT NOT NULL, checksum TEXT NOT NULL, recorded_at TEXT NOT NULL); ' +
      'CREATE TABLE IF NOT EXISTS snapshots (' +
      'name TEXT PRIMARY KEY, schema_version INTEGER NOT NULL, sequence INTEGER NOT NULL, ' +
      'checksum TEXT NOT NULL, payload TEXT NOT NULL, updated_at TEXT NOT NULL);',
    );
    this.backend = 'sqlite';
    this.status.backend = 'sqlite';
    this.status.sqliteAvailable = true;
    this.status.fallbackReason = null;
    this.status.recovered = fs.existsSync(this.sqlitePath);
    this.status.lastSequence = Number(this.db.prepare(
      'SELECT COALESCE(MAX(sequence), 0) AS sequence FROM events',
    ).get()?.sequence ?? 0);
    this.status.snapshotCount = Number(this.db.prepare(
      'SELECT COUNT(*) AS count FROM snapshots',
    ).get()?.count ?? 0);
    this.status.lastRecoveryAt = new Date().toISOString();
    this.setMetadata('schemaVersion', String(PERSISTENCE_SCHEMA_VERSION));
    this.setMetadata('lastRecoveryAt', this.status.lastRecoveryAt);
  }

  private saveSqliteSnapshot<T>(
    name: string,
    payload: T,
    checksum: string,
    eventId: string,
    eventPayload: unknown,
  ): PersistenceEventResult {
    if (!this.db) throw new Error('SQLite persistence is not initialized.');
    const eventChecksum = this.checksum({ eventId, eventType: 'snapshot', payload: eventPayload });
    const existing = this.db.prepare(
      'SELECT sequence, checksum FROM events WHERE event_id = ?',
    ).get(eventId);
    let sequence: number;
    let duplicate = false;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      if (existing) {
        sequence = Number(existing.sequence);
        duplicate = true;
        this.status.duplicateEvents += 1;
      } else {
        const result = this.db.prepare(
          'INSERT INTO events (event_id, event_type, payload, checksum, recorded_at) VALUES (?, ?, ?, ?, ?)',
        ).run(eventId, 'snapshot', JSON.stringify(eventPayload), eventChecksum, new Date().toISOString());
        sequence = Number(result.lastInsertRowid ?? this.status.lastSequence + 1);
      }
      this.db.prepare(
        'INSERT INTO snapshots (name, schema_version, sequence, checksum, payload, updated_at) VALUES (?, ?, ?, ?, ?, ?) ' +
        'ON CONFLICT(name) DO UPDATE SET schema_version = excluded.schema_version, sequence = excluded.sequence, ' +
        'checksum = excluded.checksum, payload = excluded.payload, updated_at = excluded.updated_at',
      ).run(name, PERSISTENCE_SCHEMA_VERSION, sequence, checksum, JSON.stringify(payload), new Date().toISOString());
      this.db.exec('COMMIT');
      this.status.lastSequence = Math.max(this.status.lastSequence, sequence);
      this.status.snapshotCount = Number(this.db.prepare(
        'SELECT COUNT(*) AS count FROM snapshots',
      ).get()?.count ?? this.status.snapshotCount);
      return { sequence, duplicate, checksum: eventChecksum };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
  private recordSqliteEvent(eventId: string, eventType: string, payload: unknown): PersistenceEventResult {
    if (!this.db) throw new Error('SQLite persistence is not initialized.');
    const payloadText = JSON.stringify(payload);
    const checksum = this.checksum({ eventId, eventType, payload });
    const existing = this.db.prepare(
      'SELECT sequence, checksum FROM events WHERE event_id = ?',
    ).get(eventId);
    if (existing) {
      this.status.duplicateEvents += 1;
      return {
        sequence: Number(existing.sequence),
        duplicate: true,
        checksum: String(existing.checksum),
      };
    }

    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = this.db.prepare(
        'INSERT INTO events (event_id, event_type, payload, checksum, recorded_at) VALUES (?, ?, ?, ?, ?)',
      ).run(eventId, eventType, payloadText, checksum, new Date().toISOString());
      this.db.exec('COMMIT');
      const sequence = Number(result.lastInsertRowid ?? this.status.lastSequence + 1);
      this.status.lastSequence = Math.max(this.status.lastSequence, sequence);
      return { sequence, duplicate: false, checksum };
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  private recordFallbackEvent(eventId: string, eventType: string, payload: unknown): PersistenceEventResult {
    const existing = this.fallbackEvents.get(eventId);
    if (existing) {
      this.status.duplicateEvents += 1;
      return { sequence: existing.sequence, duplicate: true, checksum: existing.checksum };
    }

    const sequence = this.status.lastSequence + 1;
    const body = {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      sequence,
      eventId,
      eventType,
      payload,
      recordedAt: new Date().toISOString(),
    };
    const record: JournalRecord = { ...body, checksum: this.checksum(body) };
    fs.mkdirSync(path.dirname(this.journalPath), { recursive: true });
    const fd = fs.openSync(this.journalPath, 'a', 0o600);
    try {
      fs.writeSync(fd, JSON.stringify(record) + '\n', undefined, 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    this.fallbackEvents.set(eventId, record);
    this.applyFallbackEvent(record);
    this.status.lastSequence = sequence;
    return { sequence, duplicate: false, checksum: record.checksum };
  }

  private applyFallbackEvent(record: JournalRecord): void {
    if (record.eventType !== 'snapshot' || !record.payload || typeof record.payload !== 'object') return;
    const value = record.payload as { name?: unknown; snapshot?: unknown };
    if (typeof value.name !== 'string') return;
    const snapshot = value.snapshot;
    this.fallbackSnapshots.set(value.name, {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      sequence: record.sequence,
      checksum: this.checksum(snapshot),
      payload: snapshot,
      updatedAt: record.recordedAt,
    });
    this.status.snapshotCount = this.fallbackSnapshots.size;
  }

  private recoverFallback(): void {
    this.loadFallbackSnapshotEnvelope();
    if (!fs.existsSync(this.journalPath)) {
      this.status.recovered = this.fallbackSnapshots.size > 0;
      this.status.lastRecoveryAt = new Date().toISOString();
      return;
    }

    const lines = fs.readFileSync(this.journalPath, 'utf8').split('\n');
    const valid: JournalRecord[] = [];
    let firstCorruptIndex = -1;
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];
      if (!line.trim()) continue;
      try {
        const record = JSON.parse(line) as JournalRecord;
        const body = {
          schemaVersion: record.schemaVersion,
          sequence: record.sequence,
          eventId: record.eventId,
          eventType: record.eventType,
          payload: record.payload,
          recordedAt: record.recordedAt,
        };
        if (record.schemaVersion !== PERSISTENCE_SCHEMA_VERSION ||
            !Number.isInteger(record.sequence) ||
            this.checksum(body) !== record.checksum) {
          throw new Error('Journal checksum or schema mismatch.');
        }
        if (this.fallbackEvents.has(record.eventId)) {
          this.status.duplicateEvents += 1;
          continue;
        }
        valid.push(record);
        this.fallbackEvents.set(record.eventId, record);
        this.applyFallbackEvent(record);
        this.status.lastSequence = Math.max(this.status.lastSequence, record.sequence);
        this.status.replayedEvents += 1;
      } catch (error) {
        firstCorruptIndex = index;
        this.status.lastError = error instanceof Error ? error.message : String(error);
        break;
      }
    }

    if (firstCorruptIndex >= 0) {
      const corruptLines = lines.slice(firstCorruptIndex).filter((line) => line.trim());
      if (corruptLines.length > 0) {
        const quarantinePath = this.journalPath + '.corrupt.' + Date.now();
        this.atomicWrite(quarantinePath, corruptLines.join('\n') + '\n');
        this.status.quarantinedLines += corruptLines.length;
      }
      const cleanJournal = valid.length > 0
        ? valid.map((record) => JSON.stringify(record)).join('\n') + '\n'
        : '';
      this.atomicWrite(this.journalPath, cleanJournal);
    }
    this.status.recovered = valid.length > 0 || this.fallbackSnapshots.size > 0;
    this.status.lastRecoveryAt = new Date().toISOString();
    this.writeFallbackSnapshotEnvelope();
  }

  private loadFallbackSnapshotEnvelope(): void {
    if (!fs.existsSync(this.snapshotPath)) return;
    try {
      const envelope = JSON.parse(fs.readFileSync(this.snapshotPath, 'utf8')) as {
        schemaVersion: number;
        snapshots?: Record<string, SnapshotRecord>;
      };
      if (envelope.schemaVersion !== PERSISTENCE_SCHEMA_VERSION || !envelope.snapshots) {
        throw new Error('Snapshot envelope schema mismatch.');
      }
      for (const [name, record] of Object.entries(envelope.snapshots)) {
        if (this.checksum(record.payload) !== record.checksum) {
          throw new Error('Snapshot checksum mismatch: ' + name);
        }
        this.fallbackSnapshots.set(name, record);
        this.status.lastSequence = Math.max(this.status.lastSequence, record.sequence);
      }
      this.status.snapshotCount = this.fallbackSnapshots.size;
    } catch (error) {
      this.status.lastError = error instanceof Error ? error.message : String(error);
    }
  }

  private writeFallbackSnapshotEnvelope(): void {
    const envelope = {
      schemaVersion: PERSISTENCE_SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
      snapshots: Object.fromEntries(this.fallbackSnapshots.entries()),
    };
    this.atomicWrite(this.snapshotPath, JSON.stringify(envelope, null, 2));
  }

  private atomicWrite(target: string, content: string): void {
    const temp = target + '.tmp';
    const fd = fs.openSync(temp, 'w', 0o600);
    try {
      fs.writeSync(fd, content, undefined, 'utf8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(temp, target);
  }

  private setMetadata(key: string, value: string): void {
    this.db?.prepare(
      'INSERT INTO metadata (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    ).run(key, value);
  }

  private checksum(value: unknown): string {
    return crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
  }
}