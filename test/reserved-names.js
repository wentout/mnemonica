'use strict';

const { expect } = require('chai');

const { createTypesCollection, errors } = require('..');

// The Mnemosyne proxy keeps a list of reserved names (staticProps) that
// must never be resolved as subtype constructors: builtins, promise
// assimilation ('then'), mocha/chai probes ('inspect', 'showDiff'),
// EventEmitter methods, and the old auto-injected instance method names.
// The builtin half of this suite enumerates the ACTUAL Object.prototype
// and Function.prototype members — a new engine builtin lands here
// automatically. The tooling half is a deliberately pinned regression
// list: it mirrors staticProps by hand as a convention, not an enforced
// check — keeping the two lists in sync is review discipline, and the
// defense-in-depth note below explains what the suite can and cannot
// prove (reviewer's catch: bionic).
module.exports = function () {

	describe('reserved names never resolve as subtype constructors', () => {

		const collection = createTypesCollection();
		const ReservedRoot = collection.define('ReservedRoot', function () { });
		ReservedRoot.define('ReservedSub', function () { });
		const instance = new ReservedRoot();
		const subInstance = new instance.ReservedSub();

		const builtinNames = [
			...Object.getOwnPropertyNames(Object.prototype),
			...Object.getOwnPropertyNames(Function.prototype),
			// 'prototype' lives on functions themselves, not on either
			// prototype object, so the enumeration above misses it
			'prototype',
		];

		const toolingNames = [
			// promise assimilation + mocha/chai
			'then', 'inspect', 'showDiff',
			// errors
			'stack', 'message', 'domain',
			// EventEmitter
			'on', 'once', 'off',
			// former auto-injected instance methods
			'extract', 'pick', 'parent', 'clone', 'fork', 'exception', 'sibling',
		];

		const reservedNames = [ ...new Set([ ...builtinNames, ...toolingNames ]) ];

		// subtype proxies carry an own Symbol.hasInstance (installed by
		// makeSubTypeProxy); real inherited functions do not
		const expectNotSubtype = (value) => {
			if (typeof value === 'function') {
				expect(Object.getOwnPropertySymbols(value))
					.to.not.include(Symbol.hasInstance);
			}
		};

		reservedNames.forEach((name) => {
			it(`instance[${JSON.stringify(name)}] is not a subtype constructor`, () => {
				[ instance, subInstance ].forEach((subject) => {
					let value;
					expect(() => {
						value = subject[ name ];
					}).to.not.throw();
					expectNotSubtype(value);
				});
			});
		});

		it('a real subtype still resolves through the proxy', () => {
			const SubProxy = instance.ReservedSub;
			expect(typeof SubProxy).to.equal('function');
			expect(Object.getOwnPropertySymbols(SubProxy))
				.to.include(Symbol.hasInstance);
			const made = new SubProxy();
			expect(made).to.be.an('object');
		});

		it('instances are await-safe (no "then" subtype assimilation)', async () => {
			expect(instance.then).to.equal(undefined);
			const awaited = await instance;
			expect(awaited).to.equal(instance);
		});

		// symbol-keyed access short-circuits in the proxy handler
		// (typeof prop === 'symbol' branch) and is out of scope here

		// The suite above is defense-in-depth, not a hard regression pin:
		// checkTypeName rejects lowercase-first subtype names, so most
		// reserved names can never collide with a real subtype (qwen's
		// audit). Dunder names used to slip through the uppercase check
		// ('_'.toUpperCase() === '_'), which made them defineable but
		// unconstructable — the builtin always shadowed the subtype.
		// checkTypeName now rejects '__' prefixes outright.
		describe('dunder-named subtypes are rejected at declaration', () => {

			const collisionNames = [
				'__proto__', '__defineGetter__', '__defineSetter__',
				'__lookupGetter__', '__lookupSetter__',
			];

			collisionNames.forEach((name) => {
				it(`define('${name}') throws WRONG_TYPE_DEFINITION`, () => {
					expect(() => {
						collection.define(name, function () { });
					}).to.throw(errors.WRONG_TYPE_DEFINITION);
				});
			});

			it('a single underscore prefix is still fine', () => {
				const SingleUnderscore = collection.define('_SingleUnderscore', function () { });
				const made = new SingleUnderscore();
				expect(made).to.be.an('object');
			});

		});

		describe('constructor side (TypeProxy)', () => {
			// note: TypeProxy has no staticProps list of its own — names
			// shadow through the constructor's own descriptor props; the
			// staticProps framing belongs to the instance side only
			reservedNames.forEach((name) => {
				// 'caller'/'arguments' are the engine's own strict-mode
				// poison pills on any strict function — native behavior,
				// not proxy behavior, so they are not asserted here
				if (name === 'caller' || name === 'arguments') {
					return;
				}
				it(`ReservedRoot[${JSON.stringify(name)}] is not a subtype constructor`, () => {
					let value;
					expect(() => {
						value = ReservedRoot[ name ];
					}).to.not.throw();
					expectNotSubtype(value);
				});
			});

			it('the constructor itself still exposes its subtype', () => {
				expect(typeof ReservedRoot.ReservedSub).to.equal('function');
			});
		});

	});

};
