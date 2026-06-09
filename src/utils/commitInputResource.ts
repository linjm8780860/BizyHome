import { clientFetch } from '@/utils/clientFetch';

export async function commitInputResourceWebapp(
  object_key: string,
  source: string,
  name: string
): Promise<void> {
  try {
    await clientFetch('/special/commit_input_resource', {
      method: 'POST',
      body: { source, object_key, name },
    });
  } catch (e) {
    console.warn('commit_input_resource failed:', e);
  }
}
