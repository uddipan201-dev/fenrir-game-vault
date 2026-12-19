import { Heart, Check } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import styles from "./GameCard.module.css";

const GameCard = ({ game }) => {
  const { isWishlisted, isOwned, toggleWishlist } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (!game) return null;

  const wishlisted = isWishlisted(game.id);
  const owned = isOwned(game.id);
  const detailPath = `/game/${game.id}`;

  const handleWishlistClick = () => {
    const result = toggleWishlist(game.id);
    if (result?.requiresAuth) {
      navigate("/login", { state: { from: location } });
    }
  };

  return (
    <article className={styles.card}>
      <div className={styles.posterWrap}>
        <Link to={detailPath} className={styles.posterLink}>
          <img
            src={game.coverImage}
            alt={game.title}
            loading="lazy"
            className={styles.poster}
          />
          {owned && (
            <span className={styles.ownedBadge}>
              <Check size={12} aria-hidden="true" />
              <span>Owned</span>
            </span>
          )}
          {game.isFree && <span className={styles.freeTag}>FREE TO PLAY</span>}
        </Link>

        {!owned && (
          <button
            type="button"
            onClick={handleWishlistClick}
            className={`${styles.wishlistBtn} ${
              wishlisted ? styles.wishlisted : ""
            }`}
            aria-label={
              wishlisted
                ? `Remove ${game.title} from wishlist`
                : `Add ${game.title} to wishlist`
            }
            aria-pressed={wishlisted}
          >
            <Heart
              size={15}
              fill={wishlisted ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      <Link to={detailPath} className={styles.info}>
        <h3 className={styles.title}>{game.title}</h3>
        <div className={styles.priceRow}>
          {!game.isFree && game.discount > 0 && (
            <span className={styles.discount}>-{game.discount}%</span>
          )}
          {game.isFree ? (
            <span className={styles.freeText}>Free</span>
          ) : (
            <span className={styles.price}>
              ₹{(game.price ?? 0).toLocaleString("en-IN")}
            </span>
          )}
        </div>
      </Link>
    </article>
  );
};

export default GameCard;
