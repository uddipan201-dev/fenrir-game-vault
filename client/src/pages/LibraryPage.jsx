import { useState, useMemo, useEffect, useRef } from "react";
import {
  Library,
  Key,
  Copy,
  Check,
  Search,
  Compass,
  Calendar,
  Monitor,
  ArrowUpRight,
  RotateCcw,
  ShieldCheck,
  AlertCircle,
  Gamepad2,
} from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import { searchGames } from "../utils/searchGames";
import styles from "./LibraryPage.module.css";

const SORT_OPTIONS = [
  { value: "recent", label: "Recently Added" },
  { value: "oldest", label: "Oldest First" },
  { value: "title-asc", label: "Title: A-Z" },
  { value: "title-desc", label: "Title: Z-A" },
];

const getGameGenres = (game) => {
  if (Array.isArray(game?.genres) && game.genres.length > 0) {
    return Array.from(
      new Set(
        game.genres
          .filter((g) => g != null)
          .map((g) => String(g).trim())
          .filter(Boolean),
      ),
    );
  }
  return game?.genre ? [String(game.genre).trim()].filter(Boolean) : [];
};

const getGamePlatforms = (game) => {
  if (Array.isArray(game?.platforms) && game.platforms.length > 0) {
    return Array.from(
      new Set(
        game.platforms
          .filter((p) => p != null)
          .map((p) => String(p).trim())
          .filter(Boolean),
      ),
    );
  }
  if (typeof game?.platforms === "string" && game.platforms.trim()) {
    return Array.from(
      new Set(
        game.platforms
          .split(/[/,]/)
          .map((p) => p.trim())
          .filter(Boolean),
      ),
    );
  }
  return [];
};

const parseTimestamp = (isoDate) => {
  if (!isoDate) return 0;
  const parsed = Date.parse(isoDate);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const formatPurchaseDate = (isoDate) => {
  if (!isoDate) return "";
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const LibraryPage = ({ games = [], searchQuery = "", onClearSearch }) => {
  const { user, ownedGames } = useAuth();

  const [sortBy, setSortBy] = useState("recent");
  const [copiedState, setCopiedState] = useState(null);
  const [copyError, setCopyError] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const currentUserId = user?.id || null;
  const displayName = user?.name?.trim() || user?.username?.trim() || "Player";

  const safeGames = useMemo(
    () =>
      Array.isArray(games)
        ? games.filter((game) => game && game.id != null)
        : [],
    [games],
  );

  const ownedEntries = useMemo(() => {
    if (!Array.isArray(ownedGames) || ownedGames.length === 0) return [];

    const gamesById = new Map(
      safeGames.map((game) => [String(game.id), game]),
    );
    const seenGameIds = new Set();
    const entries = [];

    ownedGames.forEach((entry, index) => {
      if (!entry || entry.gameId == null) return;
      const normalizedId = String(entry.gameId);
      if (seenGameIds.has(normalizedId)) return;

      const matchedGame = gamesById.get(normalizedId);
      if (!matchedGame) return;

      seenGameIds.add(normalizedId);
      entries.push({
        game: matchedGame,
        gameId: normalizedId,
        licenseKey:
          typeof entry.licenseKey === "string" ? entry.licenseKey.trim() : "",
        purchasedAt: entry.purchasedAt || "",
        purchasedTimestamp: parseTimestamp(entry.purchasedAt),
        originalIndex: index,
      });
    });

    return entries;
  }, [safeGames, ownedGames]);

  const keyCount = useMemo(
    () => ownedEntries.filter((entry) => Boolean(entry.licenseKey)).length,
    [ownedEntries],
  );

  const cleanSearch = String(searchQuery || "").trim();

  const displayedEntries = useMemo(() => {
    let list = ownedEntries;

    if (cleanSearch) {
      const entryByGameId = new Map(
        ownedEntries.map((entry) => [entry.gameId, entry]),
      );
      const matchedGames = searchGames(
        ownedEntries.map((entry) => entry.game),
        cleanSearch,
      );
      list = matchedGames
        .map((game) => entryByGameId.get(String(game.id)))
        .filter(Boolean);
    }

    const sorted = [...list];

    if (sortBy === "recent") {
      sorted.sort((a, b) => {
        if (b.purchasedTimestamp !== a.purchasedTimestamp) {
          return b.purchasedTimestamp - a.purchasedTimestamp;
        }
        return b.originalIndex - a.originalIndex;
      });
    } else if (sortBy === "oldest") {
      sorted.sort((a, b) => {
        if (a.purchasedTimestamp !== b.purchasedTimestamp) {
          return a.purchasedTimestamp - b.purchasedTimestamp;
        }
        return a.originalIndex - b.originalIndex;
      });
    } else if (sortBy === "title-asc") {
      sorted.sort((a, b) =>
        String(a.game.title || "").localeCompare(String(b.game.title || "")),
      );
    } else if (sortBy === "title-desc") {
      sorted.sort((a, b) =>
        String(b.game.title || "").localeCompare(String(a.game.title || "")),
      );
    }

    return sorted;
  }, [ownedEntries, cleanSearch, sortBy]);

  const ownedCount = ownedEntries.length;
  const shownCount = displayedEntries.length;
  const gameWord = ownedCount === 1 ? "game" : "games";
  const keyWord = keyCount === 1 ? "Key" : "Keys";

  const hasActiveSort = sortBy !== "recent";
  const hasActiveSearch = Boolean(cleanSearch);
  const canClearSearch =
    hasActiveSearch && typeof onClearSearch === "function";
  const hasToolbarReset = hasActiveSort || canClearSearch;

  const activeCopyError =
    copyError && copyError.userId === currentUserId ? copyError.text : "";

  const handleResetControls = () => {
    setSortBy("recent");
    if (canClearSearch) {
      onClearSearch();
    }
  };

  const handleCopyKey = async (gameId, keyText) => {
    if (!keyText) return;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(keyText);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = keyText;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        const succeeded = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (!succeeded) {
          throw new Error("Copy failed");
        }
      }

      setCopyError(null);
      setCopiedState({
        gameId,
        userId: currentUserId,
      });

      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedState(null);
      }, 2000);
    } catch {
      setCopyError({
        userId: currentUserId,
        text: "Could not copy automatically. Please select and copy the license key manually.",
      });
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headingGroup}>
          <div className={styles.titleRow}>
            <Library
              size={24}
              className={styles.titleIcon}
              aria-hidden="true"
            />
            <h1 className={styles.title}>My Library</h1>
          </div>
          <p className={styles.subtitle}>
            Signed in as {displayName} — access your owned titles and Fenrir
            license keys.
          </p>
        </div>

        {ownedCount > 0 && (
          <div className={styles.summaryRow}>
            {keyCount > 0 && (
              <div className={styles.keyBadge}>
                <Key size={14} aria-hidden="true" />
                <span>
                  {keyCount} {keyWord}
                </span>
              </div>
            )}

            <div className={styles.statChip}>
              <span className={styles.statLabel}>Owned</span>
              <span className={styles.statValue}>
                {ownedCount} {gameWord}
              </span>
            </div>
          </div>
        )}
      </header>

      {ownedCount === 0 ? (
        <section className={styles.emptyState} aria-label="Empty library">
          <div className={styles.emptyIconWrap}>
            <Library size={26} aria-hidden="true" />
          </div>
          <h2 className={styles.emptyTitle}>Your library is empty</h2>
          <p className={styles.emptyText}>
            Games you purchase or claim for free will appear here along with
            their unique Fenrir license keys.
          </p>
          <div className={styles.emptyActions}>
            <Link to="/browse" className={styles.primaryBtn}>
              <Compass size={16} aria-hidden="true" />
              <span>Browse Games</span>
            </Link>
            <Link to="/" className={styles.secondaryBtn}>
              Back to Discover
            </Link>
          </div>
        </section>
      ) : (
        <>
          <section className={styles.toolbar} aria-label="Library controls">
            <p className={styles.resultCount}>
              {hasActiveSearch
                ? `Showing ${shownCount} of ${ownedCount} owned ${gameWord} for "${cleanSearch}"`
                : `Showing all ${ownedCount} owned ${gameWord}`}
            </p>

            <div className={styles.toolbarActions}>
              {hasToolbarReset && (
                <button
                  type="button"
                  className={styles.resetBtn}
                  onClick={handleResetControls}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>
                    {canClearSearch && !hasActiveSort
                      ? "Clear Search"
                      : "Reset View"}
                  </span>
                </button>
              )}

              <div className={styles.sortWrap}>
                <label htmlFor="library-sort" className={styles.sortLabel}>
                  Sort by
                </label>
                <select
                  id="library-sort"
                  className={styles.sortSelect}
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {activeCopyError && (
            <div role="alert" className={styles.alertBanner}>
              <AlertCircle
                size={16}
                className={styles.alertIcon}
                aria-hidden="true"
              />
              <span>{activeCopyError}</span>
            </div>
          )}

          {shownCount === 0 ? (
            <section
              className={styles.emptyState}
              aria-label="No matching library games"
            >
              <div className={styles.emptyIconWrap}>
                <Search size={24} aria-hidden="true" />
              </div>
              <h2 className={styles.emptyTitle}>
                No matching games in your library
              </h2>
              <p className={styles.emptyText}>
                None of your owned games match &ldquo;{cleanSearch}&rdquo;. Try
                a different search term or clear the search bar.
              </p>
              {canClearSearch && (
                <div className={styles.emptyActions}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => onClearSearch()}
                  >
                    Clear Search
                  </button>
                </div>
              )}
            </section>
          ) : (
            <>
              <section className={styles.grid} aria-label="Owned games vault">
                {displayedEntries.map((entry) => {
                  const { game, gameId, licenseKey, purchasedAt } = entry;
                  const detailPath = `/game/${game.id}`;
                  const coverSrc = game.coverImage || game.bannerImage || "";
                  const genresList = getGameGenres(game);
                  const platformsList = getGamePlatforms(game);
                  const addedDate = formatPurchaseDate(purchasedAt);
                  const isCopied = Boolean(
                    copiedState &&
                      copiedState.userId === currentUserId &&
                      copiedState.gameId === gameId,
                  );

                  return (
                    <article key={gameId} className={styles.card}>
                      <div className={styles.cardTop}>
                        <Link
                          to={detailPath}
                          className={styles.posterLink}
                          aria-label={`Open ${game.title} store page`}
                        >
                          {coverSrc ? (
                            <img
                              src={coverSrc}
                              alt={game.title}
                              loading="lazy"
                              className={styles.poster}
                            />
                          ) : (
                            <div
                              className={styles.posterFallback}
                              aria-hidden="true"
                            >
                              <Gamepad2 size={24} />
                            </div>
                          )}
                        </Link>

                        <div className={styles.cardBody}>
                          <div className={styles.badgeRow}>
                            <span className={styles.ownedBadge}>
                              <Check size={11} aria-hidden="true" />
                              <span>Owned</span>
                            </span>
                            {game.isFree && (
                              <span className={styles.freeBadge}>
                                Free Claim
                              </span>
                            )}
                            {genresList.map((genre) => (
                              <span key={genre} className={styles.genreBadge}>
                                {genre}
                              </span>
                            ))}
                          </div>

                          <Link to={detailPath} className={styles.cardTitleLink}>
                            <h2 className={styles.cardTitle}>{game.title}</h2>
                          </Link>

                          <div className={styles.metaRow}>
                            {addedDate && (
                              <span className={styles.metaItem}>
                                <Calendar size={13} aria-hidden="true" />
                                <span>Added {addedDate}</span>
                              </span>
                            )}
                            {platformsList.length > 0 && (
                              <span className={styles.metaItem}>
                                <Monitor size={13} aria-hidden="true" />
                                <span>{platformsList.join(" · ")}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className={styles.keyBox}>
                        <div className={styles.keyBoxHeader}>
                          <Key size={13} aria-hidden="true" />
                          <span className={styles.keyBoxLabel}>
                            Fenrir License Key
                          </span>
                        </div>

                        {licenseKey ? (
                          <div className={styles.keyRow}>
                            <code className={styles.keyCode}>{licenseKey}</code>
                            <button
                              type="button"
                              onClick={() => handleCopyKey(gameId, licenseKey)}
                              aria-label={
                                isCopied
                                  ? `License key copied for ${game.title}`
                                  : `Copy license key for ${game.title}`
                              }
                              className={`${styles.copyBtn} ${
                                isCopied ? styles.copyBtnCopied : ""
                              }`}
                            >
                              {isCopied ? (
                                <>
                                  <Check size={13} aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={13} aria-hidden="true" />
                                  <span>Copy Key</span>
                                </>
                              )}
                            </button>
                          </div>
                        ) : (
                          <p className={styles.keyPending}>
                            License key pending generation.
                          </p>
                        )}
                      </div>

                      <div className={styles.cardFooter}>
                        <span className={styles.catalogId}>
                          Catalog #{game.id}
                        </span>
                        <Link to={detailPath} className={styles.detailLink}>
                          <span>View Store Page</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </section>

              <div className={styles.demoNotice}>
                <ShieldCheck
                  size={18}
                  className={styles.demoNoticeIcon}
                  aria-hidden="true"
                />
                <p>
                  All <code>FENR-XXXX-XXXX-XXXX</code> keys shown in your vault
                  are dummy portfolio keys generated for demonstration purposes
                  only.
                </p>
              </div>
            </>
          )}
        </>
      )}

      <footer className={styles.footer}>
        Fenrir Game Vault is a portfolio demo. No real games are sold and no
        real payments are processed.
      </footer>
    </div>
  );
};

export default LibraryPage;
