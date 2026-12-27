/**
 * The loading state (brief §11, M9).
 *
 * Bars rather than a spinner, in the shape of the page that is coming, so the layout
 * does not jump when the numbers arrive — the band of figures first, then the top
 * three modules.
 */
export default function Loading() {
  return (
    <>
      <div className="page-head">
        <h1>Loading your numbers</h1>
        <p className="lede">This takes a moment the first time each minute.</p>
      </div>
      <div className="stats">
        {['At stake now', 'Open leaks', "Looked ready, didn't pay", 'Events we can use'].map(
          (label) => (
            <div className="stat" key={label}>
              <span className="stat__label">{label}</span>
              <span className="skeleton short" />
            </div>
          ),
        )}
      </div>
      {['Where you are losing people', 'Your funnel', 'Who looks ready to buy'].map((title) => (
        <section key={title}>
          <h2>{title}</h2>
          <div className="card">
            <p className="skeleton" />
            <p className="skeleton" />
            <p className="skeleton short" />
          </div>
        </section>
      ))}
    </>
  );
}
