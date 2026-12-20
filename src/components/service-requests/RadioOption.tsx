interface RadioOptionProps {
  name: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}

export function RadioOption({ name, label, checked, onChange }: RadioOptionProps): React.JSX.Element {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-body text-text-primary">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="h-4 w-4 accent-primary" />
      {label}
    </label>
  );
}
