import { useState, useRef, useEffect } from 'react';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onCityDetected?: (city: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  label?: string;
}

interface Suggestion {
  display_name: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
  };
}

export function AddressInput({ value, onChange, onCityDetected, placeholder, required, className, label }: Props) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchSuggestions = async (query: string) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    try {
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&countrycodes=ru&limit=5&accept-language=ru`,
        { headers: { 'User-Agent': 'EcoElement/1.0' } }
      );
      if (resp.ok) {
        const data: Suggestion[] = await resp.json();
        setSuggestions(data);
        setOpen(data.length > 0);
      }
    } catch {
      setSuggestions([]);
    }
    setLoading(false);
  };

  const handleChange = (val: string) => {
    onChange(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchSuggestions(val), 400);
  };

  const handleSelect = (s: Suggestion) => {
    onChange(s.display_name);
    setOpen(false);
    setSuggestions([]);

    const city = s.address?.city || s.address?.town || s.address?.village;
    if (city && onCityDetected) {
      onCityDetected(city);
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      {label && <label className="block text-[12px] font-semibold text-charcoal mb-1">{label}</label>}
      <input
        type="text"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => suggestions.length > 0 && setOpen(true)}
        placeholder={placeholder}
        required={required}
        className={className}
        autoComplete="off"
      />
      {open && suggestions.length > 0 && (
        <div data-lenis-prevent className="absolute z-50 top-full left-0 right-0 mt-1 bg-white rounded-[12px] border border-border shadow-elevated max-h-52 overflow-y-auto">
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleSelect(s)}
              className="w-full text-left px-4 py-2.5 text-[13px] text-charcoal hover:bg-light-gray transition-colors first:rounded-t-[12px] last:rounded-b-[12px] border-b border-border last:border-0"
            >
              {s.display_name}
            </button>
          ))}
        </div>
      )}
      {loading && (
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          <div className="w-4 h-4 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
}
