/*
 * Четыре лоадера страницы (идеи с Uiverse.io: ZacharyCrespin, satyamchaudharydev,
 * andrew-manzyk, PriyanshuGupta28), перекрашены под стиль сайта.
 * При каждом переходе показывается следующий по очереди.
 */

const LOADERS = [
  () => (
    <div className="ld-squares">
      {Array.from({ length: 7 }, (_, i) => <span key={i} />)}
    </div>
  ),
  () => (
    <div className="ld-domino">
      {Array.from({ length: 8 }, (_, i) => <span key={i} />)}
    </div>
  ),
  () => (
    <div className="ld-text">
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="t">
          <span>Загрузка</span>
        </div>
      ))}
      <div className="line" />
    </div>
  ),
  () => (
    <div className="ld-matrix">
      {"010110011".split("").map((d, i) => <span key={i}>{d}</span>)}
    </div>
  ),
];

let turn = -1;

/** Переход по меню: следующий лоадер по кругу. */
export function nextLoader() {
  turn = (turn + 1) % LOADERS.length;
  return turn;
}

/** loading.tsx: тот же лоадер, что у последнего перехода по меню (без сдвига очереди). */
export function currentLoader() {
  return Math.max(turn, 0);
}

export function Loader({ variant }: { variant: number }) {
  const L = LOADERS[variant % LOADERS.length];
  return (
    <div aria-hidden="true">
      <L />
    </div>
  );
}
