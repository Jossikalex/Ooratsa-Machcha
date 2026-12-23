export function AuthFrame({
  title,
  description,
  staff = false,
  children,
}: {
  title: string;
  description: string;
  staff?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="auth-frame">
      <div className="auth-aside">
        <div className="auth-aside-copy">
          <span className="auth-aside-brand">Ella Kitchen Café</span>
          <p>{title}</p>
          <span className="auth-aside-description">{description}</span>
        </div>
        {!staff && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/images/menu/french-toast.jpg" alt="French toast with berries and coffee" />
        )}
        {staff && <div className="auth-aside-pattern" aria-hidden="true" />}
      </div>
      <div className="auth-content">{children}</div>
    </div>
  );
}
