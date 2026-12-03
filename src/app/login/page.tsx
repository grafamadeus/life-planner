import { GoogleButton } from "./google-button";

export const metadata = { title: "Вход · Life Planner" };

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="rise w-full max-w-sm rounded-[28px] bg-paper p-8">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-ink text-lg font-extrabold text-paper">
            L
          </div>
          <div>
            <h1 className="text-xl font-semibold">Life Planner</h1>
            <p className="text-sm text-muted">Деньги, задачи и планы</p>
          </div>
        </div>
        <p className="mb-6 text-sm text-muted">
          Войдите, чтобы ваши данные были доступны на всех устройствах.
        </p>
        {error && (
          <p className="mb-4 rounded-xl bg-down/10 px-3 py-2 text-sm text-down">
            Не удалось войти. Попробуйте ещё раз.
          </p>
        )}
        <GoogleButton />
      </div>
    </main>
  );
}
