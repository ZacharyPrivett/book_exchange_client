export interface LoginRequest {
    email: string;
    password: string;
    rememberMe?: boolean;
}

export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    userId: string;
    email: string;
    displayName: string;
    roles: string[];
}

export interface User {
    userId: string;
    email: string;
    displayName: string;
    roles: string[];
    /** Set for Google/Microsoft accounts that still need age and name details before using the app. */
    needsAccountSetup?: boolean;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  displayName: string;
  age: string;
  phoneNumber?: string;
  /** Version of the Terms of Service the user agreed to; the backend should store it with the account. */
  termsVersion: string;
}

export interface RegisterFormData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  displayName: string;
  age: string;
  phoneNumber: string;
}

export interface FormErrors {
  email?: string;
  password?: string;
  confirmPassword?: string;
  firstName?: string;
  lastName?: string;
  displayName?: string;
  age?: string;
  acceptTerms?: string;
  general?: string;
}