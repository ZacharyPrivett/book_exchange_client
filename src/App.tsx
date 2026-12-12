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
import { UserProfile } from './pages/UserProfile';
import { UserSearch } from './pages/UserSearch';
import { Friends } from './pages/Friends';
import { Messages } from './pages/Messages';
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
          <Route
            path="/users"
            element={
              <ProtectedRoute>
                <UserSearch />
              </ProtectedRoute>
            }
          />
          <Route
            path="/friends"
            element={
              <ProtectedRoute>
                <Friends />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/:userId"
            element={
              <ProtectedRoute>
                <UserProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages"
            element={
              <ProtectedRoute>
                <Messages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages/:userId"
            element={
              <ProtectedRoute>
                <Messages />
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
