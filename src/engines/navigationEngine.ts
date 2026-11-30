import type { CampusContext } from '../types/campus'
export type NavigationEngine = (
  context: CampusContext,
  destinationId: string,
) => readonly { x: number; y: number }[]
