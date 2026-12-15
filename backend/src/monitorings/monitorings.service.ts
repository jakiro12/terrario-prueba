
import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import {
  mkdir,
  readFile,
  writeFile,
  unlink,
} from 'node:fs/promises';
import { basename, join } from 'node:path';
import { db } from '../prisma/db.js';

const pests = ['Chinche', 'Isoca', 'Trips', 'Arañuela', 'Pulgón'];

const MAX_RECORDS = 100;
const MAX_OBSERVATION_LENGTH = 1000;
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const allowedMimeTypes: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/heic': '.heic',
  'image/heif': '.heif',
};

const uploadsDirectory = join(
  process.cwd(),
  'uploads',
  'monitorings',
);

function isValidImageBuffer(mimeType: string, buffer: Buffer) {
  if (mimeType === 'image/jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }

  if (mimeType === 'image/png') {
    return (
      buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      )
    );
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }

  if (mimeType === 'image/heic' || mimeType === 'image/heif') {
    if (
      buffer.length < 12 ||
      buffer.toString('ascii', 4, 8) !== 'ftyp'
    ) {
      return false;
    }

    const brands = [
      buffer.toString('ascii', 8, 12),
      ...Array.from(
        { length: Math.floor((buffer.length - 16) / 4) },
        (_, index) =>
          buffer.toString('ascii', 16 + index * 4, 20 + index * 4),
      ),
    ];

    return brands.some((brand) =>
      ['heic', 'heix', 'hevc', 'hevx', 'heif', 'mif1', 'msf1'].includes(
        brand,
      ),
    );
  }

  return false;
}

@Injectable()
export class MonitoringsService {
  async sync(records: unknown) {
    if (
      !Array.isArray(records) ||
      records.length === 0 ||
      records.length > MAX_RECORDS
    ) {
      throw new BadRequestException(
        `Se requiere una lista de entre 1 y ${MAX_RECORDS} monitoreos.`,
      );
    }

    const rows = records.map((record: unknown) => {
      if (
        typeof record !== 'object' ||
        record === null ||
        Array.isArray(record)
      ) {
        throw new BadRequestException(
          'Hay monitoreos con datos inválidos.',
        );
      }

      const item = record as Record<string, unknown>;

      if (
        typeof item.id !== 'string' ||
        !uuidRegex.test(item.id) ||
        typeof item.parcelId !== 'string' ||
        item.parcelId.trim().length === 0 ||
        item.parcelId.length > 100 ||
        typeof item.pest !== 'string' ||
        !pests.includes(item.pest) ||
        !Number.isInteger(item.count) ||
        (item.count as number) < 0 ||
        (item.count as number) > 50 ||
        typeof item.createdAt !== 'string' ||
        Number.isNaN(Date.parse(item.createdAt))
      ) {
        throw new BadRequestException(
          'Hay monitoreos con datos inválidos.',
        );
      }

      if (
        item.observation !== undefined &&
        item.observation !== null &&
        (typeof item.observation !== 'string' ||
          item.observation.length > MAX_OBSERVATION_LENGTH)
      ) {
        throw new BadRequestException(
          'La observación debe ser un texto de hasta 1000 caracteres.',
        );
      }

      if (
        item.updatedAt !== undefined &&
        item.updatedAt !== null &&
        (typeof item.updatedAt !== 'string' ||
          Number.isNaN(Date.parse(item.updatedAt)))
      ) {
        throw new BadRequestException(
          'La fecha de actualización no es válida.',
        );
      }

      const createdAt = new Date(item.createdAt);

      const updatedAt =
        typeof item.updatedAt === 'string'
          ? new Date(item.updatedAt)
          : createdAt;

      return {
        id: item.id,
        parcelId: item.parcelId,
        pest: item.pest,
        count: item.count as number,
        observation:
          typeof item.observation === 'string' &&
          item.observation.length > 0
            ? item.observation
            : null,
        createdAt,
        updatedAt,
      };
    });

    const inserted = await db.orm.public.MonitoringRecord.createAll(
      rows,
      {
        onConflict: 'skip',
        conflictOn: ['id'],
      },
    );

    return {
      received: rows.length,
      inserted: inserted.length,
      acceptedIds: rows.map((record) => record.id),
    };
  }

  async uploadPhoto(id: string, file: Express.Multer.File) {
    if (!uuidRegex.test(id)) {
      throw new BadRequestException('ID de monitoreo inválido.');
    }

    if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
      throw new BadRequestException('La fotografía está vacía.');
    }

    if (file.buffer.length > MAX_PHOTO_SIZE) {
      throw new BadRequestException(
        'La fotografía supera los 5 MB.',
      );
    }

    const extension = allowedMimeTypes[file.mimetype];

    if (!extension) {
      throw new BadRequestException(
        'Formato de imagen no permitido.',
      );
    }

    if (!isValidImageBuffer(file.mimetype, file.buffer)) {
      throw new BadRequestException(
        'El contenido del archivo no corresponde a una imagen válida.',
      );
    }

    const safeFileName =
      basename(file.originalname.replace(/\\/g, '/'))
        .replace(/[^\w.-]/g, '_')
        .slice(0, 120) || `photo${extension}`;

    const storageFileName = `${id}${extension}`;
    const storagePath = join(uploadsDirectory, storageFileName);
    const relativeStoragePath = `uploads/monitorings/${storageFileName}`;

    const hash = createHash('sha256')
      .update(file.buffer)
      .digest('hex');

    await mkdir(uploadsDirectory, { recursive: true });

    let createdFile = false;

    try {
      try {
        await writeFile(storagePath, file.buffer, { flag: 'wx' });
        createdFile = true;
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'EEXIST') {
          throw error;
        }

        const existingFile = await readFile(storagePath);
        const existingHash = createHash('sha256')
          .update(existingFile)
          .digest('hex');

        if (existingHash !== hash) {
          throw new ConflictException(
            'Este monitoreo ya tiene otra fotografía.',
          );
        }
      }

      const inserted = await db.orm.public.MonitoringPhoto.createAll(
        [
          {
            id: `photo-${id}`,
            monitoringId: id,
            fileName: safeFileName,
            mimeType: file.mimetype,
            size: file.buffer.length,
            storagePath: relativeStoragePath,
          },
        ],
        {
          onConflict: 'skip',
          conflictOn: ['monitoringId'],
        },
      );

      return {
        uploaded: true,
        alreadyUploaded: inserted.length === 0,
        monitoringId: id,
      };
    } catch (error) {
      if (createdFile) {
        await unlink(storagePath).catch(() => undefined);
      }

      throw error;
    }
  }
}
