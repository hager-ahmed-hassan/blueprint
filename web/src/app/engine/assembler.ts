/** Port of api/Blueprint.Api/Generation/BlueprintAssembler.cs */

import {
  Blueprint,
  BlueprintEstimate,
  BlueprintSummary,
  DependencySpec,
  EndpointSpec,
  EntitySpec,
  GenerateBlueprintRequest,
  ModuleSpec
} from '../models/blueprint.model';
import { ArchetypePack, ScaleOption } from './types';
import { buildArchitecture, buildEntityRelationship } from './mermaid';
import { buildRoadmap } from './roadmap';
import { analyzeGaps } from './gaps';
import { buildProjectTitle } from './title';

export function assemble(
  request: GenerateBlueprintRequest,
  pack: ArchetypePack,
  projectTypeLabel: string,
  scale: ScaleOption,
  modules: ModuleSpec[],
  entities: EntitySpec[],
  endpoints: EndpointSpec[],
  dependencies: DependencySpec[],
  assumptions: string[]
): Blueprint {
  const document: Blueprint = {
    id: newId(),
    title:
      request.title && request.title.trim().length > 0
        ? request.title.trim()
        : buildProjectTitle(request.description, projectTypeLabel),
    description: request.description.trim(),
    projectTypeKey: pack.key,
    projectTypeLabel,
    scaleKey: scale.key,
    scaleLabel: scale.label,
    createdAt: new Date().toISOString(),
    summary: emptySummary(),
    estimate: emptyEstimate(),
    modules,
    entities,
    endpoints,
    dependencies,
    roadmap: [],
    gaps: [],
    assumptions,
    diagrams: { architecture: '', entityRelationship: '' }
  };

  document.roadmap = buildRoadmap(document.modules, document.entities, document.endpoints, scale.key);
  document.gaps = analyzeGaps(request, document.modules, document.entities, document.dependencies, scale.key);
  document.summary = {
    moduleCount: document.modules.length,
    entityCount: document.entities.length,
    endpointCount: document.endpoints.length,
    dependencyCount: document.dependencies.length,
    phaseCount: document.roadmap.length,
    gapCount: document.gaps.length,
    totalWeeks: document.roadmap.reduce((total, phase) => total + phase.durationWeeks, 0)
  };
  document.estimate = buildEstimate(document, scale);
  document.diagrams = {
    architecture: buildArchitecture(document),
    entityRelationship: buildEntityRelationship(document)
  };

  return document;
}

function buildEstimate(document: Blueprint, scale: ScaleOption): BlueprintEstimate {
  const raw = 12 + document.entities.length * 2 + document.endpoints.length + document.modules.length * 2;
  const score = Math.min(98, Math.max(5, raw));
  const label = score < 35 ? 'بسيط' : score < 60 ? 'متوسط' : score < 80 ? 'متقدم' : 'معقد';
  const weeks = document.roadmap.reduce((total, phase) => total + phase.durationWeeks, 0);

  return {
    complexityScore: score,
    complexityLabel: label,
    estimatedWeeks: weeks,
    personDays: weeks * 5,
    notes: [
      `التقدير محسوب من ${document.entities.length} entities و ${document.endpoints.length} endpoints و ${document.modules.length} modules، على أساس مطور واحد شغال full-time.`,
      `حجم المشروع المختار: ${scale.label}، فمدة كل مرحلة اتظبطت على الأساس ده.`,
      'مش داخل في الحساب: تصميم UI/UX تفصيلي، تكامل بوابات دفع حقيقية، ولا إعداد الـ infrastructure والنشر.'
    ]
  };
}

function emptySummary(): BlueprintSummary {
  return {
    moduleCount: 0,
    entityCount: 0,
    endpointCount: 0,
    dependencyCount: 0,
    phaseCount: 0,
    gapCount: 0,
    totalWeeks: 0
  };
}

function emptyEstimate(): BlueprintEstimate {
  return { complexityScore: 0, complexityLabel: '', estimatedWeeks: 0, personDays: 0, notes: [] };
}

function newId(): string {
  const cryptoRef = globalThis.crypto as Crypto | undefined;
  if (cryptoRef && typeof cryptoRef.randomUUID === 'function') {
    return cryptoRef.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = (Math.random() * 16) | 0;
    const value = character === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}
