import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import AuthPage from './pages/AuthPage'
import HomePage from './pages/HomePage'
import RoomPage from './pages/RoomPage'
import './App.css'

function App() {
  const [session, setSession] = useState(null)
  const [currentRoomId, setCurrentRoomId] = useState(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  if (!session) return <AuthPage />

  if (currentRoomId) {
    return (
      <RoomPage
        session={session}
        roomId={currentRoomId}
        onLeave={() => setCurrentRoomId(null)}
      />
    )
  }

  return (
    <HomePage
      session={session}
      onEnterRoom={(roomId) => setCurrentRoomId(roomId)}
    />
  )
}

export default App