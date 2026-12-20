"use client";

import { useId, useRef, useState } from "react";
import { FieldError, inputClass } from "@/components/scope";
import { Button } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { SERVICE_FORM_COPY, SERVICE_FORM_ERROR, SERVICE_LIMITS } from "@/constants/service-form-copy";

interface FormatChipsInputProps {
  value: string[];
  onChange: (formats: string[]) => void;
  error?: string;
  disabled?: boolean;
}

const copy = SERVICE_FORM_COPY.formats;

/** Short texts to add one by one, shown as chips. Enter or a comma adds what is typed. */
export function FormatChipsInput({ value, onChange, error, disabled }: FormatChipsInputProps): React.JSX.Element {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [typedError, setTypedError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const isFull = value.length >= SERVICE_LIMITS.formats;
  const shownError = typedError ?? error;

  /** Adds every format in the text, which can be a pasted "SVG, PDF". Repeated ones are ignored. */
  function add(typed: string): void {
    const formats = [...value];
    const added: string[] = [];
    for (const format of typed.split(",").map((part) => part.trim()).filter(Boolean)) {
      if (format.length > SERVICE_LIMITS.formatLength) {
        setTypedError(SERVICE_FORM_ERROR.format);
        return;
      }
      const isRepeated = formats.some((existing) => existing.toLowerCase() === format.toLowerCase());
      if (isRepeated || formats.length >= SERVICE_LIMITS.formats) continue;
      formats.push(format);
      added.push(format);
    }
    setText("");
    setTypedError(null);
    if (added.length === 0) return;
    onChange(formats);
    setAnnouncement(copy.added(added.join(", ")));
  }

  function remove(format: string): void {
    onChange(value.filter((existing) => existing !== format));
    setAnnouncement(copy.removed(format));
    input.current?.focus();
  }

  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-body font-semibold text-text-primary">{copy.label}</label>
      {value.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {value.map((format) => (
            <li key={format} className="flex items-center rounded-full bg-surface pl-4 text-helper text-text-primary shadow-small">
              {format}
              <button
                type="button"
                aria-label={copy.remove(format)}
                onClick={() => remove(format)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-full text-text-secondary enabled:hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon path={ICON_PATHS.close} size="sm" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-3">
        <input
          ref={input}
          id={id}
          type="text"
          value={text}
          autoComplete="off"
          placeholder={copy.placeholder}
          // Not `disabled` when full, so removing a chip can put the cursor back here
          readOnly={isFull}
          disabled={disabled}
          aria-describedby={`${id}-text`}
          aria-invalid={shownError ? true : undefined}
          className={inputClass(Boolean(shownError))}
          onChange={({ target }) => {
            setTypedError(null);
            if (target.value.includes(",")) add(target.value);
            else setText(target.value);
          }}
          onBlur={() => add(text)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            // Enter would send the whole form
            event.preventDefault();
            add(text);
          }}
        />
        {/* Phone keyboards may not show an Enter key */}
        <Button type="button" variant="secondary" aria-label={copy.add} disabled={disabled || isFull} onClick={() => add(text)}>
          <Icon path={ICON_PATHS.plus} size="sm" />
        </Button>
      </div>
      <div id={`${id}-text`} className="mt-1 text-helper">
        {shownError ? <FieldError>{shownError}</FieldError> : <p className="text-text-secondary">{isFull ? copy.full : copy.hint}</p>}
      </div>
      <p aria-live="polite" className="sr-only">{announcement}</p>
    </div>
  );
}
