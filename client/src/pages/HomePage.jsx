import { useState } from "react";
import HeroSection from "../components/HeroSection";
import GameCard from "../components/GameCard";
import { searchGames } from "../utils/searchGames";
import styles from "./HomePage.module.css";

const genres = ["All", "Action", "RPG", "Shooter", "Indie", "Free to Play"];

const HomePage = ({ games = [], searchQuery = "" }) => {
  const [selectedGenre, setSelectedGenre] = useState("All");

  const safeGames = Array.isArray(games) ? games : [];
  const featuredGames = safeGames.filter((game) => game.featured);
  const cleanSearch = String(searchQuery ?? "").trim();

  const genreFilteredGames = safeGames.filter((game) => {
    if (selectedGenre === "All") return true;
    if (selectedGenre === "Free to Play") return Boolean(game.isFree);
    if (Array.isArray(game.genres) && game.genres.length > 0) {
      return game.genres.includes(selectedGenre);
    }
    return game.genre === selectedGenre;
  });

  const filteredGames = searchGames(genreFilteredGames, cleanSearch);

  return (
    <div className={styles.home}>
      <h1 className={styles.srOnly}>Discover Games</h1>

      {!cleanSearch && <HeroSection featuredGames={featuredGames} />}

      <div
        className={`${styles.filters} ${
          cleanSearch ? styles.filtersCompact : ""
        }`}
        role="group"
        aria-label="Filter games by genre"
      >
        {genres.map((genre) => {
          const isSelected = selectedGenre === genre;

          return (
            <button
              key={genre}
              type="button"
              onClick={() => setSelectedGenre(genre)}
              className={`${styles.filterPill} ${
                isSelected ? styles.activePill : ""
              }`}
              aria-pressed={isSelected}
            >
              {genre}
            </button>
          );
        })}
      </div>

      {filteredGames.length > 0 ? (
        <section className={styles.grid} aria-label="Games catalog">
          {filteredGames.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </section>
      ) : (
        <p className={styles.emptyState}>
          {cleanSearch
            ? `No games match "${cleanSearch}"${
                selectedGenre !== "All" ? ` in ${selectedGenre}` : ""
              }.`
            : `No games found in ${selectedGenre}.`}
        </p>
      )}

      <footer className={styles.footer}>
        Fenrir Game Vault is a portfolio demo. No real games are sold and no
        real payments are processed.
      </footer>
    </div>
  );
};

export default HomePage;
