import type { Adaptation } from '../types/campus'
export type AdaptationEngine = (
  signals: readonly string[],
) => readonly Adaptation[]
