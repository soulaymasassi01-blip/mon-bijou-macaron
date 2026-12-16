import { startTransition, type FormEvent } from "react";

/**
 * React 19 réinitialise un <form action={…}> après chaque envoi : en cas d'erreur
 * de validation, la saisie serait perdue. On soumet donc manuellement l'action
 * retournée par useActionState (l'état « pending » vient alors de useActionState).
 */
export function keepFormSubmit(dispatch: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
}
