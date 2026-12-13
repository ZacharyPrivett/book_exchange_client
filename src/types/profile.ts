// Matches BookExchange.Api.Users.Dtos.UserProfileDto
export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  displayName: string;
  phoneNumber: string | null;
  avatarUrl: string | null;
  age: string | null;
  roles: string[];
  /** False for Google/Microsoft-only accounts, which delete by typing DELETE instead of a password. */
  hasPassword: boolean;
}

// Matches BookExchange.Api.Users.Dtos.BlockedUserDto
export interface BlockedUser {
  userId: string;
  displayName: string;
}

// Matches BookExchange.Api.Users.Entities.ProfileVisibility (serialized as its name)
export type ProfileVisibility = 'Everyone' | 'Friends' | 'OnlyMe';

// Matches BookExchange.Api.Users.Entities.MessagePermission (serialized as its name)
export type MessagePermission = 'Friends' | 'Everyone' | 'Nobody';

// Matches BookExchange.Api.Users.Dtos.UserPrivacySettingsDto
export interface UserPrivacySettings {
  libraryVisibility: ProfileVisibility;
  listingsVisibility: ProfileVisibility;
  reviewsVisibility: ProfileVisibility;
  friendsVisibility: ProfileVisibility;
  messagePermission: MessagePermission;
}

// Matches BookExchange.Api.Users.Dtos.UserSearchResultDto
export interface UserSearchResult {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
}

// Matches BookExchange.Api.Users.Dtos.ProfileLibraryItemDto
export interface ProfileLibraryItem {
  bookCatalogId: number;
  title: string;
  authors: string[];
  coverImageUrl: string | null;
  status: string;
  ownsCopy: boolean;
}

// Matches BookExchange.Api.Users.Dtos.ProfileListingDto
export interface ProfileListing {
  id: number;
  bookCatalogId: number;
  title: string;
  coverImageUrl: string | null;
  conditionName: string;
  createdAt: string;
}

// Matches BookExchange.Api.Users.Dtos.ProfileReviewDto
export interface ProfileReview {
  id: number;
  bookCatalogId: number;
  title: string;
  coverImageUrl: string | null;
  rating: number;
  reviewText: string | null;
  createdAt: string;
}

// Matches BookExchange.Api.Users.Entities.FriendStatus (serialized as its name)
export type FriendStatus = 'None' | 'OutgoingRequest' | 'IncomingRequest' | 'Friends';

// Matches BookExchange.Api.Users.Dtos.ProfileRelationshipDto
export interface ProfileRelationship {
  friendStatus: FriendStatus;
  friendRequestId: number | null;
  isFollowing: boolean;
  followsYou: boolean;
  canMessage: boolean;
}

// Matches BookExchange.Api.Users.Dtos.PublicUserProfileDto. A section is null when the owner has hidden it from you.
// mutualFriends is null when the friends list is hidden from you (or on your own profile).
export interface PublicUserProfile {
  userId: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  isSelf: boolean;
  library: ProfileLibraryItem[] | null;
  listings: ProfileListing[] | null;
  reviews: ProfileReview[] | null;
  mutualFriends: UserSearchResult[] | null;
  relationship: ProfileRelationship;
}

// Matches BookExchange.Api.Users.Dtos.FriendActivityType (serialized as its name)
export type FriendActivityType = 'Listing' | 'Review' | 'Library' | 'Trade';

// Matches BookExchange.Api.Users.Dtos.FriendActivityDto. Detail is the listing notes, review text, or shelf status.
export interface FriendActivity {
  type: FriendActivityType;
  occurredAt: string;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  bookCatalogId: number;
  bookTitle: string;
  coverImageUrl: string | null;
  detail: string | null;
  rating: number | null;
}

// Matches BookExchange.Api.Users.Dtos.FriendRequestDto. userId is the other person.
export interface FriendRequest {
  id: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

// Matches BookExchange.Api.Users.Dtos.FriendRequestsDto
export interface FriendRequests {
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}

// Matches BookExchange.Api.Users.Dtos.UpdateUserPrivacySettingsDto
export type UpdateUserPrivacySettingsRequest = UserPrivacySettings;

// Matches BookExchange.Api.Users.Dtos.UpdateUserProfileDto
export interface UpdateUserProfileRequest {
  firstName: string;
  lastName: string;
  displayName: string;
  phoneNumber: string | null;
  avatarUrl: string | null;
  age: string | null;
}
