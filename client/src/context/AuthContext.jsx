import { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext(null);

const STORAGE_KEYS = {
  USERS: "fenrir_users",
  SESSION: "fenrir_session",
  USER_DATA: "fenrir_user_data",
};

const DEMO_USER = {
  id: "demo-user",
  name: "Demo User",
  username: "demouser",
  email: "demo@fenrir.local",
  isDemo: true,
};

const KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    //Ignore storage quota or private-mode errors
  }
};

const removeStorage = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    //ignore storage errors
  }
};

const generateLicenseKey = (existingKeys) => {
  const makeSegment = () => {
    const bytes = new Uint8Array(4);

    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 4; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }

    return Array.from(bytes, (b) => KEY_CHARS[b % KEY_CHARS.length]).join("");
  };

  let key;
  do {
    key = `FENR-${makeSegment()}-${makeSegment()}-${makeSegment()}`;
  } while (existingKeys.has(key));

  return key;
};

export const AuthProvider = ({ children }) => {
  const [users, setUsers] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.USERS, []);
    return Array.isArray(saved) ? saved : [];
  });

  const [user, setUser] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.SESSION, null);
    return saved && typeof saved === "object" && saved.id ? saved : null;
  });

  const [vaultByUser, setVaultByUser] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.USER_DATA, {});
    return saved && typeof saved === "object" && !Array.isArray(saved)
      ? saved
      : {};
  });

  useEffect(() => {
    writeStorage(STORAGE_KEYS.USERS, users);
  }, [users]);

  useEffect(() => {
    if (user) {
      writeStorage(STORAGE_KEYS.SESSION, user);
    } else {
      removeStorage(STORAGE_KEYS.SESSION);
    }
  }, [user]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.USER_DATA, vaultByUser);
  }, [vaultByUser]);

  const activeVault = user ? vaultByUser[user.id] : null;
  const wishlistIds = Array.isArray(activeVault?.wishlistIds)
    ? activeVault.wishlistIds
    : [];

  const ownedGames = Array.isArray(activeVault?.ownedGames)
    ? activeVault.ownedGames
    : [];

  const isWishlisted = (gameId) => {
    if (gameId == null) return false;
    const idStr = String(gameId);
    return wishlistIds.some((id) => String(id) === idStr);
  };

  const isOwned = (gameId) => {
    if (gameId == null) return false;
    const idStr = String(gameId);
    return ownedGames.some((item) => String(item?.gameId) === idStr);
  };

  const register = (username, email, password) => {
    const cleanUsername = String(username || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const rawPassword = String(password || "");

    if (!cleanUsername || !cleanEmail || !rawPassword) {
      return { ok: false, error: "Please fill in all the fields" };
    }

    if (cleanUsername.length < 3 || cleanUsername.length > 20) {
      return {
        ok: false,
        error: "Username must be between 3 and 20 characters.",
      };
    }

    if (!/^[a-zA-Z0-9_]+$/.test(cleanUsername)) {
      return {
        ok: false,
        error: "Username can only contain letters, numbers, and underscores.",
      };
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: "Please enter a valid email address." };
    }

    if (rawPassword !== rawPassword.trim()) {
      return {
        ok: false,
        error: "Password cannot start or end with spaces.",
      };
    }

    if (rawPassword.length < 8) {
      return {
        ok: false,
        error: "Password must be at least 8 characters.",
      };
    }

    if (!/[A-Za-z]/.test(rawPassword) || !/\d/.test(rawPassword)) {
      return {
        ok: false,
        error: "Password must include at least one letter and one number.",
      };
    }

    const normalizedUsername = cleanUsername.toLowerCase();

    const isDemoTaken =
      normalizedUsername === DEMO_USER.username.toLowerCase() ||
      cleanEmail === DEMO_USER.email.toLowerCase();

    const alreadyExists =
      isDemoTaken ||
      users.some(
        (account) =>
          account?.email?.toLowerCase() === cleanEmail ||
          account?.username?.toLowerCase() === normalizedUsername,
      );

    if (alreadyExists) {
      return { ok: false, error: "User already exists" };
    }

    const newId =
      typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const newAccount = {
      id: newId,
      name: cleanUsername,
      username: cleanUsername,
      email: cleanEmail,
      password: rawPassword,
    };

    const publicUser = {
      id: newAccount.id,
      name: newAccount.name,
      username: newAccount.username,
      email: newAccount.email,
      isDemo: false,
    };

    setUsers((prev) => [...prev, newAccount]);
    setUser(publicUser);

    return { ok: true, user: publicUser };
  };

  const login = (identifier, password) => {
    const cleanIdentifier = String(identifier || "").trim().toLowerCase();
    const rawPassword = String(password || "");

    if (!cleanIdentifier || !rawPassword) {
      return {
        ok: false,
        error: "Please enter your email or username and password.",
      };
    }

    const matchedAccount = users.find(
      (account) =>
        account?.email?.toLowerCase() === cleanIdentifier ||
        account?.username?.toLowerCase() === cleanIdentifier,
    );

    if (!matchedAccount || matchedAccount.password !== rawPassword) {
      return { ok: false, error: "Invalid email/username or password." };
    }

    const publicUser = {
      id: matchedAccount.id,
      name: matchedAccount.name,
      username: matchedAccount.username,
      email: matchedAccount.email,
      isDemo: false,
    };

    setUser(publicUser);
    return { ok: true, user: publicUser };
  };
  const demoLogin = () => {
    setUser(DEMO_USER);
    return { ok: true, user: DEMO_USER };
  };

  const logout = () => {
    setUser(null);
  };

  const toggleWishlist = (gameId) => {
    if (!user) {
      return { ok: false, requiresAuth: true };
    }

    if (gameId == null) {
      return { ok: false };
    }

    const idStr = String(gameId);

    setVaultByUser((prev) => {
      const current = prev[user.id] || { wishlistIds: [], ownedGames: [] };
      const currentWishlist = Array.isArray(current.wishlistIds)
        ? current.wishlistIds
        : [];

      const exists = currentWishlist.some((id) => String(id) === idStr);

      return {
        ...prev,
        [user.id]: {
          wishlistIds: exists
            ? currentWishlist.filter((id) => String(id) !== idStr)
            : [...currentWishlist, idStr],
          ownedGames: Array.isArray(current.ownedGames)
            ? current.ownedGames
            : [],
        },
      };
    });

    return { ok: true };
  };

  const claimOrBuyGame = (gameId) => {
    if (!user) {
      return { ok: false, requiresAuth: true, error: "Please log in first." };
    }

    if (gameId == null) {
      return { ok: false, error: "Invalid game." };
    }

    const idStr = String(gameId);
    const existingEntry = ownedGames.find(
      (item) => String(item?.gameId) === idStr,
    );

    if (existingEntry) {
      return { ok: false, alreadyOwned: true, entry: existingEntry };
    }

    const existingKeys = new Set(
      Object.values(vaultByUser).flatMap((vault) =>
        Array.isArray(vault?.ownedGames)
          ? vault.ownedGames.map((item) => item?.licenseKey).filter(Boolean)
          : [],
      ),
    );

    const newEntry = {
      gameId: idStr,
      licenseKey: generateLicenseKey(existingKeys),
      purchasedAt: new Date().toISOString(),
    };

    setVaultByUser((prev) => {
      const current = prev[user.id] || { wishlistIds: [], ownedGames: [] };
      const currentOwned = Array.isArray(current.ownedGames)
        ? current.ownedGames
        : [];

      if (currentOwned.some((item) => String(item?.gameId) === idStr)) {
        return prev;
      }

      const currentWishlist = Array.isArray(current.wishlistIds)
        ? current.wishlistIds
        : [];

      return {
        ...prev,
        [user.id]: {
          wishlistIds: currentWishlist.filter((id) => String(id) !== idStr),
          ownedGames: [...currentOwned, newEntry],
        },
      };
    });

    return { ok: true, entry: newEntry };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        wishlistIds,
        ownedGames,
        isWishlisted,
        isOwned,
        register,
        login,
        demoLogin,
        logout,
        toggleWishlist,
        claimOrBuyGame,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
};
