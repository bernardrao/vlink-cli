import { memo, useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { EraserIcon, MessageSquareIcon, PaperclipIcon, PlusIcon, XIcon } from 'lucide-react';

import { cn } from '@/shared/utils';
import { useComposerMenuAnchor } from '@/modules/chat/hooks/useComposerMenuAnchor';
import { ComposerMenuItem, ComposerMenuSeparator, ComposerMenuSurface } from '@/modules/chat/composer/ComposerMenuPrimitives';

type ComposerToolsMenuProps = {
  onAttachFiles: () => void;
  /** Clears the session's context; absent when the session cannot be cleared. */
  onClearContext?: () => void;
  /** A running turn is still writing to the context, so clearing waits for it. */
  isClearContextDisabled: boolean;
  onToggleCommandMenu: () => void;
  slashCommandsCount: number;
  /** Shown only while the composer holds text, as the desktop clear button is. */
  onClearInput?: () => void;
  className?: string;
};

/**
 * Rendered by chat's ChatComposer on phones, where the footer's left-hand tool
 * buttons (attach, clear context, commands, clear input) collapse into this one
 * popover so the footer fits on a single row.
 */
function ComposerToolsMenu({
  onAttachFiles,
  onClearContext,
  isClearContextDisabled,
  onToggleCommandMenu,
  slashCommandsCount,
  onClearInput,
  className,
}: ComposerToolsMenuProps) {
  const { t } = useTranslation('chat');
  // Whether the popover is showing; the trigger toggles it and every row closes it.
  const [isOpen, setIsOpen] = useState(false);
  const close = useCallback(() => setIsOpen(false), []);
  const { triggerRef, menuRef, anchor, updateAnchor } = useComposerMenuAnchor(isOpen, close, 16 * 16, 'left');
  const ariaLabel = t('composer.toolsMenu', { defaultValue: 'More tools' });

  // Each row closes first, then acts: the attach row must open the file picker
  // inside the same tap so mobile browsers still count it as a user gesture.
  const runAndClose = (action: () => void) => () => {
    setIsOpen(false);
    action();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          updateAnchor();
          setIsOpen((current) => !current);
        }}
        className={cn(
          'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
          isOpen && 'bg-accent text-foreground',
          className,
        )}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        title={ariaLabel}
      >
        <PlusIcon className={cn('h-4 w-4 transition-transform', isOpen && 'rotate-45')} />
      </button>

      {isOpen && anchor && createPortal(
        <ComposerMenuSurface anchor={anchor} menuRef={menuRef} ariaLabel={ariaLabel}>
          <ComposerMenuItem
            role="menuitem"
            icon={<PaperclipIcon className="h-4 w-4" />}
            label={t('input.attachFiles')}
            isSelected={false}
            onSelect={runAndClose(onAttachFiles)}
          />
          <ComposerMenuItem
            role="menuitem"
            icon={<MessageSquareIcon className="h-4 w-4" />}
            label={t('input.showAllCommands')}
            isSelected={false}
            onSelect={runAndClose(onToggleCommandMenu)}
            trailing={slashCommandsCount > 0 ? (
              <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold leading-4 text-primary-foreground">
                {slashCommandsCount}
              </span>
            ) : undefined}
          />
          {(onClearContext || onClearInput) && <ComposerMenuSeparator />}
          {onClearContext && (
            <ComposerMenuItem
              role="menuitem"
              icon={<EraserIcon className="h-4 w-4" />}
              label={t('misc.clearContext')}
              isSelected={false}
              disabled={isClearContextDisabled}
              onSelect={runAndClose(onClearContext)}
            />
          )}
          {onClearInput && (
            <ComposerMenuItem
              role="menuitem"
              icon={<XIcon className="h-4 w-4" />}
              label={t('input.clearInput', { defaultValue: 'Clear input' })}
              isSelected={false}
              onSelect={runAndClose(onClearInput)}
            />
          )}
        </ComposerMenuSurface>,
        document.body,
      )}
    </>
  );
}

/** Memoized: the composer re-renders on every keystroke and these props only change when input empties or fills. */
export default memo(ComposerToolsMenu);
