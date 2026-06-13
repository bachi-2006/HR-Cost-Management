import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const Root = () => {
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      // Standard way to trigger a confirmation dialog
      e.preventDefault()
      e.returnValue = '' // Chrome requires returnValue to be set
    }
    window.addEventListener('beforeunload', handler)
    return () => {
      window.removeEventListener('beforeunload', handler)
    }
  }, [])

  return <App />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
)
