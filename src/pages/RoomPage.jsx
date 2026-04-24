import { useState, useEffect, useRef } from 'react'
import { supabase } from '../supabaseClient'

export default function RoomPage({ session, roomId, onLeave }) {
  const [room, setRoom] = useState(null)
  const [participants, setParticipants] = useState([])
  const [loading, setLoading] = useState(true)
  const [displayTime, setDisplayTime] = useState('25:00')
  const intervalRef = useRef(null)

  useEffect(() => {
    loadRoom()
    joinRoom()
    loadParticipants()

    const channel = supabase
      .channel(`room-${roomId}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'room_participants', filter: `room_id=eq.${roomId}` },
        () => loadParticipants()
      )
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (payload) => setRoom(payload.new)
      )
      .subscribe()

    return () => {
      leaveRoom()
      supabase.removeChannel(channel)
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [roomId])

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    if (!room) return

    const updateTimer = () => {
      const remaining = calculateRemaining(room)
      setDisplayTime(formatTime(remaining))

      if (remaining <= 0 && room.timer_state === 'running') {
        handlePhaseEnd()
      }
    }

    updateTimer()
    if (room.timer_state === 'running') {
      intervalRef.current = setInterval(updateTimer, 250)
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [room])

  function calculateRemaining(r) {
    if (!r) return 0
    const phaseDuration = r.timer_phase === 'work'
      ? r.pomodoro_work * 60
      : r.pomodoro_break * 60

    if (r.timer_state !== 'running' || !r.timer_started_at) {
      return phaseDuration
    }

    const elapsed = Math.floor((Date.now() - new Date(r.timer_started_at).getTime()) / 1000)
    return Math.max(0, phaseDuration - elapsed)
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  async function loadRoom() {
    const { data } = await supabase.from('rooms').select('*').eq('id', roomId).single()
    setRoom(data)
    setLoading(false)
  }

  async function joinRoom() {
    await supabase
      .from('room_participants')
      .upsert({ room_id: roomId, user_id: session.user.id },
        { onConflict: 'room_id,user_id' })
  }

  async function leaveRoom() {
    await supabase
      .from('room_participants')
      .delete()
      .eq('room_id', roomId)
      .eq('user_id', session.user.id)
  }

  async function loadParticipants() {
    const { data } = await supabase
      .from('room_participants')
      .select('*, profiles(username, avatar_color)')
      .eq('room_id', roomId)
    setParticipants(data || [])
  }

  async function handleStart() {
    await supabase
      .from('rooms')
      .update({
        timer_state: 'running',
        timer_started_at: new Date().toISOString(),
      })
      .eq('id', roomId)
  }

  async function handlePause() {
    await supabase
      .from('rooms')
      .update({ timer_state: 'idle', timer_started_at: null })
      .eq('id', roomId)
  }

  async function handleReset() {
    await supabase
      .from('rooms')
      .update({
        timer_state: 'idle',
        timer_started_at: null,
        timer_phase: 'work',
        timer_round: 1,
      })
      .eq('id', roomId)
  }

  async function handlePhaseEnd() {
    if (!room) return
    const wasWork = room.timer_phase === 'work'
    const newPhase = wasWork ? 'break' : 'work'
    const newRound = wasWork ? room.timer_round : Math.min(room.timer_round + 1, 4)

    await supabase
      .from('rooms')
      .update({
        timer_state: 'idle',
        timer_started_at: null,
        timer_phase: newPhase,
        timer_round: newRound,
      })
      .eq('id', roomId)

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(wasWork ? 'Mola zamanı! ☕' : 'Çalışmaya dön 💪', {
        body: wasWork ? `${room.pomodoro_break} dakika mola` : 'Pomodoro başlıyor',
      })
    }
  }

  async function handleSkip() {
    await handlePhaseEnd()
  }

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission()
    }
  }, [])

  if (loading) return <div className="room-page"><p className="empty">Oda yükleniyor...</p></div>
  if (!room) return <div className="room-page"><p className="empty">Oda bulunamadı</p></div>

  const isRunning = room.timer_state === 'running'
  const isBreak = room.timer_phase === 'break'

  return (
    <div className="room-page">
      <header className="room-header">
        <div>
          <h1>{room.name}</h1>
          <p className="room-meta">
            <span>{room.category}</span>
            <span className="sep">·</span>
            <span>{participants.length} kişi</span>
            <span className="sep">·</span>
            <span>⏱ {room.pomodoro_work}/{room.pomodoro_break}</span>
          </p>
          {room.description && <p className="room-desc">{room.description}</p>}
        </div>
        <button onClick={() => { leaveRoom(); onLeave(); }}>← Odadan çık</button>
      </header>

      <div className={`timer-box ${isBreak ? 'break-mode' : ''}`}>
        <p className="phase-label">
          {isBreak ? '☕ Mola' : '📚 Çalışma turu'}
        </p>
        <p className="timer-big">{displayTime}</p>

        <div className="timer-rounds">
          {[1, 2, 3, 4].map((r) => (
            <span
              key={r}
              className={`round-dot ${
                r < room.timer_round ? 'done' :
                r === room.timer_round ? 'active' : ''
              }`}
            />
          ))}
        </div>
        <p className="phase-hint">{room.timer_round} / 4 tur</p>

        <div className="timer-controls">
          {isRunning ? (
            <button onClick={handlePause}>⏸ Duraklat</button>
          ) : (
            <button className="primary-btn" onClick={handleStart}>▶ Başla</button>
          )}
          <button onClick={handleSkip}>Atla</button>
          <button onClick={handleReset}>Sıfırla</button>
        </div>

        <p className="sync-note">🔄 Tüm odadakilerle senkron</p>
      </div>

      <section>
        <h3 className="section-title">Odadakiler ({participants.length})</h3>
        <div className="participants-grid">
          {participants.map((p) => (
            <div
              key={p.id}
              className={`participant ${p.user_id === session.user.id ? 'me' : ''}`}
            >
              <div className="avatar">
                {p.profiles?.username?.slice(0, 2).toUpperCase() || '??'}
              </div>
              <div>
                <p className="p-name">
                  {p.profiles?.username || 'Anonim'}
                  {p.user_id === session.user.id && <span className="you-tag"> · sen</span>}
                </p>
                <p className="p-status">
                  {isRunning ? (isBreak ? '🟡 Mola' : '🟢 Çalışıyor') : '⚪ Hazır'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}