import { GoogleAuth } from 'google-auth-library'

/**
 * Returns a GoogleAuth client that works in both environments:
 *   - Local dev:   uses gcloud ADC or GOOGLE_APPLICATION_CREDENTIALS file path
 *   - Vercel/prod: uses GOOGLE_SA_KEY env var containing the full service-account JSON
 */
export function getGoogleAuth() {
  const scopes = ['https://www.googleapis.com/auth/cloud-platform']

  const saKey = process.env.GOOGLE_SA_KEY
  if (saKey) {
    const credentials = JSON.parse(saKey)
    return new GoogleAuth({ credentials, scopes })
  }

  return new GoogleAuth({ scopes })
}
