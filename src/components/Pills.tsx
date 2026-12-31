interface Props<T extends string | number> {
  legend: string
  hideLegend?: boolean
  name: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
}

/** Pick one of a few. Real radio buttons underneath, so arrow keys work. */
export const Pills = <T extends string | number>({ legend, hideLegend, name, value, options, onChange }: Props<T>) => (
  <fieldset>
    <legend className={hideLegend ? 'sr-only' : 'text-lg font-semibold'}>{legend}</legend>
    <div className={`flex flex-wrap gap-2 ${hideLegend ? '' : 'mt-3'}`}>
      {options.map((option) => (
        <label
          key={option.value}
          className="press hover-edge flex min-h-11 cursor-pointer items-center rounded-full border-2 border-line bg-surface px-4 font-medium has-checked:border-accent has-checked:bg-accent has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-accent-text"
        >
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  </fieldset>
)
