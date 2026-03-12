import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import "./SearchBar.css";
import { useMap } from "react-leaflet";
/**
 * SearchBar component with:
 *  - Debounced case-insensitive search via /places/search?q=...
 *  - Autocomplete suggestions dropdown
 *  - Business nature filter dropdown (populated from /places/business-natures)
 *  - Callback to parent when a place is selected (for map fly-to)
 */
export default function SearchBar({ onPlaceSelect }) {
  const map = useMap();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showFilter, setShowFilter] = useState(false);
  const [businessNatures, setBusinessNatures] = useState([]);
  const [selectedNature, setSelectedNature] = useState("");
  const debounceRef = useRef(null);
  const containerRef = useRef(null);

  function redirectToUserLocation() {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;

        map.flyTo([latitude, longitude], 16, { duration: 1.0 });
      },
      (err) => console.error("Geolocation error:", err),
    );
  }

  // Fetch distinct business natures for filter dropdown
  useEffect(() => {
    axios
      .get("http://localhost:3000/places/business-natures")
      .then((res) => setBusinessNatures(res.data))
      .catch((err) => console.error("Failed to fetch business natures:", err));
  }, []);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced search
  const searchPlaces = useCallback((searchQuery, natureFilter) => {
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

        const res = await axios.get("http://localhost:3000/places/search", {
          params,
        });
        setSuggestions(res.data);
        setLoading(false);
      } catch (err) {
        console.error("Search failed:", err);
        setSuggestions([]);
        setLoading(false);
      }
    }, 300);
  }, []);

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
    setQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
  };

  // Map business nature to emoji
  const getNatureIcon = (nature) => {
    const icons = {
      Restaurant: "🍽️",
      "Cafe & Bakery": "☕",
      Hospitality: "🏨",
      Healthcare: "🏥",
      Education: "🎓",
      "Finance & Banking": "🏦",
      "Retail & Shopping": "🛍️",
      "Health & Wellness": "💪",
      Automotive: "🚗",
      "Religious Place": "🛕",
      "Recreation & Sports": "🏟️",
      "Office & Workspace": "🏢",
      "Fuel Station": "⛽",
      "Books & Stationery": "📚",
      Entertainment: "🎬",
      "Government & Public Services": "🏛️",
      "General Business": "📍",
    };
    return icons[nature] || "📍";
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
          className={`filter-toggle-btn ${showFilter ? "active" : ""}`}
          onClick={() => setShowFilter(!showFilter)}
          title="Filter by business type"
        >
          🏷️
        </button>
        <button className="filter-nav-btn" onClick={redirectToUserLocation}>
          <svg
            width="25px"
            height="25px"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g id="SVGRepo_bgCarrier" stroke-width="0"></g>
            <g
              id="SVGRepo_tracerCarrier"
              stroke-linecap="round"
              stroke-linejoin="round"
            ></g>
            <g id="SVGRepo_iconCarrier">
              {" "}
              <path
                d="M5.36328 12.0523C4.01081 11.5711 3.33457 11.3304 3.13309 10.9655C2.95849 10.6492 2.95032 10.2673 3.11124 9.94388C3.29694 9.57063 3.96228 9.30132 5.29295 8.76272L17.8356 3.68594C19.1461 3.15547 19.8014 2.89024 20.2154 3.02623C20.5747 3.14427 20.8565 3.42608 20.9746 3.7854C21.1106 4.19937 20.8453 4.85465 20.3149 6.16521L15.2381 18.7078C14.6995 20.0385 14.4302 20.7039 14.0569 20.8896C13.7335 21.0505 13.3516 21.0423 13.0353 20.8677C12.6704 20.6662 12.4297 19.99 11.9485 18.6375L10.4751 14.4967C10.3815 14.2336 10.3347 14.102 10.2582 13.9922C10.1905 13.8948 10.106 13.8103 10.0086 13.7426C9.89876 13.6661 9.76719 13.6193 9.50407 13.5257L5.36328 12.0523Z"
                stroke="#000000"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              ></path>{" "}
            </g>
          </svg>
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
                    {place.address || "No address available"}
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
