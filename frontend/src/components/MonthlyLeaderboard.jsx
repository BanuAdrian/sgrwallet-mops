import PropTypes from 'prop-types';

function MonthlyLeaderboard({ entries }) {
  return (
    <section className="form-card monthly-leaderboard">
      <h2>Clasament lunar</h2>
      {entries.length === 0
        ? <p>Nu există activitate în clasamentul lunii curente.</p>
        : (
          <ol aria-label="Clasament utilizatori">
            {entries.map(({ rank, displayName, totalAmount }) => (
              <li key={rank}>
                <span>{rank}. {displayName}</span>
                <strong>{Number(totalAmount).toFixed(2)} RON</strong>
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
