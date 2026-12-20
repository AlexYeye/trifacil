import { useMemo, useState } from 'react'
import { CircuitForm } from './components/CircuitForm'
import { Results } from './components/Results'
import { CircuitError, solve } from './engine/solver'
import { DEFAULT_FORM, PRESETS, toInput, type FormState } from './state'

export default function App() {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM)

  const { errors, solution, circuitError } = useMemo(() => {
    const { input, errors } = toInput(form)
    if (!input) return { errors, solution: null, circuitError: null }
    try {
      return { errors, solution: solve(input), circuitError: null }
    } catch (err) {
      if (err instanceof CircuitError) return { errors, solution: null, circuitError: err.message }
      throw err
    }
  }, [form])

  const summary = `${form.srcConn === 'Y' ? 'Y' : 'Δ'}–${form.loadConn === 'Y' ? 'Y' : 'Δ'}`

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            ⚡
          </span>
          <div>
            <h1>TriFácil</h1>
            <p>Resolve circuitos trifásicos de Circuitos 2, com o passo a passo.</p>
          </div>
        </div>
        <label className="preset">
          <span>Exemplos</span>
          <select
            value=""
            onChange={(e) => {
              const preset = PRESETS[Number(e.target.value)]
              if (preset) setForm(preset.form)
            }}
          >
            <option value="" disabled>
              Carregar um exemplo…
            </option>
            {PRESETS.map((p, i) => (
              <option key={p.name} value={i}>
                {p.name}: {p.description}
              </option>
            ))}
          </select>
        </label>
      </header>

      <main className="layout">
        <aside className="card form-card">
          <div className="card-head">
            <h2>Dados do circuito</h2>
            <span className="badge neutral">{summary}</span>
          </div>
          <CircuitForm form={form} errors={errors} onChange={(patch) => setForm((f) => ({ ...f, ...patch }))} />
        </aside>

        <section className="results-col" aria-live="polite">
          {solution ? (
            <Results solution={solution} />
          ) : (
            <div className="card empty">
              <h2>{circuitError ? 'Não deu para resolver' : 'Complete os dados'}</h2>
              <p>{circuitError ?? 'Corrija os campos marcados em vermelho para ver o resultado.'}</p>
            </div>
          )}
        </section>
      </main>

      <footer className="app-footer">
        Feito por <a href="https://github.com/AlexYeye">Alex Gomes Costa</a>. Confira sempre os resultados com o
        seu material de aula.
      </footer>
    </div>
  )
}
