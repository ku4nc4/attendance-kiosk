import { useState } from 'react'
import KioskHome from './screens/KioskHome'
import AttendanceSuccess from './screens/AttendanceSuccess'
import NewRegistration from './screens/NewRegistration'
import FixIdentity from './screens/FixIdentity'
import AdminDashboard from './screens/AdminDashboard'

export default function App() {
  const [screen, setScreen] = useState('kiosk')
  const [kid, setKid] = useState(null)
  const [attendanceCount, setAttendanceCount] = useState(0)

  switch (screen) {
    case 'kiosk':
      return <KioskHome onSuccess={(k) => { setKid(k); setScreen('success') }} onRegister={() => setScreen('register')} onFixName={(k) => { setKid(k); setScreen('fix-name') }} onAdmin={() => setScreen('admin')} />
    case 'success':
      return <AttendanceSuccess kid={kid} onDone={() => setScreen('kiosk')} onGraduate={() => setScreen('kiosk')} onFixName={(k) => { setKid(k); setScreen('fix-name') }} />
    case 'register':
      return <NewRegistration onComplete={(k) => { setKid(k); setScreen('success') }} onCancel={() => setScreen('kiosk')} />
    case 'fix-name':
      return <FixIdentity kid={kid} onComplete={() => setScreen('kiosk')} onCancel={() => setScreen('kiosk')} />
    case 'admin':
      return <AdminDashboard onLogout={() => setScreen('kiosk')} />
    default:
      return <KioskHome onSuccess={(k) => { setKid(k); setScreen('success') }} onRegister={() => setScreen('register')} onFixName={(k) => { setKid(k); setScreen('fix-name') }} onAdmin={() => setScreen('admin')} />
  }
}
