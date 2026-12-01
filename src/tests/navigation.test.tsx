// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../App'
import { useCampus } from '../context/contextManager'

function visit(path = '/') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}
afterEach(() => {
  cleanup()
  useCampus.setState(useCampus.getInitialState(), true)
  localStorage.clear()
})

describe('Navigation et interactions', () => {
  it.each([
    ['/services/inexistant', 'Service introuvable', 'Retour aux services'],
    ['/adresse-inconnue', 'Page introuvable', 'Revenir au tableau de bord'],
  ])('identifie la page en erreur et son lien de retour pour %s', (path, title, link) => {
    visit(path)
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy()
    fireEvent.click(screen.getByRole('link', { name: link }))
    expect(screen.queryByRole('heading', { level: 1, name: title })).toBeNull()
  })
  it('relie toutes les destinations du menu', () => {
    visit()
    const menu = within(screen.getByRole('navigation'))
    for (const name of [
      'Services universitaires',
      'Carte du campus',
      'Recommandations',
      'Notifications',
      'Profil et préférences',
      'Simulateur de contexte',
      'Journal des adaptations',
      'Tableau de bord',
    ]) {
      fireEvent.click(menu.getByRole('link', { name: new RegExp(name) }))
      expect(screen.getByRole('heading', { level: 1, name })).toBeTruthy()
    }
  })
  it('relie l’annuaire, la fiche et le bâtiment sur la carte', () => {
    visit('/services')
    fireEvent.click(
      screen.getByRole('link', { name: /Restaurant universitaire/ }),
    )
    expect(
      screen.getByRole('heading', { name: 'Restaurant universitaire' }),
    ).toBeTruthy()
    fireEvent.click(screen.getByText('Localiser sur la carte'))
    const select = screen.getByLabelText(
      'Bâtiment affiché',
    ) as HTMLSelectElement
    expect(select.value).toBe('restaurant')
    fireEvent.change(select, { target: { value: 'scolarite' } })
    fireEvent.click(screen.getByText('Consulter la fiche du service'))
    expect(
      screen.getByRole('heading', { name: 'Service de scolarité' }),
    ).toBeTruthy()
  })
  it('affiche le contexte saisi et le sauvegarde', () => {
    visit('/simulateur')
    fireEvent.change(screen.getByLabelText('Localisation'), {
      target: { value: 'restaurant' },
    })
    fireEvent.click(screen.getByText('Appliquer le scénario'))
    fireEvent.click(screen.getByText('Voir le tableau de bord'))
    expect(
      screen.getByRole('heading', { name: 'Restaurant universitaire' }),
    ).toBeTruthy()
    expect(JSON.parse(localStorage.getItem('sc-context')!).placeId).toBe(
      'restaurant',
    )
  })
  it('gère les recherches vides', () => {
    visit('/services')
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'xyz' } })
    expect(screen.getByText('Aucun service trouvé')).toBeTruthy()
  })
  it.each([
    ['/services/inconnu', 'Service introuvable'],
    ['/inconnu', 'Page introuvable'],
  ])('gère %s', (path, message) => {
    visit(path)
    expect(screen.getByRole('heading', { name: message })).toBeTruthy()
  })
  it('conserve le thème et les lectures', () => {
    visit('/profil')
    fireEvent.click(screen.getByRole('button', { name: 'Sombre' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(JSON.parse(localStorage.getItem('sc-theme')!)).toBe('dark')
    fireEvent.click(
      within(screen.getByRole('navigation')).getByRole('link', {
        name: /Notifications/,
      }),
    )
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Marquer comme lu' })[0],
    )
    expect(JSON.parse(localStorage.getItem('sc-read')!)).toEqual(['horaires'])
  })
})

it('rejoue un préréglage depuis le formulaire puis rétablit les observations réelles', () => {
  visit('/simulateur')
  fireEvent.change(screen.getByLabelText('Scénario prédéfini'), {
    target: { value: 'Campus fermé en soirée' },
  })
  expect(useCampus.getState().context.mode).toBe('real')
  fireEvent.click(screen.getByRole('button', { name: 'Appliquer le scénario' }))
  fireEvent.click(screen.getByText('Voir le tableau de bord'))
  expect(screen.getByRole('heading', { name: '21 h 00' })).toBeTruthy()
  expect(screen.getAllByText('Fermé')).toHaveLength(4)
  fireEvent.click(screen.getByText('Modifier le contexte'))
  fireEvent.click(
    screen.getByRole('button', { name: 'Revenir au contexte réel' }),
  )
  expect(screen.getByText('Mode actif · Réel')).toBeTruthy()
  expect(
    useCampus.getState().context.environmental.services.restaurant.available
      .source,
  ).toBe('unavailable')
})

it('publie la préférence déclarée depuis la page de profil', () => {
  visit('/profil')
  fireEvent.change(screen.getByLabelText('Préférence d’accessibilité'), {
    target: { value: 'Texte agrandi' },
  })
  fireEvent.click(
    within(screen.getByRole('navigation')).getByRole('link', {
      name: 'Tableau de bord',
    }),
  )
  expect(screen.getByText('Texte agrandi')).toBeTruthy()
  expect(useCampus.getState().context.user.accessibility.source).toBe(
    'declared',
  )
})
