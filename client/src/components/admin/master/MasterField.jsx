import { Check } from "lucide-react";

const MasterField = ({ field, value, onChange }) => {
  const { name, label, type = "text", required, placeholder, hint, options, default: def, step, readOnly } = field;

  // ============================================
  // BOOLEAN (Checkbox)
  // ============================================
  if (type === "boolean") {
    return (
      <div className="flex items-center gap-3 pt-2">
        <label className="flex items-center gap-2 cursor-pointer rounded-lg focus-within:ring-2 focus-within:ring-gold-400/60">
          <span
            className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${
              value
                ? "border-gold-400 bg-gold-400/20 shadow-gold-glow"
                : "border-obsidian-600"
            }`}
          >
            {value && <Check size={11} className="text-gold-400" strokeWidth={3} />}
          </span>
          <input
            type="checkbox"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
            className="sr-only peer"
          />
          <span className="text-sm text-obsidian-200">{label}</span>
        </label>
      </div>
    );
  }

  // ============================================
  // RENDER LABEL + INPUT
  // ============================================
  const renderInput = () => {
    if (type === "textarea") {
      return (
        <textarea
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          className="input-glass resize-none"
        />
      );
    }

    if (type === "select") {
      return (
        <select
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="input-glass cursor-pointer"
        >
          <option value="" className="bg-obsidian-800">
            Select...
          </option>
          {(options || []).map((opt) => (
            <option key={opt} value={opt} className="bg-obsidian-800">
              {opt}
            </option>
          ))}
        </select>
      );
    }

    if (type === "color") {
      return (
        <div className="flex gap-2">
          <input
            type="color"
            value={value || "#000000"}
            onChange={(e) => onChange(e.target.value)}
            className="w-12 h-11 rounded-lg border border-obsidian-700/40 bg-obsidian-700/20 cursor-pointer"
          />
          <input
            type="text"
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            placeholder="#B76E79"
            className="input-glass flex-1"
          />
        </div>
      );
    }

    // Default: text, number, email
    return (
      <input
        type={type === "number" ? "number" : type === "email" ? "email" : "text"}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        step={step}
        required={required}
        readOnly={readOnly}
        className={`input-glass ${type === "number" ? "tabular-nums" : ""} ${
          readOnly ? "opacity-60 cursor-not-allowed" : ""
        }`}
      />
    );
  };

  return (
    <div>
      <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
        {label}
        {required && <span className="text-ruby-400 ml-1">*</span>}
      </label>
      {renderInput()}
      {hint && (
        <p className="text-[10px] text-obsidian-500 mt-1.5 leading-relaxed">
          {hint}
        </p>
      )}
    </div>
  );
};

export default MasterField;