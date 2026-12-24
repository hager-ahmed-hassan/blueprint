/** الواجهة الوحيدة اللي الـ app بيستخدمها: نفس محرك الـ .NET، شغال بالكامل في المتصفح. */

import { Blueprint, ExportKind, MetaOptions } from '../models/blueprint.model';
import { PACKS } from './catalog';
import { SCALES, resolveScale } from './platform';
import { GENERATOR_KEY, generateBlueprint } from './generator';
import {
  buildMermaidArchitecture,
  buildMermaidErd,
  buildOpenApi,
  buildSqlSchema,
  bundleFiles,
  slug
} from './exports';
import { createZip } from './zip';

export { generateBlueprint, GENERATOR_KEY, PACKS, SCALES, resolveScale };
export type { ArchetypePack, ScaleOption } from './types';

export function metaOptions(): MetaOptions {
  return {
    projectTypes: [
      { key: 'auto', label: 'اكتشاف تلقائي' },
      ...PACKS.map(pack => ({ key: pack.key, label: pack.label }))
    ],
    scales: SCALES.map(scale => ({ key: scale.key, label: scale.label })),
    generator: `${GENERATOR_KEY} (in-browser)`
  };
}

export interface ExportArtifact {
  filename: string;
  blob: Blob;
}

export function buildExport(document: Blueprint, kind: ExportKind): ExportArtifact {
  const prefix = slug(document);

  switch (kind) {
    case 'sql':
      return {
        filename: `${prefix}-schema.sql`,
        blob: new Blob([buildSqlSchema(document)], { type: 'application/sql;charset=utf-8' })
      };
    case 'openapi.json':
      return {
        filename: `${prefix}-openapi.json`,
        blob: new Blob([buildOpenApi(document)], { type: 'application/json;charset=utf-8' })
      };
    case 'mermaid':
      return {
        filename: `${prefix}-architecture.mmd`,
        blob: new Blob([buildMermaidArchitecture(document)], { type: 'text/plain;charset=utf-8' })
      };
    case 'bundle':
    default:
      return {
        filename: `${prefix}.zip`,
        blob: new Blob([createZip(bundleFiles(document)) as unknown as BlobPart], { type: 'application/zip' })
      };
  }
}

export { buildMermaidErd, buildMermaidArchitecture };
