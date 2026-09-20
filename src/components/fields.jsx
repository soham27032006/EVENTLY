import { useId } from 'react'
import { InputField as AstraInput, TextareaField as AstraTextarea } from '@figma/astraui'

// astraui renders its own <label> with no htmlFor, so its inputs end up with no
// accessible name and no id/name attribute. These wrappers render the label
// ourselves and link it to the control. Drop-in: same props as astraui.
function withLabel(Control) {
  return function LabelledField({ label, id, name, ...props }) {
    const autoId = useId()
    const fieldId = id ?? autoId
    return (
      <div className="flex flex-col gap-sm">
        {label && (
          <label htmlFor={fieldId} className="text-label-sm text-text-primary font-semibold">
            {label}
          </label>
        )}
        <Control id={fieldId} name={name ?? fieldId} {...props} />
      </div>
    )
  }
}

export const InputField = withLabel(AstraInput)
export const TextareaField = withLabel(AstraTextarea)
