import { Amplify } from 'aws-amplify';
import { cognitoUserPoolsTokenProvider } from 'aws-amplify/auth/cognito';
import { sessionStorage } from 'aws-amplify/utils';

export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

export function configureAmplify(): void {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId: import.meta.env.VITE_USER_POOL_ID,
        userPoolClientId: import.meta.env.VITE_USER_POOL_CLIENT_ID,
      },
    },
  });
  // Isolate Cognito tokens per browser tab so multiple roles can be logged in simultaneously.
  cognitoUserPoolsTokenProvider.setKeyValueStorage(sessionStorage);
}
