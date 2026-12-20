import type { Step } from '../engine/types'
import { Tex } from './Tex'

export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="steps">
      {steps.map((step, i) => (
        <li key={`${i}-${step.title}`} className="step">
          <h4>
            <span className="step-num">{i + 1}</span>
            {step.title}
          </h4>
          {step.text && <p>{step.text}</p>}
          <div className="equations">
            {step.equations.map((eq, j) => (
              <Tex key={j} block>
                {eq}
              </Tex>
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}
