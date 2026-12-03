import { useState, useEffect } from 'react';
import { Edit3, List } from 'lucide-react';

const SelectWithManual = ({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  manualPlaceholder = 'Enter custom value',
  allowManual = true,
  className = '',
}) => {
  const isCustomValue = value && !options.includes(String(value));
  const [mode, setMode] = useState(isCustomValue ? 'manual' : 'select');

  useEffect(() => {
    if (!value) return;
    if (options.includes(String(value))) {
      if (mode !== 'select') setMode('select');
    } else {
      if (mode !== 'manual') setMode('manual');
    }
  }, [value, options, mode]);

  return (
    <div>
      {(label || allowManual) && (
        <div className="flex items-center justify-between mb-2">
          {label && (
            <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80">
              {label}
            </label>
          )}
          {allowManual && (
            <button
              type="button"
              onClick={() => setMode(mode === 'select' ? 'manual' : 'select')}
              className="flex items-center gap-1 text-[9px] uppercase tracking-[0.15em] text-obsidian-400 hover:text-gold-400 transition-colors"
              title={mode === 'select' ? 'Switch to manual input' : 'Switch to dropdown'}
            >
              {mode === 'select' ? (
                <>
                  <Edit3 size={10} /> Manual
                </>
              ) : (
                <>
                  <List size={10} /> Options
                </>
              )}
            </button>
          )}
        </div>
      )}

      {mode === 'select' ? (
        <select
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className={`input-glass cursor-pointer ${className}`}
        >
          <option value="" className="bg-obsidian-800">
            {placeholder}
          </option>
          {options.map((opt) => (
            <option key={opt} value={opt} className="bg-obsidian-800">
              {opt}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={manualPlaceholder}
          className={`input-glass ${className}`}
        />
      )}
    </div>
  );
};

export default SelectWithManual;