import { importRecord, validateImport } from '@/features/agri-imports/contract';
import { intakeService } from './intake';

/** The service behind POST /api/agri-import. */
export const importService = env => intakeService('import', env, { validate: validateImport, record: importRecord });
