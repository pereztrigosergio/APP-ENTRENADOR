import { useSession } from './auth/useSession'
import AuthScreen from './screens/AuthScreen'
import Home from './screens/Home'
import ResetPasswordScreen from './screens/ResetPasswordScreen'

export default function App() {
  const { session, loading, recovery, clearRecovery } = useSession()
  if (loading) return null
  if (session && recovery) return <ResetPasswordScreen onDone={clearRecovery} />
  return session ? <Home userId={session.user.id} /> : <AuthScreen />
}
