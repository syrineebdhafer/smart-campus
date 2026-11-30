import { useEffect } from 'react'
import { useCampus } from '../context/contextManager'
export function useTheme() {
  const theme = useCampus((state) => state.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])
}
