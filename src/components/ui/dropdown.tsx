import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export const DropdownMenu = DropdownPrimitive.Root;
export const DropdownMenuTrigger = DropdownPrimitive.Trigger;

export const DropdownMenuContent = forwardRef<HTMLDivElement, DropdownPrimitive.DropdownMenuContentProps>(function DropdownMenuContent(
  { className, sideOffset = 4, align = 'end', ...props },
  ref,
) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        align={align}
        className={cn('z-50 min-w-48 max-w-[calc(100vw-1rem)] rounded-lg border bg-surface p-1 shadow-lg', className)}
        {...props}
      />
    </DropdownPrimitive.Portal>
  );
});

export const DropdownMenuItem = forwardRef<HTMLDivElement, DropdownPrimitive.DropdownMenuItemProps & { danger?: boolean }>(function DropdownMenuItem(
  { className, danger, ...props },
  ref,
) {
  return (
    <DropdownPrimitive.Item
      ref={ref}
      className={cn(
        'flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-md px-3 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-muted sm:min-h-9',
        danger && 'text-critical',
        className,
      )}
      {...props}
    />
  );
});

export const DropdownMenuCheckboxItem = forwardRef<HTMLDivElement, DropdownPrimitive.DropdownMenuCheckboxItemProps>(function DropdownMenuCheckboxItem(
  { className, children, ...props },
  ref,
) {
  return (
    <DropdownPrimitive.CheckboxItem
      ref={ref}
      className={cn('relative flex min-h-11 cursor-pointer select-none items-center rounded-md py-2 pl-8 pr-3 text-sm outline-none data-[highlighted]:bg-muted sm:min-h-9', className)}
      {...props}
    >
      <span className="absolute left-3 flex size-4 items-center justify-center">
        <DropdownPrimitive.ItemIndicator>✓</DropdownPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownPrimitive.CheckboxItem>
  );
});

export const DropdownMenuLabel = ({ className, ...props }: DropdownPrimitive.DropdownMenuLabelProps) => (
  <DropdownPrimitive.Label className={cn('px-3 py-2 text-xs font-medium text-muted-foreground', className)} {...props} />
);
export const DropdownMenuSeparator = () => <DropdownPrimitive.Separator className="-mx-1 my-1 h-px bg-border" />;
