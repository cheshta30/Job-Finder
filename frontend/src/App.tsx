import './styles/global.css'
import { AppRouter } from './router/AppRouter'
import { ToastContainer } from './components/ToastContainer'

export default function App() {
  return (
    <>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
      <AppRouter />
      <ToastContainer />
    </>
  )
}
