import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import './SearchBar.css';

/**
 * SearchBar component with:
 *  - Debounced case-insensitive search via /places/search?q=...
 *  - Autocomplete suggestions dropdown
 *  - Business nature filter dropdown (populated from /places/business-natures)
 *  - Callback to parent when a place is selected (for map fly-to)
 */
export default function SearchBar({ onPlaceSelect }) {
    const [query, setQuery] = useState('');
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [showFilter, setShowFilter] = useState(false);
    const [businessNatures, setBusinessNatures] = useState([]);
    const [selectedNature, setSelectedNature] = useState('');
    const debounceRef = useRef(null);
    const containerRef = useRef(null);

    // Fetch distinct business natures for filter dropdown
    useEffect(() => {
        axios
            .get('http://localhost:3000/places/business-natures')
            .then((res) => setBusinessNatures(res.data))
            .catch((err) => console.error('Failed to fetch business natures:', err));
    }, []);

    // Close suggestions when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setShowSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Debounced search
    const searchPlaces = useCallback(
        (searchQuery, natureFilter) => {
            if (debounceRef.current) clearTimeout(debounceRef.current);

            if (!searchQuery || searchQuery.trim().length === 0) {
                setSuggestions([]);
                setShowSuggestions(false);
                return;
            }

            setLoading(true);
            setShowSuggestions(true);

            debounceRef.current = setTimeout(async () => {
                try {
                    const params = { q: searchQuery };
                    if (natureFilter) params.businessNature = natureFilter;

                    const res = await axios.get('http://localhost:3000/places/search', { params });
                    setSuggestions(res.data);
                    setLoading(false);
                } catch (err) {
                    console.error('Search failed:', err);
                    setSuggestions([]);
                    setLoading(false);
                }
            }, 300);
        },
        [],
    );

    const handleInputChange = (e) => {
        const value = e.target.value;
        setQuery(value);
        searchPlaces(value, selectedNature);
    };

    const handleFilterChange = (e) => {
        const value = e.target.value;
        setSelectedNature(value);
        // Re-search with the new filter
        if (query.trim().length > 0) {
            searchPlaces(query, value);
        }
    };

    const handleSelectPlace = (place) => {
        setQuery(place.name);
        setShowSuggestions(false);
        if (onPlaceSelect) {
            onPlaceSelect(place);
        }
    };

    const handleClear = () => {
        setQuery('');
        setSuggestions([]);
        setShowSuggestions(false);
    };

    // Map business nature to emoji
    const getNatureIcon = (nature) => {
        const icons = {
            'Restaurant': '🍽️',
            'Cafe & Bakery': '☕',
            'Hospitality': '🏨',
            'Healthcare': '🏥',
            'Education': '🎓',
            'Finance & Banking': '🏦',
            'Retail & Shopping': '🛍️',
            'Health & Wellness': '💪',
            'Automotive': '🚗',
            'Religious Place': '🛕',
            'Recreation & Sports': '🏟️',
            'Office & Workspace': '🏢',
            'Fuel Station': '⛽',
            'Books & Stationery': '📚',
            'Entertainment': '🎬',
            'Government & Public Services': '🏛️',
            'General Business': '📍',
        };
        return icons[nature] || '📍';
    };

    return (
        <div className="search-container" ref={containerRef}>
            {/* Search input + filter button */}
            <div className="search-input-row">
                <div className="search-input-wrapper">
                    <span className="search-icon">🔍</span>
                    <input
                        className="search-input"
                        type="text"
                        placeholder="Search locations..."
                        value={query}
                        onChange={handleInputChange}
                        onFocus={() => {
                            if (suggestions.length > 0) setShowSuggestions(true);
                        }}
                    />
                    {query && (
                        <button className="search-clear-btn" onClick={handleClear}>
                            ✕
                        </button>
                    )}
                </div>

                <button
                    className={`filter-toggle-btn ${showFilter ? 'active' : ''}`}
                    onClick={() => setShowFilter(!showFilter)}
                    title="Filter by business type"
                >
                    🏷️
                </button>
            </div>

            {/* Filter dropdown */}
            {showFilter && (
                <div className="filter-dropdown">
                    <label>Business Type</label>
                    <select
                        className="filter-select"
                        value={selectedNature}
                        onChange={handleFilterChange}
                    >
                        <option value="">All Categories</option>
                        {businessNatures.map((nature) => (
                            <option key={nature} value={nature}>
                                {getNatureIcon(nature)} {nature}
                            </option>
                        ))}
                    </select>
                </div>
            )}

            {/* Suggestions dropdown */}
            {showSuggestions && (
                <div className="suggestions-dropdown">
                    {loading ? (
                        <div className="search-loading">
                            <div className="spinner" />
                            Searching...
                        </div>
                    ) : suggestions.length > 0 ? (
                        suggestions.map((place) => (
                            <div
                                key={place.id}
                                className="suggestion-item"
                                onClick={() => handleSelectPlace(place)}
                            >
                                <div className="suggestion-icon">
                                    {getNatureIcon(place.businessNature)}
                                </div>
                                <div className="suggestion-content">
                                    <div className="suggestion-name">{place.name}</div>
                                    <div className="suggestion-address">
                                        {place.address || 'No address available'}
                                    </div>
                                    {place.businessNature && (
                                        <span className="suggestion-badge">
                                            {place.businessNature}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))
                    ) : (
                        <div className="no-results">
                            <div className="no-results-icon">🔎</div>
                            No locations found for "{query}"
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
