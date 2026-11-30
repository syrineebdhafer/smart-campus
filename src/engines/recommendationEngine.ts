import type { CampusContext, CampusService } from '../types/campus'
export type RecommendationEngine = (
  context: CampusContext,
) => readonly CampusService[]
