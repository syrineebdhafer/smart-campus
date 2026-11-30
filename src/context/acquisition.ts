import type { CampusContext } from '../types/campus'
// Les sources futures fourniront un contexte explicite au gestionnaire.
export type ContextAcquisition = () => Promise<CampusContext>
