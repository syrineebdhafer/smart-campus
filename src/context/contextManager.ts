import { create } from 'zustand'
import { readLocal, saveLocal } from '../utils/storage'
import { initialContext, isContext } from '../simulation/contextSimulator'
import type { CampusContext, Theme } from '../types/campus'
const saved = readLocal('sc-context')
const read = readLocal('sc-read')
interface State {
  context: CampusContext
  theme: Theme
  read: string[]
  storageError: boolean
  setContext: (context: CampusContext) => void
  setTheme: (theme: Theme) => void
  markRead: (ids: string[]) => void
}
export const useCampus = create<State>((set) => ({
  context: isContext(saved) ? saved : initialContext,
  theme: readLocal('sc-theme') === 'dark' ? 'dark' : 'light',
  read: Array.isArray(read)
    ? read.filter((id): id is string => typeof id === 'string')
    : [],
  storageError: false,
  setContext: (context) =>
    set({ context, storageError: !saveLocal('sc-context', context) }),
  setTheme: (theme) =>
    set({ theme, storageError: !saveLocal('sc-theme', theme) }),
  markRead: (ids) =>
    set((state) => {
      const read = [...new Set([...state.read, ...ids])]
      return { read, storageError: !saveLocal('sc-read', read) }
    }),
}))
