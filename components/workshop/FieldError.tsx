type FieldErrorProps = {
  id: string;
  message?: string;
};

/**
 * The line an error is written on. It keeps its height when empty, so an
 * error appearing never moves the rest of the petition.
 */
export function FieldError({ id, message }: FieldErrorProps) {
  return (
    <p
      id={id}
      className="min-h-16 text-body font-semibold text-margin md:min-h-8"
      data-error={message ? "" : undefined}
    >
      {message}
    </p>
  );
}
