# Wedding Invitation Platform

A global, hybrid SaaS and custom-design platform for digital wedding invitations.

## Stack

- Next.js 16 App Router, React 19, TypeScript (strict)
- Tailwind CSS 4, shadcn/ui-ready component structure, Lucide React
- Supabase Auth, PostgreSQL, Storage, and Row Level Security
- Zod, React Hook Form, GSAP
- Netlify deployment target

## Development

1. Use Node.js 20.9 or newer.
2. Copy `.env.example` to `.env.local` and add your Supabase project URL and anon/publishable key when the project is ready.
3. Install dependencies with `npm install`.
4. Run `npm run dev`.
5. Run `npm run lint` and `npm run typecheck` before committing.

No database migrations are included in this foundation commit. Supabase project identity and environment must be confirmed before migrations or production integration are configured.

## Deployment

Connect this GitHub repository to Netlify. Netlify's managed Next.js adapter handles the App Router deployment. Configure the environment variables in the Netlify site settings before enabling authenticated features.
