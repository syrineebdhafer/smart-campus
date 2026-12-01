import { useEffect } from 'react'
import { useCampus } from '../context/contextManager'
export function useTheme() {
  const theme = useCampus((state) => state.theme)
  const accessible = useCampus((s) => s.view.accessible)
  const compact = useCampus((s) => s.view.compact)
  useEffect(() => {
    document.documentElement.dataset.accessible = String(accessible)
    document.documentElement.dataset.compact = String(compact)
    document.documentElement.dataset.theme = theme
  }, [theme, accessible, compact])
}
