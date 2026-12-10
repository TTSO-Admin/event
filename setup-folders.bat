@echo off
cd /d "%~dp0"

mkdir app 2>nul
mkdir app\api 2>nul
mkdir "app\api\auth\[...nextauth]" 2>nul
mkdir app\api\booking 2>nul
mkdir app\api\admin 2>nul
mkdir app\api\admin\login 2>nul
mkdir app\api\setup 2>nul
mkdir app\login 2>nul
mkdir "app\m\[slug]" 2>nul
mkdir components 2>nul
mkdir lib 2>nul

type nul > package.json
type nul > tsconfig.json
type nul > next.config.js
type nul > postcss.config.js
type nul > tailwind.config.ts
type nul > middleware.ts
type nul > .env.local
type nul > .gitignore
type nul > app\globals.css
type nul > app\layout.tsx
type nul > app\page.tsx
type nul > app\login\page.tsx
type nul > "app\m\[slug]\page.tsx"
type nul > "app\api\auth\[...nextauth]\route.ts"
type nul > app\api\booking\route.ts
type nul > app\api\admin\login\route.ts
type nul > app\api\setup\route.ts
type nul > components\SessionProviderWrapper.tsx
type nul > components\Header.tsx
type nul > components\ModuleTabs.tsx
type nul > components\StatusBadge.tsx
type nul > components\BookingForm.tsx
type nul > components\UserBookingList.tsx
type nul > components\AdminPanel.tsx
type nul > components\AdminLoginPrompt.tsx
type nul > lib\modules.ts
type nul > lib\adminAuth.ts
type nul > lib\sheets.ts
type nul > lib\bookings.ts
type nul > lib\cn.ts
type nul > lib\authOptions.ts

echo.
echo ==== Done. All folders and empty files created. ====
pause