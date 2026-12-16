import { useSession } from './auth/useSession'
import AuthScreen from './screens/AuthScreen'
import Home from './screens/Home'
import ResetPasswordScreen from './screens/ResetPasswordScreen'
import { Toaster } from './components/toast'

export default function App() {
  const { session, offlineUserId, loading, recovery, clearRecovery } = useSession()
  const userId = session?.user.id ?? offlineUserId
  if (loading) return null
  return (
    <>
      {session && recovery ? <ResetPasswordScreen onDone={clearRecovery} /> : userId ? <Home userId={userId} /> : <AuthScreen />}
      <Toaster />
    </>
  )
}
