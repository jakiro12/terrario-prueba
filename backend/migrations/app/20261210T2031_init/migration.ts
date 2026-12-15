#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/025774b1d646d4667606f02a38ea2d48efa96399376f46827f060bf2e493ffc3/contract';
import endContract from '../../snapshots/025774b1d646d4667606f02a38ea2d48efa96399376f46827f060bf2e493ffc3/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'MonitoringPhoto',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('fileName', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('mimeType', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('monitoringId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('size', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('storagePath', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'MonitoringRecord',
        columns: [
          col('count', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('observation', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('parcelId', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('pest', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'Parcel',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('crop', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('geometry', 'json', { notNull: true, codecRef: { codecId: 'pg/json@1' } }),
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('version', 'int4', {
            notNull: true,
            default: lit(1),
            codecRef: { codecId: 'pg/int4@1' },
          }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'MonitoringPhoto',
        constraint: 'MonitoringPhoto_monitoringId_key',
        columns: ['monitoringId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'MonitoringRecord',
        index: 'MonitoringRecord_parcelId_idx_1343b2cb',
        columns: ['parcelId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MonitoringPhoto',
        foreignKey: {
          name: 'MonitoringPhoto_monitoringId_fkey',
          columns: ['monitoringId'],
          references: { schema: 'public', table: 'MonitoringRecord', columns: ['id'] },
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'MonitoringRecord',
        foreignKey: {
          name: 'MonitoringRecord_parcelId_fkey',
          columns: ['parcelId'],
          references: { schema: 'public', table: 'Parcel', columns: ['id'] },
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
