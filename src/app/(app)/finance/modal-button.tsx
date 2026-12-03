"use client";

import { Modal } from "@/components/modal";

/** Кнопка, открывающая окно. Нужна, чтобы серверная страница передала содержимое окна. */
export function ModalButton({
  title,
  label,
  className,
  wide,
  children,
}: {
  title: string;
  label: React.ReactNode;
  className?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Modal
      title={title}
      wide={wide}
      trigger={(open) => (
        <button onClick={open} className={className}>
          {label}
        </button>
      )}
    >
      {children}
    </Modal>
  );
}
