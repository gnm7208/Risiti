import { useEffect } from 'react'

/** Name the browser tab, so open pages and history entries can be told apart. */
export function useTitle(title: string) {
  useEffect(() => {
    document.title = `${title} | Risiti`
    return () => {
      document.title = 'Risiti'
    }
  }, [title])
}
