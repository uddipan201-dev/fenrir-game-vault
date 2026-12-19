import { useState, useMemo, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Heart,
  Check,
  Copy,
  Key,
  Library,
  Gamepad2,
  ShoppingBag,
  ShieldCheck,
  Compass,
  Monitor,
  AlertCircle,
} from "lucide-react";
import { Link, useParams, useNavigate, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import GameCard from "../components/GameCard";
import styles from "./GameDetailPage.module.css";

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

const buildFallbackDescription = (game, genresList, platformsList) => {
  const subtitleClause = game?.subtitle ? `${game.subtitle}. ` : "";
  const genreText =
    genresList.length > 0 ? genresList.join(" / ") : "action-packed";
  const platformText =
    platformsList.length > 0 ? platformsList.join(", ") : "multiple platforms";

  return `${subtitleClause}Explore ${game.title}, a ${genreText} experience available for ${platformText}. Claim or purchase this demo title to unlock a unique Fenrir license key in your personal vault.`;
};

const GameDetailPage = ({ games = [] }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    ownedGames,
    isWishlisted,
    toggleWishlist,
    claimOrBuyGame,
  } = useAuth();

  const [isProcessing, setIsProcessing] = useState(false);
  const [statusBanner, setStatusBanner] = useState(null);
  const [copiedState, setCopiedState] = useState(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const safeGames = useMemo(
    () =>
      Array.isArray(games)
        ? games.filter((item) => item && item.id != null)
        : [],
    [games],
  );

  const game = useMemo(() => {
    if (id == null) return null;
    const targetId = String(id).trim();
    return (
      safeGames.find(
        (item) =>
          String(item.id) === targetId ||
          (item.slug && String(item.slug) === targetId),
      ) || null
    );
  }, [safeGames, id]);

  const currentGameId = game ? String(game.id) : "";
  const currentUserId = user?.id || null;

  const ownedEntry = useMemo(() => {
    if (!game || !Array.isArray(ownedGames)) return null;
    return (
      ownedGames.find((entry) => String(entry?.gameId) === currentGameId) ||
      null
    );
  }, [game, ownedGames, currentGameId]);

  const relatedData = useMemo(() => {
    if (!game) {
      return { items: [], hasSameGenre: false };
    }

    const currentGenres = new Set(
      getGameGenres(game).map((g) => g.toLowerCase()),
    );
    const others = safeGames.filter((item) => String(item.id) !== currentGameId);

    const sameGenre = others.filter((item) =>
      getGameGenres(item).some((g) => currentGenres.has(g.toLowerCase())),
    );
    const differentGenre = others.filter(
      (item) =>
        !getGameGenres(item).some((g) => currentGenres.has(g.toLowerCase())),
    );

    return {
      items: [...sameGenre, ...differentGenre].slice(0, 4),
      hasSameGenre: sameGenre.length > 0,
    };
  }, [safeGames, game, currentGameId]);

  if (!game) {
    return (
      <div className={styles.page}>
        <div className={styles.topNav}>
          <Link to="/browse" className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Browse</span>
          </Link>
        </div>

        <section className={styles.notFoundCard} aria-label="Game not found">
          <div className={styles.notFoundIconWrap}>
            <Gamepad2 size={26} aria-hidden="true" />
          </div>
          <h1 className={styles.notFoundTitle}>Game not found</h1>
          <p className={styles.notFoundText}>
            We could not find a game matching that ID in the Fenrir catalog. It
            may have been moved or removed.
          </p>
          <div className={styles.notFoundActions}>
            <Link to="/browse" className={styles.primaryBtn}>
              <Compass size={16} aria-hidden="true" />
              <span>Browse All Games</span>
            </Link>
            <Link to="/" className={styles.secondaryBtn}>
              Back to Discover
            </Link>
          </div>
        </section>

        <footer className={styles.footer}>
          Fenrir Game Vault is a portfolio demo. No real games are sold and no
          real payments are processed.
        </footer>
      </div>
    );
  }

  const owned = Boolean(ownedEntry);
  const wishlisted = !owned && isWishlisted(game.id);
  const genresList = getGameGenres(game);
  const platformsList = getGamePlatforms(game);
  const bannerSrc = game.bannerImage || game.coverImage || "";
  const coverSrc = game.coverImage || game.bannerImage || "";
  const numericPrice = game.isFree ? 0 : Number(game.price) || 0;
  const numericDiscount = game.isFree ? 0 : Number(game.discount) || 0;
  const numericOriginalPrice = Number(game.originalPrice) || 0;
  const showOriginalPrice =
    !game.isFree && numericOriginalPrice > numericPrice;
  const formattedPurchaseDate = formatPurchaseDate(ownedEntry?.purchasedAt);

  const screenshots = Array.isArray(game.screenshots)
    ? game.screenshots.filter((url) => typeof url === "string" && url.trim())
    : [];

  const descriptionText =
    typeof game.description === "string" && game.description.trim()
      ? game.description.trim()
      : buildFallbackDescription(game, genresList, platformsList);

  const activeStatusBanner =
    statusBanner &&
    statusBanner.gameId === currentGameId &&
    statusBanner.userId === currentUserId
      ? statusBanner
      : null;

  const isKeyCopied = Boolean(
    copiedState &&
      copiedState.gameId === currentGameId &&
      copiedState.userId === currentUserId,
  );

  const handleClaimOrBuy = async () => {
    if (isProcessing) return;

    setIsProcessing(true);
    try {
      const result = await claimOrBuyGame(game.id);

      if (result?.requiresAuth) {
        navigate("/login", { state: { from: location } });
        return;
      }

      if (!result?.ok) {
        if (result?.alreadyOwned) {
          setStatusBanner({
            gameId: currentGameId,
            userId: currentUserId,
            type: "info",
            text: "This game is already in your library.",
          });
          return;
        }

        setStatusBanner({
          gameId: currentGameId,
          userId: currentUserId,
          type: "error",
          text:
            result?.error || "Unable to complete request. Please try again.",
        });
        return;
      }

      setStatusBanner({
        gameId: currentGameId,
        userId: currentUserId,
        type: "success",
        text: game.isFree
          ? "Claimed! Your demo license key is ready below and saved in My Library."
          : "Demo purchase complete! Your license key is ready below and saved in My Library.",
      });
    } catch {
      setStatusBanner({
        gameId: currentGameId,
        userId: currentUserId,
        type: "error",
        text: "Something went wrong. Please try again.",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWishlistToggle = () => {
    if (isProcessing) return;
    const result = toggleWishlist(game.id);
    if (result?.requiresAuth) {
      navigate("/login", { state: { from: location } });
    }
  };

  const handleCopyKey = async () => {
    const keyText = ownedEntry?.licenseKey;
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

      setCopiedState({
        gameId: currentGameId,
        userId: currentUserId,
      });

      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopiedState(null);
      }, 2000);
    } catch {
      setStatusBanner({
        gameId: currentGameId,
        userId: currentUserId,
        type: "error",
        text: "Could not copy automatically. Please select and copy the key manually.",
      });
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.topNav}>
        <Link to="/browse" className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Browse</span>
        </Link>
      </div>

      <section className={styles.heroBanner} aria-label={game.title}>
        {bannerSrc && (
          <img
            src={bannerSrc}
            alt={`${game.title} banner`}
            className={styles.bannerImg}
          />
        )}
        <div className={styles.bannerOverlay} aria-hidden="true" />

        <div className={styles.bannerContent}>
          <div className={styles.badgeRow}>
            {genresList.map((genre) => (
              <span key={genre} className={styles.genreBadge}>
                {genre}
              </span>
            ))}
            {game.featured && (
              <span className={styles.featuredBadge}>Featured</span>
            )}
            {game.isFree && (
              <span className={styles.freeBadge}>Free to Play</span>
            )}
            {owned && (
              <span className={styles.ownedPill}>
                <Check size={12} aria-hidden="true" />
                <span>In Library</span>
              </span>
            )}
          </div>

          <h1 className={styles.title}>{game.title}</h1>

          {game.subtitle && <p className={styles.subtitle}>{game.subtitle}</p>}

          {platformsList.length > 0 && (
            <div className={styles.platformRow}>
              {platformsList.map((platform) => (
                <span key={platform} className={styles.platformTag}>
                  <Monitor size={12} aria-hidden="true" />
                  <span>{platform}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className={styles.contentGrid}>
        <div className={styles.mainCol}>
          <section className={styles.infoCard} aria-labelledby="about-heading">
            <h2 id="about-heading" className={styles.sectionHeading}>
              About {game.title}
            </h2>
            <p className={styles.description}>{descriptionText}</p>

            <div className={styles.specsGrid}>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Genre</span>
                <span className={styles.specValue}>
                  {genresList.length > 0 ? genresList.join(", ") : "General"}
                </span>
              </div>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Platforms</span>
                <span className={styles.specValue}>
                  {platformsList.length > 0 ? platformsList.join(" · ") : "PC"}
                </span>
              </div>

              <div className={styles.specItem}>
                <span className={styles.specLabel}>Delivery</span>
                <span className={styles.specValue}>
                  Instant Demo Vault Key
                </span>
              </div>
            </div>
          </section>

          {screenshots.length > 0 && (
            <section
              className={styles.infoCard}
              aria-labelledby="screenshots-heading"
            >
              <h2 id="screenshots-heading" className={styles.sectionHeading}>
                Screenshots
              </h2>
              <div className={styles.screenshotsGrid}>
                {screenshots.map((url, index) => (
                  <img
                    key={`${url}-${index}`}
                    src={url}
                    alt={`${game.title} screenshot ${index + 1}`}
                    loading="lazy"
                    className={styles.screenshotImg}
                  />
                ))}
              </div>
            </section>
          )}

          <div className={styles.demoNotice}>
            <ShieldCheck
              size={18}
              className={styles.demoNoticeIcon}
              aria-hidden="true"
            />
            <p>
              Fenrir Game Vault is a portfolio demonstration. Claiming or
              purchasing a title generates a unique dummy license key (
              <code>FENR-XXXX-XXXX-XXXX</code>) in your library with no real
              charges.
            </p>
          </div>
        </div>

        <aside
          className={styles.purchaseCard}
          aria-label="Purchase and library actions"
        >
          <div className={styles.purchaseHeader}>
            {coverSrc && (
              <img
                src={coverSrc}
                alt={`${game.title} cover`}
                className={styles.coverThumb}
              />
            )}
            <div className={styles.purchaseHeaderText}>
              <h2 className={styles.purchaseTitle}>{game.title}</h2>
              {game.subtitle && (
                <p className={styles.purchaseSubtitle}>{game.subtitle}</p>
              )}
            </div>
          </div>

          <div className={styles.priceBlock}>
            {owned ? (
              <div className={styles.ownedStatusBanner}>
                <Check size={16} aria-hidden="true" />
                <span>Owned in Your Vault</span>
              </div>
            ) : game.isFree ? (
              <div className={styles.priceRow}>
                <span className={styles.freePriceValue}>Free to Play</span>
              </div>
            ) : (
              <div className={styles.priceRow}>
                {numericDiscount > 0 && (
                  <span className={styles.discountTag}>
                    -{numericDiscount}%
                  </span>
                )}
                {showOriginalPrice && (
                  <span className={styles.originalPrice}>
                    ₹{numericOriginalPrice.toLocaleString("en-IN")}
                  </span>
                )}
                <span className={styles.priceValue}>
                  ₹{numericPrice.toLocaleString("en-IN")}
                </span>
              </div>
            )}
          </div>

          {activeStatusBanner && (
            <div
              role={activeStatusBanner.type === "error" ? "alert" : "status"}
              className={`${styles.statusBanner} ${
                activeStatusBanner.type === "success"
                  ? styles.statusSuccess
                  : activeStatusBanner.type === "error"
                    ? styles.statusError
                    : styles.statusInfo
              }`}
            >
              {activeStatusBanner.type === "success" ? (
                <Check
                  size={15}
                  className={styles.statusIcon}
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  size={15}
                  className={styles.statusIcon}
                  aria-hidden="true"
                />
              )}
              <span>{activeStatusBanner.text}</span>
            </div>
          )}

          <div className={styles.actionsStack}>
            {owned ? (
              <Link to="/library" className={styles.libraryBtn}>
                <Library size={16} aria-hidden="true" />
                <span>In Library — Open My Library</span>
              </Link>
            ) : (
              <>
                <button
                  type="button"
                  className={styles.primaryBtn}
                  onClick={handleClaimOrBuy}
                  disabled={isProcessing}
                >
                  {game.isFree ? (
                    <>
                      <Check size={16} aria-hidden="true" />
                      <span>
                        {isProcessing ? "Claiming..." : "Claim Free"}
                      </span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={16} aria-hidden="true" />
                      <span>
                        {isProcessing
                          ? "Processing..."
                          : `Buy Now — ₹${numericPrice.toLocaleString("en-IN")}`}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleWishlistToggle}
                  disabled={isProcessing}
                  aria-pressed={wishlisted}
                  className={`${styles.wishlistBtn} ${
                    wishlisted ? styles.wishlisted : ""
                  }`}
                >
                  <Heart
                    size={16}
                    fill={wishlisted ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                  <span>{wishlisted ? "Wishlisted" : "Add to Wishlist"}</span>
                </button>
              </>
            )}
          </div>

          {owned && ownedEntry?.licenseKey && (
            <div className={styles.keyBox}>
              <div className={styles.keyBoxHeader}>
                <Key size={14} aria-hidden="true" />
                <span className={styles.keyBoxLabel}>Your License Key</span>
              </div>
              <div className={styles.keyRow}>
                <code className={styles.keyCode}>{ownedEntry.licenseKey}</code>
                <button
                  type="button"
                  onClick={handleCopyKey}
                  className={`${styles.copyBtn} ${
                    isKeyCopied ? styles.copyBtnCopied : ""
                  }`}
                >
                  {isKeyCopied ? (
                    <>
                      <Check size={13} aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={13} aria-hidden="true" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className={styles.keyHint}>
                Saved permanently to your account in My Library.
              </p>
            </div>
          )}

          <div className={styles.metaList}>
            <div className={styles.metaRow}>
              <span className={styles.metaLabel}>Catalog ID</span>
              <span className={styles.metaValue}>#{game.id}</span>
            </div>
            <div className={styles.metaRow}>
              <span className={styles.metaLabel}>Status</span>
              <span className={styles.metaValue}>
                {owned
                  ? "In Library"
                  : game.isFree
                    ? "Free to Claim"
                    : "Available"}
              </span>
            </div>
            {owned && formattedPurchaseDate && (
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>Added On</span>
                <span className={styles.metaValue}>
                  {formattedPurchaseDate}
                </span>
              </div>
            )}
          </div>
        </aside>
      </div>

      {relatedData.items.length > 0 && (
        <section
          className={styles.relatedSection}
          aria-labelledby="related-heading"
        >
          <div className={styles.relatedHeader}>
            <h2 id="related-heading" className={styles.relatedTitle}>
              {relatedData.hasSameGenre
                ? "More Like This"
                : "More Games to Explore"}
            </h2>
            <Link to="/browse" className={styles.relatedLink}>
              View all games
            </Link>
          </div>

          <div className={styles.relatedGrid}>
            {relatedData.items.map((relatedGame) => (
              <GameCard key={relatedGame.id} game={relatedGame} />
            ))}
          </div>
        </section>
      )}

      <footer className={styles.footer}>
        Fenrir Game Vault is a portfolio demo. No real games are sold and no
        real payments are processed.
      </footer>
    </div>
  );
};

export default GameDetailPage;
