import { Compass, LayoutGrid, Library, Heart } from "lucide-react";
import { Link, NavLink } from "react-router";
import { useAuth } from "../context/AuthContext";
import styles from "./SideBar.module.css";

const navLinks = [
  { id: "discover", to: "/", label: "Discover", icon: Compass, end: true },
  { id: "browse", to: "/browse", label: "Browse", icon: LayoutGrid, end: false },
  { id: "library", to: "/library", label: "My Library", icon: Library, end: false },
  { id: "wishlist", to: "/wishlist", label: "Wishlist", icon: Heart, end: false },
];

const SideBar = () => {
  const { user, wishlistIds, ownedGames } = useAuth();

  const displayName = user?.name?.trim() || user?.username?.trim() || "Player";
  const avatarLetter = displayName.charAt(0).toUpperCase();

  const getBadgeCount = (id) => {
    if (!user) return 0;
    if (id === "library") return ownedGames.length;
    if (id === "wishlist") return wishlistIds.length;
    return 0;
  };

  return (
    <aside className={styles.sideBar}>
      <div>
        <Link to="/" className={styles.brand}>
          <span className={styles.logo}>FENRIR</span>
          <span className={styles.subtitle}>GAME VAULT</span>
        </Link>

        <nav className={styles.nav} aria-label="Main navigation">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const count = getBadgeCount(item.id);

            return (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive
                    ? `${styles.navItem} ${styles.active}`
                    : styles.navItem
                }
              >
                <Icon size={18} className={styles.navIcon} aria-hidden="true" />
                <span>{item.label}</span>
                {count > 0 && <span className={styles.badge}>{count}</span>}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <Link to={user ? "/library" : "/login"} className={styles.profile}>
        {user ? (
          <>
            <div className={styles.avatar}>{avatarLetter}</div>
            <span className={styles.userName}>{displayName}</span>
          </>
        ) : (
          <span className={styles.guestText}>Not signed in</span>
        )}
      </Link>
    </aside>
  );
};

export default SideBar;
