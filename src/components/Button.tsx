interface ButtonProps {
  label: string;
  variant?:
    | "primary"
    | "secondary"
    | "success"
    | "danger"
    | "warning"
    | "info"
    | "outline-primary"
    | "outline-secondary"
    | "outline-danger";
  type?: "button" | "submit";
  size?: "sm" | "lg";
  icon?: string; // nome do ícone do bootstrap-icons, ex.: "pencil"
  disabled?: boolean;
  onClick?: () => void;
}

export function Button({
  label,
  variant = "primary",
  type = "button",
  size,
  icon,
  disabled,
  onClick,
}: ButtonProps) {
  const classes = `btn btn-${variant}${size ? ` btn-${size}` : ""}`;

  return (
    <button type={type} className={classes} disabled={disabled} onClick={onClick}>
      {icon && <i className={`bi bi-${icon} me-1`} />}
      {label}
    </button>
  );
}
