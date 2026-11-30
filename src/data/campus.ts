import type { CampusService } from '../types/campus'
export const services: CampusService[] = [
  {
    id: 'bibliotheque',
    name: 'Bibliothèque centrale',
    category: 'Études',
    building: 'Bâtiment A',
    zone: 'Quartier des études',
    hours: '08 h – 19 h',
    description:
      'Un espace de lecture avec des salles de travail en groupe et un fonds documentaire universitaire.',
    x: 3,
    y: 2,
  },
  {
    id: 'restaurant',
    name: 'Restaurant universitaire',
    category: 'Restauration',
    building: 'Bâtiment B',
    zone: 'Espace de vie',
    hours: '11 h 30 – 14 h 30',
    description:
      'Le restaurant du campus propose un repas chaud et une option végétarienne.',
    x: 8,
    y: 3,
  },
  {
    id: 'informatique',
    name: 'Pôle informatique',
    category: 'Études',
    building: 'Bâtiment C',
    zone: 'Quartier des études',
    hours: '08 h – 18 h',
    description:
      'Des salles équipées pour les travaux pratiques et les projets informatiques.',
    x: 3,
    y: 6,
  },
  {
    id: 'scolarite',
    name: 'Service de scolarité',
    category: 'Administration',
    building: 'Bâtiment D',
    zone: 'Accueil administratif',
    hours: '09 h – 16 h',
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
export const suggestions = [
  {
    id: 'bibliotheque',
    title: 'Trouver un espace calme',
    reason: 'Exemple pour une session de révision.',
  },
  {
    id: 'restaurant',
    title: 'Préparer la pause déjeuner',
    reason: 'Exemple pour une pause à la mi-journée.',
  },
]
