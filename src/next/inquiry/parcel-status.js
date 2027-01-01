import { statusRecord, validateStatus } from '@/features/parcel-status/contract';
import { intakeService } from './intake';

/** The service behind POST /api/parcel-status: a customer's question about a parcel, for the logistics sheet and channel. */
export const statusService = env => intakeService('status', env, { validate: validateStatus, record: statusRecord });
