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
import { Trades } from './pages/Trades';
import { FinishSetup } from './pages/FinishSetup';
import { AcceptTerms } from './pages/AcceptTerms';
import { Terms } from './pages/Terms';
import { Privacy } from './pages/Privacy';
import OAuthCallback from './components/OAuthCallback';
import { ChatDockProvider } from './contexts/ChatDockProvider';
import { FriendRequestProvider } from './contexts/FriendRequestProvider';
import { MessageChatProvider } from './contexts/MessageChatProvider';
import { TradeChatProvider } from './contexts/TradeChatProvider';
import { ChatDock } from './components/ChatDock';
import { FriendRequestToast } from './components/FriendRequestToast';


function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FriendRequestProvider>
        <ChatDockProvider>
        <MessageChatProvider>
        <TradeChatProvider>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/auth/callback" element={<OAuthCallback />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route
            path="/finish-setup"
            element={
              <ProtectedRoute>
                <FinishSetup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/accept-terms"
            element={
              <ProtectedRoute>
                <AcceptTerms />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/listings"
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
            path="/trades"
            element={
              <ProtectedRoute>
                <Trades />
              </ProtectedRoute>
            }
          />
        </Routes>
        <ChatDock />
        <FriendRequestToast />
        </TradeChatProvider>
        </MessageChatProvider>
        </ChatDockProvider>
        </FriendRequestProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
