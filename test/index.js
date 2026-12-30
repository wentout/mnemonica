'use strict';

const { assert, expect } = require('chai');

const ogp = Object.getPrototypeOf;
const hop = (o, p) => Object.prototype.hasOwnProperty.call(o, p);

const { bindMethod, bindProtoMethods } = require('./bindProtoMethods');

const {
	inspect,
	callbackify,
	promisify
} = require('util');

const hooksTest = true;
const parseTest = true;
const uncaughtExceptionTest = true;
const asyncConstructionTest = true;

const mnemonica = require('..');

const { withInstanceMethods } = require('./instance-methods-helper');

const { myDecoratedInstance, myDecoratedSubInstance, myDecoratedSubSubInstance, myOtherInstance } = require('./decorate');

debugger;

const {
	define,
	lazy,
	apply,
	call,
	bind,
	registerHook,
	defaultTypes,
	createTypesCollection,
	MNEMONICA,
	SymbolParentType,
	SymbolConstructorName,
	utils: {
		extract,
		pick,
		collectConstructors,
		merge,
		parse
	},
	errors,
	getProps
} = mnemonica;



const USER_DATA = {
	email    : 'went.out@gmail.com',
	password : 321
};

const UserTypeProto = {
	email       : '',
	password    : '',
	description : 'UserType'
};

const mc = require('./createInstanceModificator200XthWay');

const UT = function (userData) {
	if (userData === undefined) {
		debugger;
	}
	const {
		email,
		password
	} = userData;
	this.email = email;
	this.password = password;
	return this;
};
Object.assign(UT.prototype, UserTypeProto);
withInstanceMethods(UT);

debugger;
const UserType = mnemonica.define('UserType', UT, mc);

const userTypeHooksInvocations = [];

registerHook(UserType, 'preCreation', function (opts) {
	userTypeHooksInvocations.push({
		kind : 'pre',
		sort : 'type',
		self : this,
		opts
	});
});

UserType.registerHook('postCreation', function (opts) {
	userTypeHooksInvocations.push({
		kind : 'post',
		sort : 'type',
		self : this,
		opts
	});
});


const pl1Proto = {
	UserTypePL1      : 'UserTypePL_1',
	UserTypePL1Extra : 'UserTypePL_1_Extra',
};

UserType.lazy('UserTypePL1', () => {
	const UserTypePL1 = function () {
		this.user_pl_1_sign = 'pl_1';
	};
	UserTypePL1.prototype = pl1Proto;
	return UserTypePL1;
}, {
	strictChain : false,
	submitStack : true
});

const pl2Proto = {
	UserTypePL2 : 'UserTypePL_2_AlwaysIncluded'
};


const shaperFactory = () => {
	const result = class Shaper {
		constructor () {
			// const zzz = new.target;
			// Shaper;
			this.shape = 123;
		}
	};
	return result;
};

UserType.lazy('UserTypePL2', () => {
	// const Shaper = shaperFactory(true);
	const Shaper = shaperFactory();
	class UserTypePL2 extends Shaper {
		constructor () {
			super();
			// const zzz = new.target;
			// Shaper;
			this.user_pl_2_sign = 'pl_2';
		}
		get UserTypePL2 () {
			return pl2Proto.UserTypePL2;
		}
		getSign () {
			return this.user_pl_2_sign;
		}
	}
	UserTypePL2.Shaper = Shaper;
	return UserTypePL2;
}, {
	ModificationConstructor : mc,
	strictChain             : false
});


const DefinedByParentConstructorPropsProxy = function (str) {
	this.str = str;
};
DefinedByParentConstructorPropsProxy.prototype = {
	DefinedByParentConstructorPropsProxy : true,
	SaySomething () {
		const result = `something : ${this.DefinedByParentConstructorPropsProxy}`;
		return result;
	}
};

// typedas just 
Object.assign(UserType, {
	DefinedByParentConstructorPropsProxy
});


const typesFlowCheckerInvocations = [];
const typesPreCreationInvocations = [];
const typesPostCreationInvocations = [];

defaultTypes.registerFlowChecker((opts) => {
	typesFlowCheckerInvocations.push(opts);
});

defaultTypes.registerHook('preCreation', function (opts) {

	const self = this;
	typesPreCreationInvocations.push({
		kind : 'pre',
		sort : 'collection',
		self,
		opts
	});
});

defaultTypes.registerHook('postCreation', function (opts) {

	const self = this;
	typesPostCreationInvocations.push({
		kind  : 'post',
		sort  : 'collection',
		order : 'first',
		self,
		opts
	});
});

defaultTypes.registerHook('postCreation', function (opts) {

	const self = this;
	typesPostCreationInvocations.push({
		kind  : 'post',
		sort  : 'collection',
		order : 'second',
		self,
		opts
	});
});

const anotherDefaultTypesCollection = createTypesCollection();

const {
	define: adtcDefine
} = anotherDefaultTypesCollection;

const SomeADTCType = adtcDefine('SomeADTCType', withInstanceMethods(function () {
	this.test = 123;
}), { strictChain : false });

const someADTCInstance = new SomeADTCType();

let SubOfSomeADTCTypePre = null;
let SubOfSomeADTCTypePost = null;
const SubOfSomeADTCType = SomeADTCType.define('SubOfSomeADTCType', function (...args) {
	this.sub_test = 321;
	this.args = args;
}, { strictChain : false });

SubOfSomeADTCType.registerHook('preCreation', (opts) => {
	SubOfSomeADTCTypePre = opts;
});
SubOfSomeADTCType.registerHook('postCreation', (opts) => {
	SubOfSomeADTCTypePost = opts;
});


const subOfSomeADTCInstanceANoArgs = apply(someADTCInstance, SubOfSomeADTCType);
const subOfSomeADTCInstanceA = apply(someADTCInstance, SubOfSomeADTCType, [ 1, 2, 3 ]);

const backSub = new subOfSomeADTCInstanceA.SubOfSomeADTCType;

const subOfSomeADTCInstanceC = call(someADTCInstance, SubOfSomeADTCType, 1, 2, 3);

const subOfSomeADTCInstanceB = bind(someADTCInstance, SubOfSomeADTCType)(1, 2, 3);


const anotherTypesCollection = createTypesCollection();
const oneElseTypesCollection = createTypesCollection();

const AnotherCollectionType = anotherTypesCollection.define('AnotherCollectionType', function (check) {
	Object.assign(this, { check });
}, false);

// TypeProxy .bind
// so we will replace "root" instance of prototype chain here
process.TestForAddition = 'passed';
const anotherCollectionInstance = AnotherCollectionType.bind(process)('check');

const OneElseCollectionType = oneElseTypesCollection.define('OneElseCollectionType', function () {
	this.self = this;
});
const oneElseCollectionInstance = new OneElseCollectionType();

// // eslint-disable-next-line @typescript-eslint/no-unused-vars
// const OneHackCollectionType = oneElseTypesCollection.define( function OneHackCollectionType () {
// 	this.self = this;
// } );

const user = new UserType(USER_DATA);
const userPL1 = new user.UserTypePL1();
const userPL2 = new user.UserTypePL2();

try {
	var userPL_1_2 = new userPL1.UserTypePL2();
} catch (err) { console.error(err); }
try {
	var userPL_NoNew = userPL1.UserTypePL2();
} catch (err) { console.error(err); }

const AsyncWOReturn = define('AsyncWOReturn', async function () {
});

const AsyncWOReturnNAR = define('AsyncWOReturnNAR', async function () { }, {
	unchain : true
});

// null resolution: a legitimate value. Default config -> the readable
// mnemonica error; unchain:true -> resolves null as-is (never the
// internal TypeError from reading `.constructor` of null)
const AsyncReturnsNull = define('AsyncReturnsNull', async function () {
	return null;
});

const AsyncReturnsNullNAR = define('AsyncReturnsNullNAR', async function () {
	return null;
}, {
	unchain : true
});

const constructNested = function () {
	const DoNestedConstruct = this.NestedConstruct;
	const result = new DoNestedConstruct();
	return result;
};

var new_targets = [];

const Main = define('Main', function () {
	if (new.target) {
		new_targets.push(this.constructor.name);
	}
	this.constructNested = constructNested;
});
const NestedConstruct = Main.define('NestedConstruct', function () {
	if (new.target) {
		new_targets.push(this.constructor.name);
	}
	// 1. ↓↓↓ direct error explanation ↓↓↓
	// throw new Error('Nested Constructor Special Error');
	// 2. but we go to sub
	this.nested = new this.NestedSubError(123);
});
NestedConstruct.define('NestedSubError', function (...args) {
	if (new.target) {
		new_targets.push(this.constructor.name);
	}
	this.args = args;
	throw new Error('Nested SubError Constructor Special Error');
});

const AsyncTypeProto = {
	getThisPropMethod : function (propName) {
		if (new.target) {
			this[ propName ] = propName;
			return this;
		}
		if (this[ propName ]) {
			return this[ propName ];
		}
		throw new Error(`prop is missing: ${propName}`);
	},

	erroredNestedConstructMethod () {
		// will throw RangeError : max stack size
		const main = new Main();
		main.nested = main.constructNested();
	},

	async erroredAsyncMethod (error) {
		const result = error === undefined ? new Error('async error') : error;
		throw result;
	}

};

const ATConstructor = async function (data) {

	// Object.assign(Object.getPrototypeOf(this), AsyncTypeProto);

	Object.assign(this, {
		arg123 : 123
	}, {
		data
	});

	return this;
};
ATConstructor.prototype = AsyncTypeProto;
withInstanceMethods(ATConstructor);
const AsyncType = define('AsyncType', ATConstructor);

AsyncType.registerHook('postCreation', (hookData) => {
	bindProtoMethods(hookData);
});

AsyncType.SubOfAsync = function (data) {
	this.arg123 = 321;
	Object.assign(this, {
		data
	});
};
AsyncType.SubOfAsync.registerHook('postCreation', (hookData) => {
	const {
		inheritedInstance,
	} = hookData;
	bindProtoMethods(hookData);
	bindMethod(hookData, inheritedInstance, 'hookedMethod', function (propName) {
		const result = this[ propName ];
		return result;
	});
});

AsyncType.SubOfAsync.NestedAsyncType = async function (data) {
	const result = Object.assign(this, {
		data
	});
	return result;
};
AsyncType.SubOfAsync.NestedAsyncType.prototype = {
	description : 'nested async instance'
};
const { NestedAsyncType } = AsyncType.SubOfAsync;

const SubOfNestedAsync = NestedAsyncType.define('SubOfNestedAsync', function (data) {
	Object.assign(this, {
		data
	});
	this.arg123 = 456;
});

var SubOfNestedAsyncPostHookData;
SubOfNestedAsync.registerHook('postCreation', function (hookData) {
	bindProtoMethods(hookData);
	SubOfNestedAsyncPostHookData = hookData;
});

describe('Main Test', () => {

	/*
	UserTypeConstructor and nested types
	*/

	const UserTypeConstructorProto = {
		email       : '',
		password    : '',
		description : 'UserTypeConstructor'
	};

	const evenMoreNecessaryProps = {
		str                    : 're-defined EvenMore str',
		EvenMoreSign           : 'EvenMoreSign',
		OverMoreSign           : 'OverMoreSign',
		sign                   : 'userWithoutPassword_2.WithAdditionalSign',
		WithAdditionalSignSign : 'WithAdditionalSignSign',
		WithoutPasswordSign    : 'WithoutPasswordSign',
		email                  : 'went.out@gmail.com',
		description            : 'UserTypeConstructor',
		password               : undefined
	};


	const UTConstructor = function (userData) {
		const {
			email,
			password
		} = userData;

		Object.assign(this, {
			email,
			password
		});

	};

	Object.assign(UTConstructor.prototype, UserTypeConstructorProto);
	withInstanceMethods(UTConstructor);

	const UserTypeConstructor = define('UserTypeConstructor', UTConstructor, {
		submitStack : true
	});

	const WithoutPasswordProto = {
		WithoutPasswordSign : 'WithoutPasswordSign'
	};

	const UserWithoutPassword = defaultTypes.UserTypeConstructor.lazy('WithoutPassword', () => {
		const WithoutPassword = function () {
			this.password = undefined;
		};
		WithoutPassword.prototype = WithoutPasswordProto;
		return WithoutPassword;
	}, {
		submitStack : true,
		strictChain : false
	});

	const WithAdditionalSignProto = {
		WithAdditionalSignSign : 'WithAdditionalSignSign'
	};
	const WithAdditionalSignTypeDef = UserWithoutPassword.lazy('WithAdditionalSign', () => {
		const WithAdditionalSign = function (sign) {
			this.sign = sign;
		};
		WithAdditionalSign.prototype = WithAdditionalSignProto;
		return WithAdditionalSign;
	}, {
		submitStack : true
	});

	const MoreOverProto = {
		MoreOverSign : 'MoreOverSign'
	};
	const MoreOverTypeDef = WithAdditionalSignTypeDef.lazy('MoreOver', () => {
		class MoreOver {
			constructor (str) {
				this.str = str || 'moreover str';
			}
			get MoreOverSign () {
				return MoreOverProto.MoreOverSign;
			}
		}
		return MoreOver;
	}, {
		submitStack : true
	});

	const OverMoreProto = {
		OverMoreSign : 'OverMoreSign'
	};

	const OMConstructor = function (str) {
		this.str = str || 're-defined OverMore str';
	};
	Object.assign(OMConstructor.prototype, OverMoreProto);

	const OverMore = WithAdditionalSignTypeDef
		.define('MoreOver.OverMore',
			OMConstructor, {
				submitStack : true
			});

	const EvenMoreProto = {
		EvenMoreSign : 'EvenMoreSign'
	};

	const EvenMoreTypeDef = OverMore.lazy('EvenMore', () => {

		// it would be MoreOver . OverMore . EvenMore
		const EvenMore = function (str) {
			this.str = str || 're-defined EvenMore str';
		};
		EvenMore.prototype = Object.assign({}, EvenMoreProto);
		return EvenMore;
	}, {
		submitStack : true,
		strictChain : false
	});

	const ThrowTypeError = EvenMoreTypeDef.define('ThrowTypeError', require('./throw-type-error'));

	const AsyncChain1st = WithAdditionalSignTypeDef.define('AsyncChain1st', async function (opts) {
		const result = Object.assign(this, opts);
		return result;
	}, {
		submitStack : true
	});
	const AsyncChain2nd = AsyncChain1st.define('AsyncChain2nd', async function (opts) {
		const result = Object.assign(this, opts);
		return result;
	}, {
		submitStack : true
	});
	const Async2Sync2nd = AsyncChain2nd.define('Async2Sync2nd', function (opts) {
		Object.assign(this, opts);
	}, {
		submitStack : true
	});
	Async2Sync2nd.define('AsyncChain3rd', async function (opts) {
		const result = Object.assign(this, opts);
		return result;
	}, {
		submitStack : true
	});


	const EmptyType = define('EmptyType', withInstanceMethods(function () {}));
	EmptyType.define('EmptySubType', function (sign) {
		this.emptySign = sign || 'DefaultEmptySign';
	});

	// *****************************************************
	// *****************************************************
	// *****************************************************


	// const userTC = new defaultTypes.UserTypeConstructor(USER_DATA);
	const userTC = new UserTypeConstructor(USER_DATA);

	const FORK_CALL_DATA = {
		email    : 'forkmail@gmail.com',
		password : '54321'
	};

	const userTCForkCall = userTC.fork.call(user, FORK_CALL_DATA);
	const userTCForkApply = userTC.fork.apply(user, [
		FORK_CALL_DATA
	]);
	const userTCForkBind = userTC.fork.bind(user)(FORK_CALL_DATA);
	const utcfcwp = userTCForkCall.WithoutPassword();

	// check unchained construction - UserWithoutPassword has strictChain: false
	const unchainedUserWithoutPassword = new UserWithoutPassword();

	const userWithoutPassword = new userTC.WithoutPassword();
	const userWithoutPassword_2 = new userTC.WithoutPassword();

	const sign2add = 'userWithoutPassword_2.WithAdditionalSign';
	const userWPWithAdditionalSign = new userWithoutPassword_2
		.WithAdditionalSign(sign2add);

	const moreOverStr = 'moreOver str from test scope';
	const moreOver = userWPWithAdditionalSign.MoreOver(moreOverStr);

	const overMore = moreOver.OverMore();

	const evenMore = overMore.EvenMore();
	const empty = new EmptyType();
	const filledEmptySign = 'FilledEmptySign';
	const emptySub = empty.EmptySubType(filledEmptySign);

	let evenMoreForkCall;
	try {
		evenMoreForkCall = evenMore.fork.call(user, USER_DATA);
	} catch (e) {
		throw e;
	}

	const strFork = 'fork of evenMore';
	const strForkOfFork = 'fork of fork of evenMore';

	const overMoreFork = overMore.fork();

	const overMoreCallEvenMoreNull = overMore.EvenMore.call(null);
	const overMoreCallEvenMoreNumber = overMore.EvenMore.call(new Number(5));
	const overMoreCallEvenMoreString = overMore.EvenMore.call(new String(5));
	const overMoreCallEvenMoreBoolean = overMore.EvenMore.call(new Boolean(5));
	const overMoreCallEvenMoreProcess = overMore.EvenMore.call(process);

	const evenMoreArgs = getProps(evenMore).__args__;
	const evenMoreFork = evenMore.fork(strFork);
	const evenMoreForkFork = evenMoreFork.fork(strForkOfFork);

	const chained = new UserTypeConstructor({ email : 'someother@gmail.com', password : 32123 });
	const derived = new chained.WithoutPassword();
	const rounded = new derived.WithAdditionalSign(sign2add);

	const chained2 = new UserTypeConstructor({ email : 'someother@gmail.com', password : 32123 })
		.WithoutPassword()
		.WithAdditionalSign(sign2add);

	const merged = merge(user, overMore, FORK_CALL_DATA);

	// TypeProxy .apply
	const userTCdirectDAG = UserTypeConstructor.call(new Boolean(5), FORK_CALL_DATA);
	const userTCforkDAG = userTC.fork.call(new Boolean(5), FORK_CALL_DATA);

	require('./environment')({
		user,
		userTC,
		UserType,
		overMore,
		moreOver,
		anotherDefaultTypesCollection,
		someADTCInstance,
		SubOfSomeADTCTypePre,
		SubOfSomeADTCTypePost,
		subOfSomeADTCInstanceANoArgs,
		subOfSomeADTCInstanceA,
		backSub,
		subOfSomeADTCInstanceC,
		subOfSomeADTCInstanceB,
		myDecoratedInstance,
		myDecoratedSubInstance,
		myDecoratedSubSubInstance,
		myOtherInstance,
		anotherTypesCollection,
		oneElseTypesCollection,
		anotherCollectionInstance,
		AnotherCollectionType,
		oneElseCollectionInstance,
		OneElseCollectionType,
		userWithoutPassword,
		UserWithoutPassword,
		unchainedUserWithoutPassword,
		UserTypeConstructor,
		chained,
		derived,
		rounded,
		chained2,
		merged,
	});

	require('./async.chain')({
		UserType,
		UserTypeConstructor,
		AsyncWOReturn,
		AsyncWOReturnNAR,
		AsyncReturnsNull,
		AsyncReturnsNullNAR,
	});

	require('./decorate-builder.check')();

	require('./collection-decorate');


	if (hooksTest) {
		require('./hooks')({
			userTypeHooksInvocations,
			typesFlowCheckerInvocations,
			typesPreCreationInvocations,
			typesPostCreationInvocations,
		});
	}

	describe('Type Definitions Tests', () => {

		it('userPL2 uses default errored and used constructor', () => {
			expect(userPL1.goneToFallback).instanceOf(Error);
		});
		it('userPL2 uses default errored and used constructor', () => {
			expect(userPL2.goneToFallback).instanceOf(Error);
		});
		it('userPL2 uses default errored and used constructor', () => {
			expect(userPL_1_2.goneToFallback).instanceOf(Error);
		});
		it('userPL2 uses default errored and used constructor', () => {
			expect(userPL_NoNew.goneToFallback).instanceOf(Error);
		});

		[
			[ defaultTypes.subtypes, 'UserType', UserTypeProto ],
			// lazy types: the registered proto is the shim's empty prototype
			// (the callback's own .prototype is never used at define time),
			// so their expected proto below is an empty object
			[ UserType.subtypes, 'UserTypePL1', {} ],
			[ UserType.subtypes, 'UserTypePL2' ],
			[ defaultTypes.subtypes, 'UserTypeConstructor', UserTypeConstructorProto ],
			[ defaultTypes.UserTypeConstructor.subtypes, 'WithoutPassword', {} ],
			[ UserWithoutPassword.subtypes, 'WithAdditionalSign', {} ],
			[ WithAdditionalSignTypeDef.subtypes, 'MoreOver' ],
			[ MoreOverTypeDef.subtypes, 'OverMore', OverMoreProto ],
			[ OverMore.subtypes, 'EvenMore', {} ],
		].forEach(entry => {
			const [ _types, TypeName, proto ] = entry;
			const parentType = _types[ SymbolParentType ];
			const isSubType = parentType ? true : false;

			describe(`initial type declaration ${TypeName}`, () => {
				const def = _types.get(TypeName);
				it('should exist', () => {
					assert.isDefined(def);
				});
				it('and have proper name', () => {
					assert.ok(def.TypeName === TypeName);
				});
				it('.subtypes must be Map', () => {
					assert.isTrue(def.subtypes instanceof Map);
				});
				if (proto) {
					it('.proto must be equal with definition', () => {
						assert.deepEqual(def.proto, proto);
						assert.deepEqual(proto, def.proto);
					});
				}
				it(`and declared as proper SubType : ${def.isSubType} `, () => {
					assert.equal(def.isSubType, isSubType);
				});
				it('contructor exists', () => {
					assert.isFunction(def.constructHandler);
				});
			});
		});
	});


	describe('Instance Constructors Tests', () => {

		it('type constructor itself is correct', () => {
			assert.instanceOf(user, defaultTypes.UserType);
			assert.equal(defaultTypes.UserType.__type__, UserType.__type__);
		});
		it('actually do construction', () => {
			assert.instanceOf(user, UserType);
			assert.instanceOf(user, defaultTypes.UserType);
		});
		it('.constructor.name is correct', () => {
			assert.equal(user.constructor.name, 'UserType');
		});
		it('.prototype is correct', () => {
			assert.deepEqual(user.constructor.prototype, UserTypeProto);
		});

		it('.SubTypes definition is correct 20XX', () => {
			expect(hop(user, 'UserTypePL1')).is.equal(false);
			expect(hop(user, 'UserTypePL2')).is.equal(false);
		});
		it('.SubTypes definition is correct  20XX First Child', () => {
			expect(getProps(user).__subtypes__.has('UserTypePL1')).is.equal(true);
			expect(getProps(user).__subtypes__.has('UserTypePL2')).is.equal(true);


			const oogpuser = ogp(user);

			// 0.8.4 -- changed interface, no more methods inside of prototype chain
			// expect(hop(oogpuser, 'UserTypePL1')).is.equal(true);
			// expect(hop(oogpuser, 'UserTypePL2')).is.equal(true);
			// but we still can check __subtypes__

			expect(getProps(oogpuser).__subtypes__.has('UserTypePL1')).is.equal(true);
			expect(getProps(oogpuser).__subtypes__.has('UserTypePL2')).is.equal(true);
		});


		describe('root instance is only constructed with new', () => {
			const RootOnlyWithNew = define('RootOnlyWithNew', function () {
				this.rootSign = 'made';
			});
			it('new Root() constructs a root instance', () => {
				const root = new RootOnlyWithNew();
				expect(root).to.be.an.instanceof(RootOnlyWithNew);
				expect(root.rootSign).to.equal('made');
			});
			it('Root() without new constructs nothing, returns a decorator', () => {
				const root = RootOnlyWithNew();
				expect(typeof root).to.equal('function');
				expect(root).not.to.be.an.instanceof(RootOnlyWithNew);
				expect(root.rootSign).to.equal(undefined);
			});
			it('Root.call(undefined) constructs nothing, returns a decorator', () => {
				const root = RootOnlyWithNew.call(undefined);
				expect(typeof root).to.equal('function');
				expect(root).not.to.be.an.instanceof(RootOnlyWithNew);
				expect(root.rootSign).to.equal(undefined);
			});
		});

		describe('empty constructor works properly', () => {
			it('should construct an object', () => {
				assert.isDefined(empty);
				assert.isObject(empty);
			});
			it('nested object of empty object is well', () => {
				assert.isDefined(emptySub);
				assert.isObject(emptySub);
			});
			it('nested object of empty object rules are ok', () => {
				assert.isTrue(hop(emptySub, 'emptySign'));
				assert.isDefined(emptySub.emptySign);
				assert.isString(emptySub.emptySign);
				assert.equal(emptySub.emptySign, filledEmptySign);
			});
			it('nested object of empty object .extract() ok', () => {
				const sample = {
					emptySign : filledEmptySign
				};
				const extracted = emptySub.extract();
				assert.deepOwnInclude(extracted, sample);
				assert.deepOwnInclude(sample, extracted);
			});
			it('nested object of empty object .pick() ok', () => {
				const sample = {
					emptySign : filledEmptySign
				};
				const pickedArg = emptySub.pick('emptySign');
				const pickedArR = emptySub.pick([ 'emptySign' ]);
				assert.deepOwnInclude(pickedArg, sample);
				assert.deepOwnInclude(sample, pickedArg);
				assert.deepOwnInclude(pickedArR, sample);
				assert.deepOwnInclude(sample, pickedArR);
			});
		});

		describe('instancof checks', () => {
			it('userWithoutPassword instanceof userTC', () => {
				expect(userWithoutPassword).to.be.an.instanceof(userTC);
			});
			it('userTC NOT instanceof userWithoutPassword', () => {
				expect(userTC).not.to.be.an.instanceof(userWithoutPassword);
			});
			it('other instances in chain should follow the rules', () => {
				expect(evenMore).to.be.an.instanceof(userTC);
				expect(evenMore).to.be.an.instanceof(userWithoutPassword);
			});

			const Fake = function Fake () {};
			const nullPrototype = Object.create(null);
			const nullPrototypeWithConstructor = Object.create(null);
			nullPrototypeWithConstructor.constructor = Fake;
			const deepNullPrototype = Object.create(Object.create(null));
			deepNullPrototype.constructor = Fake;
			const undefinedConstructorPrototype = Object.create({ constructor : undefined });
			undefinedConstructorPrototype.constructor = Fake;
			const nullConstructorPrototype = Object.create({ constructor : null });
			nullConstructorPrototype.constructor = Fake;
			const nonInstanceValues = [
				[ 'null', null ],
				[ 'undefined', undefined ],
				[ 'primitive', 42 ],
				[ 'plain object', {} ],
				[ 'null-prototype object', nullPrototype ],
				[ 'null-prototype object with own constructor', nullPrototypeWithConstructor ],
				[ 'deep null-prototype chain', deepNullPrototype ],
				[ 'prototype with undefined constructor', undefinedConstructorPrototype ],
				[ 'prototype with null constructor', nullConstructorPrototype ]
			];
			const collection = createTypesCollection();
			nonInstanceValues.forEach(([ label, value ]) => {
				it(`${label} instanceof a type returns false`, () => {
					expect(value instanceof userTC).to.equal(false);
				});
				it(`${label} instanceof a collection returns false`, () => {
					expect(value instanceof collection).to.equal(false);
				});
			});
		});

		describe('util.inspect tests', () => {

			it('should have proper util inspect 4 UserType', () => {
				expect(inspect(user).indexOf('UserType')).equal(0);
			});

			it('should have proper util inspect 4 UserTypeConstructor', () => {
				expect(inspect(userTC).indexOf('UserTypeConstructor')).equal(0);
			});

			it('should have proper util inspect 4 WithoutPassword', () => {
				expect(inspect(userWithoutPassword).indexOf('WithoutPassword')).equal(0);
				expect(inspect(userWithoutPassword_2).indexOf('WithoutPassword')).equal(0);
			});

			it('should have proper util inspect 4 WithAdditionalSign', () => {
				expect(inspect(userWPWithAdditionalSign).indexOf('WithAdditionalSign')).equal(0);
			});

			it('should have proper util inspect 4 MoreOver', () => {
				expect(inspect(moreOver).indexOf('MoreOver')).equal(0);
			});

			it('should have proper util inspect 4 OverMore', () => {
				expect(inspect(overMore).indexOf('OverMore')).equal(0);
			});

			it('should have proper util inspect 4 EvenMore', () => {
				expect(inspect(evenMore).indexOf('EvenMore')).equal(0);
			});

		});

		describe('errors tests', () => {
			it('should throw on wrong instance 4 .extract()', () => {
				expect(() => {
					extract(null);
				}).to.throw();
			});
			it('apply() with a constructor carrying no TypeName throws WRONG_MODIFICATION_PATTERN', () => {
				const PlainCtorRoot = define('PlainCtorRoot', function () {});
				const plainCtorRoot = new PlainCtorRoot();
				expect(() => {
					apply(plainCtorRoot, class Plain {});
				}).to.throw(errors.WRONG_MODIFICATION_PATTERN, '[ undefined ] is not defined as a Type Constructor');
			});
			try {
				extract(null);
			} catch (error) {
				it('thrown by extract(null) should be ok with instanceof', () => {
					expect(error).to.be.an
						.instanceof(errors
							.WRONG_INSTANCE_INVOCATION);
					expect(error).to.be.an
						.instanceof(Error);
				});
				it('thrown error should be ok with props', () => {
					expect(error.BaseStack).exist.and.is.a('string');
					expect(error.constructor[ SymbolConstructorName ].toString())
						.exist.and.is.a('string')
						.and.equal(`base of : ${MNEMONICA} : errors`);
				});
			}

			it('should throw on wrong instance 4 .pick()', () => {
				expect(() => {
					pick(null);
				}).to.throw();
			});
			try {
				pick(null);
			} catch (error) {
				it('thrown by pick(null) should be ok with instanceof', () => {
					expect(error).to.be.an
						.instanceof(errors
							.WRONG_INSTANCE_INVOCATION);
					expect(error).to.be.an
						.instanceof(Error);
				});
				it('thrown error should be ok with props', () => {
					expect(error.BaseStack).exist.and.is.a('string');
					expect(error.constructor[ SymbolConstructorName ].toString())
						.exist.and.is.a('string')
						.and.equal(`base of : ${MNEMONICA} : errors`);
				});
			}
			[
				undefined,
				null,
				true,
				false,
				NaN,
				+0,
				-0,

				BigInt(0),
				Symbol('azaza'),
				new Proxy({}, {}),
				new Date(),
				new Set(),
				new Map(),
				new WeakMap(),
				new WeakSet(),
				[],
				{}
			].forEach((value, idx) => {
				it(`should not throw on wrong instance 4 .collectConstructors() ${typeof value}`, () => {
					let collected;
					expect(() => {
						collected = collectConstructors(value, true);
					}).to.not.throw();
					expect(Array.isArray(collected)).is.equal(true);
					// ! typeof object
					if (idx < 9) {
						expect(collected.length === 0).is.equal(true);
					}
				});
			});
		});

		if (parseTest) {
			require('./parse')({
				user,
				userPL1,
				userPL2,
				userTC,
				evenMore,
				EmptyType,
			});
		}

		require('./nested')({
			user,
			userPL1,
			userPL2,
			pl1Proto,
			pl2Proto,
			userPL_1_2,
			userPL_NoNew,
			UserTypeProto,
			USER_DATA
		});

		require('./nested.more')({
			userTC,
			UserType,
			evenMore,
			USER_DATA,
			moreOver,
			overMore,
			OverMore,
			UserTypeConstructorProto,
			userWithoutPassword,
			userWithoutPassword_2,
			userWPWithAdditionalSign,
			sign2add,
			moreOverStr,
			evenMoreNecessaryProps,
			MoreOverProto,
			UserWithoutPassword,
			MoreOver : MoreOverTypeDef
		});

		require('./instance.proto')({
			user,
			userPL1,
			userTC,
			userTCForkCall,
			userTCForkApply,
			userTCForkBind,
			utcfcwp,
			FORK_CALL_DATA,
			UserType,
			evenMore,
			USER_DATA,
			overMore,
			moreOver,
			UserTypeConstructor,
			OverMore,
			EvenMoreProto,
			evenMoreArgs,
			strFork,
			strForkOfFork,
			overMoreFork,
			evenMoreFork,
			evenMoreForkFork,
			evenMoreForkCall,
			overMoreCallEvenMoreNull,
			overMoreCallEvenMoreNumber,
			overMoreCallEvenMoreString,
			overMoreCallEvenMoreBoolean,
			overMoreCallEvenMoreProcess,
			userTCdirectDAG,
			userTCforkDAG,
		});

		require('./modificator.prototype.swap')();
		require('./utils')();
		require('./hott-laws')();
		require('./reserved-names')();
		require('./type-identity')();

		if (asyncConstructionTest) {
			describe('Async Constructors Test', () => {
				var asyncInstance,
					asyncInstanceDirect,
					asyncInstanceDirectApply,
					asyncInstancePromise,
					asyncSub,
					nestedAsyncInstance,
					nestedAsyncSub,
					asyncInstanceClone,
					asyncInstanceFork,
					asyncInstanceForkCb;

				before(function (done) {
					const wait = async function () {
						asyncInstancePromise = new AsyncType('tada');
						asyncInstance = await asyncInstancePromise;
						asyncInstanceDirect = await AsyncType.call(process, 'dadada');
						asyncInstanceDirectApply = await AsyncType.apply(process, [ 'da da da' ]);

						asyncSub = asyncInstance.SubOfAsync('some');
						nestedAsyncInstance = await new asyncSub
							.NestedAsyncType('nested');
						nestedAsyncSub = nestedAsyncInstance
							.SubOfNestedAsync('done');

						asyncInstanceClone = await asyncInstance.clone;
						asyncInstanceFork = await asyncInstance.fork('dada');

						await (promisify((cb) => {
							const cbfork = callbackify(asyncInstance.fork);
							cbfork.call(asyncInstance, 'cb forked data', (err, result) => {
								asyncInstanceForkCb = result;
								cb();
							});
						}))();

						done();
					};
					wait();
				});

				it('should be able to call bound methods properly', () => {

					const result1 = asyncInstance.getThisPropMethod('arg123');
					expect(result1).equal(123);

					const result2 = asyncInstanceClone.getThisPropMethod('arg123');
					expect(result2).equal(123);

					const result3 = nestedAsyncSub.getThisPropMethod('arg123');
					expect(result3).equal(456);

					const result4 = new nestedAsyncSub.getThisPropMethod('arg123');
					expect(typeof result4).equal('object');
					expect(result4.arg123).equal('arg123');

					const getThisPropMethod1 = asyncSub.getThisPropMethod;
					const result5 = getThisPropMethod1.call(asyncSub, 'arg123');
					expect(result5).equal(321);

					const { getThisPropMethod } = asyncSub;
					const result6 = getThisPropMethod.call(asyncSub, 'arg123');
					expect(result6).equal(321);

					const result7 = new getThisPropMethod('arg123');
					expect(typeof result7).equal('object');
					expect(result7.arg123).equal('arg123');

					const result8 = asyncSub.parent().getThisPropMethod('arg123');
					expect(result8).equal(123);

					const result9 = nestedAsyncInstance.getThisPropMethod('arg123');
					expect(result9).equal(321);

					const {
						getThisPropMethod: getThisPropMethod2,
						hookedMethod
					} = nestedAsyncSub;

					const result10 = getThisPropMethod2.call(nestedAsyncSub, 'arg123');
					expect(result10).equal(456);

					const result11 = hookedMethod.call(nestedAsyncSub, 'getThisPropMethod').call(nestedAsyncSub, 'arg123');
					expect(result11).equal(456);
				});

				it('should be able to throw bound methods invocations properly', () => {
					const {
						hookedMethod
					} = nestedAsyncSub;

					let thrown;
					try {
						const result = hookedMethod.call(nestedAsyncSub, 'getThisPropMethod');
						result.call(nestedAsyncSub, 'missingProp');
					} catch (error) {
						thrown = error;
					}
					expect(thrown).instanceOf(Error);

					expect(thrown).instanceOf(SubOfNestedAsync);

					expect(thrown.message).exist.and.is.a('string');

					assert.equal(thrown.message, 'prop is missing: missingProp');

					expect(getProps(thrown).originalError).instanceOf(Error);
					expect(getProps(thrown).originalError).not.instanceOf(SubOfNestedAsync);

					let thrown2;
					try {
						hookedMethod.call(null, 'getThisPropMethod');
					} catch (error) {
						thrown2 = error;
					}
					expect(thrown2).instanceOf(Error);
					expect(thrown2.message).exist.and.is.a('string');

					// >>> expect(thrown2.originalError).instanceOf(Error);

					expect(getProps(thrown2).exceptionReason).instanceOf(Object);
					expect(getProps(thrown2).exceptionReason.methodName).equal('hookedMethod');


					Object.defineProperty(asyncSub, 'exception', {
						get () {
							const result = function () {
								return null;
							};
							return result;
						}
					});

					let thrown3;
					try {
						hookedMethod.call(nestedAsyncSub, 'getThisPropMethod').call(nestedAsyncSub, 'missingProp');
					} catch (error) {
						thrown3 = error;
					}
					expect(thrown3).instanceOf(Error);
					expect(thrown3.message).exist.and.is.a('string');
					// >>> expect(thrown2.originalError).instanceOf(Error);

					expect(getProps(thrown3).exceptionReason).instanceOf(Object);
					expect(getProps(thrown3).exceptionReason.methodName).equal('getThisPropMethod');

					const cae = 'check additional error';
					Object.defineProperty(nestedAsyncInstance, 'exception', {
						get () {
							const result = function () {
								throw new Error(cae);
							};
							return result;
						}
					});

					let thrown4;
					try {
						hookedMethod.call(nestedAsyncSub, 'getThisPropMethod').call(nestedAsyncSub, 'missingProp');
					} catch (error) {
						thrown4 = error;
					}
					expect(thrown4).instanceOf(Error);
					expect(thrown4.message).exist.and.is.a('string');
					// >>> expect(thrown2.originalError).instanceOf(Error);

					expect(getProps(thrown4).exceptionReason).instanceOf(Object);
					expect(getProps(thrown4).exceptionReason.methodName).equal('getThisPropMethod');

					expect(getProps(thrown4).surplus[ 0 ]).instanceOf(Error);
					expect(getProps(thrown4).surplus[ 0 ].message).equal(cae);

				});

				// it('should be able to throw on returned after invocations', () => {
				// 	hookedMethod.call({
				// 		getThisPropMethod (arg) {
				// 			return this[arg];
				// 		}
				// 	}, 'getThisPropMethod')('arg123');
				// });

				it('should be able to throw on construct inside bound methods after invocations', () => {

					const {
						erroredNestedConstructMethod
					} = asyncInstanceClone;
					let thrown;

					new_targets = [];
					try {
						erroredNestedConstructMethod();
					} catch (error) {
						thrown = error;
					}

					expect(new_targets[ 0 ]).equal('Main');
					expect(new_targets[ 1 ]).equal('NestedConstruct');
					expect(new_targets[ 2 ]).equal('NestedSubError');

					expect(thrown).instanceOf(Error);
					expect(thrown).not.instanceOf(AsyncType);
					expect(thrown.message).exist.and.is.a('string');
					assert.equal(thrown.message, 'Nested SubError Constructor Special Error');
					expect(thrown.originalError === undefined).equal(true);
					expect(getProps(thrown).originalError).instanceOf(Error);
					expect(getProps(thrown).originalError).not.instanceOf(AsyncType);

					const {
						args,
						instance
					} = getProps(thrown);
					assert.equal(args[ 0 ], 123);
					assert.equal(instance.constructor.name, 'NestedSubError');
					// error instances expose no bound methods since v1.0.6,
					// the same as instances — use utils on the error itself
					expect(thrown.extract).equal(undefined);
					expect(thrown.parse).equal(undefined);
					const parsed = parse(thrown);
					assert.equal(parsed.name, 'NestedSubError');

					// the old bound .extract() returned the pre-failure layer,
					// which is utils.parent(thrown)
					const extracted = extract(mnemonica.utils.parent(thrown));
					assert.equal(typeof extracted.constructNested, 'function');

				});

				it('should be able to throw async bound methods invocations properly', async () => {
					const {
						erroredAsyncMethod
					} = asyncInstanceClone;

					let thrown;
					try {
						await erroredAsyncMethod.call(asyncInstanceClone);
					} catch (error) {
						thrown = error;
					}

					asyncInstanceClone.thrownForReThrow = thrown;
					expect(thrown).instanceOf(Error);
					expect(thrown).instanceOf(AsyncType);
					expect(thrown.message).exist.and.is.a('string');
					assert.equal(thrown.message, 'async error');
					expect(getProps(thrown).originalError).instanceOf(Error);
					expect(getProps(thrown).originalError).not.instanceOf(AsyncType);

				});

				it('should be able to re-throw async bound methods invocations properly', async () => {
					const {
						erroredAsyncMethod,
						thrownForReThrow
					} = asyncInstanceClone;

					let thrown;
					try {
						await erroredAsyncMethod.call(asyncInstanceClone, thrownForReThrow);
					} catch (error) {
						thrown = error;
					}

					expect(thrown).instanceOf(Error);
					expect(thrown).instanceOf(AsyncType);
					expect(thrown.message).exist.and.is.a('string');
					assert.equal(thrown.message, 'async error');
					const reThrownProps = getProps(thrown);
					expect(reThrownProps.originalError).instanceOf(Error);
					expect(reThrownProps.originalError).not.instanceOf(AsyncType);
					expect(reThrownProps.surplus[ 0 ]).instanceOf(AsyncType);

					expect(reThrownProps.reasons.length).equal(2);

				});

				it('should be able to construct async', () => {
					expect(asyncInstance.data).equal('tada');
					expect(asyncInstanceClone.data).equal('tada');
					expect(asyncInstanceFork.data).equal('dada');
					expect(asyncInstanceDirect.data).equal('dadada');
					expect(asyncInstanceDirectApply.data).equal('da da da');
					expect(asyncInstanceForkCb.data).equal('cb forked data');
				});

				it('should be able to construct nested async', () => {
					expect(asyncInstancePromise).instanceof(Promise);
					expect(asyncInstancePromise).instanceof(AsyncType);
					expect(asyncInstance).instanceof(AsyncType);
					expect(asyncInstanceClone).instanceof(AsyncType);
					expect(asyncInstanceFork).instanceof(AsyncType);
					expect(asyncInstanceFork).instanceof(AsyncType);

					expect(typeof asyncInstanceDirect.on === 'function').is.equal(true);
					expect(typeof asyncInstanceDirectApply.on === 'function').is.equal(true);

					expect(nestedAsyncInstance).instanceof(AsyncType);
					expect(nestedAsyncInstance).instanceof(NestedAsyncType);
					expect(nestedAsyncSub).instanceof(AsyncType);
					expect(nestedAsyncSub).instanceof(AsyncType.SubOfAsync);
					expect(nestedAsyncSub).instanceof(NestedAsyncType);
					expect(nestedAsyncSub).instanceof(SubOfNestedAsync);
					expect(SubOfNestedAsyncPostHookData
						.existentInstance)
						.equal(nestedAsyncInstance);

					expect(SubOfNestedAsyncPostHookData
						.inheritedInstance)
						.equal(nestedAsyncSub);

					expect(nestedAsyncInstance.data).equal('nested');
					expect(nestedAsyncInstance.description)
						.equal('nested async instance');
				});

				it('parse shouls work with async .call\'ed instances', () => {
					const etalon = [ 'name', 'props', 'self', 'proto', 'joint', 'parent', ];
					const keys = Object.keys(parse(asyncInstance));
					assert.deepEqual(keys, etalon);
				});

			});
		}

		describe('Strict Chain PRIMARY FEATURE Tests', () => {

			const RootForStrictChain = define('RootForStrictChain', withInstanceMethods(function () {
				this.scRootProp = true;
			}));
			const WillBeRenamedByStrictChain = RootForStrictChain
				.define('WillBeRenamedByStrictChain', function () { });
			const AdditionalForStrictChain = RootForStrictChain
				.define('AdditionalForStrictChain', function () { }, { blockErrors : false });

			const StrictChainType = WillBeRenamedByStrictChain.define('StrictChainType', function () {
				const parent = this.parent('WillBeRenamedByStrictChain');
				if (parent) {
					Object.defineProperty(parent.constructor, 'name', {
						value        : 'FakeForStrictChainType',
						configurable : true
					});
				}
			}, {
				submitStack : true,
				strictChain : true
			});

			const scRoot = new RootForStrictChain;
			const scForRename = new scRoot.WillBeRenamedByStrictChain;

			let strictChainingTypeError;
			try {
				new scForRename.StrictChainType;
			} catch (error) {
				strictChainingTypeError = error;
			}


			// here additionalSC is properly made in spite it is an instance of error
			const additionalSC = apply(scRoot, AdditionalForStrictChain);

			it('additionalSC should be kept the same', () => {
				expect(additionalSC.constructor.name).is.equal('AdditionalForStrictChain');
			});
			it('additionalSC should be kept the same', () => {
				// node 20 has .stack prop, and 22+ not
				if (parseInt(process.version.split('.').shift(), 10) > 22) {
					expect(additionalSC.stack).is.equal(undefined);
				}
			});
			it('additionalSC should be kept the same', () => {
				expect(additionalSC.scRootProp).is.equal(true);
			});

			it('scRoot should be kept the same', () => {
				expect(scRoot.constructor.name).is.equal('RootForStrictChain');
			});
			it('scForRename should NOT be kept the same', () => {
				expect(scForRename.constructor.name).is.equal('FakeForStrictChainType');
			});
			it('scRoot is an error ', () => {
				expect(scRoot).instanceOf(Error);
			});
			it('scForRename instance of Error', () => {
				expect(scForRename).instanceOf(Error);
			});
			it('shoud not be instance of RootForStrictChain', () => {
				expect(strictChainingTypeError).instanceOf(RootForStrictChain);
			});
			it('shoud NOT ot be instance of WillBeRenamedByStrictChain: because we have nominal typing', () => {
				expect(strictChainingTypeError).is.not.instanceOf(WillBeRenamedByStrictChain);
			});
			it('shoud be instance of StrictChainType', () => {
				expect(strictChainingTypeError).instanceOf(StrictChainType);
			});
			it('shoud be instance of WRONG_MODIFICATION_PATTERN', () => {
				expect(strictChainingTypeError).instanceOf(errors.WRONG_MODIFICATION_PATTERN);
			});
			it('shoud have proper message', () => {
				expect(strictChainingTypeError.message).is
					.equal('wrong modification pattern : should inherit from WillBeRenamedByStrictChain but made on FakeForStrictChainType');
			});

		});

		describe('Strict Chain SECONDARY FEATURE Tests', () => {

			const RootForStrictChainS = define('RootForStrictChainS', withInstanceMethods(function () {
				this.scRootProp = true;
			}));
			const WillBeRenamedByStrictChainS = RootForStrictChainS
				.define('WillBeRenamedByStrictChainS', function () { });
			const AdditionalForStrictChainS = RootForStrictChainS
				.define('AdditionalForStrictChainS', function () { }, { blockErrors : true });

			const StrictChainTypeS = WillBeRenamedByStrictChainS.define('StrictChainType', function () {
				const parent = this.parent('WillBeRenamedByStrictChainS');
				if (parent) {
					Object.defineProperty(parent.constructor, 'name', {
						value        : 'FakeForStrictChainType',
						configurable : true
					});
				}
			}, {
				submitStack : true,
				strictChain : true
			});

			const scRoot = new RootForStrictChainS;
			const scForRename = new scRoot.WillBeRenamedByStrictChainS;

			if (scRoot instanceof Error) {
				throw new Error('Bad, Bad Tests!!!');
			}

			let strictChainingTypeError;
			try {
				apply(scForRename, StrictChainTypeS);
			} catch (error) {
				strictChainingTypeError = error;
			}

			let additionalErrorThrown;
			try {
				// and here if we are trying to make AdditionalForStrictChainS it throws an error
				apply(scRoot, AdditionalForStrictChainS);
			} catch (error) {
				additionalErrorThrown = error;
			}

			it('additionalErrorThrown should be kept the same', () => {
				expect(additionalErrorThrown.constructor.name).is.equal('AdditionalForStrictChainS');
			});
			it('additionalError is an error ', () => {
				expect(additionalErrorThrown.scRootProp).equals(true);
			});

			it('additionalError is an error ', () => {
				expect(additionalErrorThrown).is.instanceOf(Error);
			});
			it('additionalError is an error ', () => {
				expect(additionalErrorThrown).is.instanceOf(errors.WRONG_MODIFICATION_PATTERN);
			});
			it('additionalError is an error ', () => {
				expect(additionalErrorThrown).is.instanceOf(RootForStrictChainS);
			});
			it('additionalError is an error ', () => {
				// node 20 has .stack prop, and 22+ not
				if (parseInt(process.version.split('.').shift(), 10) > 22) {
					// because thrown directly from constructor
					expect(additionalErrorThrown.stack).equals(undefined);
				}
			});


			it('scRoot should be kept the same', () => {
				expect(scRoot.constructor.name).is.equal('RootForStrictChainS');
			});
			it('scRoot is an error ', () => {
				expect(scRoot).instanceOf(Error);
			});
			it('scRoot is an error ', () => {
				expect(scRoot).instanceOf(errors.WRONG_MODIFICATION_PATTERN);
			});
			it('scRoot is an error ', () => {
				expect(scForRename).instanceOf(Error);
			});
			it('scRoot is an error ', () => {
				expect(scForRename).instanceOf(errors.WRONG_MODIFICATION_PATTERN);
			});
			it('shoud be instance of Error', () => {
				expect(strictChainingTypeError).instanceOf(Error);
			});
			it('shoud be instance of RootForStrictChainS', () => {
				expect(strictChainingTypeError).instanceOf(RootForStrictChainS);
			});
			it('shoud NOT ot be instance of WillBeRenamedByStrictChain: because we have nominal typing', () => {
				expect(strictChainingTypeError).is.not.instanceOf(WillBeRenamedByStrictChainS);
			});
			it('shoud be instance of StrictChainType', () => {
				expect(strictChainingTypeError).instanceOf(StrictChainTypeS);
			});
			it('shoud be instance of WRONG_MODIFICATION_PATTERN', () => {
				expect(strictChainingTypeError).instanceOf(errors.WRONG_MODIFICATION_PATTERN);
			});
			it('shoud have proper message', () => {
				expect(strictChainingTypeError.message)
					.equal('wrong modification pattern : should inherit from WillBeRenamedByStrictChainS but made on FakeForStrictChainType');
			});

		});


		describe('Strict Chain Third Test', () => {
			let strictChainingTypeError;
			const RuinedChain = define('RuinedChain', function () {
			});
			const RuinedSubChain = RuinedChain.define('RuinedChainSub', function () {
				const to = ogp(ogp(ogp(this)));
				Object.setPrototypeOf(to, Object.create(null));
			});
			try {
				const root = new RuinedChain;
				new root.RuinedChainSub;
			} catch (error) {
				strictChainingTypeError = error;
			}

			it('shoud not be instance of RuinedChain', () => {
				expect(strictChainingTypeError).instanceOf(errors.WRONG_MODIFICATION_PATTERN);
			});
			it('shoud not be instance of RuinedChain', () => {
				expect(strictChainingTypeError).instanceOf(RuinedSubChain);
			});
			it('shoud have proper message', () => {
				expect(strictChainingTypeError.message)
					.equal('wrong modification pattern : should inherit from some instance');
			});

		});

		describe('Assigned field Chain Test', () => {
			const AssignedChain = define('AssignedChain', function () {
				this.first = 123;
			});
			const AssignedChainSub = AssignedChain.define('AssignedChainSub', function () {
				this.second = 321;
			});
			const existentObject = {};
			existentObject.root = new AssignedChain;
			existentObject.second =
				new existentObject.root.AssignedChainSub;

			it('shoud not be instance of AssignedChain', () => {
				expect(existentObject.root).instanceOf(AssignedChain);
			});
			it('shoud not be instance of AssignedChain', () => {
				expect(existentObject.second).instanceOf(AssignedChain);
				expect(existentObject.second).instanceOf(AssignedChainSub);
			});
			it('shoud have props', () => {
				expect(existentObject.root.first).equals(123);
				expect(existentObject.second.first).equals(123);
				expect(existentObject.second.second).equals(321);
			});

		});

		describe('Assigned MISSING in Chain Test', () => {
			let missningInChainError;
			const AssignedMissingInChain = define('AssignedMissingInChain', function () {
				this.first = 123;
			});
			const existentObject = {};
			existentObject.root = new AssignedMissingInChain;
			try {
				existentObject.second =
					new existentObject.root.MISSING;
			} catch (error) {
				missningInChainError = error;
			}

			it('shoud not be instance of AssignedChain', () => {
				expect(existentObject.root).instanceOf(AssignedMissingInChain);
			});
			it('shoud not be instance of Error', () => {
				expect(missningInChainError).instanceOf(Error);
			});
		});

		describe('define() coverage for refactored paths', () => {
			it('should propagate factory errors from .lazy() as construction errors at the first new', () => {
				// the callback is never called at .lazy(): its throw surfaces
				// at construction, wrapped into an errored instance of the type
				const LazyFactoryThrow = lazy('LazyFactoryThrow', () => {
					throw new Error('factory throws');
				});
				let thrownError;
				try {
					const instance = new LazyFactoryThrow();
					void instance;
				} catch (error) {
					thrownError = error;
				}
				expect(thrownError).instanceOf(Error);
				expect(thrownError.message).to.equal('factory throws');
			});

			it('should cover config as object in string branch', () => {
				const ConfigAsSecondArg = define('ConfigAsSecondArg', { strictChain : false });
				expect(ConfigAsSecondArg).to.exist;
				expect(ConfigAsSecondArg.config.strictChain).to.equal(false);
			});

			it('should cover default handler parameter', () => {
				const DefaultHandlerType = define(`DefaultHandlerType_${Date.now()}`);
				expect(DefaultHandlerType).to.exist;
				const instance = new DefaultHandlerType();
				expect(instance).to.exist;
			});

			it('should throw WRONG_TYPE_DEFINITION for existing type with no handler', () => {
				define('ExistingTypeNoHandler', function () {});
				let thrownError;
				try {
					define('ExistingTypeNoHandler');
				} catch (error) {
					thrownError = error;
				}
				expect(thrownError).instanceOf(errors.WRONG_TYPE_DEFINITION);
				expect(thrownError.message).to.equal('wrong type definition : definition is not provided');
			});

			it('should cover lazy.call(collection, …)', () => {
				const LazyExplicitSourceTypeResult = lazy.call(defaultTypes, 'LazyExplicitSourceType', () => {
					const result = class LazyExplicitSourceType {};
					return result;
				});
				expect(LazyExplicitSourceTypeResult).to.exist;
				expect(LazyExplicitSourceTypeResult.TypeName).to.equal('LazyExplicitSourceType');
			});

			it('should treat a loader facade (exports proxy) as module context', () => {
				// vite-node and similar loaders wrap this module's exports in a
				// facade Proxy: identity with `exports` fails through it, and
				// define() with such a facade as `this` used to recurse until
				// RangeError. checkThis() now recognises the facade by our own
				// `define` reference and falls back to defaultTypes.
				const facade = new Proxy({ define }, {});
				const FacadeContextType = define.call(facade, 'FacadeContextType', function () {
					this.facadeMade = true;
				});
				expect(FacadeContextType).to.exist;
				const instance = new FacadeContextType();
				expect(instance.facadeMade).to.equal(true);
				expect(mnemonica.lookup('FacadeContextType')).to.equal(FacadeContextType);
			});

			it('should throw TYPENAME_MUST_BE_A_STRING for anonymous function in define', () => {
				let thrownError;
				try {
					define(() => {});
				} catch (error) {
					thrownError = error;
				}
				expect(thrownError).instanceOf(Error);
				expect(thrownError.message).to.equal('typename must be a string');
			});

			it('should throw HANDLER_MUST_BE_A_FUNCTION for non-function getter in lazy', () => {
				let thrownError;
				try {
					lazy('not a function');
				} catch (error) {
					thrownError = error;
				}
				expect(thrownError).instanceOf(Error);
				expect(thrownError.message).to.equal('handler must be a function');
			});

			it('should cover free lazy with successful getter', () => {
				const FreeLazyTypeResult = lazy('FreeLazyType', () => {
					const result = class FreeLazyType {};
					return result;
				});
				expect(FreeLazyTypeResult).to.exist;
				expect(FreeLazyTypeResult.TypeName).to.equal('FreeLazyType');
			});

			it('should cover lazy with config object', () => {
				const LazyWithConfigTypeResult = UserType.lazy('LazyWithConfigType', () => {
					const result = class LazyWithConfigType {};
					return result;
				}, { strictChain : false });
				expect(LazyWithConfigTypeResult).to.exist;
				expect(LazyWithConfigTypeResult.config.strictChain).to.equal(false);
			});

			it('should keep the given config object as it is, with the detected class mode on the type', () => {
				const options = { strictChain : false };
				const ClassModeConfigType = UserType.define('ClassModeConfigType', class ClassModeConfigType {}, options);
				expect(options).to.deep.equal({ strictChain : false });
				expect(ClassModeConfigType.config.asClass).to.equal(true);
				expect(ClassModeConfigType.config.strictChain).to.equal(false);
			});

			it('should cover lazy getter returning function with non-object prototype', () => {
				const NonObjectProtoTypeResult = lazy('NonObjectProtoType', () => {
					function NonObjectProtoType () {}
					NonObjectProtoType.prototype = 123;
					const result = NonObjectProtoType;
					return result;
				});
				expect(NonObjectProtoTypeResult).to.exist;
				expect(NonObjectProtoTypeResult.TypeName).to.equal('NonObjectProtoType');
				const instance = new NonObjectProtoTypeResult();
				expect(instance).to.exist;
			});

			it('should cover free lazy with null this', () => {
				const LazyNullThisTypeResult = lazy.call(null, 'LazyNullThisType', () => {
					const result = class LazyNullThisType {};
					return result;
				});
				expect(LazyNullThisTypeResult).to.exist;
				expect(LazyNullThisTypeResult.TypeName).to.equal('LazyNullThisType');
			});

			it('should cover free lazy with type proxy this', () => {
				const LazyProxyThisTypeResult = lazy.call(UserType, 'LazyProxyThisType', () => {
					const result = class LazyProxyThisType {};
					return result;
				});
				expect(LazyProxyThisTypeResult).to.exist;
				expect(LazyProxyThisTypeResult.TypeName).to.equal('LazyProxyThisType');
			});

			it('should cover free lazy with mnemonica this', () => {
				const LazyMnemonicaThisTypeResult = lazy.call(mnemonica, 'LazyMnemonicaThisType', () => {
					const result = class LazyMnemonicaThisType {};
					return result;
				});
				expect(LazyMnemonicaThisTypeResult).to.exist;
				expect(LazyMnemonicaThisTypeResult.TypeName).to.equal('LazyMnemonicaThisType');
			});

			it('should cover lazy with function config', () => {
				const LazyFunctionConfigTypeResult = UserType.lazy('LazyFunctionConfigType', () => {
					const result = class LazyFunctionConfigType {};
					return result;
				}, () => {});
				expect(LazyFunctionConfigTypeResult).to.exist;
			});

			it('should cover named lazy on type proxy', () => {
				const NamedLazyOnProxyResult = UserType.lazy('NamedLazyOnProxy', () => {
					const result = class NamedLazyOnProxyCtor {};
					return result;
				});
				expect(NamedLazyOnProxyResult).to.exist;
				expect(NamedLazyOnProxyResult.TypeName).to.equal('NamedLazyOnProxy');
			});

			it('should cover named free lazy', () => {
				const NamedFreeLazyTypeResult = lazy('NamedFreeLazyType', () => {
					const result = class SomeOtherNameCtor {};
					return result;
				});
				expect(NamedFreeLazyTypeResult).to.exist;
				expect(NamedFreeLazyTypeResult.TypeName).to.equal('NamedFreeLazyType');
			});
		});

		describe('lazy() construction forms', () => {
			it('named lazy with an anonymous handler constructs', () => {
				const LazyAnon = defaultTypes.lazy('LazyAnon', () => function () {
					this.tag = 'anon';
				});
				const instance = new LazyAnon();
				expect(instance.tag).to.equal('anon');
				expect(instance).instanceOf(LazyAnon);
			});

			it('named lazy with a differently named handler constructs under the TYPE name', () => {
				const LazyMismatch = defaultTypes.lazy('LazyMismatch', () => function SomeOtherName () {
					this.tag = 'mis';
				});
				const instance = new LazyMismatch();
				expect(instance.tag).to.equal('mis');
				expect(instance).instanceOf(LazyMismatch);
				expect(String(instance.constructor.name)).to.equal('LazyMismatch');
			});

			it('chained lazy with an anonymous handler constructs from the parent instance', () => {
				const LazyChainRoot = defaultTypes.define('LazyChainRoot', function () {});
				const LazyChainSub = LazyChainRoot.lazy('LazyChainSub', () => function () {
					this.tag = 'sub';
				});
				const root = new LazyChainRoot();
				const instance = new root.LazyChainSub();
				expect(instance.tag).to.equal('sub');
				expect(instance).instanceOf(LazyChainSub);
				expect(instance).instanceOf(LazyChainRoot);
			});

			it('chained lazy call form constructs from the parent instance', () => {
				const LazyCallChainRoot = defaultTypes.define('LazyCallChainRoot', function () {});
				const LazyCallChainSub = LazyCallChainRoot.lazy('LazyCallChainSub', () => function () {
					this.tag = 'sub-call';
				});
				const root = new LazyCallChainRoot();
				const instance = root.LazyCallChainSub();
				expect(instance.tag).to.equal('sub-call');
				expect(instance).instanceOf(LazyCallChainSub);
				expect(instance).instanceOf(LazyCallChainRoot);
			});

			it('the unnamed lazy form is rejected — the name must come explicitly', () => {
				// the callback is never called at .lazy(), so there is nothing
				// to derive a name from; the unnamed form is a define-time error
				let thrownError;
				try {
					defaultTypes.lazy(() => function LazyAutoName () {});
				} catch (error) {
					thrownError = error;
				}
				expect(thrownError).instanceOf(errors.TYPENAME_MUST_BE_A_STRING);
				expect(thrownError.message).to.equal('typename must be a string');
			});

			it('async lazy handler constructs (awaits to the instance)', async () => {
				const LazyAsync = defaultTypes.lazy('LazyAsync', () => async function () {
					this.tag = 'async';
					return this;
				});
				const instance = await new LazyAsync();
				expect(instance.tag).to.equal('async');
				expect(instance).instanceOf(LazyAsync);
			});

			it('class lazy handler constructs like a define()d class', () => {
				const LazyClass = defaultTypes.lazy('LazyClass', () => class LazyClassInner {
					constructor () {
						this.tag = 'class';
					}
				});
				const instance = new LazyClass();
				expect(instance.tag).to.equal('class');
				expect(instance).instanceOf(LazyClass);
			});
		});

		describe('lazy deferred define semantics', () => {

			// a dedicated collection: these constructions must not pollute
			// the defaultTypes hook counters (hooks.js counts them)
			const LazyLab = createTypesCollection({ name : 'LazyLab' });

			it('the callback is never called at .lazy() and exactly once per new', () => {
				let calls = 0;
				const LazyCounted = LazyLab.lazy('LazyCounted', () => {
					calls++;
					const result = function () {};
					return result;
				});
				expect(calls).to.equal(0);
				const first = new LazyCounted();
				const second = new LazyCounted();
				expect(calls).to.equal(2);
				expect(first).instanceOf(LazyCounted);
				expect(second).instanceOf(LazyCounted);
			});

			it('the define-time surface works before any new', () => {
				const LazySurface = LazyLab.lazy('LazySurface', () => {
					const result = function () {};
					return result;
				});
				expect(LazyLab.lookup('LazySurface')).to.equal(LazySurface);
				LazySurface.define('LazySurfaceSub', function () {});
				expect(LazySurface.lookup('LazySurfaceSub')).to.exist;
				LazySurface.registerHook('postCreation', () => undefined);
				// X.prototype of a lazy type is the shim's empty prototype —
				// the callback's own .prototype is never used at define time
				expect(LazySurface.prototype).to.deep.equal({});
			});

			it('forward references resolve at the first new', () => {
				let target = null;
				const LazyForward = LazyLab.lazy('LazyForward', () => target);
				target = function () {
					this.forward = true;
				};
				const instance = new LazyForward();
				expect(instance.forward).to.equal(true);
			});

			it('the callback result may differ per new — function vs class', () => {
				let flip = false;
				const LazyFlip = LazyLab.lazy('LazyFlip', () => {
					flip = !flip;
					if (flip) {
						const fnResult = function () {
							this.kind = 'function';
						};
						return fnResult;
					}
					const classResult = class {
						constructor () {
							this.kind = 'class';
						}

						classMethod () {
							return 'class-method';
						}
					};
					return classResult;
				});
				const flipFn = new LazyFlip();
				const flipClass = new LazyFlip();
				const flipFn2 = new LazyFlip();
				expect(flipFn.kind).to.equal('function');
				expect(flipClass.kind).to.equal('class');
				expect(flipFn2.kind).to.equal('function');
				expect(flipClass.classMethod()).to.equal('class-method');
				expect(flipFn.classMethod).to.equal(undefined);
			});

			it('a callback throw is a construction error: creationError with existentInstance and args, preCreation never fires', () => {
				const LazyThrowerParent = LazyLab.define('LazyThrowerParent', function () {});
				const parentInstance = new LazyThrowerParent();
				const seen = {
					preCreation   : 0,
					creationError : 0,
					opts          : undefined
				};
				const LazyThrower = LazyThrowerParent.lazy('LazyThrower', () => {
					throw new Error('gather exploded');
				});
				LazyThrower.registerHook('preCreation', () => {
					seen.preCreation++;
				});
				LazyThrower.registerHook('creationError', (opts) => {
					seen.creationError++;
					seen.opts = opts;
				});
				let thrownError;
				try {
					const instance = new parentInstance.LazyThrower('arg1', 'arg2');
					void instance;
				} catch (error) {
					thrownError = error;
				}
				expect(thrownError).instanceOf(Error);
				expect(thrownError).instanceOf(LazyThrower);
				expect(seen.preCreation).to.equal(0);
				expect(seen.creationError).to.equal(1);
				expect(seen.opts.existentInstance).to.equal(parentInstance);
				expect(seen.opts.args).to.deep.equal([ 'arg1', 'arg2' ]);
				expect(getProps(thrownError).originalError.message).to.equal('gather exploded');
			});

			it('a suppressed body failure fires creationError exactly once and never postCreation', () => {
				const BodySuppressed = LazyLab.define('BodySuppressed', function () {
					throw new Error('body suppressed');
				});
				const seen = [];
				BodySuppressed.registerHook('preCreation', () => {
					seen.push('pre');
				});
				BodySuppressed.registerHook('postCreation', () => {
					seen.push('post');
				});
				BodySuppressed.registerHook('creationError', () => {
					seen.push('error');
					return true;
				});
				const result = new BodySuppressed();
				expect(result).instanceOf(Error);
				expect(seen).to.deep.equal([ 'pre', 'error' ]);
			});

			it('a suppressed async failure fires creationError exactly once and never postCreation', async () => {
				const AsyncSuppressed = LazyLab.define('AsyncSuppressed', async function () {
					throw new Error('async suppressed');
				});
				const seen = [];
				AsyncSuppressed.registerHook('preCreation', () => {
					seen.push('pre');
				});
				AsyncSuppressed.registerHook('postCreation', () => {
					seen.push('post');
				});
				AsyncSuppressed.registerHook('creationError', () => {
					seen.push('error');
					return true;
				});
				await new AsyncSuppressed();
				expect(seen).to.deep.equal([ 'pre', 'error' ]);
			});

			it('a suppressed strictChain failure fires creationError once and returns the errored instance', () => {
				// a subtype constructed without its parent instance fails
				// strictChain in postProcessing; the suppression must return
				// the errored instance, not continue into the stale checks
				const StrictRoot = LazyLab.define('StrictRoot', function () {});
				const StrictSub = StrictRoot.define('StrictSub', function () {});
				const seen = [];
				StrictSub.registerHook('preCreation', () => {
					seen.push('pre');
				});
				StrictSub.registerHook('postCreation', () => {
					seen.push('post');
				});
				StrictSub.registerHook('creationError', () => {
					seen.push('error');
					return true;
				});
				const result = new StrictSub();
				expect(result).instanceOf(Error);
				expect(result).instanceOf(StrictSub);
				// the shared tail ran: __self__ marks a fully
				// post-processed instance, errored ones included
				expect(getProps(result).__self__).to.equal(result);
				expect(seen).to.deep.equal([ 'pre', 'error' ]);
			});

			it('a creationError hook returning true suppresses the throw', () => {
				const LazySuppressed = LazyLab.lazy('LazySuppressed', () => {
					throw new Error('suppressed gather failure');
				});
				let fires = 0;
				LazySuppressed.registerHook('creationError', () => {
					fires++;
					return true;
				});
				const result = new LazySuppressed();
				expect(result).instanceOf(Error);
				expect(result).instanceOf(LazySuppressed);
				// exactly once — one creationError per failed construction
				expect(fires).to.equal(1);
			});

			it('a callback throwing undefined mirrors the constructor-body path', () => {
				// the failed flag is explicit precisely because the thrown
				// value may BE undefined; the body path throws the splice
				// TypeError for the same value
				const BodyThrowsUndefined = LazyLab.define('BodyThrowsUndefined', function () {
					throw undefined;
				});
				let bodyThrown;
				try {
					const instance = new BodyThrowsUndefined();
					void instance;
				} catch (error) {
					bodyThrown = error;
				}
				const LazyThrowsUndefined = LazyLab.lazy('LazyThrowsUndefined', () => {
					throw undefined;
				});
				let lazyThrown;
				try {
					const instance = new LazyThrowsUndefined();
					void instance;
				} catch (error) {
					lazyThrown = error;
				}
				expect(bodyThrown).to.exist;
				expect(lazyThrown).to.exist;
				expect(lazyThrown.message).to.equal(bodyThrown.message);
			});

			it('a nested new inside a custom ModificationConstructor cannot clobber the outer gather error', () => {
				const defaultModificationConstructor =
					require('../build/api/types/createInstanceModificator').default;
				let nestedAttempted = false;
				let hookFires = 0;
				const LazyNestedGuard = LazyLab.lazy('LazyNestedGuard', () => {
					throw new Error('outer gather fails');
				}, {
					ModificationConstructor : () => {
						if (!nestedAttempted) {
							nestedAttempted = true;
							try {
								// re-gathers the same type mid-setup of the outer
								// construction; the outer's gather error must survive
								const nested = new LazyNestedGuard();
								void nested;
							} catch (error) {
								void error;
							}
						}
						const modificatorConstructor = defaultModificationConstructor();
						return modificatorConstructor;
					}
				});
				LazyNestedGuard.registerHook('creationError', () => {
					hookFires++;
				});
				let thrownError;
				try {
					const instance = new LazyNestedGuard();
					void instance;
				} catch (error) {
					thrownError = error;
				}
				expect(thrownError).to.exist;
				expect(thrownError.message).to.equal('outer gather fails');
				expect(hookFires).to.equal(2);
			});

			it('X.prototype stays the shim prototype before and after constructions', () => {
				let returnedProto;
				const LazyProtoPin = LazyLab.lazy('LazyProtoPin', () => {
					const result = function () {};
					returnedProto = result.prototype;
					return result;
				});
				const protoBefore = LazyProtoPin.prototype;
				const instance = new LazyProtoPin();
				new LazyProtoPin();
				expect(LazyProtoPin.prototype).to.equal(protoBefore);
				expect(LazyProtoPin.prototype).to.not.equal(returnedProto);
				expect(instance).instanceOf(LazyProtoPin);
			});

			it('async handler and async chain link gather per construction', async () => {
				const LazyAsyncRoot = LazyLab.lazy('LazyAsyncRoot', () => async function () {
					this.root = true;
					return this;
				});
				const LazyAsyncSub = LazyAsyncRoot.lazy('LazyAsyncSub', () => function () {
					this.sub = true;
				});
				const chainedSub = await new LazyAsyncRoot().LazyAsyncSub();
				expect(chainedSub.root).to.equal(true);
				expect(chainedSub.sub).to.equal(true);
				expect(chainedSub).instanceOf(LazyAsyncSub);
				expect(chainedSub).instanceOf(LazyAsyncRoot);
			});

			it('a blocked construction (errored parent, blockErrors on) never calls the callback', () => {
				const BlockedParent = LazyLab.define('BlockedParent', function () {
					throw new Error('parent body failed');
				});
				// suppress, to obtain the errored parent instance
				BlockedParent.registerHook('creationError', () => true);
				const erroredParent = new BlockedParent();
				expect(erroredParent).instanceOf(Error);
				let callbackCalls = 0;
				BlockedParent.lazy('BlockedLazySub', () => {
					callbackCalls++;
					const result = function () {};
					return result;
				});
				BlockedParent.define('BlockedDirectSub', function () {});
				let lazyThrown;
				try {
					const instance = new erroredParent.BlockedLazySub();
					void instance;
				} catch (error) {
					lazyThrown = error;
				}
				let directThrown;
				try {
					const instance = new erroredParent.BlockedDirectSub();
					void instance;
				} catch (error) {
					directThrown = error;
				}
				expect(callbackCalls).to.equal(0);
				expect(lazyThrown).to.exist;
				expect(directThrown).to.exist;
				expect(lazyThrown.message).to.equal(directThrown.message);
			});

			it('a dotted lazy path lands under the parent type, like define', () => {
				LazyLab.define('PathRootLazy', function () {});
				const LazyPathChild = LazyLab.lazy('PathRootLazy.LazyPathChild', () => {
					const result = function () {
						this.dotted = true;
					};
					return result;
				});
				expect(LazyLab.lookup('PathRootLazy.LazyPathChild')).to.equal(LazyPathChild);
				const PathRootLazy = LazyLab.lookup('PathRootLazy');
				const rootInstance = new PathRootLazy();
				const child = new rootInstance.LazyPathChild();
				expect(child.dotted).to.equal(true);
				expect(child).instanceOf(LazyPathChild);
				expect(child).instanceOf(PathRootLazy);
			});

			it('async, generator and async-generator callbacks are rejected at .lazy()', () => {
				expect(() => LazyLab.lazy('LazyAsyncCbPin', async () => function () {}))
					.to.throw(errors.WRONG_MODIFICATION_PATTERN);
				expect(() => LazyLab.lazy('LazyGenCbPin', function* () {}))
					.to.throw(errors.WRONG_MODIFICATION_PATTERN);
				expect(() => LazyLab.lazy('LazyAsyncGenCbPin', async function* () {}))
					.to.throw(errors.WRONG_MODIFICATION_PATTERN);
			});

			it('the lazyDefinition helpers no-op on primitives and foreign objects', () => {
				const {
					gatherLazyDefinition,
					resetLazyDefinition,
					readLazyDefinitionFailure
				} = require('../build/api/types/lazyDefinition');
				expect(gatherLazyDefinition(null)).to.equal(undefined);
				expect(gatherLazyDefinition(42)).to.equal(undefined);
				expect(resetLazyDefinition('nope')).to.equal(undefined);
				expect(readLazyDefinitionFailure(false)).to.equal(undefined);
				expect(readLazyDefinitionFailure({})).to.equal(undefined);
			});

		});

		describe('constructor .lookup() relative semantics (5-level chain)', () => {
			// Fresh 5-level chain, single-character neutral names, so the
			// lookup strings ARE dotted type paths. The law: Type.lookup
			// resolves OWN DESCENDANTS (relative) or a FULL PATH from the
			// collection root (absolute fallback). It never climbs to
			// ancestors by short or partial name — climbing to an ancestor
			// instance is utils.parent(instance, 'Name'), a different tool.
			const Level1 = define('1', function () {});
			const Level2 = Level1.define('2', function () {});
			const Level3 = Level2.define('3', function () {});
			const Level4 = Level3.define('4', function () {});
			const Level5 = Level4.define('5', function () {});

			it('resolves relative descendants and absolute paths from a mid-chain type', () => {
				// own descendant by short name
				expect(Level3.lookup('4')).to.equal(Level4);
				// absolute dotted path, same reference
				expect(Level3.lookup('1.2.3.4')).to.equal(Level4);
				// relative descent through a found child
				expect(Level3.lookup('4.5')).to.equal(Level5);
				// the absolute fallback reaches ancestors only by full path
				expect(Level3.lookup('1.2')).to.equal(Level2);
				expect(Level3.lookup('1')).to.equal(Level1);
			});

			it('never climbs to ancestors or siblings by short or partial name', () => {
				// '5' is not among type 3's OWN descendants (it is 4's
				// child), and no ROOT named '5' exists
				expect(Level3.lookup('5')).to.equal(undefined);
				// an ancestor is not reachable by its short name
				expect(Level3.lookup('2')).to.equal(undefined);
				// self-anchored absolute ('my own path + .4') is not a mode:
				// relative-first looks for an own subtype NAMED '3', the
				// root fallback is absolute and no root '3' exists
				expect(Level3.lookup('3.4')).to.equal(undefined);
				// mid-chain partial path: no own subtype '2', no root '2'
				expect(Level4.lookup('2.3')).to.equal(undefined);
				// even the DIRECT PARENT does not resolve by short name —
				// relative covers own descendants only ('5'), no root '3'
				expect(Level4.lookup('3')).to.equal(undefined);
				// the parent's full path from the root resolves
				expect(Level4.lookup('1.2.3')).to.equal(Level3);
			});
		});

		if (uncaughtExceptionTest) {
			require('./uncaughtExceptionTest')({
				evenMore,
				ThrowTypeError
			});
		}


	});
});
