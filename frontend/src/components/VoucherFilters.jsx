import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  SORT_OPTIONS,
  STATUS_FILTER_OPTIONS,
  hasActiveFilters
} from '../utils/voucherFilters';

function VoucherFilters({
  filters,
  stores,
  onChange,
  onReset
}) {
  const active = hasActiveFilters(filters);
  const [expanded, setExpanded] = useState(false);

  const updateFilter = (field, value) => {
    onChange({ ...filters, [field]: value });
  };

  return (
    <section className="wallet-filters" aria-label="Filtrare și sortare bonuri">
      <div className="wallet-filter-toolbar">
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
        <button
          type="button"
          className="wallet-filter-toggle"
          aria-expanded={expanded}
          aria-controls="wallet-filter-panel"
          onClick={() => setExpanded((previous) => !previous)}
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M4 5h16l-6.5 7.5v5L10.5 20v-7.5L4 5Z" />
          </svg>
          Filtre / Sortare
          {active && <span className="wallet-filter-active-dot" aria-hidden="true" />}
        </button>
      </div>

      <div className="wallet-filter-panel" id="wallet-filter-panel" hidden={!expanded}>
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
  onChange: PropTypes.func.isRequired,
  onReset: PropTypes.func.isRequired
};

export default VoucherFilters;
