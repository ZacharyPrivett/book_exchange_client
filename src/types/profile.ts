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
}

// Matches BookExchange.Api.Users.Dtos.UpdateUserProfileDto
export interface UpdateUserProfileRequest {
  firstName: string;
  lastName: string;
  displayName: string;
  phoneNumber: string | null;
  avatarUrl: string | null;
  age: string | null;
}
