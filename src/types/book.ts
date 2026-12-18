// Matches BookExchange.Api.Books.Dtos.BookSearchResultSource
export const BookSearchResultSource = {
  Local: 0,
  GoogleBooks: 1,
  Manual: 2,
} as const;
export type BookSearchResultSource = (typeof BookSearchResultSource)[keyof typeof BookSearchResultSource];

// Matches BookExchange.Api.Books.Dtos.BookSearchResultDto
export interface BookSearchResult {
  catalogId: number | null;
  googleBooksId: string | null;
  title: string;
  authors: string[];
  categories: string[];
  publisher: string | null;
  publishedYear: number | null;
  pageCount: number | null;
  coverImageUrl: string | null;
  description: string | null;
  isbn10: string | null;
  isbn13: string | null;
  source: BookSearchResultSource;
}

// Matches BookExchange.Api.Books.Dtos.ConditionDto
export interface Condition {
  id: number;
  name: string;
}

// Matches BookExchange.Api.Books.Dtos.GenreDto
export interface Genre {
  id: number;
  name: string;
}

// Matches BookExchange.Api.Books.Dtos.CreateListingDto
export interface CreateListingRequest {
  catalogId: number;
  conditionId: number;
  notes?: string | null;
}

// Matches BookExchange.Api.Books.Dtos.ListingDetailsDto
export interface ListingDetails {
  id: number;
  catalogId: number;
  title: string;
  authors: string[];
  genres: string[];
  publisher: string | null;
  publishedYear: number | null;
  pageCount: number | null;
  coverImageUrl: string | null;
  description: string | null;
  conditionName: string;
  status: string;
  notes: string | null;
  ownerId: string;
  ownerDisplayName: string;
  createdAt: string;
  /** True when the authenticated caller owns this listing. */
  isOwner: boolean;
}

// Matches BookExchange.Api.Books.Dtos.UpdateListingDto. Status is not editable through the
// API anymore (it follows the trade lifecycle; owners take a listing down via DELETE /books/{id}).
export interface UpdateListingRequest {
  notes?: string | null;
  conditionId?: number;
}

// Matches BookExchange.Api.Books.Dtos.ListingSummaryDto
export interface ListingSummary {
  id: number;
  catalogId: number;
  title: string;
  authors: string[];
  coverImageUrl: string | null;
  conditionName: string;
  status: string;
  genres: string[];
  ownerId: string;
  ownerDisplayName: string;
  createdAt: string;
}

// Matches BookExchange.Api.Books.Entities.ShelfStatus names. The API returns the name as a
// string and accepts either the name or the number when sending.
export const ShelfStatus = {
  WantToRead: 'WantToRead',
  CurrentlyReading: 'CurrentlyReading',
  Read: 'Read',
} as const;
export type ShelfStatus = (typeof ShelfStatus)[keyof typeof ShelfStatus];

// Matches BookExchange.Api.Books.Dtos.LibraryEntryDto
export interface LibraryEntry {
  id: number;
  bookCatalogId: number;
  title: string;
  authors: string[];
  coverImageUrl: string | null;
  status: ShelfStatus;
  /** False when the user has read the book but doesn't hold a copy, e.g. one received in a trade. */
  ownsCopy: boolean;
  createdAt: string;
  updatedAt: string | null;
}

// Matches BookExchange.Api.Books.Dtos.AddBookToLibraryDto
export interface AddToLibraryRequest {
  catalogId?: number | null;
  googleBooksId?: string | null;
  status: ShelfStatus;
}

// Matches BookExchange.Api.Books.Dtos.AddManualBookToLibraryDto
export interface AddManualBookToLibraryRequest {
  title: string;
  authors: string[];
  genres?: string[] | null;
  publisher?: string | null;
  publishedYear?: number | null;
  pageCount?: number | null;
  coverImageUrl?: string | null;
  description?: string | null;
  isbn10?: string | null;
  isbn13?: string | null;
  status: ShelfStatus;
}

// Matches BookExchange.Api.Books.Dtos.BookListingDto
export interface BookListing {
  id: number;
  conditionName: string;
  notes: string | null;
  ownerId: string;
  ownerDisplayName: string;
  createdAt: string;
  isOwner: boolean;
}

// Matches BookExchange.Api.Books.Dtos.BookDetailsDto
export interface BookDetails {
  catalogId: number;
  title: string;
  authors: string[];
  genres: string[];
  publisher: string | null;
  publishedYear: number | null;
  pageCount: number | null;
  coverImageUrl: string | null;
  description: string | null;
  /** 0-10 scale, null when nobody has reviewed the book yet. */
  averageRating: number | null;
  reviewCount: number;
  /** The caller's shelf status for this book, null if not in their library. */
  myShelfStatus: ShelfStatus | null;
  listings: BookListing[];
}

// Matches BookExchange.Api.Books.Dtos.ReviewDto
export interface Review {
  id: number;
  bookCatalogId: number;
  /** 0.0-10.0, one decimal place. */
  rating: number;
  reviewText: string | null;
  reviewerId: string;
  reviewerDisplayName: string;
  createdAt: string;
  updatedAt: string | null;
  isOwner: boolean;
}

// Matches BookExchange.Api.Books.Dtos.CreateReviewDto
export interface CreateReviewRequest {
  rating: number;
  reviewText?: string | null;
}

// Matches BookExchange.Api.Books.Dtos.UpdateReviewDto
export interface UpdateReviewRequest {
  rating?: number;
  reviewText?: string | null;
}
