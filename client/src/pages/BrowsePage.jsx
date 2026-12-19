import { useState, useMemo } from "react";
import { LayoutGrid, Tag, RotateCcw, Search } from "lucide-react";
import GameCard from "../components/GameCard";
import { searchGames } from "../utils/searchGames";
import styles from "./BrowsePage.module.css";

const PRICE_OPTIONS = [
  { id: "all", label: "All Prices" },
  { id: "free", label: "Free to Play" },
  { id: "on-sale", label: "On Sale" },
  { id: "paid", label: "Paid" },
  { id: "under-1000", label: "Under ₹1,000" },
  { id: "under-3000", label: "Under ₹3,000" },
];

const SORT_OPTIONS = [
  { value: "default", label: "Popularity (Default)" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "discount-desc", label: "Biggest Discount" },
  { value: "title-asc", label: "Title: A-Z" },
];

const getGameGenres = (game) => {
  if (Array.isArray(game?.genres) && game.genres.length > 0) {
    return game.genres.filter(Boolean);
  }
  return game?.genre ? [game.genre] : [];
};

const BrowsePage = ({ games = [], searchQuery = "", onClearSearch }) => {
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [priceFilter, setPriceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");

  const safeGames = useMemo(
    () =>
      Array.isArray(games)
        ? games.filter((game) => game && game.id != null)
        : [],
    [games],
  );

  const genreOptions = useMemo(() => {
    const seen = new Set(["all"]);
    const list = ["All"];

    for (const game of safeGames) {
      for (const genre of getGameGenres(game)) {
        const clean = String(genre).trim();
        const lower = clean.toLowerCase();
        if (clean && !seen.has(lower)) {
          seen.add(lower);
          list.push(clean);
        }
      }
    }

    return list;
  }, [safeGames]);

  const activeGenre = genreOptions.includes(selectedGenre)
    ? selectedGenre
    : "All";

  const onSaleCount = useMemo(
    () =>
      safeGames.filter((game) => !game.isFree && Number(game.discount) > 0)
        .length,
    [safeGames],
  );

  const cleanSearch = String(searchQuery || "").trim();

  const displayedGames = useMemo(() => {
    let list = safeGames;

    if (activeGenre !== "All") {
      const targetGenre = activeGenre.toLowerCase();
      list = list.filter((game) =>
        getGameGenres(game).some(
          (genre) => String(genre).trim().toLowerCase() === targetGenre,
        ),
      );
    }

    if (priceFilter === "free") {
      list = list.filter((game) => Boolean(game.isFree));
    } else if (priceFilter === "on-sale") {
      list = list.filter((game) => !game.isFree && Number(game.discount) > 0);
    } else if (priceFilter === "paid") {
      list = list.filter((game) => !game.isFree);
    } else if (priceFilter === "under-1000") {
      list = list.filter((game) => {
        const price = Number(game.price) || 0;
        return !game.isFree && price > 0 && price < 1000;
      });
    } else if (priceFilter === "under-3000") {
      list = list.filter((game) => {
        const price = Number(game.price) || 0;
        return !game.isFree && price > 0 && price < 3000;
      });
    }

    if (cleanSearch) {
      list = searchGames(list, cleanSearch);
    }

    if (sortBy === "default") {
      return list;
    }

    const sorted = [...list];

    if (sortBy === "price-asc") {
      sorted.sort((a, b) => {
        const priceA = a.isFree ? 0 : Number(a.price) || 0;
        const priceB = b.isFree ? 0 : Number(b.price) || 0;
        return priceA - priceB;
      });
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => {
        const priceA = a.isFree ? 0 : Number(a.price) || 0;
        const priceB = b.isFree ? 0 : Number(b.price) || 0;
        return priceB - priceA;
      });
    } else if (sortBy === "discount-desc") {
      sorted.sort((a, b) => {
        const discountA = a.isFree ? 0 : Number(a.discount) || 0;
        const discountB = b.isFree ? 0 : Number(b.discount) || 0;
        return discountB - discountA;
      });
    } else if (sortBy === "title-asc") {
      sorted.sort((a, b) =>
        String(a.title || "").localeCompare(String(b.title || "")),
      );
    }

    return sorted;
  }, [safeGames, activeGenre, priceFilter, cleanSearch, sortBy]);

  const totalCount = safeGames.length;
  const shownCount = displayedGames.length;
  const gameWord = totalCount === 1 ? "game" : "games";

  const hasActiveGenre = activeGenre !== "All";
  const hasActivePrice = priceFilter !== "all";
  const hasActiveSort = sortBy !== "default";
  const hasActiveSearch = Boolean(cleanSearch);
  const canClearSearch =
    hasActiveSearch && typeof onClearSearch === "function";

  const hasToolbarReset =
    hasActiveGenre || hasActivePrice || hasActiveSort || canClearSearch;
  const hasEmptyReset = hasActiveGenre || hasActivePrice || canClearSearch;

  const handleResetFilters = () => {
    setSelectedGenre("All");
    setPriceFilter("all");
    setSortBy("default");
    if (canClearSearch) {
      onClearSearch();
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headingGroup}>
          <div className={styles.titleRow}>
            <LayoutGrid
              size={24}
              className={styles.titleIcon}
              aria-hidden="true"
            />
            <h1 className={styles.title}>Browse Games</h1>
          </div>
          <p className={styles.subtitle}>
            Explore the full Fenrir catalog by genre, price, or search.
          </p>
        </div>

        {totalCount > 0 && (
          <div className={styles.summaryRow}>
            {onSaleCount > 0 && (
              <div className={styles.saleBadge}>
                <Tag size={14} aria-hidden="true" />
                <span>{onSaleCount} On Sale</span>
              </div>
            )}

            <div className={styles.statChip}>
              <span className={styles.statLabel}>Catalog</span>
              <span className={styles.statValue}>
                {totalCount} {gameWord}
              </span>
            </div>
          </div>
        )}
      </header>

      {totalCount === 0 ? (
        <section className={styles.emptyState} aria-label="Empty catalog">
          <div className={styles.emptyIconWrap}>
            <LayoutGrid size={26} aria-hidden="true" />
          </div>
          <h2 className={styles.emptyTitle}>No games in the catalog yet</h2>
          <p className={styles.emptyText}>
            Games will appear here as soon as the storefront catalog loads.
          </p>
        </section>
      ) : (
        <>
          <section className={styles.filtersPanel} aria-label="Catalog filters">
            <div className={styles.filterRow}>
              <span className={styles.filterRowLabel}>Genre</span>
              <div
                className={styles.filterGroup}
                role="group"
                aria-label="Filter by genre"
              >
                {genreOptions.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setSelectedGenre(genre)}
                    aria-pressed={activeGenre === genre}
                    className={`${styles.filterPill} ${
                      activeGenre === genre ? styles.activePill : ""
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.filterRow}>
              <span className={styles.filterRowLabel}>Price</span>
              <div
                className={styles.filterGroup}
                role="group"
                aria-label="Filter by price"
              >
                {PRICE_OPTIONS.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => setPriceFilter(option.id)}
                    aria-pressed={priceFilter === option.id}
                    className={`${styles.filterPill} ${
                      priceFilter === option.id ? styles.activePill : ""
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.toolbar}>
              <p className={styles.resultCount}>
                {hasActiveSearch
                  ? `Showing ${shownCount} of ${totalCount} ${gameWord} for "${cleanSearch}"`
                  : shownCount === totalCount
                    ? `Showing all ${totalCount} ${gameWord}`
                    : `Showing ${shownCount} of ${totalCount} ${gameWord}`}
              </p>

              <div className={styles.toolbarActions}>
                {hasToolbarReset && (
                  <button
                    type="button"
                    className={styles.resetBtn}
                    onClick={handleResetFilters}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Reset Filters</span>
                  </button>
                )}

                <div className={styles.sortWrap}>
                  <label htmlFor="browse-sort" className={styles.sortLabel}>
                    Sort by
                  </label>
                  <select
                    id="browse-sort"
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
            </div>
          </section>

          {shownCount === 0 ? (
            <section
              className={styles.emptyState}
              aria-label="No matching games"
            >
              <div className={styles.emptyIconWrap}>
                <Search size={24} aria-hidden="true" />
              </div>
              <h2 className={styles.emptyTitle}>No matching games found</h2>
              <p className={styles.emptyText}>
                {hasActiveSearch
                  ? `No games match "${cleanSearch}" with your current filters.`
                  : "Try adjusting or resetting your genre and price filters."}
              </p>
              {hasEmptyReset && (
                <div className={styles.emptyActions}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={handleResetFilters}
                  >
                    {canClearSearch && !hasActiveGenre && !hasActivePrice
                      ? "Clear Search"
                      : "Reset Filters"}
                  </button>
                </div>
              )}
            </section>
          ) : (
            <section className={styles.grid} aria-label="Browse games catalog">
              {displayedGames.map((game) => (
                <GameCard key={game.id} game={game} />
              ))}
            </section>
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

export default BrowsePage;
