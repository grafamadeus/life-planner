/* Мгновенный каркас страницы, пока сервер готовит данные. */
export default function Loading() {
  const block = "animate-pulse rounded-3xl bg-paper";
  return (
    <div aria-busy="true" aria-label="Загрузка">
      <div className="mb-6">
        <div className="h-11 w-56 animate-pulse rounded-2xl bg-paper sm:h-12" />
        <div className="mt-5 h-9 w-40 animate-pulse rounded-full bg-paper" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className={`${block} h-40`} />
        <div className={`${block} h-40`} />
        <div className={`${block} h-40`} />
        <div className={`${block} h-72 md:col-span-2`} />
        <div className={`${block} h-72`} />
      </div>
    </div>
  );
}
