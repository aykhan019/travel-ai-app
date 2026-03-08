import {supabase} from '../lib/supabase';

export function generateHandle(fullName: string): string {
  const base =
    fullName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'user';

  const useFourDigits = Math.random() < 0.5;
  const suffix = useFourDigits
    ? Math.floor(1000 + Math.random() * 9000).toString()
    : Math.floor(100 + Math.random() * 900).toString();

  return `@${base}${suffix}`;
}

export async function generateUniqueHandle(
  fullName: string,
  maxRetries = 5,
): Promise<string> {
  for (let i = 0; i < maxRetries; i++) {
    const handle = generateHandle(fullName);
    const {data} = await supabase
      .from('profiles')
      .select('id')
      .eq('handle', handle)
      .maybeSingle();

    if (!data) return handle;
  }

  const base =
    fullName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '') || 'user';
  return `@${base}${Date.now().toString(36)}`;
}
