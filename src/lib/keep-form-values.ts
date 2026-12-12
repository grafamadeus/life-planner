import { startTransition, type FormEvent } from "react";

/**
 * Отправка формы без автоматической очистки полей.
 *
 * Если передать серверное действие в <form action={...}>, React после каждой
 * отправки сбрасывает поля формы — даже когда сервер вернул ошибку
 * («Выберите подкатегорию»), и введённую сумму приходится набирать заново.
 * Через onSubmit поля остаются как есть; при успехе формы сами закрываются
 * или чистятся (formRef.reset()).
 */
export function keepValues(action: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => action(fd));
  };
}
