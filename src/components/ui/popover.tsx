"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

type PopoverContextType = {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
  triggerRef: React.RefObject<HTMLElement | null>;
};

const PopoverContext = React.createContext<PopoverContextType | null>(null);

export function Popover({
  open: controlledOpen,
  onOpenChange,
  className,
  children,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const triggerRef = React.useRef<HTMLElement | null>(null);

  const setOpen = React.useCallback(
    (value: React.SetStateAction<boolean>) => {
      const nextOpen = typeof value === "function" ? value(open) : value;
      setUncontrolledOpen(nextOpen);
      onOpenChange?.(nextOpen);
    },
    [open, onOpenChange]
  );

  return (
    <PopoverContext.Provider value={{ open, setOpen, triggerRef }}>
      <div className={cn("relative text-left w-full", className)}>{children}</div>
    </PopoverContext.Provider>
  );
}

export function PopoverTrigger({
  asChild,
  children,
  ...props
}: {
  asChild?: boolean;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const context = React.useContext(PopoverContext);
  if (!context) return null;

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    children.props.onClick?.(e);
    context.setOpen((prev) => !prev);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ref: (node: HTMLElement | null) => {
        context.triggerRef.current = node;
        const childRef = (children as any).ref;
        if (typeof childRef === "function") childRef(node);
        else if (childRef) childRef.current = node;
      },
      onClick: handleClick,
      "aria-expanded": context.open,
    } as React.HTMLAttributes<HTMLElement>);
  }

  return (
    <button
      ref={(node) => {
        context.triggerRef.current = node;
      }}
      type="button"
      onClick={handleClick}
      aria-expanded={context.open}
      {...props}
    >
      {children}
    </button>
  );
}

export function PopoverContent({
  className,
  align = "start",
  sideOffset = 6,
  children,
  style,
  ...props
}: {
  className?: string;
  align?: "start" | "end" | "center";
  sideOffset?: number;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) {
  const context = React.useContext(PopoverContext);
  const ref = React.useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = React.useState(false);
  const [coords, setCoords] = React.useState<{ top: number; left: number; triggerWidth: number }>({
    top: 0,
    left: 0,
    triggerWidth: 0,
  });

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = React.useCallback(() => {
    if (!context?.triggerRef.current) return;
    const triggerRect = context.triggerRef.current.getBoundingClientRect();
    const popoverEl = ref.current;
    const popoverWidth = popoverEl?.offsetWidth || triggerRect.width || 320;
    const popoverHeight = popoverEl?.offsetHeight || 300;

    let top = triggerRect.bottom + window.scrollY + sideOffset;
    if (
      triggerRect.bottom + popoverHeight + sideOffset > window.innerHeight &&
      triggerRect.top > popoverHeight
    ) {
      top = triggerRect.top + window.scrollY - popoverHeight - sideOffset;
    }

    let left = triggerRect.left + window.scrollX;
    if (align === "end") {
      left = triggerRect.right + window.scrollX - popoverWidth;
    } else if (align === "center") {
      left = triggerRect.left + window.scrollX + triggerRect.width / 2 - popoverWidth / 2;
    }

    // Viewport boundaries clamp
    const maxLeft = Math.max(12 + window.scrollX, window.innerWidth + window.scrollX - popoverWidth - 12);
    const minLeft = window.scrollX + 12;
    if (left + popoverWidth > window.innerWidth + window.scrollX - 12) {
      left = maxLeft;
    }
    if (left < minLeft) {
      left = minLeft;
    }

    setCoords({ top, left, triggerWidth: triggerRect.width });
  }, [context?.triggerRef, align, sideOffset]);

  React.useLayoutEffect(() => {
    if (!context?.open) return;
    updatePosition();
    const raf = requestAnimationFrame(updatePosition);
    return () => cancelAnimationFrame(raf);
  }, [context?.open, updatePosition]);

  React.useEffect(() => {
    if (!context?.open) return;
    updatePosition();

    const handleOutsideClick = (e: MouseEvent) => {
      if (
        ref.current &&
        !ref.current.contains(e.target as Node) &&
        context.triggerRef.current &&
        !context.triggerRef.current.contains(e.target as Node)
      ) {
        context.setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        context.setOpen(false);
      }
    };

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [context?.open, updatePosition]);

  if (!context?.open || !mounted) return null;

  return createPortal(
    <div
      ref={ref}
      style={{
        position: "absolute",
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        "--trigger-width": coords.triggerWidth > 0 ? `${coords.triggerWidth}px` : "auto",
        ...style,
      } as React.CSSProperties}
      className={cn(
        "z-[9999] rounded-xl bg-popover text-popover-foreground shadow-2xl ring-1 ring-zinc-200 dark:ring-zinc-800 outline-none animate-in fade-in-0 zoom-in-95 duration-150",
        className
      )}
      {...props}
    >
      {children}
    </div>,
    document.body
  );
}

