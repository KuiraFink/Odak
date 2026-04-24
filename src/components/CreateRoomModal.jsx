import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function CreateRoomModal({ session, onClose, onCreated }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('YKS')
  const [maxUsers, setMaxUsers] = useState(20)
  const [pomodoro, setPomodoro] = useState('25-5')
  const [micRule, setMicRule] = useState('silent')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    const [work, breakTime] = pomodoro.split('-').map(Number)

    const { data, error: insertError } = await supabase
      .from('rooms')
      .insert({
        name,
        description,
        category,
        max_users: maxUsers,
        pomodoro_work: work,
        pomodoro_break: breakTime,
        mic_rule: micRule,
        created_by: session.user.id,
      })
      .select()
      .single()

    setLoading(false)

    if (insertError) {
      setError(insertError.message)
    } else {
      onCreated(data.id)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Yeni oda</h2>
          <button onClick={onClose} className="close-btn">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <label>Oda adı</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="YKS 2026 Maraton"
            required
          />

          <label>Açıklama (isteğe bağlı)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Sessiz çalışma, molalar dışında konuşma yok"
            rows={2}
          />

          <label>Kategori</label>
          <div className="option-grid">
            {['YKS', 'KPSS', 'LGS', 'Üniversite', 'Dil', 'Diğer'].map((c) => (
              <button
                type="button"
                key={c}
                className={category === c ? 'option selected' : 'option'}
                onClick={() => setCategory(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <label>Pomodoro ayarı</label>
          <div className="option-grid">
            {[{v:'25-5', l:'25 / 5'}, {v:'50-10', l:'50 / 10'}, {v:'90-20', l:'90 / 20'}].map((p) => (
              <button
                type="button"
                key={p.v}
                className={pomodoro === p.v ? 'option selected' : 'option'}
                onClick={() => setPomodoro(p.v)}
              >
                {p.l}
              </button>
            ))}
          </div>

          <label>Mikrofon kuralı</label>
          <div className="option-grid">
            {[
              {v:'free', l:'Serbest'},
              {v:'silent', l:'Sessiz oda'},
              {v:'break', l:'Mola için'}
            ].map((m) => (
              <button
                type="button"
                key={m.v}
                className={micRule === m.v ? 'option selected' : 'option'}
                onClick={() => setMicRule(m.v)}
              >
                {m.l}
              </button>
            ))}
          </div>

          <label>Maksimum kişi: <strong>{maxUsers}</strong></label>
          <input
            type="range"
            min={2}
            max={50}
            value={maxUsers}
            onChange={(e) => setMaxUsers(Number(e.target.value))}
          />

          {error && <p className="error-msg">{error}</p>}

          <div className="modal-actions">
            <button type="button" onClick={onClose}>İptal</button>
            <button type="submit" disabled={loading || !name} className="primary-btn">
              {loading ? 'Oluşturuluyor...' : 'Odayı oluştur'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}