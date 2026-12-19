import { Search, X } from "lucide-react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import styles from "./TopBar.module.css";

const TopBar = ({ searchQuery = "", onSearchChange = () => {} }) => {
  const { user, demoLogin, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className={styles.topBar}>
      <div className={styles.searchBox}>
        <Search size={18} className={styles.searchIcon} aria-hidden="true" />
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Search games"
          aria-label="Search games"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {searchQuery && (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
          >
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className={styles.authActions}>
        {user ? (
          <button
            type="button"
            className={styles.logoutBtn}
            onClick={() => logout()}
          >
            Log Out
          </button>
        ) : (
          <>
            <button
              type="button"
              className={styles.demoBtn}
              onClick={() => demoLogin()}
            >
              Demo Login
            </button>
            <button
              type="button"
              className={styles.loginBtn}
              onClick={() => navigate("/login")}
            >
              Log In
            </button>
          </>
        )}
      </div>
    </header>
  );
};

export default TopBar;
