import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "./cn";

export type ButtonVariant = "primary" | "secondary" | "ghost";

const base =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md px-5 py-2.5 text-base font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-zs-green-dark text-white hover:bg-zs-text",
  secondary:
    "border-2 border-zs-green bg-white text-zs-green-dark hover:bg-zs-gray-soft",
  ghost:
    "text-zs-green-dark underline-offset-4 hover:bg-zs-gray-soft hover:underline",
};

export function buttonClasses(
  variant: ButtonVariant = "primary",
  className?: string,
) {
  return cn(base, variants[variant], className);
}

type ButtonAsButton = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  href?: undefined;
};
type ButtonAsLink = ComponentProps<typeof Link> & { variant?: ButtonVariant };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

/** Tombol. Beri `href` untuk merender sebagai `<Link>`. */
export function Button(props: ButtonProps) {
  if (props.href !== undefined) {
    const { variant, className, ...rest } = props;
    return <Link className={buttonClasses(variant, className)} {...rest} />;
  }
  const { variant, className, type = "button", ...rest } = props;
  return (
    <button
      type={type}
      className={buttonClasses(variant, className)}
      {...rest}
    />
  );
}
