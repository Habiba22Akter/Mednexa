# Mednexa Client

The client is a Next.js App Router application for the Mednexa specialist-care platform. The current landing page includes a backend health indicator; doctor listing and booking pages are planned features.

## Local setup

```powershell
cd client
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Set `NEXT_PUBLIC_API_URL` in `.env.local` to the server API base URL, normally `http://localhost:5001/api`.

## Backend API currently available

The backend uses the official MongoDB Node.js driver. `GET /doctors` supports department, location, consultation-fee range, sorting, and pagination. The client API base URL already targets the backend; doctor search UI is not implemented yet.

Example request:

```text
http://localhost:5001/api/doctors?department=Cardiology&location=Dhaka&minFee=500&maxFee=1500&page=1&limit=10&sortBy=rating&sortOrder=desc
```

Read [the server README](../server/README.md) for backend setup, MongoDB configuration, and the complete query contract.

## Validation

```powershell
npm run lint
```

## Rendering

Cache Components are enabled. The homepage caches its copyright year so prerendering does not depend on the current time.

## Next.js scaffold reference

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.




<!-- …or create a new repository on the command line
echo "# Mednexa" >> README.md
git init
git add README.md
git commit -m "first commit"
git branch -M main
git remote add origin https://github.com/Habiba22Akter/Mednexa.git
git push -u origin main
…or push an existing repository from the command line
git remote add origin https://github.com/Habiba22Akter/Mednexa.git
git branch -M main
git push -u origin main -->