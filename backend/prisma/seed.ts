
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { db } from '../src/prisma/db.js';

type ParcelFeature = {
  type: 'Feature';
  properties: {
    id: number;
    nombre: string;
    cultivo: string;
  };
  geometry: {
    type: 'Polygon';
    coordinates: number[][][];
  };
};

type FeatureCollection = {
  type: 'FeatureCollection';
  features: ParcelFeature[];
};

async function main() {
  try {
    const filePath = resolve(process.cwd(), 'prisma', 'parcels.geojson');
    const fileContent = await readFile(filePath, 'utf8');

    const geojson = JSON.parse(fileContent) as FeatureCollection;

    if (geojson.type !== 'FeatureCollection') {
      throw new Error('El archivo no es un FeatureCollection válido');
    }

    for (const feature of geojson.features) {
      const id = String(feature.properties.id);

      await db.orm.public.Parcel.upsert({
        create: {
          id,
          name: feature.properties.nombre,
          crop: feature.properties.cultivo,
          geometry: feature.geometry,
        },
        update: {
          name: feature.properties.nombre,
          crop: feature.properties.cultivo,
          geometry: feature.geometry,
        },
        conflictOn: { id },
      });

      console.log(`Lote procesado: ${feature.properties.nombre}`);
    }

    console.log(`\nSeed completado: ${geojson.features.length} lotes procesados.`);
  } finally {
    await db.close();
  }
}

main().catch((error) => {
  console.error('Error ejecutando el seed:', error);
  process.exitCode = 1;
});
