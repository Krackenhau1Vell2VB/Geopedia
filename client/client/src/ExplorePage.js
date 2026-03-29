import { useState, useEffect, useRef } from "react";

const CATEGORIES = [
  { key: "all", label: "All", icon: "🔍" },
  { key: "countries", label: "Countries", icon: "🏳️" },
  { key: "cities", label: "Cities", icon: "🏙️" },
  { key: "water", label: "Water", icon: "🌊" },
  { key: "mountains", label: "Mountains", icon: "🏔️" },
  { key: "islands", label: "Islands", icon: "🏝️" },
  { key: "regions", label: "Regions", icon: "🗺️" },
];

const FEATURED = {
  cities: [
    "Tokyo", "New York City", "London", "Paris", "Dubai",
    "Mumbai", "Sydney", "Rio de Janeiro", "Cairo", "Singapore",
    "Istanbul", "Moscow", "Berlin", "Rome", "Bangkok",
    "São Paulo", "Mexico City", "Shanghai", "Lagos", "Seoul",
  ],
  water: [
    "Pacific Ocean", "Atlantic Ocean", "Indian Ocean", "Arctic Ocean",
    "Amazon River", "Nile", "Mississippi River", "Danube",
    "Lake Baikal", "Mediterranean Sea", "Lake Victoria",
    "Caribbean Sea", "Ganges", "Yangtze", "Congo River",
  ],
  mountains: [
    "Mount Everest", "K2", "Mont Blanc", "Mount Fuji",
    "Kilimanjaro", "Denali", "Matterhorn", "Andes",
    "Himalayas", "Rocky Mountains", "Alps", "Mount Elbrus",
  ],
  islands: [
    "Greenland", "Madagascar", "Borneo", "Java",
    "Great Britain", "Honshu", "Sumatra", "Sicily",
    "Bali", "Iceland", "Crete", "Tasmania", "Cuba", "Sri Lanka",
  ],
  regions: [
    "Sahara", "Amazon rainforest", "Siberia", "Patagonia",
    "Middle East", "Scandinavia", "Balkans", "Central Asia",
    "Southeast Asia", "Polynesia", "Sahel", "Caucasus",
  ],
};

function wikiSearch(query) {
  return fetch(
    `https://en.wikipedia.org/w/api.php?action=query&list=search` +
    `&srsearch=${encodeURIComponent(query)}&format=json&origin=*&srlimit=25`
  )
    .then((r) => r.json())
    .then((d) => d.query?.search || []);
}

function wikiSummaryBatch(titles) {
  if (titles.length === 0) return Promise.resolve([]);
  const joined = titles.map(encodeURIComponent).join("|");
  return fetch(
    `https://en.wikipedia.org/w/api.php?action=query` +
    `&titles=${joined}` +
    `&prop=pageimages|description|extracts` +
    `&pithumbsize=60&exintro=true&exlimit=max&explaintext=true&exchars=120` +
    `&format=json&origin=*`
  )
    .then((r) => r.json())
    .then((d) => {
      const pages = d.query?.pages || {};
      // keep map of normalized titles
      const normalized = {};
      (d.query?.normalized || []).forEach((n) => {
        normalized[n.from] = n.to;
      });

      // preserve sequence
      return titles
        .map((t) => {
          const norm = normalized[t] || t;
          return Object.values(pages).find(
            (p) => p.title === norm && p.pageid
          );
        })
        .filter(Boolean);
    });
}

export default function ExplorePage({
  onSelectPlace,
  favorites,
  setFavorites,
  openWindows = [],
  activeWindow,
  onFocusWindow,
  onCloseWindow,
  history = [],
  clearHistory,
  searchRef,
}) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [results, setResults] = useState([]);
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  // grab all countries at startup
  useEffect(() => {
    fetch("https://restcountries.com/v3.1/all?fields=name,region,flags,cca3")
      .then((r) => r.json())
      .then((data) => {
        data.sort((a, b) => a.name.common.localeCompare(b.name.common));
        setCountries(data);
      });
  }, []);

  // populate default places if user hasn't searched
  useEffect(() => {
    if (search.trim()) return;
    if (category === "countries") {
      setResults([]);
      return;
    }

    const places =
      category === "all"
        ? [
          ...FEATURED.cities.slice(0, 5),
          ...FEATURED.water.slice(0, 4),
          ...FEATURED.mountains.slice(0, 4),
          ...FEATURED.islands.slice(0, 4),
          ...FEATURED.regions.slice(0, 3),
        ]
        : FEATURED[category] || [];

    if (places.length === 0) {
      setResults([]);
      return;
    }

    setLoading(true);
    wikiSummaryBatch(places.slice(0, 20)).then((pages) => {
      setResults(pages);
      setLoading(false);
    });
  }, [category, search]);

  // delay search to avoid spamming wiki
  useEffect(() => {
    if (!search.trim()) return;

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setLoading(true);

      const hint =
        category !== "all" && category !== "countries"
          ? ` ${CATEGORIES.find((c) => c.key === category)?.label || ""}`
          : "";

      wikiSearch(search + hint).then((hits) => {
        const titles = hits.map((h) => h.title);
        if (titles.length === 0) {
          setResults([]);
          setLoading(false);
          return;
        }
        wikiSummaryBatch(titles).then((pages) => {
          setResults(pages);
          setLoading(false);
        });
      });
    }, 400);

    return () => clearTimeout(timerRef.current);
  }, [search, category]);

  function toggleFavorite(name) {
    setFavorites((prev) =>
      prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name]
    );
  }

  const showCountries = category === "countries";

  // pool for random surprise button
  const allPlaces = [
    ...countries.map((c) => c.name.common),
    ...Object.values(FEATURED).flat(),
  ];

  function randomPlace() {
    if (allPlaces.length === 0) return;
    const pick = allPlaces[Math.floor(Math.random() * allPlaces.length)];
    onSelectPlace(pick);
  }

  const filteredCountries = showCountries
    ? countries.filter((c) =>
      c.name.common.toLowerCase().includes(search.toLowerCase())
    )
    : [];

  return (
    <div className="explore-container">
      <div className="explore-header">
        <h2>
          <span>🌍</span> Geopedia
        </h2>
        <input
          ref={searchRef}
          className="explore-search"
          placeholder="Search any place… (press / to focus)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="category-tabs">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.key}
            className={`category-tab ${category === cat.key ? "active" : ""}`}
            onClick={() => {
              setCategory(cat.key);
              setSearch("");
            }}
          >
            <span className="cat-icon">{cat.icon}</span>
            <span className="cat-label">{cat.label}</span>
          </button>
        ))}
      </div>

      <div className="surprise-section">
        <button className="surprise-btn" onClick={randomPlace}>
          🎲 Surprise me
        </button>
      </div>
      {openWindows.length > 0 && (
        <div className="open-windows-section">
          <h4>
            Open Windows
            <span className="window-count">{openWindows.length}</span>
          </h4>
          {openWindows.map((w) => (
            <div
              key={w}
              className={`open-window-item ${w === activeWindow ? "active" : ""
                }`}
              onClick={() => onFocusWindow(w)}
            >
              <span>{w}</span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseWindow(w);
                }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="favorites-section">
        <h4>⭐ Favorites</h4>
        {favorites.length === 0 ? (
          <p className="fav-empty">None yet</p>
        ) : (
          <div className="favorites-list">
            {favorites.map((f) => (
              <div key={f} className="fav-item">
                <span onClick={() => onSelectPlace(f)}>{f}</span>
                <button onClick={() => toggleFavorite(f)}>✕</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="history-section">
          <h4>
            🕐 Recent
            <button className="history-clear" onClick={clearHistory}>
              Clear
            </button>
          </h4>
          <div className="history-list">
            {history.map((h) => (
              <div
                key={h}
                className="history-item"
                onClick={() => onSelectPlace(h)}
              >
                {h}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="country-list">
        {loading && (
          <div className="explore-loading">
            <div className="explore-spinner" />
            <span>Searching…</span>
          </div>
        )}

        {showCountries
          ? filteredCountries.map((c) => (
            <div
              key={c.cca3}
              className="country-item"
              onClick={() => onSelectPlace(c.name.common)}
            >
              <img
                src={c.flags?.svg || c.flags?.png}
                alt={c.name.common}
                onError={(e) => {
                  e.currentTarget.src =
                    "https://via.placeholder.com/28x19?text=🏳️";
                }}
              />
              <div className="country-item-info">
                <div className="country-item-name">{c.name.common}</div>
                <div className="country-item-region">{c.region}</div>
              </div>
              <div className="country-item-actions">
                <button
                  className={`fav-btn ${favorites.includes(c.name.common) ? "active" : ""
                    }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(c.name.common);
                  }}
                >
                  {favorites.includes(c.name.common) ? "★" : "☆"}
                </button>
              </div>
            </div>
          ))
          : !loading &&
          results.map((r) => (
            <div
              key={r.pageid}
              className="country-item"
              onClick={() => onSelectPlace(r.title)}
            >
              {r.thumbnail ? (
                <img
                  src={r.thumbnail.source}
                  alt={r.title}
                  className="wiki-thumb"
                />
              ) : (
                <div className="wiki-thumb-placeholder">🌐</div>
              )}
              <div className="country-item-info">
                <div className="country-item-name">{r.title}</div>
                <div className="country-item-region">
                  {r.description ||
                    (r.extract
                      ? r.extract.substring(0, 80) + "…"
                      : "")}
                </div>
              </div>
              <div className="country-item-actions">
                <button
                  className={`fav-btn ${favorites.includes(r.title) ? "active" : ""
                    }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFavorite(r.title);
                  }}
                >
                  {favorites.includes(r.title) ? "★" : "☆"}
                </button>
              </div>
            </div>
          ))}

        {!loading && !showCountries && results.length === 0 && search && (
          <div className="no-results">No results for "{search}"</div>
        )}
      </div>
    </div>
  );
}