export function Input({ className = '', ...props }) {
  return (
    <input
      className={`w-full rounded-md border border-border bg-bg-elevated px-3 py-2 text-sm text-fg placeholder:text-fg-subtle ${className}`}
      {...props}
    />
  );
}

export default Input;
