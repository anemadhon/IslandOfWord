import { IslandMap } from '@/components/island/IslandMap';

async function checkRustApi(): Promise<string> {
  const apiUrl =
    process.env.BACKEND_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:4000';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 800);
    const res = await fetch(`${apiUrl}/api/v1/health`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) return 'Rust Online';
  } catch {
    // Offline-first fallback when API isn't running yet
  }
  return 'Mode Offline';
}

export default async function HomePage() {
  const apiStatus = await checkRustApi();
  return <IslandMap initialApiStatus={apiStatus} />;
}
