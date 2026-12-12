import { useSession } from './auth/useSession'
import AuthScreen from './screens/AuthScreen'
import Home from './screens/Home'
import ResetPasswordScreen from './screens/ResetPasswordScreen'
import { Toaster } from './components/toast'

export default function App() {
  const { session, loading, recovery, clearRecovery } = useSession()
  if (loading) return null
  return (
    <>
      {session && recovery ? <ResetPasswordScreen onDone={clearRecovery} /> : session ? <Home userId={session.user.id} /> : <AuthScreen />}
      <Toaster />
    </>
  )
}
