/**
 * Template shapes for the archetype catalog.
 * Ported from api/Blueprint.Api/Generation/Templates.cs.
 */

export interface ModuleTemplate {
  key: string;
  name: string;
  nameAr: string;
  layer: string;
  purpose: string;
  responsibilities: string[];
}

export interface PropertyTemplate {
  name: string;
  type: string;
  note: string;
  isKey: boolean;
  required: boolean;
}

export interface RelationshipTemplate {
  kind: string;
  target: string;
  description: string;
}

export interface EntityTemplate {
  name: string;
  moduleKey: string;
  description: string;
  isAggregate: boolean;
  properties: PropertyTemplate[];
  relationships: RelationshipTemplate[];
}

export interface EndpointTemplate {
  moduleKey: string;
  method: string;
  path: string;
  summary: string;
  authRequired: boolean;
}

export interface DependencyTemplate {
  from: string;
  to: string;
  kind: string;
  reason: string;
}

/** حزمة نوع مشروع: modules + entities + endpoints زيادة + dependencies. */
export interface ArchetypePack {
  key: string;
  label: string;
  keywords: string[];
  modules: ModuleTemplate[];
  entities: EntityTemplate[];
  extraEndpoints: EndpointTemplate[];
  dependencies: DependencyTemplate[];
}

export interface ScaleOption {
  key: string;
  label: string;
}
