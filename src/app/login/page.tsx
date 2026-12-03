import { GoogleButton } from "./google-button";

export const metadata = { title: "Вход · Life Planner" };

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-6">
      <div className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-xl shadow-slate-200/60">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white">
            L
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Life Planner</h1>
            <p className="text-sm text-slate-500">Деньги, задачи и планы</p>
          </div>
        </div>
        <p className="mb-6 text-sm text-slate-600">
          Войдите, чтобы ваши данные были доступны на всех устройствах.
        </p>
        {error && (
          <p className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-600">
            Не удалось войти. Попробуйте ещё раз.
          </p>
        )}
        <GoogleButton />
      </div>
    </main>
  );
}
