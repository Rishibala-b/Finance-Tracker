import { useId, useState } from 'react';
import { generatePassword, scorePassword, strengthLabel } from '../utils/validation';

/**
 * Password input with show/hide. With `showStrength` it also renders the strength meter
 * and a "generate" button (`onChange` receives the new value string).
 */
export default function PasswordField({ label, value, onChange, error, showStrength = false, autoComplete }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const score = scorePassword(value);
  const strength = strengthLabel(score);

  return (
    <div className={`form-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id} className="required">{label}</label>
      <div className="input-group">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          onChange={(e) => onChange(e.target.value)}
        />
        <button type="button" className="input-addon" onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}>
          {visible ? 'Hide' : 'Show'}
        </button>
        {showStrength && (
          <button type="button" className="input-addon" onClick={() => onChange(generatePassword())}
            title="Generate a strong password">
            Generate
          </button>
        )}
      </div>
      {showStrength && value && (
        <div className="strength" aria-live="polite">
          <div className="strength-track"><div className={`strength-bar ${strength.level}`} style={{ width: `${score}%` }} /></div>
          <span className={`strength-label ${strength.level}`}>{strength.text}</span>
        </div>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
