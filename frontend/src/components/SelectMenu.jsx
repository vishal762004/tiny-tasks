import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

function SelectMenu({ label, value, options, onChange, hint, placeholder = 'Choose an option', displayValue, testId }) {
  const generatedId = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const [open, setOpen] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const [activeIndex, setActiveIndex] = useState(selectedIndex);
  const selectedOption = options.find((option) => option.value === value);
  const visibleValue = selectedOption?.label || (value && displayValue ? displayValue(value) : placeholder);

  useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const index = Math.min(activeIndex, options.length - 1);
    optionRefs.current[index]?.focus();
  }, [open]);

  function openMenu(index = selectedIndex) {
    const bounds = triggerRef.current?.getBoundingClientRect();
    const menuHeight = Math.min(256, options.length * 64);
    const spaceBelow = bounds ? window.innerHeight - bounds.bottom : window.innerHeight;
    const spaceAbove = bounds?.top ?? 0;
    setOpenAbove(spaceBelow < menuHeight && spaceAbove > spaceBelow);
    setActiveIndex(Math.max(0, Math.min(index, options.length - 1)));
    setOpen(true);
  }

  function moveActive(index) {
    const next = Math.max(0, Math.min(index, options.length - 1));
    setActiveIndex(next);
    optionRefs.current[next]?.focus();
  }

  function handleTriggerKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openMenu(event.key === 'ArrowUp' ? selectedIndex - 1 : selectedIndex);
    }
  }

  function handleListKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveActive((activeIndex + 1) % options.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveActive((activeIndex - 1 + options.length) % options.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      moveActive(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      moveActive(options.length - 1);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
    }
  }

  function choose(option) {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div ref={rootRef} className="relative min-w-0" onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <span id={`${generatedId}-label`} className="mb-2 block text-sm font-semibold text-[hsl(var(--foreground))]">{label}</span>
      <button
        ref={triggerRef}
        id={`${generatedId}-trigger`}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${generatedId}-options`}
        aria-labelledby={`${generatedId}-label ${generatedId}-value`}
        onClick={() => open ? setOpen(false) : openMenu()}
        onKeyDown={handleTriggerKeyDown}
        className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border bg-[linear-gradient(135deg,hsl(var(--card)),hsl(var(--background)))] px-3.5 py-2.5 text-left shadow-[0_2px_8px_hsl(163_24%_18%_/.035)] outline-none transition-all hover:border-[hsl(var(--primary)/.35)] focus-visible:border-[hsl(var(--primary))] focus-visible:ring-4 focus-visible:ring-[hsl(var(--ring)/.1)] ${open ? 'border-[hsl(var(--primary)/.5)] ring-4 ring-[hsl(var(--ring)/.08)]' : 'border-[hsl(var(--input))]'}`}
        data-testid={testId}
      >
        <span id={`${generatedId}-value`} className="min-w-0">
          <span className="block truncate text-sm font-semibold text-[hsl(var(--foreground))]">{visibleValue}</span>
          {selectedOption?.description && <span className="mt-0.5 block truncate text-[11px] font-normal text-[hsl(var(--muted-foreground))]">{selectedOption.description}</span>}
        </span>
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg bg-[hsl(var(--muted)/.75)] text-[hsl(var(--muted-foreground))] transition-transform ${open ? 'rotate-180' : ''}`}><ChevronDown className="size-4" /></span>
      </button>
      {open && (
        <div
          id={`${generatedId}-options`}
          role="listbox"
          aria-labelledby={`${generatedId}-label`}
          onKeyDown={handleListKeyDown}
          className={`absolute left-0 right-0 z-[70] max-h-64 overflow-y-auto ${openAbove ? 'bottom-[calc(100%+0.5rem)]' : 'top-[calc(100%+0.5rem)]'} rounded-2xl border border-[hsl(var(--popover-border))] bg-[hsl(var(--popover))] p-1.5 shadow-[0_18px_44px_hsl(163_24%_18%_/_0.18)] backdrop-blur-xl`}
        >
          {options.map((option, index) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value || 'empty'}
                ref={(element) => { optionRefs.current[index] = element; }}
                type="button"
                role="option"
                aria-selected={selected}
                tabIndex={activeIndex === index ? 0 : -1}
                onFocus={() => setActiveIndex(index)}
                onClick={() => choose(option)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${selected ? 'bg-[hsl(var(--primary)/.09)] text-[hsl(var(--primary))]' : 'text-[hsl(var(--popover-foreground))] hover:bg-[hsl(var(--muted))]'}`}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{option.label}</span>
                  {option.description && <span className="mt-0.5 block text-[11px] leading-4 text-[hsl(var(--muted-foreground))]">{option.description}</span>}
                </span>
                {selected && <Check className="size-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
      {hint && <p className="mt-1.5 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{hint}</p>}
    </div>
  );
}

export default SelectMenu;
