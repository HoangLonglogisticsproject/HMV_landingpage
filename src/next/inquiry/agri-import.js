import { importRecord, validateImport } from '@/features/agri-imports/contract';
import { intakeAdapter } from './intake';
import { createInquiryService } from './service';

/** The service behind POST /api/agri-import. */
export const importService = env => createInquiryService({ adapter: intakeAdapter('import', env), validate: validateImport, record: importRecord });
