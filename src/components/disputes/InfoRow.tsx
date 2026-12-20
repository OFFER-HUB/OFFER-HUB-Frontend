interface InfoRowProps {
  label: string;
  children: React.ReactNode;
}

/** Label/value row of the dispute "Quick Info" cards. */
export function InfoRow({ label, children }: InfoRowProps): React.JSX.Element {
  return (
    <div className="flex justify-between">
      <span className="text-text-secondary text-sm">{label}</span>
      {children}
    </div>
  );
}
