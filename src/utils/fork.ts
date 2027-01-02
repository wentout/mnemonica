'use strict';

import {
	getProps, Props 
} from '../api/types/Props';
import { InstanceCreator } from '../api/types/InstanceCreator';
import { gatherLazyDefinition } from '../api/types/lazyDefinition';
import TypesUtils from '../api/utils/index';
import type { ForkInvoker } from '../types';

const { reflectPrimitiveWrappers } = TypesUtils;

export const fork = <T extends object>(instance: T): ForkInvoker<T> => {

	const props = getProps(instance) as Props;

	const {
		__type__: type,
		__collection__: collection,
		__parent__: existentInstance,
		__args__,
		__self__,
	} = props;

	const {
		isSubType,
		TypeName
	} = type;

	const result = function (this: object | void, ...forkArgs: unknown[]) {

		let forked;
		const Constructor = isSubType ?
			existentInstance :
			collection;

		const args = forkArgs.length ? forkArgs : __args__;


		if (this === __self__ || this === undefined) {
			if (isSubType) {
				gatherLazyDefinition(type, existentInstance);
				forked = new InstanceCreator(
					type,
					existentInstance,
					args
				);
			} else {
				// Root names are unique in their collection; subtypes above use
				// their exact descriptor so cousins can never be substituted.
				// @ts-expect-error -- collection lookup is dynamically indexed
				forked = new (Constructor[ TypeName ])(...args);
			}
		} else {
			// fork.call ? let's do it !
			const wrappedInstance = reflectPrimitiveWrappers(this);
			gatherLazyDefinition(type, wrappedInstance);
			forked = new InstanceCreator(
				type,
				wrappedInstance,
				args
			);
		}

		const forkResult = forked as T;
		return forkResult;

	};
	return result;

};
