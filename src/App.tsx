import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Dashboard } from './pages/Dashboard';
import { AddBook } from './pages/AddBook';
import { BrowseBooks } from './pages/BrowseBooks';
import { ListingDetailsPage } from './pages/ListingDetailsPage';
import { Book } from './pages/Book';
import { Profile } from './pages/Profile';
import OAuthCallback from './components/OAuthCallback';
import { TradeChatProvider } from './contexts/TradeChatProvider';
import { TradeChatDock } from './components/TradeChatDock';


function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TradeChatProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/auth/callback" element={<OAuthCallback />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/books"
            element={
              <ProtectedRoute>
                <BrowseBooks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/books/add"
            element={
              <ProtectedRoute>
                <AddBook />
              </ProtectedRoute>
            }
          />
          <Route
            path="/books/:id"
            element={
              <ProtectedRoute>
                <ListingDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/book/:catalogId"
            element={
              <ProtectedRoute>
                <Book />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
        </Routes>
        <TradeChatDock />
        </TradeChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
