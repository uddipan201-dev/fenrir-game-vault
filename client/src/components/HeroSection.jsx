import { useState } from "react";
import { Plus, Check } from "lucide-react";
import { useNavigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import styles from "./HeroSection.module.css";

const HeroSection = ({ featuredGames = [] }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const { isWishlisted, isOwned, toggleWishlist } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!Array.isArray(featuredGames) || featuredGames.length === 0) return null;

  const visibleFeatured = featuredGames.slice(0, 5);
  const safeIndex = activeIndex < visibleFeatured.length ? activeIndex : 0;
  const activeGame = visibleFeatured[safeIndex];
  const wishlisted = isWishlisted(activeGame.id);
  const owned = isOwned(activeGame.id);

  const handlePrimaryAction = () => {
    if (owned) {
      navigate("/library");
      return;
    }
    navigate(`/game/${activeGame.id}`);
  };

  const handleWishlistClick = () => {
    const result = toggleWishlist(activeGame.id);
    if (result?.requiresAuth) {
      navigate("/login", { state: { from: location } });
    }
  };

  return (
    <section className={styles.heroWrapper}>
      <div
        className={styles.mainBanner}
        style={{ backgroundImage: `url("${activeGame.bannerImage}")` }}
      >
        <div className={styles.overlay}>
          <div className={styles.content}>
            <h2 className={styles.title}>{activeGame.title}</h2>
            <p className={styles.meta}>{activeGame.subtitle}</p>
            <p className={styles.platforms}>{activeGame.platforms}</p>

            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.buyBtn} ${owned ? styles.ownedBtn : ""}`}
                onClick={handlePrimaryAction}
              >
                {owned ? (
                  <>
                    <Check size={16} aria-hidden="true" />
                    <span>In Library</span>
                  </>
                ) : activeGame.isFree ? (
                  "Claim Free"
                ) : (
                  `Buy Now — ₹${(activeGame.price ?? 0).toLocaleString("en-IN")}`
                )}
              </button>

              {owned ? (
                <button
                  type="button"
                  className={styles.wishlistBtn}
                  onClick={() => navigate(`/game/${activeGame.id}`)}
                >
                  <span>View Details</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleWishlistClick}
                  className={`${styles.wishlistBtn} ${
                    wishlisted ? styles.wishlisted : ""
                  }`}
                  aria-pressed={wishlisted}
                >
                  {wishlisted ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <Plus size={16} aria-hidden="true" />
                  )}
                  <span>{wishlisted ? "Wishlisted" : "Wishlist"}</span>
                </button>
              )}
            </div>
          </div>

          <div className={styles.dots}>
            {visibleFeatured.map((game, idx) => (
              <button
                key={game.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`${styles.dot} ${
                  idx === safeIndex ? styles.activeDot : ""
                }`}
                aria-label={`Show ${game.title}`}
                aria-pressed={idx === safeIndex}
              />
            ))}
          </div>
        </div>
      </div>

      <div className={styles.sideList}>
        {visibleFeatured.map((game, idx) => {
          const isSelected = safeIndex === idx;

          return (
            <button
              key={game.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`${styles.sideCard} ${
                isSelected ? styles.activeSideCard : ""
              }`}
              style={{ backgroundImage: `url("${game.bannerImage}")` }}
              aria-pressed={isSelected}
            >
              <span className={styles.sideCardOverlay}>
                <span className={styles.sideCardTitle}>{game.title}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default HeroSection;
