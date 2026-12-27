import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth.js';
import { distinctNumberQuota, lookupLimiter } from '../middleware/rateLimit.js';
import { validateLookup } from '../middleware/validate.js';
import { AppError } from '../utils/errors.js';
/** POST keeps phone numbers out of URLs, browser history and proxy logs. */
export function lookupRoutes(config, lookup, audit) {
    const router = Router();
    router.post('/', requireAuth, requirePermission('lookup'), lookupLimiter(config.LOOKUPS_PER_MINUTE), validateLookup, distinctNumberQuota(config.DISTINCT_NUMBERS_PER_DAY, audit), async (req, res) => {
        const query = req.lookup;
        const entry = {
            event: 'lookup',
            requestId: req.requestId,
            userId: req.user.id,
            subject: audit.pseudonym(query.countryCode + query.number),
        };
        try {
            const response = await lookup(query, req.user);
            audit.log({ ...entry, outcome: 'success', records: response.totalRecords });
            res.json(response);
        }
        catch (error) {
            audit.log({ ...entry, outcome: error instanceof AppError ? error.code : 'INTERNAL' });
            throw error;
        }
    });
    return router;
}
