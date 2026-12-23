export interface Blueprint {
  id: string;
  title: string;
  description: string;
  projectTypeKey: string;
  projectTypeLabel: string;
  scaleKey: string;
  scaleLabel: string;
  createdAt: string;
  summary: BlueprintSummary;
  estimate: BlueprintEstimate;
  modules: ModuleSpec[];
  entities: EntitySpec[];
  endpoints: EndpointSpec[];
  dependencies: DependencySpec[];
  roadmap: RoadmapPhase[];
  gaps: GapFinding[];
  assumptions: string[];
  diagrams: Diagrams;
}

export interface BlueprintSummary {
  moduleCount: number;
  entityCount: number;
  endpointCount: number;
  dependencyCount: number;
  phaseCount: number;
  gapCount: number;
  totalWeeks: number;
}

export interface BlueprintEstimate {
  complexityScore: number;
  complexityLabel: string;
  estimatedWeeks: number;
  personDays: number;
  notes: string[];
}

export interface ModuleSpec {
  key: string;
  name: string;
  nameAr: string;
  layer: string;
  purpose: string;
  responsibilities: string[];
}

export interface EntitySpec {
  name: string;
  moduleKey: string;
  moduleName: string;
  description: string;
  properties: PropertySpec[];
  relationships: RelationshipSpec[];
}

export interface PropertySpec {
  name: string;
  type: string;
  note: string;
  isKey: boolean;
  required: boolean;
}

export interface RelationshipSpec {
  kind: string;
  target: string;
  description: string;
}

export interface EndpointSpec {
  moduleKey: string;
  moduleName: string;
  method: string;
  path: string;
  summary: string;
  authRequired: boolean;
}

export interface DependencySpec {
  fromKey: string;
  from: string;
  toKey: string;
  to: string;
  kind: string;
  reason: string;
}

export interface RoadmapPhase {
  order: number;
  title: string;
  titleEn: string;
  durationWeeks: number;
  goals: string[];
  deliverables: string[];
}

export interface GapFinding {
  severity: 'high' | 'medium' | 'low';
  title: string;
  detail: string;
  relatedTo: string;
}

export interface Diagrams {
  architecture: string;
  entityRelationship: string;
}

export interface GenerateBlueprintRequest {
  description: string;
  projectType?: string;
  scale?: string;
  title?: string;
}

export interface BlueprintListItem {
  id: string;
  title: string;
  projectTypeLabel: string;
  scaleLabel: string;
  createdAt: string;
  moduleCount: number;
  entityCount: number;
  endpointCount: number;
  estimatedWeeks: number;
  complexityLabel: string;
}

export interface MetaOptions {
  projectTypes: { key: string; label: string }[];
  scales: { key: string; label: string }[];
  generator: string;
}

export type ExportKind = 'sql' | 'openapi.json' | 'mermaid' | 'bundle';
