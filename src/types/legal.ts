// Matches BookExchange.Api.Legal.Dtos.LegalStatusDto
export interface LegalStatus {
  currentTermsVersion: string;
  currentPrivacyVersion: string;
  acceptedTermsVersion: string | null;
  acceptedPrivacyVersion: string | null;
  needsAcceptance: boolean;
}

// Matches BookExchange.Api.Legal.Entities.AcceptanceSource. Signup acceptance is recorded by registering.
export type AcceptanceSource = 'FinishSetup' | 'ReAccept';

// Matches BookExchange.Api.Legal.Dtos.AcceptLegalDto
export interface AcceptLegalRequest {
  termsVersion: string;
  privacyVersion: string;
  source: AcceptanceSource;
}
