"use client";

import {
  forwardRef,
  useEffect,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { X } from "lucide-react";

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "stroke" | "link";
type ButtonSize = "sm" | "md" | "lg";

export const FbButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: ButtonVariant;
    size?: ButtonSize;
    loading?: boolean;
  }
>(function FbButton(
  { className, variant = "primary", size = "md", loading, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={cx("fb-button", `fb-button--${variant}`, `fb-button--${size}`, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className="fb-spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});

export function FbCard({
  className,
  variant = "default",
  children,
  ...props
}: HTMLAttributes<HTMLElement> & { variant?: "default" | "raised" | "interactive" }) {
  return (
    <article className={cx("fb-card", `fb-card--${variant}`, className)} {...props}>
      {children}
    </article>
  );
}

export function FbBadge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "solid" | "positive" | "warning" | "critical";
  className?: string;
}) {
  return <span className={cx("fb-badge", `fb-badge--${tone}`, className)}>{children}</span>;
}

type FieldProps = {
  label: string;
  helper?: string;
  error?: string;
  required?: boolean;
};

export const FbInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & FieldProps
>(function FbInput({ label, helper, error, required, id, className, ...props }, ref) {
  const inputId = id ?? props.name;
  const descriptionId = `${inputId}-description`;
  return (
    <label className={cx("fb-field", error && "fb-field--invalid", className)} htmlFor={inputId}>
      <span className="fb-field__label">
        {label}{required ? <span aria-hidden="true"> *</span> : null}
      </span>
      <span className="fb-field__control">
        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={helper || error ? descriptionId : undefined}
          {...props}
        />
      </span>
      {helper || error ? (
        <span className="fb-field__message" id={descriptionId}>{error ?? helper}</span>
      ) : null}
    </label>
  );
});

export const FbSelect = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & FieldProps
>(function FbSelect({ label, helper, error, required, id, className, children, ...props }, ref) {
  const selectId = id ?? props.name;
  const descriptionId = `${selectId}-description`;
  return (
    <label className={cx("fb-field", error && "fb-field--invalid", className)} htmlFor={selectId}>
      <span className="fb-field__label">
        {label}{required ? <span aria-hidden="true"> *</span> : null}
      </span>
      <span className="fb-field__control fb-field__control--select">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={helper || error ? descriptionId : undefined}
          {...props}
        >
          {children}
        </select>
        <span className="fb-select-chevron" aria-hidden="true" />
      </span>
      {helper || error ? (
        <span className="fb-field__message" id={descriptionId}>{error ?? helper}</span>
      ) : null}
    </label>
  );
});

export const FbTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps
>(function FbTextarea({ label, helper, error, required, id, className, ...props }, ref) {
  const textareaId = id ?? props.name;
  const descriptionId = `${textareaId}-description`;
  return (
    <label className={cx("fb-field", error && "fb-field--invalid", className)} htmlFor={textareaId}>
      <span className="fb-field__label">
        {label}{required ? <span aria-hidden="true"> *</span> : null}
      </span>
      <span className="fb-field__control fb-field__control--textarea">
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={helper || error ? descriptionId : undefined}
          {...props}
        />
      </span>
      {helper || error ? (
        <span className="fb-field__message" id={descriptionId}>{error ?? helper}</span>
      ) : null}
    </label>
  );
});

export function FbSwitch({
  checked,
  onChange,
  label,
  description,
  name,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  name: string;
}) {
  return (
    <label className="fb-switch">
      <input
        name={name}
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="fb-switch__track" aria-hidden="true"><span className="fb-switch__thumb" /></span>
      <span className="fb-switch__content">
        <span className="fb-switch__label">{label}</span>
        {description ? <span className="fb-switch__description">{description}</span> : null}
      </span>
    </label>
  );
}

export function FbDialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fb-dialog-layer" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="fb-dialog" role="dialog" aria-modal="true" aria-labelledby="fb-dialog-title">
        <div className="fb-dialog__header">
          <div>
            <h2 id="fb-dialog-title">{title}</h2>
            {description ? <p>{description}</p> : null}
          </div>
          <FbButton variant="ghost" size="sm" onClick={onClose} aria-label="Close dialog">
            <X size={16} />
          </FbButton>
        </div>
        <div className="fb-dialog__content">{children}</div>
        {footer ? <div className="fb-dialog__footer">{footer}</div> : null}
      </section>
    </div>
  );
}

export function FbProgress({ value, max = 100 }: { value: number; max?: number }) {
  const percentage = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="fb-progress" role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span style={{ width: `${percentage}%` }} />
    </div>
  );
}
