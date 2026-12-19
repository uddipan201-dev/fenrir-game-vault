import { useState } from "react";
import { Routes, Route, Outlet, Navigate } from "react-router";
import SideBar from "./components/SideBar";
import TopBar from "./components/TopBar";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import BrowsePage from "./pages/BrowsePage";
import GameDetailPage from "./pages/GameDetailPage";
import LibraryPage from "./pages/LibraryPage";
import WishlistPage from "./pages/WishlistPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import { mockGames } from "./data/mockGames";

const StoreLayout = ({ searchQuery, onSearchChange }) => {
  return (
    <div className="appLayout">
      <SideBar />

      <div className="mainArea">
        <TopBar searchQuery={searchQuery} onSearchChange={onSearchChange} />

        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

const App = () => {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <Routes>
      <Route
        element={
          <StoreLayout
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        }
      >
        <Route
          path="/"
          element={<HomePage games={mockGames} searchQuery={searchQuery} />}
        />
        <Route
          path="/browse"
          element={
            <BrowsePage
              games={mockGames}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery("")}
            />
          }
        />
        <Route
          path="/game/:id"
          element={<GameDetailPage games={mockGames} />}
        />
        <Route
          path="/library"
          element={
            <ProtectedRoute>
              <LibraryPage
                games={mockGames}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery("")}
              />
            </ProtectedRoute>
          }
        />
        <Route
          path="/wishlist"
          element={
            <ProtectedRoute>
              <WishlistPage
                games={mockGames}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery("")}
              />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
