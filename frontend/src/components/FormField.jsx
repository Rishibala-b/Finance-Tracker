import { useId } from 'react';

/** Labelled input/select with an inline error message. `as` can be "input" (default) or "select". */
export default function FormField({ label, error, required, as: Tag = 'input', children, ...props }) {
  const id = useId();
  return (
    <div className={`form-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id} className={required ? 'required' : ''}>
        {label}
      </label>
      <Tag id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props}>
        {children}
      </Tag>
      {error && (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}
