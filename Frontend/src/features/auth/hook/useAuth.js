import { useGetMeQuery } from "../services/auth.api"

/** The signed-in user, or null. `isLoading` is only true for the first check after a page load. */
export const useAuth = () => {
  const { data, isLoading, isUninitialized } = useGetMeQuery()
  return { user: data ?? null, isLoading: isLoading || isUninitialized }
}
