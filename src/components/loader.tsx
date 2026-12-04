/* Лоадер из квадратиков, бегущих по кругу. Идея: Uiverse.io, ZacharyCrespin. */
export function Loader() {
  return (
    <div className="loader" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <span key={i} className="loader-square" />
      ))}
    </div>
  );
}
