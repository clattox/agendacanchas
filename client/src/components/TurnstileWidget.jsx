import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'

// Widget de Cloudflare Turnstile sin dependencias: carga el script oficial una sola vez
// y lo renderiza en modo explícito. Cada token es de un solo uso: tras un intento fallido
// hay que llamar a ref.current.reset() para pedir uno nuevo.
const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptPromise = null

function cargarScript () {
  if (scriptPromise) return scriptPromise
  scriptPromise = new Promise((resolve, reject) => {
    // No se usa turnstile.ready(): Cloudflare lo rechaza en scripts async/defer (lanza
    // TurnstileError y el widget no se dibuja). Con render=explicit basta esperar el evento
    // load del script y llamar a render directamente.
    if (window.turnstile) return resolve(window.turnstile)
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.onload = () => resolve(window.turnstile)
    script.onerror = () => {
      scriptPromise = null // permite reintentar si fue un corte momentáneo
      reject(new Error('No se pudo cargar Turnstile'))
    }
    document.head.appendChild(script)
  })
  return scriptPromise
}

const TurnstileWidget = forwardRef(function TurnstileWidget ({ siteKey, onToken, onError }, ref) {
  const contenedor = useRef(null)
  const widgetId = useRef(null)
  // Callbacks en una ref para no recrear el widget en cada render del formulario
  const callbacks = useRef({ onToken, onError })
  callbacks.current = { onToken, onError }

  useEffect(() => {
    let cancelado = false
    cargarScript()
      .then(turnstile => {
        if (cancelado || !contenedor.current) return
        widgetId.current = turnstile.render(contenedor.current, {
          sitekey: siteKey,
          theme: 'light',
          size: 'flexible',
          callback: token => callbacks.current.onToken?.(token),
          'expired-callback': () => callbacks.current.onToken?.(null),
          'error-callback': () => {
            callbacks.current.onToken?.(null)
            callbacks.current.onError?.()
          }
        })
      })
      .catch(() => {
        if (!cancelado) callbacks.current.onError?.()
      })

    return () => {
      cancelado = true
      if (widgetId.current !== null && window.turnstile) window.turnstile.remove(widgetId.current)
      widgetId.current = null
    }
  }, [siteKey])

  useImperativeHandle(ref, () => ({
    reset () {
      if (widgetId.current !== null && window.turnstile) window.turnstile.reset(widgetId.current)
    }
  }), [])

  // Altura reservada (65px es la del widget) para que el formulario no salte al cargar
  return <div ref={contenedor} className='min-h-[65px]' />
})

export default TurnstileWidget
