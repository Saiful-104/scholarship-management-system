import { Navigate } from 'react-router'
import LoadingSpinner from '../components/shared/LoadingSpinner'
import useRole from '../hooks/useRole'

const ProviderRoute = ({ children }) => {
  const [role, isRoleLoading] = useRole()

  if (isRoleLoading) return <LoadingSpinner />
  if (role === 'provider') return children
  return <Navigate to='/' replace />
}

export default ProviderRoute
