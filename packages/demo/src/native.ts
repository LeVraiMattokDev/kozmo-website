export const isNativeDesktop = (): boolean => false;

export function bootstrapLocalCore(): Promise<{
  baseUrl: string;
  token: string;
} | null> {
  return Promise.resolve(null);
}
