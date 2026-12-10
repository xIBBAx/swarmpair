import type { ComponentChildren, JSX } from 'preact';
import { useId, useLayoutEffect, useRef } from 'preact/hooks';
import { X } from 'lucide-preact';
export function Button({ id, name, type = 'button', ...props }: JSX.IntrinsicElements['button']) {
  const generated = useId();
  const controlId = id ?? 'action-' + generated;
  return <button {...props} id={controlId} name={name ?? controlId} type={type} />;
}

export function Modal({
  id,
  title,
  onClose,
  children,
}: {
  id: string;
  title: string;
  onClose: () => void;
  children: ComponentChildren;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!,
      opener = document.activeElement;
    const overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      className={'sheet sheet-' + id}
      ref={ref}
      aria-labelledby={id + '-title'}
      onKeyDownCapture={(event) => {
        if (event.key === 'Escape' && !event.isComposing) {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          onClose();
      }}
    >
      <div className="sheet-header">
        <h2 id={id + '-title'}>{title}</h2>
        <Button
          className="icon-action"
          id={'close-' + id}
          aria-label={'Close ' + title.toLowerCase()}
          onClick={onClose}
        >
          <X size={17} strokeWidth={1.6} />
        </Button>
      </div>
      <div className="sheet-body">{children}</div>
    </dialog>
  );
}
