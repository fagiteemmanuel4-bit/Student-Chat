import { createRoot } from 'react-dom/client'
import App from './App'
import { installBridge } from './bridge'
import './legacy/styles.css'

installBridge()
createRoot(document.getElementById('root')).render(<App />)
