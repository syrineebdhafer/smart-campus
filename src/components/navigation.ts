import {
  LayoutDashboard,
  LibraryBig,
  Map,
  Sparkles,
  Bell,
  UserRound,
  SlidersHorizontal,
  History,
} from 'lucide-react'
export const groups = [
  {
    title: 'Espace campus',
    items: [
      { to: '/', label: 'Tableau de bord', icon: LayoutDashboard },
      { to: '/services', label: 'Services universitaires', icon: LibraryBig },
      { to: '/carte', label: 'Carte du campus', icon: Map },
      { to: '/recommandations', label: 'Recommandations', icon: Sparkles },
      { to: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    title: 'Laboratoire',
    items: [
      {
        to: '/simulateur',
        label: 'Simulateur de contexte',
        icon: SlidersHorizontal,
      },
      { to: '/journal', label: 'Journal des adaptations', icon: History },
    ],
  },
  {
    title: 'Compte',
    items: [{ to: '/profil', label: 'Profil et préférences', icon: UserRound }],
  },
]
