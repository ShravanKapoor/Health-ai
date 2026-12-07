export function SetupNotice() {
  return (
    <p className="notice error" role="alert">
      Your food, water and weight tables aren&apos;t set up yet. Run <code>supabase/migrations/0002_logs.sql</code> in the Supabase SQL Editor, then reload this page.
    </p>
  );
}
