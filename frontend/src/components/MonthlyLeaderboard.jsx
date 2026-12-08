import PropTypes from 'prop-types';

function MonthlyLeaderboard({ entries }) {
  return (
    <section className="form-card monthly-leaderboard">
      <div className="monthly-leaderboard-heading">
        <div>
          <p className="wallet-eyebrow">Comunitate</p>
          <h2>Clasament lunar</h2>
        </div>
        <span className="monthly-leaderboard-period">Luna curentă</span>
      </div>
      {entries.length === 0
        ? <p className="monthly-leaderboard-empty">
          Nu există încă activitate în clasamentul lunii curente.
        </p>
        : (
          <ol className="monthly-leaderboard-list" aria-label="Clasament utilizatori">
            {entries.map(({ rank, displayName, totalAmount }) => (
              <li className="monthly-leaderboard-entry" key={rank}>
                <span className={`monthly-leaderboard-rank rank-${rank}`} aria-label={`Locul ${rank}`}>
                  {rank}
                </span>
                <span className="monthly-leaderboard-name">{displayName}</span>
                <strong className="monthly-leaderboard-total">
                  {Number(totalAmount).toFixed(2)} <small>RON</small>
                </strong>
              </li>
            ))}
          </ol>
        )}
    </section>
  );
}

MonthlyLeaderboard.propTypes = {
  entries: PropTypes.arrayOf(PropTypes.shape({
    rank: PropTypes.number.isRequired,
    displayName: PropTypes.string.isRequired,
    totalAmount: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired
  })).isRequired
};

export default MonthlyLeaderboard;
