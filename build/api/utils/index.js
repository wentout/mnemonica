'use strict';
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreationHandler = void 0;
const constants_1 = require("../../constants");
const errors_1 = require("../../descriptors/errors");
const collectConstructors_1 = require("../../utils/collectConstructors");
const { odp, SymbolConstructorName, MNEMONICA, MNEMOSYNE, } = constants_1.constants;
const { WRONG_TYPE_DEFINITION, } = errors_1.ErrorsTypes;
const Props_1 = require("../types/Props");
const typeIdentity_1 = require("../types/typeIdentity");
const compileNewModificatorFunctionBody_1 = __importStar(require("../types/compileNewModificatorFunctionBody"));
const CreationHandler = function (constructionAnswer) {
    return constructionAnswer;
};
exports.CreationHandler = CreationHandler;
const checkProto = (proto) => {
    if (!(proto instanceof Object)) {
        throw new WRONG_TYPE_DEFINITION('expect prototype to be an object');
    }
};
const getTypeChecker = (type) => {
    const brand = (0, typeIdentity_1.getTypeBrand)(type);
    const { TypeName } = type;
    const seeker = (instance) => {
        if (typeof instance !== 'object' || instance === null) {
            return false;
        }
        if (!(brand in instance)) {
            return false;
        }
        if (!instance.constructor) {
            return false;
        }
        const prototype = Reflect.getPrototypeOf(instance);
        if (prototype === null) {
            return false;
        }
        if (prototype.constructor && prototype.constructor.name === 'Promise') {
            const promiseResult = instance[SymbolConstructorName] === TypeName;
            return promiseResult;
        }
        const constructors = (0, collectConstructors_1.collectConstructors)(instance);
        const nameResult = Boolean(constructors[TypeName]);
        return nameResult;
    };
    return seeker;
};
const getNameTypeChecker = (TypeName) => {
    const seeker = (instance) => {
        if (typeof instance !== 'object' || instance === null) {
            return false;
        }
        if (!instance.constructor) {
            return false;
        }
        const prototype = Reflect.getPrototypeOf(instance);
        if (prototype === null) {
            return false;
        }
        if (prototype.constructor && prototype.constructor.name === 'Promise') {
            const promiseResult = instance[SymbolConstructorName] === TypeName;
            return promiseResult;
        }
        const constructors = (0, collectConstructors_1.collectConstructors)(instance);
        const nameResult = Boolean(constructors[TypeName]);
        return nameResult;
    };
    return seeker;
};
const typeCheckerCache = new WeakMap();
const getCachedTypeChecker = (type) => {
    const canonical = (0, typeIdentity_1.getCanonicalType)(type);
    let checker = typeCheckerCache.get(canonical);
    if (!checker) {
        checker = getTypeChecker(canonical);
        typeCheckerCache.set(canonical, checker);
    }
    return checker;
};
const getTypeSplitPath = (path) => {
    const split = path
        .replace(/\n|\t| /g, '')
        .replace(/\[(\w+)\]/g, '.$1')
        .replace(/^\./, '')
        .split(/\.|\/|:/);
    return split;
};
const getExistentAsyncStack = (existentInstance) => {
    const stack = [];
    let proto = existentInstance;
    while (proto) {
        const props = (0, Props_1._getProps)(proto);
        if (!props.__stack__) {
            break;
        }
        const pstack = props
            .__stack__
            .split('\n')
            .reduce((arr, line) => {
            if (line.length) {
                arr.push(line);
            }
            return arr;
        }, []);
        proto = proto.parent();
        const protoProps = (0, Props_1._getProps)(proto);
        if (proto && protoProps && protoProps.__type__) {
            if (protoProps.__type__.isSubType) {
                stack.push(...pstack.slice(0, 1));
            }
            else {
                stack.push(...pstack);
            }
        }
        else {
            stack.push(...pstack);
            break;
        }
    }
    return stack;
};
const forbiddenNames = [MNEMONICA, MNEMOSYNE];
const checkTypeName = (name) => {
    if (!name.length) {
        throw new WRONG_TYPE_DEFINITION('TypeName must not be empty');
    }
    if (name[0] !== name[0].toUpperCase()) {
        throw new WRONG_TYPE_DEFINITION('TypeName should start with Uppercase Letter');
    }
    if (name.startsWith('__')) {
        throw new WRONG_TYPE_DEFINITION('TypeName must not start with "__"');
    }
    if (forbiddenNames.includes(name)) {
        throw new WRONG_TYPE_DEFINITION('TypeName of reserved keyword');
    }
};
const findSubTypeFromParent = (instance, subType) => {
    let subtype = null;
    if (!instance) {
        return null;
    }
    const props = (0, Props_1._getProps)(instance);
    if (props) {
        const _subtype = props.__type__.subtypes.get(subType);
        if (_subtype !== undefined) {
            subtype = _subtype;
        }
        else {
            subtype = findSubTypeFromParent(props.__parent__, subType);
        }
    }
    return subtype;
};
const makeErrorModificatorType = (TypeName, ErrorModificator = function () { }) => {
    const modificatorBody = (0, compileNewModificatorFunctionBody_1.default)(TypeName);
    const modificatorType = modificatorBody(ErrorModificator, exports.CreationHandler, SymbolConstructorName);
    const result = modificatorType();
    return result;
};
const reflectPrimitive = (thisArg, primitive) => {
    odp(thisArg, Symbol.toPrimitive, {
        get() {
            const result = () => {
                return primitive;
            };
            return result;
        }
    });
    odp(thisArg, 'valueOf', {
        get() {
            const result = () => {
                return primitive;
            };
            return result;
        }
    });
    odp(thisArg, 'toString', {
        get() {
            const result = () => {
                const stringResult = String(primitive);
                return stringResult;
            };
            return result;
        }
    });
};
const reflectPrimitiveWrappers = (_thisArg) => {
    let thisArg = _thisArg;
    if (_thisArg === null) {
        thisArg = Object.create(null);
        reflectPrimitive(thisArg, null);
    }
    if (_thisArg instanceof Number ||
        _thisArg instanceof Boolean ||
        _thisArg instanceof String) {
        const primitive = _thisArg.valueOf();
        reflectPrimitive(thisArg, primitive);
    }
    return thisArg;
};
const TypesUtils = {
    isClass: compileNewModificatorFunctionBody_1.isClass,
    checkProto,
    getTypeChecker,
    getCachedTypeChecker,
    getNameTypeChecker,
    getTypeSplitPath,
    getExistentAsyncStack,
    checkTypeName,
    findSubTypeFromParent,
    makeErrorModificatorType,
    reflectPrimitiveWrappers,
};
exports.default = TypesUtils;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvYXBpL3V0aWxzL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBRWIsK0NBQTRDO0FBQzVDLHFEQUF1RDtBQUN2RCx5RUFBc0U7QUFFdEUsTUFBTSxFQUNMLEdBQUcsRUFDSCxxQkFBcUIsRUFDckIsU0FBUyxFQUNULFNBQVMsR0FDVCxHQUFHLHFCQUFTLENBQUM7QUFFZCxNQUFNLEVBQUUscUJBQXFCLEdBQUcsR0FBRyxvQkFBVyxDQUFDO0FBRS9DLDBDQUV3QjtBQVF4Qix3REFHK0I7QUFFL0IsZ0hBQXdHO0FBSWpHLE1BQU0sZUFBZSxHQUFHLFVBRTlCLGtCQUEyQjtJQUUzQixPQUFPLGtCQUFrQixDQUFDO0FBQzNCLENBQUMsQ0FBQztBQUxXLFFBQUEsZUFBZSxtQkFLMUI7QUFFRixNQUFNLFVBQVUsR0FBRyxDQUFDLEtBQWMsRUFBRSxFQUFFO0lBQ3JDLElBQUksQ0FBQyxDQUFDLEtBQUssWUFBWSxNQUFNLENBQUMsRUFBRSxDQUFDO1FBQ2hDLE1BQU0sSUFBSSxxQkFBcUIsQ0FBQyxrQ0FBa0MsQ0FBQyxDQUFDO0lBQ3JFLENBQUM7QUFDRixDQUFDLENBQUM7QUFJRixNQUFNLGNBQWMsR0FBRyxDQUFDLElBQWEsRUFBRSxFQUFFO0lBQ3hDLE1BQU0sS0FBSyxHQUFHLElBQUEsMkJBQVksRUFBQyxJQUFJLENBQUMsQ0FBQztJQUNqQyxNQUFNLEVBQUUsUUFBUSxFQUFFLEdBQUcsSUFBSSxDQUFDO0lBQzFCLE1BQU0sTUFBTSxHQUFHLENBQUMsUUFBdUQsRUFBVyxFQUFFO1FBQ25GLElBQUksT0FBTyxRQUFRLEtBQUssUUFBUSxJQUFJLFFBQVEsS0FBSyxJQUFJLEVBQUUsQ0FBQztZQUN2RCxPQUFPLEtBQUssQ0FBQztRQUNkLENBQUM7UUFDRCxJQUFJLENBQUMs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QUFxQjtJQUNyQix3QkFBd0I7SUFDeEIsd0JBQXdCO0NBQ3hCLENBQUM7QUFFRixrQkFBZSxVQUFVLENBQUMiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbmltcG9ydCB7IGNvbnN0YW50cyB9IGZyb20gJy4uLy4uL2NvbnN0YW50cyc7XG5pbXBvcnQgeyBFcnJvcnNUeXBlcyB9IGZyb20gJy4uLy4uL2Rlc2NyaXB0b3JzL2Vycm9ycyc7XG5pbXBvcnQgeyBjb2xsZWN0Q29uc3RydWN0b3JzIH0gZnJvbSAnLi4vLi4vdXRpbHMvY29sbGVjdENvbnN0cnVjdG9ycyc7XG5cbmNvbnN0IHtcblx0b2RwLFxuXHRTeW1ib2xDb25zdHJ1Y3Rvck5hbWUsXG5cdE1ORU1PTklDQSxcblx0TU5FTU9TWU5FLFxufSA9IGNvbnN0YW50cztcblxuY29uc3QgeyBXUk9OR19UWVBFX0RFRklOSVRJT04sIH0gPSBFcnJvcnNUeXBlcztcblxuaW1wb3J0IHtcblx0X2dldFByb3BzLCBQcm9wc1xufSBmcm9tICcuLi90eXBlcy9Qcm9wcyc7XG5pbXBvcnQgdHlwZSB7XG5cdEluc3RhbmNlQ29uc3RydWN0b3IsXG5cdE1uZW1vbmljYUNvbnN0cnVjdG9yLFxuXHRUeXBlQ2xhc3MsXG5cdFR5cGVEZWZcbn0gZnJvbSAnLi4vLi4vdHlwZXMnO1xuXG5pbXBvcnQge1xuXHRnZXRUeXBlQnJhbmQsXG5cdGdldENhbm9uaWNhbFR5cGVcbn0gZnJvbSAnLi4vdHlwZXMvdHlwZUlkZW50aXR5JztcblxuaW1wb3J0IGNvbXBpbGVOZXdNb2RpZmljYXRvckZ1bmN0aW9uQm9keSwgeyBpc0NsYXNzIH0gZnJvbSAnLi4vdHlwZXMvY29tcGlsZU5ld01vZGlmaWNhdG9yRnVuY3Rpb25Cb2R5JztcblxuLy8gQ3JlYXRpb25IYW5kbGVyIC0gaGFuZGxlcyBjb25zdHJ1Y3RvciByZXR1cm4gdmFsdWVzXG4vLyBNb3ZlZCB0byBhcGkvdHlwZXMvaW5kZXgudHMgYXMgcGVyIHJlZmFjdG9yaW5nIHBsYW5cbmV4cG9ydCBjb25zdCBDcmVhdGlvbkhhbmRsZXIgPSBmdW5jdGlvbiAoXG5cdHRoaXM6IG9iamVjdCAmIHsgY29uc3RydWN0b3I6IEluc3RhbmNlQ29uc3RydWN0b3IgfSxcblx0Y29uc3RydWN0aW9uQW5zd2VyOiB1bmtub3duXG4pIHtcblx0cmV0dXJuIGNvbnN0cnVjdGlvbkFuc3dlcjtcbn07XG5cbmNvbnN0IGNoZWNrUHJvdG8gPSAocHJvdG86IHVua25vd24pID0+IHtcblx0aWYgKCEocHJvdG8gaW5zdGFuY2VvZiBPYmplY3QpKSB7XG5cdFx0dGhyb3cgbmV3IFdST05HX1RZUEVfREVGSU5JVElPTignZXhwZWN0IHByb3RvdHlwZSB0byBiZSBhbiBvYmplY3QnKTtcblx0fVxufTtcblxuLy8gRXhhY3QgdHlwZSBpZGVudGl0eTogdGhlIGJyYW5kIGlzIGEgcHJpdmF0ZSBzeW1ib2wgcGVyIFR5cGVEZWYgYW5kIGxpdmVzIG9uXG4vLyBldmVyeSBtZW1vcnkgbGF5ZXIgKGFuZCBwZW5kaW5nIGFzeW5jIHByb21pc2UpIGNvbnN0cnVjdGVkIGZvciB0aGF0IHR5cGUuXG5jb25zdCBnZXRUeXBlQ2hlY2tlciA9ICh0eXBlOiBUeXBlRGVmKSA9PiB7XG5cdGNvbnN0IGJyYW5kID0gZ2V0VHlwZUJyYW5kKHR5cGUpO1xuXHRjb25zdCB7IFR5cGVOYW1lIH0gPSB0eXBlO1xuXHRjb25zdCBzZWVrZXIgPSAoaW5zdGFuY2U6IG9iamVjdCAmIHsgW1N5bWJvbENvbnN0cnVjdG9yTmFtZV0/OiBzdHJpbmcgfSk6IGJvb2xlYW4gPT4ge1xuXHRcdGlmICh0eXBlb2YgaW5zdGFuY2UgIT09ICdvYmplY3QnIHx8IGluc3RhbmNlID09PSBudWxsKSB7XG5cdFx0XHRyZXR1cm4gZmFsc2U7XG5cdFx0fVxuXHRcdGlmICghKGJyYW5kIGluIGluc3RhbmNlKSkge1xuXHRcdFx0cmV0dXJuIGZhbHNlO1xuXHRcdH1cblx0XHRpZiAoIWluc3RhbmNlLmNvbnN0cnVjdG9yKSB7XG5cdFx0XHRyZXR1cm4gZmFsc2U7XG5cdFx0fVxuXHRcdGNvbnN0IHByb3RvdHlwZSA9IFJlZmxlY3QuZ2V0UHJvdG90eXBlT2YoaW5zdGFuY2UpO1xuXHRcdGlmIChwcm90b3R5cGUgPT09IG51bGwpIHtcblx0XHRcdHJldHVybiBmYWxzZTtcblx0XHR9XG5cdFx0aWYgKHByb3RvdHlwZS5jb25zdHJ1Y3RvciAmJiBwcm90b3R5cGUuY29uc3RydWN0b3IubmFtZSA9PT0gJ1Byb21pc2UnKSB7XG5cdFx0XHRjb25zdCBwcm9taXNlUmVzdWx0ID0gaW5zdGFuY2VbIFN5bWJvbENvbnN0cnVjdG9yTmFtZSBdID09PSBUeXBlTmFtZTtcblx0XHRcdHJldHVybiBwcm9taXNlUmVzdWx0O1xuXHRcdH1cblx0XHRjb25zdCBjb25zdHJ1Y3RvcnMgPSBjb2xsZWN0Q29uc3RydWN0b3JzKGluc3RhbmNlKSBhcyBSZWNvcmQ8c3RyaW5nLCBuZXcgKCkgPT4gdW5rbm93bj47XG5cdFx0Y29uc3QgbmFtZVJlc3VsdCA9IEJvb2xlYW4oY29uc3RydWN0b3JzWyBUeXBlTmFtZSBdKTtcblx0XHRyZXR1cm4gbmFtZVJlc3VsdDtcblx0fTtcblx0cmV0dXJuIHNlZWtlcjtcbn07XG5cbi8vIFRoZSBpbnRlcm5hbCBNbmVtb3N5bmUgcm9vdCBjb25zdHJ1Y3RvciBpcyBub3QgYSB1c2VyIFR5cGVEZWY7IGtlZXAgaXRzXG4vLyBkZWRpY2F0ZWQgbmFtZS1iYXNlZCBTeW1ib2wuaGFzSW5zdGFuY2Ugc2VwYXJhdGUgZnJvbSB1c2VyIHR5cGVzLlxuY29uc3QgZ2V0TmFtZVR5cGVDaGVja2VyID0gKFR5cGVOYW1lOiBzdHJpbmcpID0+IHtcblx0Y29uc3Qgc2Vla2VyID0gKGluc3RhbmNlOiBvYmplY3QgJiB7IFtTeW1ib2xDb25zdHJ1Y3Rvck5hbWVdPzogc3RyaW5nIH0pOiBib29sZWFuID0+IHtcblx0XHRpZiAodHlwZW9mIGluc3RhbmNlICE9PSAnb2JqZWN0JyB8fCBpbnN0YW5jZSA9PT0gbnVsbCkge1xuXHRcdFx0cmV0dXJuIGZhbHNlO1xuXHRcdH1cblx0XHRpZiAoIWluc3RhbmNlLmNvbnN0cnVjdG9yKSB7XG5cdFx0XHRyZXR1cm4gZmFsc2U7XG5cdFx0fVxuXHRcdGNvbnN0IHByb3RvdHlwZSA9IFJlZmxlY3QuZ2V0UHJvdG90eXBlT2YoaW5zdGFuY2UpO1xuXHRcdGlmIChwcm90b3R5cGUgPT09IG51bGwpIHtcblx0XHRcdHJldHVybiBmYWxzZTtcblx0XHR9XG5cdFx0aWYgKHByb3RvdHlwZS5jb25zdHJ1Y3RvciAmJiBwcm90b3R5cGUuY29uc3RydWN0b3IubmFtZSA9PT0gJ1Byb21pc2UnKSB7XG5cdFx0XHRjb25zdCBwcm9taXNlUmVzdWx0ID0gaW5zdGFuY2VbIFN5bWJvbENvbnN0cnVjdG9yTmFtZSBdID09PSBUeXBlTmFtZTtcblx0XHRcdHJldHVybiBwcm9taXNlUmVzdWx0O1xuXHRcdH1cblx0XHRjb25zdCBjb25zdHJ1Y3RvcnMgPSBjb2xsZWN0Q29uc3RydWN0b3JzKGluc3RhbmNlKSBhcyBSZWNvcmQ8c3RyaW5nLCBuZXcgKCkgPT4gdW5rbm93bj47XG5cdFx0Y29uc3QgbmFtZVJlc3VsdCA9IEJvb2xlYW4oY29uc3RydWN0b3JzWyBUeXBlTmFtZSBdKTtcblx0XHRyZXR1cm4gbmFtZVJlc3VsdDtcblx0fTtcblx0cmV0dXJuIHNlZWtlcjtcbn07XG5cbmNvbnN0IHR5cGVDaGVja2VyQ2FjaGUgPSBuZXcgV2Vha01hcDxUeXBlRGVmLCBSZXR1cm5UeXBlPHR5cGVvZiBnZXRUeXBlQ2hlY2tlcj4+KCk7XG5cbi8vIENoZWNrZXJzIGFyZSBjYWNoZWQgYnkgZXhhY3QgZGVzY3JpcHRvciwgbmV2ZXIgYnkgdGhlIG5vbi11bmlxdWUgVHlwZU5hbWUuXG5jb25zdCBnZXRDYWNoZWRUeXBlQ2hlY2tlciA9ICh0eXBlOiBUeXBlRGVmKSA9PiB7XG5cdGNvbnN0IGNhbm9uaWNhbCA9IGdldENhbm9uaWNhbFR5cGUodHlwZSk7XG5cdGxldCBjaGVja2VyID0gdHlwZUNoZWNrZXJDYWNoZS5nZXQoY2Fub25pY2FsKTtcblx0aWYgKCFjaGVja2VyKSB7XG5cdFx0Y2hlY2tlciA9IGdldFR5cGVDaGVja2VyKGNhbm9uaWNhbCk7XG5cdFx0dHlwZUNoZWNrZXJDYWNoZS5zZXQoY2Fub25pY2FsLCBjaGVja2VyKTtcblx0fVxuXHRyZXR1cm4gY2hlY2tlcjtcbn07XG5cbmNvbnN0IGdldFR5cGVTcGxpdFBhdGggPSAocGF0aDogc3RyaW5nKSA9PiB7XG5cdGNvbnN0IHNwbGl0ID0gcGF0aFxuXHRcdC8vIGJlYXV0aWZ1bGwgbmFtZXNcblx0XHQucmVwbGFjZShcblx0XHRcdC9cXG58XFx0fCAvZyxcblx0XHRcdCcnXG5cdFx0KVxuXHRcdC5yZXBsYWNlKFxuXHRcdFx0L1xcWyhcXHcrKVxcXS9nLFxuXHRcdFx0Jy4kMSdcblx0XHQpXG5cdFx0LnJlcGxhY2UoXG5cdFx0XHQvXlxcLi8sXG5cdFx0XHQnJ1xuXHRcdClcblx0XHQuc3BsaXQoL1xcLnxcXC98Oi8pO1xuXHRyZXR1cm4gc3BsaXQ7XG59O1xuXG5leHBvcnQgdHlwZSBhc3luY1N0YWNrID0ge1xuXHRfX3N0YWNrX18/OiBzdHJpbmdcblx0X190eXBlX186IHtcblx0XHRpc1N1YlR5cGU6IGJvb2xlYW5cblx0fVxuXHRwYXJlbnQ6ICgpID0+IGFzeW5jU3RhY2tcbn1cblxuY29uc3QgZ2V0RXhpc3RlbnRBc3luY1N0YWNrID0gKGV4aXN0ZW50SW5zdGFuY2U6IGFzeW5jU3RhY2spOiB1bmtub3duID0+IHtcblxuXHRjb25zdCBzdGFjayA9IFtdO1xuXHRsZXQgcHJvdG8gPSBleGlzdGVudEluc3RhbmNlO1xuXG5cdHdoaWxlIChwcm90bykge1xuXG5cdFx0Y29uc3QgcHJvcHMgPSBfZ2V0UHJvcHMocHJvdG8pIGFzIFByb3BzO1xuXG5cdFx0aWYgKCFwcm9wcy5fX3N0YWNrX18pIHtcblx0XHRcdGJyZWFrO1xuXHRcdH1cblxuXHRcdGNvbnN0IHBzdGFjayA9IHByb3BzXG5cdFx0XHQuX19zdGFja19fXG5cdFx0XHQuc3BsaXQoJ1xcbicpXG5cdFx0XHQucmVkdWNlKFxuXHRcdFx0XHQoYXJyOiBzdHJpbmdbXSwgbGluZTogc3RyaW5nKSA9PiB7XG5cdFx0XHRcdFx0aWYgKGxpbmUubGVuZ3RoKSB7XG5cdFx0XHRcdFx0XHRhcnIucHVzaChsaW5lKTtcblx0XHRcdFx0XHR9XG5cdFx0XHRcdFx0cmV0dXJuIGFycjtcblx0XHRcdFx0fSxcblx0XHRcdFx0W11cblx0XHRcdCk7XG5cblx0XHRwcm90byA9IHByb3RvLnBhcmVudCgpO1xuXG5cdFx0Y29uc3QgcHJvdG9Qcm9wcyA9IF9nZXRQcm9wcyhwcm90bykgYXMgUHJvcHM7XG5cblx0XHRpZiAocHJvdG8gJiYgcHJvdG9Qcm9wcyAmJiBwcm90b1Byb3BzLl9fdHlwZV9fKSB7XG5cblx0XHRcdGlmIChwcm90b1Byb3BzLl9fdHlwZV9fLmlzU3ViVHlwZSkge1xuXHRcdFx0XHRzdGFjay5wdXNoKC4uLnBzdGFjay5zbGljZShcblx0XHRcdFx0XHQwLFxuXHRcdFx0XHRcdDFcblx0XHRcdFx0KSk7XG5cdFx0XHR9IGVsc2Uge1xuXHRcdFx0XHRzdGFjay5wdXNoKC4uLnBzdGFjayk7XG5cdFx0XHR9XG5cblx0XHR9IGVsc2Uge1xuXHRcdFx0c3RhY2sucHVzaCguLi5wc3RhY2spO1xuXHRcdFx0YnJlYWs7XG5cdFx0fVxuXHR9XG5cblx0cmV0dXJuIHN0YWNrO1xuXG59O1xuXG5jb25zdCBmb3JiaWRkZW5OYW1lcyA9IFsgTU5FTU9OSUNBLCBNTkVNT1NZTkUgXTtcblxuY29uc3QgY2hlY2tUeXBlTmFtZSA9IChuYW1lOiBzdHJpbmcpID0+IHtcblxuXHRpZiAoIW5hbWUubGVuZ3RoKSB7XG5cdFx0dGhyb3cgbmV3IFdST05HX1RZUEVfREVGSU5JVElPTignVHlwZU5hbWUgbXVzdCBub3QgYmUgZW1wdHknKTtcblx0fVxuXG5cdGlmIChuYW1lWyAwIF0gIT09IG5hbWVbIDAgXS50b1VwcGVyQ2FzZSgpKSB7XG5cdFx0dGhyb3cgbmV3IFdST05HX1RZUEVfREVGSU5JVElPTignVHlwZU5hbWUgc2hvdWxkIHN0YXJ0IHdpdGggVXBwZXJjYXNlIExldHRlcicpO1xuXHR9XG5cblx0Ly8gZHVuZGVyIG5hbWVzICgnX19wcm90b19fJywgJ19fZGVmaW5lR2V0dGVyX18nLCAuLi4pIGNvbGxpZGUgd2l0aFxuXHQvLyBPYmplY3QucHJvdG90eXBlIGJ1aWx0aW5zOiB0aGUgYnVpbHRpbiBhbHdheXMgc2hhZG93cyB0aGUgc3VidHlwZSBvblxuXHQvLyBwcm9wZXJ0eSBhY2Nlc3MsIHNvIHN1Y2ggYSB0eXBlIGNvdWxkIG5ldmVyIGJlIGNvbnN0cnVjdGVkIGJ5IG5hbWUg4oCUXG5cdC8vIGRlZmluZWFibGUgYnV0IHVudXNhYmxlLiBSZWplY3QgdGhlbSBhdCBkZWNsYXJhdGlvbiBpbnN0ZWFkLlxuXHRpZiAobmFtZS5zdGFydHNXaXRoKCdfXycpKSB7XG5cdFx0dGhyb3cgbmV3IFdST05HX1RZUEVfREVGSU5JVElPTignVHlwZU5hbWUgbXVzdCBub3Qgc3RhcnQgd2l0aCBcIl9fXCInKTtcblx0fVxuXG5cdGlmIChmb3JiaWRkZW5OYW1lcy5pbmNsdWRlcyhuYW1lKSkge1xuXHRcdHRocm93IG5ldyBXUk9OR19UWVBFX0RFRklOSVRJT04oJ1R5cGVOYW1lIG9mIHJlc2VydmVkIGtleXdvcmQnKTtcblx0fVxuXG59O1xuXG5leHBvcnQgdHlwZSBwYXJlbnRTdWIgPSB7XG5cdFR5cGVOYW1lOiBzdHJpbmc7XG5cdF9fdHlwZV9fOiB7XG5cdFx0c3VidHlwZXM6IE1hcDxzdHJpbmcsIHBhcmVudFN1Yj5cblx0fVxuXHRfX3BhcmVudF9fOiBwYXJlbnRTdWJcbn1cblxuY29uc3QgZmluZFN1YlR5cGVGcm9tUGFyZW50ID0gKGluc3RhbmNlOiBwYXJlbnRTdWIgfCBvYmplY3QgfCB1bmRlZmluZWQsIHN1YlR5cGU6IHN0cmluZyk6IFR5cGVDbGFzcyB8IG51bGwgPT4ge1xuXHRsZXQgc3VidHlwZTogVHlwZUNsYXNzIHwgbnVsbCA9IG51bGw7XG5cblx0aWYgKCFpbnN0YW5jZSkge1xuXHRcdHJldHVybiBudWxsO1xuXHR9XG5cblx0Y29uc3QgcHJvcHMgPSBfZ2V0UHJvcHMoaW5zdGFuY2UpIGFzIFByb3BzO1xuXG5cdGlmIChwcm9wcykge1xuXHRcdGNvbnN0IF9zdWJ0eXBlID0gcHJvcHMuX190eXBlX18uc3VidHlwZXMuZ2V0KHN1YlR5cGUpO1xuXHRcdGlmIChfc3VidHlwZSAhPT0gdW5kZWZpbmVkKSB7XG5cdFx0XHRzdWJ0eXBlID0gX3N1YnR5cGU7XG5cdFx0fSBlbHNlIHtcblx0XHRcdHN1YnR5cGUgPSBmaW5kU3ViVHlwZUZyb21QYXJlbnQoXG5cdFx0XHRcdHByb3BzLl9fcGFyZW50X18sXG5cdFx0XHRcdHN1YlR5cGVcblx0XHRcdCk7XG5cdFx0fVxuXHR9XG5cblx0cmV0dXJuIHN1YnR5cGU7XG59O1xuXG4vLyBpc0NsYXNzIGxpdmVzIGJlc2lkZSB0aGUgY29uc3RydWN0LWhhbmRsZXIgc2hhcGVzIGl0IG5hcnJvd3MsIGluXG4vLyBjb21waWxlTmV3TW9kaWZpY2F0b3JGdW5jdGlvbkJvZHkudHMgKHRoZSBjb21waWxlciBwaWNrcyB0aGUgY2xhc3Ncbi8vIGJyYW5jaCB3aXRoIGl0KTsgcmUtZXhwb3J0ZWQgaGVyZSBhcyBwYXJ0IG9mIFR5cGVzVXRpbHNcblxuY29uc3QgbWFrZUVycm9yTW9kaWZpY2F0b3JUeXBlID0gKFxuXHRUeXBlTmFtZTogc3RyaW5nLFxuXHRFcnJvck1vZGlmaWNhdG9yID0gZnVuY3Rpb24gKCkgeyB9XG4pOiBNbmVtb25pY2FDb25zdHJ1Y3RvciA9PiB7XG5cblx0Y29uc3QgbW9kaWZpY2F0b3JCb2R5ID0gY29tcGlsZU5ld01vZGlmaWNhdG9yRnVuY3Rpb25Cb2R5KFR5cGVOYW1lKTtcblxuXHQvLyBDcmVhdGlvbkhhbmRsZXIgaXMgbm93IGRlZmluZWQgbG9jYWxseSBpbiBhcGkvdHlwZXMvaW5kZXgudHNcblx0Y29uc3QgbW9kaWZpY2F0b3JUeXBlID0gbW9kaWZpY2F0b3JCb2R5KFxuXHRcdEVycm9yTW9kaWZpY2F0b3IsXG5cdFx0Q3JlYXRpb25IYW5kbGVyLFxuXHRcdFN5bWJvbENvbnN0cnVjdG9yTmFtZVxuXHQpO1xuXG5cdGNvbnN0IHJlc3VsdCA9IG1vZGlmaWNhdG9yVHlwZSgpO1xuXHRyZXR1cm4gcmVzdWx0O1xuXG59O1xuXG5cbi8vIGEgbnVsbCBvciBwcmltaXRpdmUtd3JhcHBlciBwYXJlbnQgcmVmbGVjdHMgaXRzIHByaW1pdGl2ZSB0byB0aGUgaW5zdGFuY2Vcbi8vIGJ1aWx0IG92ZXIgaXQ6IGNvZXJjaW9uICgraW5zdCwgYCR7aW5zdH1gKSB0aHJvdWdoIFN5bWJvbC50b1ByaW1pdGl2ZSwgYW5kXG4vLyBleHBsaWNpdCBpbnN0LnZhbHVlT2YoKSAvIGluc3QudG9TdHJpbmcoKSDigJQgdGhlIHdyYXBwZXIncyBvd24gcHJvdG90eXBlXG4vLyBtZXRob2RzIHRocm93IHdoZW4gYHRoaXNgIGlzIHRoZSBpbnN0YW5jZSByYXRoZXIgdGhhbiB0aGUgd3JhcHBlciwgYW5kIGFuXG4vLyBPYmplY3QuY3JlYXRlKG51bGwpIHBhcmVudCBoYXMgbm9uZSBhdCBhbGxcbmNvbnN0IHJlZmxlY3RQcmltaXRpdmUgPSAodGhpc0FyZzogb2JqZWN0LCBwcmltaXRpdmU6IG51bGwgfCBzdHJpbmcgfCBudW1iZXIgfCBib29sZWFuKSA9PiB7XG5cdG9kcChcblx0XHR0aGlzQXJnLFxuXHRcdFN5bWJvbC50b1ByaW1pdGl2ZSxcblx0XHR7XG5cdFx0XHRnZXQgKCkge1xuXHRcdFx0XHRjb25zdCByZXN1bHQgPSAoKSA9PiB7XG5cdFx0XHRcdFx0cmV0dXJuIHByaW1pdGl2ZTtcblx0XHRcdFx0fTtcblx0XHRcdFx0cmV0dXJuIHJlc3VsdDtcblx0XHRcdH1cblx0XHR9XG5cdCk7XG5cdG9kcChcblx0XHR0aGlzQXJnLFxuXHRcdCd2YWx1ZU9mJyxcblx0XHR7XG5cdFx0XHRnZXQgKCkge1xuXHRcdFx0XHRjb25zdCByZXN1bHQgPSAoKSA9PiB7XG5cdFx0XHRcdFx0cmV0dXJuIHByaW1pdGl2ZTtcblx0XHRcdFx0fTtcblx0XHRcdFx0cmV0dXJuIHJlc3VsdDtcblx0XHRcdH1cblx0XHR9XG5cdCk7XG5cdG9kcChcblx0XHR0aGlzQXJnLFxuXHRcdCd0b1N0cmluZycsXG5cdFx0e1xuXHRcdFx0Z2V0ICgpIHtcblx0XHRcdFx0Y29uc3QgcmVzdWx0ID0gKCkgPT4ge1xuXHRcdFx0XHRcdGNvbnN0IHN0cmluZ1Jlc3VsdCA9IFN0cmluZyggcHJpbWl0aXZlICk7XG5cdFx0XHRcdFx0cmV0dXJuIHN0cmluZ1Jlc3VsdDtcblx0XHRcdFx0fTtcblx0XHRcdFx0cmV0dXJuIHJlc3VsdDtcblx0XHRcdH1cblx0XHR9XG5cdCk7XG59O1xuXG5jb25zdCByZWZsZWN0UHJpbWl0aXZlV3JhcHBlcnMgPSAoX3RoaXNBcmc6IHVua25vd24pID0+IHtcblx0bGV0IHRoaXNBcmc6IG9iamVjdCA9IF90aGlzQXJnIGFzIG9iamVjdDtcblxuXHRpZiAoX3RoaXNBcmcgPT09IG51bGwpIHtcblx0XHR0aGlzQXJnID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblx0XHRyZWZsZWN0UHJpbWl0aXZlKFxuXHRcdFx0dGhpc0FyZyxcblx0XHRcdG51bGxcblx0XHQpO1xuXHR9XG5cblx0aWYgKFxuXHRcdF90aGlzQXJnIGluc3RhbmNlb2YgTnVtYmVyIHx8XG5cdFx0X3RoaXNBcmcgaW5zdGFuY2VvZiBCb29sZWFuIHx8XG5cdFx0X3RoaXNBcmcgaW5zdGFuY2VvZiBTdHJpbmdcblx0KSB7XG5cdFx0Ly8gcmVhZCBvbmNlLCBiZWZvcmUgdGhlIHdyYXBwZXIgZ2V0cyBpdHMgb3duIHZhbHVlT2YgYmVsb3c7XG5cdFx0Ly8gYSB3cmFwcGVyJ3MgcHJpbWl0aXZlIG5ldmVyIGNoYW5nZXNcblx0XHRjb25zdCBwcmltaXRpdmUgPSAoX3RoaXNBcmcgYXMgU3RyaW5nIHwgTnVtYmVyIHwgQm9vbGVhbikudmFsdWVPZigpO1xuXHRcdHJlZmxlY3RQcmltaXRpdmUoXG5cdFx0XHR0aGlzQXJnLFxuXHRcdFx0cHJpbWl0aXZlXG5cdFx0KTtcblx0fVxuXG5cdHJldHVybiB0aGlzQXJnO1xufTtcblxuY29uc3QgVHlwZXNVdGlscyA9IHtcblx0aXNDbGFzcyxcblx0Y2hlY2tQcm90byxcblx0Z2V0VHlwZUNoZWNrZXIsXG5cdGdldENhY2hlZFR5cGVDaGVja2VyLFxuXHRnZXROYW1lVHlwZUNoZWNrZXIsXG5cdGdldFR5cGVTcGxpdFBhdGgsXG5cdGdldEV4aXN0ZW50QXN5bmNTdGFjayxcblx0Y2hlY2tUeXBlTmFtZSxcblx0ZmluZFN1YlR5cGVGcm9tUGFyZW50LFxuXHRtYWtlRXJyb3JNb2RpZmljYXRvclR5cGUsXG5cdHJlZmxlY3RQcmltaXRpdmVXcmFwcGVycyxcbn07XG5cbmV4cG9ydCBkZWZhdWx0IFR5cGVzVXRpbHM7XG4iXX0=