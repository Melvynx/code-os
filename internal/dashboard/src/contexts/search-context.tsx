import { useNavigate, useSearch } from "@tanstack/react-router"
import { createContext, useContext, type ReactNode } from "react"

type SearchContextValue = {
  query: string
  setQuery: (query: string) => void
}

const SearchContext = createContext<SearchContextValue | null>(null)

export function SearchProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { q: query = "" } = useSearch({ strict: false })
  const navigate = useNavigate()
  const setQuery = (value: string) =>
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      search: (prev) => ({ ...prev, q: value || undefined }),
    })
  return <SearchContext value={{ query, setQuery }}>{children}</SearchContext>
}

export function useDashboardSearch() {
  const context = useContext(SearchContext)
  if (!context) throw new Error("useDashboardSearch must be used within SearchProvider")
  return context
}
