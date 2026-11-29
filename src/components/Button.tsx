interface ButtonProps {
  label: string;
  variant?:
    | "primary"
    | "secondary"
    | "success"
    | "danger"
    | "warning"
    | "info"
    | "light"
    | "soft-primary"
    | "soft-danger"
    | "outline-primary"
    | "outline-secondary"
    | "outline-danger";
  type?: "button" | "submit";
  size?: "sm" | "lg";
  icon?: string; // nome do ícone do bootstrap-icons, ex.: "pencil"
  iconOnly?: boolean; // mostra só o ícone; o label vira dica e texto para leitores de tela
  disabled?: boolean;
  onClick?: () => void;
}

export function Button({
  label,
  variant = "primary",
  type = "button",
  size,
  icon,
  iconOnly,
  disabled,
  onClick,
}: ButtonProps) {
  const classes = `btn btn-${variant}${size ? ` btn-${size}` : ""}${iconOnly ? " btn-icone" : ""}`;

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
      title={iconOnly ? label : undefined}
      aria-label={iconOnly ? label : undefined}
    >
      {icon && <i className={`bi bi-${icon}${iconOnly ? "" : " me-1"}`} />}
      {!iconOnly && label}
    </button>
  );
}
