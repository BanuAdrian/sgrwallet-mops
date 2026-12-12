import PropTypes from 'prop-types';
import {
  SORT_OPTIONS,
  STATUS_FILTER_OPTIONS,
  hasActiveFilters
} from '../utils/voucherFilters';

function VoucherFilters({
  filters,
  stores,
  filteredCount,
  totalCount,
  onChange,
  onReset
}) {
  const active = hasActiveFilters(filters);

  const updateFilter = (field, value) => {
    onChange({ ...filters, [field]: value });
  };

  return (
    <section className="wallet-filters" aria-label="Filtrare și sortare bonuri">
      <div className="wallet-filter-pills" role="group" aria-label="Filtrează după status">
        {STATUS_FILTER_OPTIONS.map((option) => {
          const isSelected = filters.status === option.value;
          return (
            <button
              key={option.value}
              type="button"
              className={`wallet-filter-pill ${isSelected ? 'active' : ''}`}
              aria-pressed={isSelected}
              onClick={() => updateFilter('status', option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="wallet-filter-controls">
        <label className="wallet-filter-field">
          Caută
          <input
            type="search"
            value={filters.search}
            placeholder="Magazin sau cod..."
            onChange={(event) => updateFilter('search', event.target.value)}
            aria-label="Caută bon după magazin sau cod"
          />
        </label>

        <label className="wallet-filter-field">
          Magazin
          <select
            value={filters.store}
            onChange={(event) => updateFilter('store', event.target.value)}
            aria-label="Filtrează după magazin"
          >
            <option value="ALL">Toate magazinele</option>
            {stores.map((storeName) => (
              <option key={storeName} value={storeName}>
                {storeName}
              </option>
            ))}
          </select>
        </label>

        <label className="wallet-filter-field">
          Sortează după
          <select
            value={filters.sortBy}
            onChange={(event) => updateFilter('sortBy', event.target.value)}
            aria-label="Sortează bonurile"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="wallet-filter-meta">
        <span>
          Afișate {filteredCount} din {totalCount} {totalCount === 1 ? 'bon' : 'bonuri'}
        </span>
        {active && (
          <button
            type="button"
            className="wallet-filter-reset"
            onClick={onReset}
          >
            Resetează filtrele
          </button>
        )}
      </div>
    </section>
  );
}

VoucherFilters.propTypes = {
  filters: PropTypes.shape({
    status: PropTypes.string.isRequired,
    store: PropTypes.string.isRequired,
    sortBy: PropTypes.string.isRequired,
    search: PropTypes.string.isRequired
  }).isRequired,
  stores: PropTypes.arrayOf(PropTypes.string).isRequired,
  filteredCount: PropTypes.number.isRequired,
  totalCount: PropTypes.number.isRequired,
  onChange: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired
};

export default VoucherFilters;
