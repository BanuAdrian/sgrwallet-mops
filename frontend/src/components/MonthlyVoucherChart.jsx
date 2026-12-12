import PropTypes from 'prop-types';
import { Bar } from 'react-chartjs-2';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

function formatMonth(month) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Intl.DateTimeFormat('ro-RO', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC'
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));
}

function MonthlyVoucherChart({ totals }) {
  const chartData = {
    labels: totals.map(({ month }) => formatMonth(month)),
    datasets: [{
      label: 'Total bonuri (RON)',
      data: totals.map(({ totalAmount }) => Number(totalAmount)),
      backgroundColor: '#168a70'
    }]
  };
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        ticks: { callback: (value) => `${Number(value).toFixed(2)} RON` }
      }
    }
  };
  const chartDescription = totals
    .map(({ month, totalAmount }) => `${month}: ${Number(totalAmount).toFixed(2)} RON`)
    .join(', ');

  return (
    <section className="form-card monthly-voucher-chart">
      <div>
        <p className="wallet-eyebrow">Activitate</p>
        <h2>Bonuri adăugate pe luni</h2>
      </div>
      {totals.length === 0
        ? <p>Nu există date lunare pentru grafic.</p>
        : (
          <div
            className="monthly-voucher-chart-canvas"
            role="img"
            aria-label={`Valoarea bonurilor adăugate pe luni: ${chartDescription}`}
          >
            <Bar data={chartData} options={chartOptions} />
          </div>
        )}
    </section>
  );
}

MonthlyVoucherChart.propTypes = {
  totals: PropTypes.arrayOf(PropTypes.shape({
    month: PropTypes.string.isRequired,
    totalAmount: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired
  })).isRequired
};

export default MonthlyVoucherChart;
