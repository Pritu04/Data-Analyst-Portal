import { apiFetch } from './authSession';
import {
  CURRICULUM_MODULES,
  DEFAULT_PROGRAM_ID,
  V2_PROGRAM_ID,
} from './curriculumCatalog';

export { CURRICULUM_MODULES, DEFAULT_PROGRAM_ID, V2_PROGRAM_ID };

export async function seedInitialCurriculum(_adminUid: string): Promise<{ seeded: boolean; message: string }> {
  return syncDetailedTextCurriculum(_adminUid);
}

export async function syncDetailedTextCurriculum(
  _adminUid: string
): Promise<{ seeded: boolean; message: string }> {
  return apiFetch<{ seeded: boolean; message: string }>('/api/admin/seed', {
    method: 'POST',
  });
}
