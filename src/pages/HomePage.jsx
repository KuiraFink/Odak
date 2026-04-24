import { useState, useEffect } from 'react'
import { supabase } from '../supabaseClient'
import CreateRoomModal from '../components/CreateRoomModal'

export default function HomePage({ session, onEnterRoom }) {
  const [profile, setProfile] = useState(null)
  const [rooms, setRooms] = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(() => {
    loadProfile()
    loadRooms()

    const channel = supabase
      .channel('rooms-changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'rooms' },
        () => loadRooms()
      )
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [])

  async function loadProfile() {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single()
    setProfile(data)
  }

  async function loadRooms() {
    const { data, error } = await supabase
      .from('rooms')
      .select('*, room_participants(count)')
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (!error) setRooms(data || [])
    setLoading(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  return (
    <div className="home-page">
      <header className="home-header">
        <div>
          <h1 className="logo">Od<em>a</em>k</h1>
        </div>
        <div className="user-info">
          <span>👋 {profile?.username || '...'}</span>
          <button onClick={handleLogout} className="logout-btn">Çıkış</button>
        </div>
      </header>

      <main className="home-main">
        <div className="home-top">
          <div>
            <h2>Aktif odalar</h2>
            <p className="subtitle">Bir odaya katıl ya da kendi odanı oluştur</p>
          </div>
          <button className="primary-btn" onClick={() => setShowCreateModal(true)}>
            + Yeni oda
          </button>
        </div>

        {loading ? (
          <p className="empty">Odalar yükleniyor...</p>
        ) : rooms.length === 0 ? (
          <div className="empty">
            <p>Henüz aktif oda yok.</p>
            <p>İlk odayı sen oluştur!</p>
          </div>
        ) : (
          <div className="room-list">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="room-card"
                onClick={() => onEnterRoom(room.id)}
              >
                <div className="room-info">
                  <h3>{room.name}</h3>
                  <p className="room-meta">
                    <span>{room.category}</span>
                    <span className="sep">·</span>
                    <span>{room.room_participants?.[0]?.count || 0} / {room.max_users} kişi</span>
                    <span className="sep">·</span>
                    <span>⏱ {room.pomodoro_work}/{room.pomodoro_break}</span>
                  </p>
                  {room.description && <p className="room-desc">{room.description}</p>}
                </div>
                <div className="room-badge">
                  <span className="live-dot"></span>
                  Canlı
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {showCreateModal && (
        <CreateRoomModal
          session={session}
          onClose={() => setShowCreateModal(false)}
          onCreated={(roomId) => {
            setShowCreateModal(false)
            onEnterRoom(roomId)
          }}
        />
      )}
    </div>
  )
}