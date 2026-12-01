import { displayHours, serviceHours } from './adaptationConfig'
import type { CampusService } from '../types/campus'
export const services: CampusService[] = [
  {
    id: 'bibliotheque',
    stepFree: true,
    name: 'Bibliothèque centrale',
    category: 'Études',
    building: 'Bâtiment A',
    zone: 'Quartier des études',
    hours: displayHours(serviceHours.bibliotheque),
    description:
      'Un espace de lecture avec des salles de travail en groupe et un fonds documentaire universitaire.',
    x: 3,
    y: 2,
  },
  {
    id: 'restaurant',
    stepFree: true,
    name: 'Restaurant universitaire',
    category: 'Restauration',
    building: 'Bâtiment B',
    zone: 'Espace de vie',
    hours: displayHours(serviceHours.restaurant),
    description:
      'Le restaurant du campus propose un repas chaud et une option végétarienne.',
    x: 8,
    y: 3,
  },
  {
    id: 'informatique',
    stepFree: null,
    name: 'Pôle informatique',
    category: 'Études',
    building: 'Bâtiment C',
    zone: 'Quartier des études',
    hours: displayHours(serviceHours.informatique),
    description:
      'Des salles équipées pour les travaux pratiques et les projets informatiques.',
    x: 3,
    y: 6,
  },
  {
    id: 'scolarite',
    stepFree: true,
    name: 'Service de scolarité',
    category: 'Administration',
    building: 'Bâtiment D',
    zone: 'Accueil administratif',
    hours: displayHours(serviceHours.scolarite),
    description:
      'Un guichet pour les inscriptions, les attestations et le suivi des dossiers étudiants.',
    x: 8,
    y: 7,
  },
]
export const notifications = [
  {
    id: 'horaires',
    title: 'Horaires de la bibliothèque',
    body: 'Dans ce scénario, la bibliothèque accueille les étudiants jusqu’à 19 h.',
  },
  {
    id: 'accueil',
    title: 'Bienvenue sur le campus',
    body: 'Découvrez les services et repérez leurs bâtiments sur la carte.',
  },
]
