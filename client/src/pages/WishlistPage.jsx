import { useState, useMemo } from "react";
import { Heart, Tag, Compass, Search } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import GameCard from "../components/GameCard";
import { searchGames } from "../utils/searchGames";
import styles from "./WishlistPage.module.css";

const FILTER_OPTIONS = [
  { id: "all", label: "All Saved" },
  { id: "on-sale", label: "On Sale" },
  { id: "free", label: "Free to Play" },
];

const SORT_OPTIONS = [
  { value: "recent", label: "Recently Added" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "title-asc", label: "Title: A-Z" },
];

const WishlistPage = ({ games = [], searchQuery = "", onClearSearch }) => {
  const { wishlistIds } = useAuth();
  const [activeFilter, setActiveFilter] = useState("all");
  const [sortBy, setSortBy] = useState("recent");

  const wishlistedGames = useMemo(() => {
    const safeGames = Array.isArray(games) ? games : [];
    const safeWishlistIds = Array.isArray(wishlistIds) ? wishlistIds : [];

    if (safeGames.length === 0 || safeWishlistIds.length === 0) {
      return [];
    }

    const gamesById = new Map();
    for (const game of safeGames) {
      if (game && game.id != null) {
        gamesById.set(String(game.id), game);
      }
    }

    const ordered = [];
    const seenIds = new Set();

    for (let i = safeWishlistIds.length - 1; i >= 0; i -= 1) {
      const idStr = String(safeWishlistIds[i]);
      if (seenIds.has(idStr)) continue;
      const matchedGame = gamesById.get(idStr);
      if (matchedGame) {
        seenIds.add(idStr);
        ordered.push(matchedGame);
      }
    }

    return ordered;
  }, [games, wishlistIds]);

  const { totalPrice, onSaleCount } = useMemo(() => {
    return wishlistedGames.reduce(
      (acc, game) => {
        const numericPrice = game.isFree ? 0 : Number(game.price) || 0;
        acc.totalPrice += numericPrice;
        if (!game.isFree && Number(game.discount) > 0) {
          acc.onSaleCount += 1;
        }
        return acc;
      },
      { totalPrice: 0, onSaleCount: 0 },
    );
  }, [wishlistedGames]);

  const cleanSearch = String(searchQuery || "").trim();

  const displayedGames = useMemo(() => {
    let list = wishlistedGames;

    if (activeFilter === "on-sale") {
      list = list.filter((game) => !game.isFree && Number(game.discount) > 0);
    } else if (activeFilter === "free") {
      list = list.filter((game) => Boolean(game.isFree));
    }

    if (cleanSearch) {
      list = searchGames(list, cleanSearch);
    }

    if (sortBy === "recent") {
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
    } else if (sortBy === "title-asc") {
      sorted.sort((a, b) =>
        String(a.title || "").localeCompare(String(b.title || "")),
      );
    }

    return sorted;
  }, [wishlistedGames, activeFilter, cleanSearch, sortBy]);

  const totalCount = wishlistedGames.length;
  const shownCount = displayedGames.length;
  const gameWord = totalCount === 1 ? "game" : "games";
  const hasActiveFilter = activeFilter !== "all";
  const hasActiveSearch = Boolean(cleanSearch);

  const handleResetFilters = () => {
    setActiveFilter("all");
    setSortBy("recent");
    if (hasActiveSearch && typeof onClearSearch === "function") {
      onClearSearch();
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headingGroup}>
          <div className={styles.titleRow}>
            <Heart size={24} className={styles.titleIcon} aria-hidden="true" />
            <h1 className={styles.title}>My Wishlist</h1>
          </div>
          <p className={styles.subtitle}>
            {totalCount === 0
              ? "Save games you want to keep an eye on for later."
              : shownCount !== totalCount
                ? `Showing ${shownCount} of ${totalCount} saved ${gameWord}`
                : `${totalCount} saved ${gameWord} in your vault`}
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
              <span className={styles.statLabel}>Est. Total</span>
              <span className={styles.statValue}>
                {totalPrice === 0
                  ? "Free"
                  : `₹${totalPrice.toLocaleString("en-IN")}`}
              </span>
            </div>
          </div>
        )}
      </header>

      {totalCount === 0 ? (
        <section className={styles.emptyState} aria-label="Empty wishlist">
          <div className={styles.emptyIconWrap}>
            <Heart size={26} aria-hidden="true" />
          </div>
          <h2 className={styles.emptyTitle}>Your wishlist is empty</h2>
          <p className={styles.emptyText}>
            Tap the heart icon on any game to save it here for quick access and
            price tracking.
          </p>
          <div className={styles.emptyActions}>
            <Link to="/" className={styles.primaryBtn}>
              <Compass size={16} aria-hidden="true" />
              <span>Discover Games</span>
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className={styles.controlsBar}>
            <div
              className={styles.filterGroup}
              role="group"
              aria-label="Filter wishlist"
            >
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setActiveFilter(option.id)}
                  aria-pressed={activeFilter === option.id}
                  className={`${styles.filterPill} ${
                    activeFilter === option.id ? styles.activePill : ""
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className={styles.sortWrap}>
              <label htmlFor="wishlist-sort" className={styles.sortLabel}>
                Sort by
              </label>
              <select
                id="wishlist-sort"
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

          {shownCount === 0 ? (
            <section
              className={styles.emptyState}
              aria-label="No matching wishlisted games"
            >
              <div className={styles.emptyIconWrap}>
                <Search size={24} aria-hidden="true" />
              </div>
              <h2 className={styles.emptyTitle}>No matching games found</h2>
              <p className={styles.emptyText}>
                {hasActiveSearch
                  ? `None of your wishlisted games match "${cleanSearch}".`
                  : "None of your wishlisted games match the selected filter."}
              </p>
              {(hasActiveFilter ||
                (hasActiveSearch && typeof onClearSearch === "function")) && (
                <div className={styles.emptyActions}>
                  <button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={handleResetFilters}
                  >
                    {hasActiveSearch && !hasActiveFilter
                      ? "Clear Search"
                      : "Reset Filters"}
                  </button>
                </div>
              )}
            </section>
          ) : (
            <section className={styles.grid} aria-label="Wishlisted games">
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

export default WishlistPage;
