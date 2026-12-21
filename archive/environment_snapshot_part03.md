# Frontend environment snapshot - part 03

## Asset inventory
- frontend/assets/images/adaptive-icon.png
- frontend/assets/images/app-image.png
- frontend/assets/images/favicon.png
- frontend/assets/images/icon.png
- frontend/assets/images/partial-react-logo.png
- frontend/assets/images/react-logo.png
- frontend/assets/images/react-logo@2x.png
- frontend/assets/images/react-logo@3x.png
- frontend/assets/images/splash-image.png

## Utility inventory
- frontend/src/utils/storage/
- frontend/src/utils/upload.ts

## Backend requirements observed
- fastapi==0.141.1
- motor==3.7.1

## Environment diagnostic
- SUPABASE_URL: not set in the inspected shell environment.
- SUPABASE_SECRET_KEY: not set in the inspected shell environment.
- A diagnostic Python command attempted to build a REST URL using the missing SUPABASE_URL and stopped with:
  TypeError: unsupported operand type(s) for +: 'NoneType' and 'str'
- No credentials or secret values were included in the supplied output.

## Notes
This is an environment/inventory snapshot, not application source code. The missing environment variables should be configured in the backend deployment environment before running the Supabase connectivity check.