/** Recarga la app. Con conexión, también borra la copia guardada del programa de la app para bajar la última versión. */
export async function refreshApp(): Promise<void> {
  try {
    if (navigator.onLine) {
      const regs = (await navigator.serviceWorker?.getRegistrations?.()) ?? []
      await Promise.all(regs.map(r => r.unregister()))
      if ('caches' in window) await Promise.all((await caches.keys()).map(k => caches.delete(k)))
    }
  } catch { /* se recarga igualmente */ }
  location.reload()
}
