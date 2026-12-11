import type {
  AddManualBookToLibraryRequest,
  AddToLibraryRequest,
  BookDetails,
  BookSearchResult,
  Condition,
  CreateListingRequest,
  CreateReviewRequest,
  Genre,
  LibraryEntry,
  ListingDetails,
  ListingSummary,
  Review,
  ShelfStatus,
  UpdateListingRequest,
  UpdateReviewRequest,
} from '../types/book';
import api from './api';

export const bookService = {
  searchBooks: async (query: string): Promise<BookSearchResult[]> => {
    const response = await api.get<BookSearchResult[]>('/books/search', {
      params: { q: query },
    });
    return response.data;
  },

  getConditions: async (): Promise<Condition[]> => {
    const response = await api.get<Condition[]>('/conditions');
    return response.data;
  },

  getGenres: async (): Promise<Genre[]> => {
    const response = await api.get<Genre[]>('/genres');
    return response.data;
  },

  createListing: async (dto: CreateListingRequest): Promise<ListingDetails> => {
    const response = await api.post<ListingDetails>('/books', dto);
    return response.data;
  },

  getMyListings: async (): Promise<ListingSummary[]> => {
    const response = await api.get<ListingSummary[]>('/books/mine');
    return response.data;
  },

  getAllListings: async (): Promise<ListingSummary[]> => {
    const response = await api.get<ListingSummary[]>(`/books`);
    return response.data;
  },

  getListingDetails: async (id: string): Promise<ListingDetails> => {
    const response = await api.get<ListingDetails>(`/books/${encodeURIComponent(id)}`);
    return response.data;
  },

  updateListing: async (id: string, dto: UpdateListingRequest): Promise<ListingDetails> => {
    const response = await api.patch<ListingDetails>(`/books/${encodeURIComponent(id)}`, dto);
    return response.data;
  },

  /** Takes down one of the caller's Available listings (soft delete). */
  removeListing: async (id: string): Promise<void> => {
    await api.delete(`/books/${encodeURIComponent(id)}`);
  },

  getBookDetails: async (catalogId: string): Promise<BookDetails> => {
    const response = await api.get<BookDetails>(`/catalog/${encodeURIComponent(catalogId)}`);
    return response.data;
  },

  getMyLibrary: async (): Promise<LibraryEntry[]> => {
    const response = await api.get<LibraryEntry[]>('/catalog/library/mine');
    return response.data;
  },

  /** Adds a search result to the library, or updates its shelf status if it's already there. */
  addToLibrary: async (dto: AddToLibraryRequest): Promise<LibraryEntry> => {
    const response = await api.post<LibraryEntry>('/catalog/library', dto);
    return response.data;
  },

  addManualBookToLibrary: async (dto: AddManualBookToLibraryRequest): Promise<LibraryEntry> => {
    const response = await api.post<LibraryEntry>('/catalog/manual', dto);
    return response.data;
  },

  /** Adds a catalog book to the library, or updates its shelf status if it's already there. */
  setShelfStatus: async (catalogId: number, status: ShelfStatus): Promise<LibraryEntry> =>
    bookService.addToLibrary({ catalogId, status }),

  removeFromLibrary: async (catalogId: number): Promise<void> => {
    await api.delete(`/catalog/${catalogId}/library`);
  },

  /** Sets whether the caller holds a copy of a book in their library (e.g. false for one received in a trade). */
  setOwnsCopy: async (catalogId: number, ownsCopy: boolean): Promise<LibraryEntry> => {
    const response = await api.patch<LibraryEntry>(`/catalog/${catalogId}/library`, { ownsCopy });
    return response.data;
  },

  getReviews: async (catalogId: number): Promise<Review[]> => {
    const response = await api.get<Review[]>(`/catalog/${catalogId}/reviews`);
    return response.data;
  },

  createReview: async (catalogId: number, dto: CreateReviewRequest): Promise<Review> => {
    const response = await api.post<Review>(`/catalog/${catalogId}/reviews`, dto);
    return response.data;
  },

  updateReview: async (catalogId: number, reviewId: number, dto: UpdateReviewRequest): Promise<Review> => {
    const response = await api.patch<Review>(`/catalog/${catalogId}/reviews/${reviewId}`, dto);
    return response.data;
  },

  deleteReview: async (catalogId: number, reviewId: number): Promise<void> => {
    await api.delete(`/catalog/${catalogId}/reviews/${reviewId}`);
  },
};
