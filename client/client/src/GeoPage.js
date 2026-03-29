import { useState, useEffect } from "react";

// skip these useless sections from wiki
const SKIP_SECTIONS = new Set([
  "References",
  "See also",
  "External links",
  "Notes",
  "Bibliography",
  "Further reading",
  "Footnotes",
  "Sources",
  "Citations",
]);

function parseWikiSections(text) {
  if (!text) return [];
  const lines = text.split("\n");
  const sections = [];
  let cur = { title: "Overview", level: 2, content: "" };

  for (const line of lines) {
    const m = line.match(/^(={2,})\s*(.+?)\s*\1$/);
    if (m) {
      if (cur.content.trim()) sections.push(cur);
      cur = { title: m[2], level: m[1].length, content: "" };
    } else {
      cur.content += line + "\n";
    }
  }
  if (cur.content.trim()) sections.push(cur);

  return sections.filter(
    (s) => !SKIP_SECTIONS.has(s.title) && s.content.trim().length > 30
  );
}

export default function GeoPage({ name, favorites, setFavorites }) {
  const [country, setCountry] = useState(null);
  const [wiki, setWiki] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedSections, setExpandedSections] = useState({});

  useEffect(() => {
    setLoading(true);
    setCountry(null);
    setWiki(null);
    setSections([]);
    setExpandedSections({});

    Promise.all([
      // get country block
      fetch(`https://restcountries.com/v3.1/name/${name}?fullText=true`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => d?.[0] || null)
        .catch(() => null),

      // get wiki summary
      fetch(
        `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
          name
        )}`
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),

      // get full wiki page text
      fetch(
        `https://en.wikipedia.org/w/api.php?action=query` +
          `&titles=${encodeURIComponent(name)}` +
          `&prop=extracts&explaintext=true&format=json&origin=*`
      )
        .then((r) => r.json())
        .then((d) => {
          const pages = d.query?.pages || {};
          const page = Object.values(pages)[0];
          return page?.extract || null;
        })
        .catch(() => null),
    ]).then(([c, w, ext]) => {
      setCountry(c);
      setWiki(w);
      setSections(parseWikiSections(ext));
      // open overview by default
      setExpandedSections({ 0: true });
      setLoading(false);
    });
  }, [name]);

  function toggleFavorite() {
    setFavorites((prev) =>
      prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name]
    );
  }

  function toggleSection(idx) {
    setExpandedSections((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  if (loading) {
    return (
      <div className="geo-loading">
        <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
          <div className="skeleton skeleton-flag" />
          <div style={{ flex: 1 }}>
            <div
              className="skeleton skeleton-title"
              style={{ marginBottom: 8 }}
            />
            <div className="skeleton skeleton-line short" />
          </div>
        </div>
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 10,
            marginTop: 12,
          }}
        >
          <div className="skeleton" style={{ height: 60 }} />
          <div className="skeleton" style={{ height: 60 }} />
          <div className="skeleton" style={{ height: 60 }} />
          <div className="skeleton" style={{ height: 60 }} />
        </div>
      </div>
    );
  }

  const isCountry = !!country;

  // country specific helpers
  const languages = country?.languages
    ? Object.values(country.languages)
    : [];
  const currencies = country?.currencies
    ? Object.entries(country.currencies).map(
        ([code, c]) => `${c.name} (${c.symbol || code})`
      )
    : [];
  const timezones = country?.timezones || [];
  const borders = country?.borders || [];
  const tlds = country?.tld || [];
  const callingCode =
    country?.idd?.root && country?.idd?.suffixes
      ? country.idd.suffixes.map((s) => `${country.idd.root}${s}`)
      : [];
  const nativeNames = country?.name?.nativeName
    ? Object.values(country.name.nativeName).map((n) => n.common)
    : [];
  const uniqueNativeNames = [...new Set(nativeNames)].filter(
    (n) => n !== name
  );
  const demonym = country?.demonyms?.eng?.m || null;
  const coatOfArms = country?.coatOfArms?.svg || country?.coatOfArms?.png;
  const gini = country?.gini
    ? Object.entries(country.gini).map(([yr, val]) => `${val}% (${yr})`)
    : [];

  // universal props
  const coords = wiki?.coordinates || null;
  const description = wiki?.description || null;
  const thumbnail =
    wiki?.originalimage?.source || wiki?.thumbnail?.source || null;

  return (
    <div className="geo-page">
      {/* header */}
      <div className="geo-flag-section">
        <img
          src={
            isCountry
              ? country.flags?.svg || country.flags?.png
              : thumbnail || "https://via.placeholder.com/80x54?text=🌐"
          }
          alt={name}
          className={isCountry ? "" : "geo-thumb-img"}
          onError={(e) => {
            e.currentTarget.src =
              "https://via.placeholder.com/80x54?text=🌐";
          }}
        />
        <div>
          <h1>{wiki?.title || name}</h1>
          {isCountry && country.name.official !== name && (
            <div className="geo-official-name">{country.name.official}</div>
          )}
          {isCountry && uniqueNativeNames.length > 0 && (
            <div className="geo-native-name">
              {uniqueNativeNames.join(" · ")}
            </div>
          )}
          {description && (
            <div className="geo-description">{description}</div>
          )}
          <div className="geo-badges">
            {isCountry && country.region && (
              <span className="geo-region-badge">{country.region}</span>
            )}
            {isCountry && country.subregion && (
              <span className="geo-region-badge sub">
                {country.subregion}
              </span>
            )}
            {isCountry &&
              (country.continents || []).map((c) => (
                <span key={c} className="geo-region-badge continent">
                  {c}
                </span>
              ))}
            {!isCountry && coords && (
              <span className="geo-region-badge coords">
                📍 {coords.lat.toFixed(2)}°
                {coords.lat >= 0 ? "N" : "S"},{" "}
                {coords.lon.toFixed(2)}°
                {coords.lon >= 0 ? "E" : "W"}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* fav button */}
      <button
        className={`geo-fav-btn ${
          favorites.includes(name) ? "active" : ""
        }`}
        onClick={toggleFavorite}
      >
        {favorites.includes(name) ? "★ Favorited" : "☆ Add to Favorites"}
      </button>

      {/* stats */}
      {isCountry && (
        <div className="geo-info-grid">
          <div className="geo-info-card">
            <div className="label">Capital</div>
            <div className="value">{country.capital?.[0] || "—"}</div>
          </div>
          <div className="geo-info-card">
            <div className="label">Population</div>
            <div className="value">
              {country.population?.toLocaleString() || "—"}
            </div>
          </div>
          <div className="geo-info-card">
            <div className="label">Area</div>
            <div className="value">
              {country.area
                ? `${country.area.toLocaleString()} km²`
                : "—"}
            </div>
          </div>
          <div className="geo-info-card">
            <div className="label">Density</div>
            <div className="value">
              {country.population && country.area
                ? `${(country.population / country.area).toFixed(1)} /km²`
                : "—"}
            </div>
          </div>
        </div>
      )}

      {/* detailed tags */}
      {isCountry && (
        <div className="geo-details">
          {languages.length > 0 && (
            <div className="geo-detail-section">
              <h3>🗣️ Languages</h3>
              <div className="geo-tag-list">
                {languages.map((l) => (
                  <span key={l} className="geo-tag">
                    {l}
                  </span>
                ))}
              </div>
            </div>
          )}

          {currencies.length > 0 && (
            <div className="geo-detail-section">
              <h3>💰 Currencies</h3>
              <div className="geo-tag-list">
                {currencies.map((c) => (
                  <span key={c} className="geo-tag currency">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          )}

          {timezones.length > 0 && (
            <div className="geo-detail-section">
              <h3>🕐 Timezones</h3>
              <div className="geo-tag-list">
                {timezones.map((t) => (
                  <span key={t} className="geo-tag timezone">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}

          {borders.length > 0 && (
            <div className="geo-detail-section">
              <h3>🗺️ Bordering Countries</h3>
              <div className="geo-tag-list">
                {borders.map((b) => (
                  <span key={b} className="geo-tag border-tag">
                    {b}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(callingCode.length > 0 || tlds.length > 0) && (
            <div className="geo-detail-section">
              <h3>📡 Codes</h3>
              <div className="geo-codes-grid">
                {callingCode.length > 0 && (
                  <div className="geo-code-item">
                    <span className="geo-code-label">Phone</span>
                    <span className="geo-code-value">
                      {callingCode.slice(0, 3).join(", ")}
                      {callingCode.length > 3 &&
                        ` +${callingCode.length - 3} more`}
                    </span>
                  </div>
                )}
                {tlds.length > 0 && (
                  <div className="geo-code-item">
                    <span className="geo-code-label">Domain</span>
                    <span className="geo-code-value">
                      {tlds.join(", ")}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* quick facts grid */}
          <div className="geo-detail-section">
            <h3>📋 Quick Facts</h3>
            <div className="geo-facts-grid">
              {demonym && (
                <div className="geo-fact">
                  <span className="geo-fact-label">Demonym</span>
                  <span className="geo-fact-value">{demonym}</span>
                </div>
              )}
              {country.car?.side && (
                <div className="geo-fact">
                  <span className="geo-fact-label">Drives on</span>
                  <span className="geo-fact-value geo-capitalize">
                    {country.car.side}
                  </span>
                </div>
              )}
              {country.startOfWeek && (
                <div className="geo-fact">
                  <span className="geo-fact-label">Week starts</span>
                  <span className="geo-fact-value geo-capitalize">
                    {country.startOfWeek}
                  </span>
                </div>
              )}
              {country.independent !== undefined && (
                <div className="geo-fact">
                  <span className="geo-fact-label">Independent</span>
                  <span className="geo-fact-value">
                    {country.independent ? "Yes ✓" : "No ✗"}
                  </span>
                </div>
              )}
              {country.unMember !== undefined && (
                <div className="geo-fact">
                  <span className="geo-fact-label">UN Member</span>
                  <span className="geo-fact-value">
                    {country.unMember ? "Yes ✓" : "No ✗"}
                  </span>
                </div>
              )}
              {country.landlocked !== undefined && (
                <div className="geo-fact">
                  <span className="geo-fact-label">Landlocked</span>
                  <span className="geo-fact-value">
                    {country.landlocked ? "Yes" : "No"}
                  </span>
                </div>
              )}
              {gini.length > 0 && (
                <div className="geo-fact">
                  <span className="geo-fact-label">Gini Index</span>
                  <span className="geo-fact-value">{gini.join(", ")}</span>
                </div>
              )}
              {country.latlng && (
                <div className="geo-fact">
                  <span className="geo-fact-label">Coordinates</span>
                  <span className="geo-fact-value">
                    {country.latlng[0].toFixed(2)}°,{" "}
                    {country.latlng[1].toFixed(2)}°
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* coat of arms */}
          {coatOfArms && (
            <div className="geo-detail-section">
              <h3>🛡️ Coat of Arms</h3>
              <div className="geo-coat-of-arms">
                <img
                  src={coatOfArms}
                  alt={`Coat of arms of ${name}`}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* coordinate block */}
      {!isCountry && coords && (
        <div className="geo-info-grid" style={{ marginBottom: 20 }}>
          <div className="geo-info-card">
            <div className="label">Latitude</div>
            <div className="value">
              {coords.lat.toFixed(4)}°{coords.lat >= 0 ? "N" : "S"}
            </div>
          </div>
          <div className="geo-info-card">
            <div className="label">Longitude</div>
            <div className="value">
              {coords.lon.toFixed(4)}°{coords.lon >= 0 ? "E" : "W"}
            </div>
          </div>
        </div>
      )}

      {/* hero image */}
      {!isCountry && thumbnail && (
        <div className="geo-hero-image">
          <img src={thumbnail} alt={name} />
        </div>
      )}

      {/* map embed */}
      {(() => {
        const lat = coords?.lat ?? country?.latlng?.[0];
        const lon = coords?.lon ?? country?.latlng?.[1];
        if (lat == null || lon == null) return null;
        const spread = isCountry ? 6 : 1.5;
        return (
          <div className="geo-map-section">
            <h3>🗺️ Map</h3>
            <div className="geo-map-embed">
              <iframe
                title={`Map of ${name}`}
                width="100%"
                height="220"
                frameBorder="0"
                scrolling="no"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${lon - spread},${lat - spread / 2},${lon + spread},${lat + spread / 2}&layer=mapnik&marker=${lat},${lon}`}
              />
            </div>
          </div>
        );
      })()}

      {/* parsed wiki sections */}
      {sections.length > 0 && (
        <div className="geo-wiki-sections">
          <div className="geo-wiki-sections-header">
            <h3>📖 {isCountry ? "About" : "Encyclopedia"}</h3>
            <span className="geo-section-count">
              {sections.length} section{sections.length !== 1 ? "s" : ""}
            </span>
          </div>
          {sections.map((s, i) => (
            <div
              key={i}
              className={`geo-wiki-section ${
                expandedSections[i] ? "expanded" : ""
              }`}
            >
              <button
                className="geo-wiki-section-toggle"
                onClick={() => toggleSection(i)}
              >
                <span
                  className="geo-wiki-section-arrow"
                  style={{
                    transform: expandedSections[i]
                      ? "rotate(90deg)"
                      : "rotate(0deg)",
                  }}
                >
                  ▶
                </span>
                <span className="geo-wiki-section-title">{s.title}</span>
              </button>
              {expandedSections[i] && (
                <div className="geo-wiki-section-content">
                  {s.content
                    .trim()
                    .split("\n\n")
                    .filter((p) => p.trim())
                    .map((para, pi) => (
                      <p key={pi}>{para.trim()}</p>
                    ))}
                </div>
              )}
            </div>
          ))}
          <div className="geo-wiki-source">Source: Wikipedia</div>
        </div>
      )}
    </div>
  );
}