import { beforeEach, describe, expect, it, vi } from 'vitest'

let depth = 0
let win: EventTarget
const wait = (ms = 90) => new Promise(r => setTimeout(r, ms))
const gesture = () => { depth--; win.dispatchEvent(new Event('popstate')) }
const esc = () => win.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }))

async function load() {
  vi.resetModules()
  depth = 0
  win = new EventTarget()
  vi.stubGlobal('window', win)
  vi.stubGlobal('history', {
    pushState: () => { depth++ },
    back: () => { depth--; setTimeout(() => win.dispatchEvent(new Event('popstate')), 0) }
  })
  return (await import('./useBackNav')).registerBackNav
}

describe('registerBackNav', () => {
  let register: Awaited<ReturnType<typeof load>>
  beforeEach(async () => { register = await load() })

  it('guardar (cerrar el editor) no cierra la semana', async () => {
    const week = vi.fn(), editor = vi.fn()
    register(week); register(editor).unregister()
    await wait()
    expect(week).not.toHaveBeenCalled()
    expect(depth).toBe(1)
  })

  it('quitar ejercicio o borrar sesión (diálogo y editor se cierran a la vez) no cierra la semana', async () => {
    const week = vi.fn()
    register(week)
    const editor = register(vi.fn()), dialog = register(vi.fn())
    dialog.unregister(); editor.unregister()
    await wait()
    expect(week).not.toHaveBeenCalled()
    expect(depth).toBe(1)
  })

  it('el gesto atrás cierra solo la pantalla de encima', async () => {
    const week = vi.fn(), editor = vi.fn()
    register(week); const e = register(editor)
    gesture()
    e.unregister()
    await wait()
    expect(editor).toHaveBeenCalledTimes(1)
    expect(week).not.toHaveBeenCalled()
    expect(depth).toBe(1)
  })

  it('Esc cierra solo la de encima', () => {
    const week = vi.fn(), editor = vi.fn()
    register(week); register(editor)
    esc()
    expect(editor).toHaveBeenCalledTimes(1)
    expect(week).not.toHaveBeenCalled()
  })

  it('si la pantalla no se cierra (¿descartar cambios?), el siguiente atrás sigue funcionando', async () => {
    const editor = vi.fn()
    register(editor)
    gesture()
    await wait()
    expect(depth).toBe(1)
    gesture()
    expect(editor).toHaveBeenCalledTimes(2)
  })
})
