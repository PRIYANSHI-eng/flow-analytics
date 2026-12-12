import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// One button system (design-taste-frontend system.md): 44px controls, 16px labels, the "tonal" look
// that was dealt, the shared step-and-press motion (.press in globals.css) and the global focus ring.
const buttonVariants = cva(
  "press inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md text-base font-medium disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary)_86%,black)]",
        destructive: "bg-primary text-primary-foreground hover:bg-[color-mix(in_srgb,var(--primary)_86%,black)]",
        outline: "border border-input bg-transparent hover:border-foreground hover:bg-secondary",
        secondary: "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_srgb,var(--secondary)_86%,var(--foreground))]",
        ghost: "text-foreground hover:bg-secondary",
        link: "text-foreground underline underline-offset-4",
      },
      size: {
        default: "h-11 px-5 has-[>svg]:px-4",
        sm: "h-11 px-4 text-[15px]",
        lg: "h-12 px-6",
        icon: "size-11",
        "icon-sm": "size-11",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
