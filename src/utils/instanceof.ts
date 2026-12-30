'use strict';

import {
	getTypeForConstructor,
	hasTypeBrand
} from '../api/types/typeIdentity';

// Brand-only counterpart of the nominal (brand + name) `instanceof` operator.
// Checks that the constructor's exact type brand exists in the instance's
// lineage without reading any constructor's `.name`.
export const instanceOf = (instance: unknown, Constructor: unknown): boolean => {
	if (typeof Constructor !== 'function') {
		return false;
	}
	const type = getTypeForConstructor(Constructor);
	if (type === undefined) {
		return false;
	}
	const result = hasTypeBrand(instance, type);
	return result;
};
