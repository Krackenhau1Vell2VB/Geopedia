import { useState, useEffect, useRef, useCallback } from "react";
import ExplorePage from "./ExplorePage";
import GeoPage from "./GeoPage";
import AuthPage from "./AuthPage";
import "./App.css";

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem("geo-user");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("geo-user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("geo-user");
    }
  }, [currentUser]);
  const [windows, setWindows] = useState([]);
  const [activeWindow, setActiveWindow] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const searchRef = useRef(null);

  // keep favorites in localstorage
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem("geo-favorites");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("geo-favorites", JSON.stringify(favorites));
  }, [favorites]);

  // track last 15 places visited
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem("geo-history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("geo-history", JSON.stringify(history));
  }, [history]);

  function addToHistory(name) {
    setHistory((prev) => {
      const filtered = prev.filter((h) => h !== name);
      return [name, ...filtered].slice(0, 15);
    });
  }

  function clearHistory() {
    setHistory([]);
  }

  function openWindow(name) {
    if (!windows.includes(name)) {
      setWindows([...windows, name]);
    }
    setActiveWindow(name);
    addToHistory(name);
  }

  function closeWindow(name) {
    const newWindows = windows.filter((w) => w !== name);
    setWindows(newWindows);
    if (activeWindow === name) {
      setActiveWindow(newWindows[newWindows.length - 1] || null);
    }
  }

  function focusWindow(name) {
    setActiveWindow(name);
  }

  // setup keyboard shortcuts
  const handleKeyDown = useCallback(
    (e) => {
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)
      ) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (e.key === "Escape") {
        if (document.activeElement.tagName === "INPUT") {
          document.activeElement.blur();
          return;
        }
        if (activeWindow) {
          closeWindow(activeWindow);
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === "w") {
        e.preventDefault();
        if (activeWindow) {
          closeWindow(activeWindow);
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === "b") {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
        return;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeWindow, windows]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // dynamic grid layout calculation
  function getGridTemplate(total) {
    if (total <= 0)
      return { gridTemplateColumns: "1fr", gridTemplateRows: "1fr" };
    if (total === 1)
      return { gridTemplateColumns: "1fr", gridTemplateRows: "1fr" };
    if (total === 2)
      return { gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr" };
    if (total === 3)
      return {
        gridTemplateColumns: "1.2fr 1fr",
        gridTemplateRows: "1fr 1fr",
      };
    if (total === 4)
      return { gridTemplateColumns: "1fr 1fr", gridTemplateRows: "1fr 1fr" };
    if (total <= 6)
      return {
        gridTemplateColumns: "1fr 1fr 1fr",
        gridTemplateRows: "1fr 1fr",
      };
    return {
      gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))",
      gridTemplateRows: "repeat(auto-fit, minmax(280px, 1fr))",
    };
  }

  function getTileStyle(index, total) {
    if (total === 1)
      return { gridColumn: "1 / -1", gridRow: "1 / -1" };
    if (total === 2)
      return { gridColumn: index + 1, gridRow: "1 / -1" };
    if (total === 3) {
      if (index === 0) return { gridColumn: 1, gridRow: "1 / 3" };
      return { gridColumn: 2, gridRow: index };
    }
    return {};
  }

  if (!currentUser) {
    return <AuthPage onLogin={setCurrentUser} />;
  }

  return (
    <div className="app-layout">
      <header className="app-header">
        <h1><span>🌍</span> Geopedia</h1>
        <div className="app-header-right">
          <span>Welcome, {currentUser.username}</span>
          <button className="app-logout" onClick={() => setCurrentUser(null)}>
            Logout
          </button>
        </div>
      </header>

      <div className="wm-container">
        <div className={`wm-sidebar ${sidebarOpen ? "open" : "closed"}`}>
          <div
            className="sidebar-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? "◀" : "▶"}
          </div>
          {sidebarOpen && (
            <ExplorePage
              onSelectPlace={openWindow}
              favorites={favorites}
              setFavorites={setFavorites}
              openWindows={windows}
              activeWindow={activeWindow}
              onFocusWindow={focusWindow}
              onCloseWindow={closeWindow}
              history={history}
              clearHistory={clearHistory}
              searchRef={searchRef}
            />
          )}
        </div>

        <div
          className="wm-tiling-area"
          style={getGridTemplate(windows.length)}
        >
          {windows.length === 0 ? (
            <div className="wm-empty">
              <div className="wm-empty-icon">🌍</div>
              <h2>No windows open</h2>
              <p>Select a place from the sidebar to explore</p>
              <div className="hint-keys">
                <kbd>/</kbd><span>Search</span>
                <kbd>Esc</kbd><span>Close</span>
                <kbd>Ctrl+B</kbd><span>Sidebar</span>
              </div>
            </div>
          ) : (
            windows.map((name, i) => (
              <div
                key={name}
                className={`wm-window ${activeWindow === name ? "active" : ""}`}
                style={getTileStyle(i, windows.length)}
                onClick={() => focusWindow(name)}
              >
                <div className="wm-titlebar">
                  <span className="wm-titlebar-indicator" />
                  <span className="wm-titlebar-title">{name}</span>
                  <button
                    className="wm-titlebar-close"
                    onClick={(e) => {
                      e.stopPropagation();
                      closeWindow(name);
                    }}
                  >
                    ✕
                  </button>
                </div>
                <div className="wm-window-content">
                  <GeoPage
                    name={name}
                    favorites={favorites}
                    setFavorites={setFavorites}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <footer className="app-footer">
        &copy; 2026 Geopedia - Built by Sasmit
      </footer>
    </div>
  );
}