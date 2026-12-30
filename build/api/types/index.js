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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.lookup = exports.lazy = exports.define = void 0;
const hop_1 = require("../../utils/hop");
const constants_1 = require("../../constants");
const { odp, SymbolParentType, SymbolConstructorName, SymbolConfig, TYPE_TITLE_PREFIX, MNEMOSYNE, } = constants_1.constants;
const errors_1 = require("../../descriptors/errors");
const Mnemosyne_1 = __importDefault(require("./Mnemosyne"));
const { getDefaultPrototype } = Mnemosyne_1.default;
const { ALREADY_DECLARED, WRONG_TYPE_DEFINITION, WRONG_MODIFICATION_PATTERN, TYPENAME_MUST_BE_A_STRING, HANDLER_MUST_BE_A_FUNCTION, OPTIONS_ERROR, } = errors_1.ErrorsTypes;
const hooksApi = __importStar(require("../hooks"));
const TypeProxy_1 = require("./TypeProxy");
const typeIdentity_1 = require("./typeIdentity");
const compileNewModificatorFunctionBody_1 = __importStar(require("./compileNewModificatorFunctionBody"));
const lazyDefinition_1 = require("./lazyDefinition");
const utils_1 = __importStar(require("../utils"));
const { getCachedTypeChecker, getTypeSplitPath, checkTypeName, isClass, } = utils_1.default;
const errors_2 = require("../errors");
const installLazyDefinition = function (type, TypeName, shimConstructHandler, shimProto, mergedConfig, getter) {
    const cell = {
        handler: undefined,
        asClass: false,
        proto: shimProto,
        failed: false,
        error: undefined
    };
    const reset = function () {
        cell.handler = undefined;
        cell.asClass = false;
        cell.proto = shimProto;
        cell.failed = false;
        cell.error = undefined;
    };
    const gather = function () {
        reset();
        try {
            const gathered = getter();
            if (!(0, compileNewModificatorFunctionBody_1.isCallableCandidate)(gathered)) {
                throw new HANDLER_MUST_BE_A_FUNCTION;
            }
            (0, compileNewModificatorFunctionBody_1.classifyConstructHandler)(TypeName, gathered);
            const handler = gathered;
            cell.handler = handler;
            cell.asClass = isClass(handler);
            cell.proto = ((0, hop_1.hop)(handler, 'prototype') &&
                (typeof handler.prototype === 'object')) ? handler.prototype : getDefaultPrototype();
        }
        catch (error) {
            cell.failed = true;
            cell.error = error;
        }
    };
    (0, lazyDefinition_1.setLazyDefinition)(type, {
        cell,
        blockErrors: mergedConfig.blockErrors !== false,
        gather,
        reset
    });
    const lazyConstructHandler = function () {
        if (cell.handler === undefined) {
            const shimResult = shimConstructHandler();
            return shimResult;
        }
        const { handler } = cell;
        const modificatorBody = (0, compileNewModificatorFunctionBody_1.default)(TypeName);
        const wrappedBody = modificatorBody(handler, utils_1.CreationHandler, SymbolConstructorName);
        const handlerResult = wrappedBody();
        return handlerResult;
    };
    odp(type, 'constructHandler', {
        get() {
            return lazyConstructHandler;
        },
        enumerable: true,
        configurable: true
    });
    odp(type, 'proto', {
        get() {
            const result = cell.proto;
            return result;
        },
        enumerable: true,
        configurable: true
    });
    odp(type, 'config', {
        get() {
            const result = Object.assign({}, mergedConfig, { asClass: cell.asClass });
            return result;
        },
        enumerable: true,
        configurable: true
    });
};
const typeDescriptorCreator = function (defineOrigin, types, TypeName, constructHandler, proto, config, lazyGetter) {
    const parentType = types[SymbolParentType] || null;
    const isSubType = parentType ? true : false;
    const collection = isSubType
        ? parentType.collection
        : types[MNEMOSYNE];
    if (types.has(TypeName)) {
        throw new ALREADY_DECLARED(TypeName);
    }
    const subtypes = new Map();
    const title = `${TYPE_TITLE_PREFIX}${TypeName}`;
    if (config !== undefined && typeof config === 'object' && 'name' in config) {
        const nameError = '\"name\" is a collection option ' +
            '(createTypesCollection({ name })) — it cannot be set on a type';
        throw new OPTIONS_ERROR(nameError);
    }
    config = Object.assign({}, collection[SymbolConfig], config);
    Reflect.deleteProperty(config, 'name');
    const type = Object.assign(this, {
        get constructHandler() {
            return constructHandler;
        },
        TypeName,
        proto,
        isSubType,
        subtypes,
        parentType,
        collection,
        title,
        config,
        hooks: Object.create(null)
    });
    errors_2.getStack.call(this, `Definition of [ ${TypeName} ] made at:`, [], defineOrigin);
    if (lazyGetter !== undefined) {
        installLazyDefinition(type, TypeName, constructHandler, proto, config, lazyGetter);
    }
    odp(subtypes, SymbolParentType, {
        get() {
            return type;
        }
    });
    const ancestor = (isSubType || lazyGetter !== undefined) ? undefined : proto;
    const typeProxy = new TypeProxy_1.TypeProxy(type, ancestor);
    (0, typeIdentity_1.registerTypeConstructor)(typeProxy, type);
    types.set(TypeName, typeProxy);
    const result = types.get(TypeName);
    return result;
};
const TypeDescriptor = typeDescriptorCreator;
Object.assign(TypeDescriptor.prototype, hooksApi);
TypeDescriptor.prototype.define = function (TypeOrTypeName, constructHandlerOrConfig, config) {
    const result = exports.define.call(exports.define, this.subtypes, TypeOrTypeName, constructHandlerOrConfig, config);
    return result;
};
TypeDescriptor.prototype.lazy = function (TypeName, getter, config) {
    const result = exports.lazy.call(this, this.subtypes, TypeName, getter, config);
    return result;
};
TypeDescriptor.prototype.lookup = function (TypeNestedPath) {
    const relativeResult = exports.lookup.call(this.subtypes, TypeNestedPath);
    if (relativeResult) {
        return relativeResult;
    }
    const collection = this.collection;
    const rootResult = collection.lookup(TypeNestedPath);
    return rootResult;
};
odp(TypeDescriptor.prototype, 'decorate', {
    get() {
        const self = this;
        const result = function (options) {
            const decorator = function (cstr) {
                const { name } = cstr;
                const defineResult = self.define(name, cstr, options);
                return defineResult;
            };
            return decorator;
        };
        return result;
    },
    enumerable: true
});
odp(TypeDescriptor.prototype, Symbol.hasInstance, {
    get() {
        const type = (0, typeIdentity_1.getTypeForConstructor)(this) || this;
        const result = getCachedTypeChecker(type);
        return result;
    }
});
const resolveDefinitionContext = function (subtypes, path) {
    const split = getTypeSplitPath(path);
    const [head, ...rest] = split;
    const parent = exports.lookup.call(subtypes, head);
    if (!parent) {
        if (rest.length > 0) {
            throw new WRONG_TYPE_DEFINITION(`parent ${head} definition is not yet exists!`);
        }
        const noParentResult = { target: subtypes, name: head };
        return noParentResult;
    }
    if (rest.length > 0) {
        const nestedResult = resolveDefinitionContext(parent.subtypes, rest.join('.'));
        return nestedResult;
    }
    const resolvedResult = { target: subtypes, name: head, parent };
    return resolvedResult;
};
const checkDuplicate = function (target, name) {
    const existing = exports.lookup.call(target, name);
    if (existing) {
        throw new ALREADY_DECLARED(name);
    }
};
const makeOwnConfig = function (config) {
    if (typeof config === 'boolean') {
        const strictChainResult = { strictChain: config };
        return strictChainResult;
    }
    if (typeof config === 'function') {
        const modificatorResult = {
            ModificationConstructor: config
        };
        return modificatorResult;
    }
    const result = typeof config === 'object' && config !== null ? config : {};
    return result;
};
const createFromDirectHandler = function (defineOrigin, target, name, handler, config, lazyGetter) {
    handler = handler || function () { };
    const asClass = isClass(handler);
    const modificatorBody = (0, compileNewModificatorFunctionBody_1.default)(name);
    const makeConstructHandler = modificatorBody(handler, utils_1.CreationHandler, SymbolConstructorName);
    const typeConfig = Object.assign({}, makeOwnConfig(config), { asClass });
    const proto = ((0, hop_1.hop)(handler, 'prototype') &&
        (typeof handler.prototype === 'object')) ? handler.prototype : getDefaultPrototype();
    if (!target.has(name)) {
        (0, compileNewModificatorFunctionBody_1.classifyConstructHandler)(name, handler);
    }
    const result = new TypeDescriptor(defineOrigin, target, name, makeConstructHandler, proto, typeConfig, lazyGetter);
    return result;
};
const createFromLazyDefinition = function (defineOrigin, target, name, getter, config) {
    const result = createFromDirectHandler(defineOrigin, target, name, undefined, config, getter);
    return result;
};
const define = function (subtypes, TypeOrTypeName, constructHandlerOrConfig, config) {
    if (typeof TypeOrTypeName === 'function') {
        const fn = TypeOrTypeName;
        if (fn.name) {
            checkDuplicate(subtypes, fn.name);
            const defineResult = exports.define.call(this, subtypes, fn.name, fn, constructHandlerOrConfig);
            return defineResult;
        }
        throw new TYPENAME_MUST_BE_A_STRING;
    }
    if (typeof TypeOrTypeName !== 'string') {
        throw new WRONG_TYPE_DEFINITION('definition is not provided');
    }
    checkTypeName(TypeOrTypeName);
    let handler;
    if (typeof constructHandlerOrConfig === 'function') {
        handler = constructHandlerOrConfig;
    }
    else if (typeof constructHandlerOrConfig === 'object' || typeof constructHandlerOrConfig === 'boolean') {
        config = constructHandlerOrConfig;
    }
    const { target, name, parent } = resolveDefinitionContext(subtypes, TypeOrTypeName);
    if (parent && !handler) {
        throw new WRONG_TYPE_DEFINITION('definition is not provided');
    }
    const result = createFromDirectHandler(this, target, name, handler, config);
    return result;
};
exports.define = define;
const lazy = function (subtypes, TypeName, getter, config) {
    if (typeof TypeName !== 'string') {
        throw new TYPENAME_MUST_BE_A_STRING;
    }
    if (typeof getter !== 'function') {
        throw new HANDLER_MUST_BE_A_FUNCTION;
    }
    const callbackKind = getter.constructor.name;
    if (callbackKind === 'AsyncFunction' ||
        callbackKind === 'GeneratorFunction' ||
        callbackKind === 'AsyncGeneratorFunction') {
        const msg = `${TypeName}: lazy callback must be a sync function ` +
            '(async and generator callbacks are not supported)';
        throw new WRONG_MODIFICATION_PATTERN(msg);
    }
    checkTypeName(TypeName);
    const { target, name } = resolveDefinitionContext(subtypes, TypeName);
    const lazyResult = createFromLazyDefinition(this, target, name, getter, config);
    return lazyResult;
};
exports.lazy = lazy;
const lookup = function (TypeNestedPath) {
    if (typeof TypeNestedPath !== 'string') {
        throw new WRONG_TYPE_DEFINITION('arg : type nested path must be a string');
    }
    if (!TypeNestedPath.length) {
        throw new WRONG_TYPE_DEFINITION('arg : type nested path has no path');
    }
    const split = getTypeSplitPath(TypeNestedPath);
    const [name] = split;
    const type = this.get(name);
    if (split.length === 1) {
        return type;
    }
    const NextNestedPath = split.slice(1).join('.');
    if (!type) {
        return undefined;
    }
    const result = exports.lookup.call(type.subtypes, NextNestedPath);
    return result;
};
exports.lookup = lookup;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiaW5kZXguanMiLCJzb3VyY2VSb290IjoiIiwic291cmNlcyI6WyIuLi8uLi8uLi9zcmMvYXBpL3R5cGVzL2luZGV4LnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBc0NiLHlDQUFzQztBQUV0QywrQ0FBNEM7QUFDNUMsTUFBTSxFQUNMLEdBQUcsRUFDSCxnQkFBZ0IsRUFDaEIscUJBQXFCLEVBQ3JCLFlBQVksRUFFWixpQkFBaUIsRUFDakIsU0FBUyxHQUVULEdBQUcscUJBQVMsQ0FBQztBQUVkLHFEQUF1RDtBQUd2RCw0REFBcUM7QUFDckMsTUFBTSxFQUFFLG1CQUFtQixFQUFFLEdBQUcsbUJBQVUsQ0FBQztBQUUzQyxNQUFNLEVBQ0wsZ0JBQWdCLEVBQ2hCLHFCQUFxQixFQUNyQiwwQkFBMEIsRUFDMUIseUJBQXlCLEVBQ3pCLDBCQUEwQixFQUMxQixhQUFhLEdBQ2IsR0FBRyxvQkFBVyxDQUFDO0FBS2hCLG1EQUFxQztBQUNyQywyQ0FBd0M7QUFDeEMsaURBR3dCO0FBRXhCLHlHQUk2QztBQUU3QyxxREFHMEI7QUFFMUIsa0RBQXVEO0FBQ3ZELE1BQU0sRUFDTCxvQkFBb0IsRUFDcEIsZ0JBQWdCLEVBQ2hCLGFBQWEsRUFDYixPQUFPLEdBQ1AsR0FBRyxlQUFVLENBQUM7QUFFZixzQ0FHbUI7QUFhbkIsTUFBTSxxQkFBcUIsR0FBRyxVQUM3QixJQUE0QixFQUM1QixRQUFnQixFQUNoQixvQkFBaUQsRUFDakQsU0FBdUMsRUFDdkMsWUFBMEMsRUFDMUMsTUFBdUI7SUFLdkIsTUFBTSxJQUFJLEdBQXVCO1FBQ2hDLE9BQU8sRUFBRyxTQUFTO1FBQ25CLE9BQU8sRUFBRyxLQUFLO1FBQ2YsS0FBSyxFQUFLLFNBQVM7UUFDbkIsTUFBTSxFQUFJLEtBQUs7UUFDZixLQUFLLEVBQUssU0FBUztLQUNuQixDQUFDO0lBSUYsTUFBTSxLQUFLLEdBQUc7UUFDYixJQUFJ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LENBQUM7SUFDaEQsSUFBSSxDQUFDLElBQUksRUFBRSxDQUFDO1FBQ1gsT0FBTyxTQUFTLENBQUM7SUFDbEIsQ0FBQztJQUlELE1BQU0sTUFBTSxHQUFHLGNBQU0sQ0FBQyxJQUFJLENBQ3pCLElBQUksQ0FBQyxRQUFvQixFQUN6QixjQUFjLENBQ2QsQ0FBQztJQUNGLE9BQU8sTUFBTSxDQUFDO0FBRWYsQ0FBQyxDQUFDO0FBbENXLFFBQUEsTUFBTSxVQWtDakIiLCJzb3VyY2VzQ29udGVudCI6WyIndXNlIHN0cmljdCc7XG5cbi8qKlxuICogQ29uc3RydWN0aW9uIFBpcGVsaW5lIChoaWdoLWxldmVsIGZsb3cpOlxuICpcbiAqICAgZGVmaW5lKFR5cGVOYW1lLCBjdG9yKSAg4oaSICBuZXcgVHlwZURlc2NyaXB0b3IoKSAg4oaSICBuZXcgVHlwZVByb3h5KClcbiAqICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIOKUglxuICogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg4pa8XG4gKiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgbmV3IEluc3RhbmNlQ3JlYXRvcih0eXBlLCBwYXJlbnQsIGFyZ3MpXG4gKiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICDilIJcbiAqICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIOKWvFxuICogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIG1ha2VJbnN0YW5jZU1vZGlmaWNhdG9yKHNlbGYpXG4gKiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICDilIJcbiAqICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIOKWvFxuICogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIE1vZGlmaWNhdGlvbkNvbnN0cnVjdG9yLmNhbGwocGFyZW50LCBNb2RpZmljYXRvclR5cGUsIHByb3RvLCBfYWRkUHJvcHMpXG4gKiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICDilIJcbiAqICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIOKWvFxuICogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHVzZXIgY29uc3RydWN0b3IgcnVucyAobmV3IE1vZGlmaWNhdG9yVHlwZSguLi5hcmdzKSlcbiAqICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIOKUglxuICogICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg4pa8XG4gKiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgcG9zdFByb2Nlc3NpbmcoKSDihpIgaW52b2tlUG9zdEhvb2tzKClcbiAqL1xuXG5pbXBvcnQge1xuXHRUeXBlRGVzY3JpcHRvckluc3RhbmNlLFxuXHRUeXBlQ2xhc3MsXG5cdFR5cGVEZWYsXG5cdENvbGxlY3Rpb25EZWYsXG5cdGNvbnN0cnVjdG9yT3B0aW9ucyxcblx0VHlwZUNvbmZpZyxcblx0VHlwZUFic29yYmVyLFxuXHRNb2RpZmljYXRpb25Db25zdHJ1Y3RvckZhY3RvcnksXG5cdE1uZW1vbmljYUNvbnN0cnVjdG9yRmFjdG9yeSxcblx0RGVmaW5lTmV3YWJsZU9yQ2FsbGFibGUsXG5cdERlZmluZU5ld2FibGUsXG5cdExhenlEZWYsXG59IGZyb20gJy4uLy4uL3R5cGVzJztcblxuaW1wb3J0IHsgaG9wIH0gZnJvbSAnLi4vLi4vdXRpbHMvaG9wJztcblxuaW1wb3J0IHsgY29uc3RhbnRzIH0gZnJvbSAnLi4vLi4vY29uc3RhbnRzJztcbmNvbnN0IHtcblx0b2RwLFxuXHRTeW1ib2xQYXJlbnRUeXBlLFxuXHRTeW1ib2xDb25zdHJ1Y3Rvck5hbWUsXG5cdFN5bWJvbENvbmZpZyxcblxuXHRUWVBFX1RJVExFX1BSRUZJWCxcblx0TU5FTU9TWU5FLFxuXG59ID0gY29uc3RhbnRzO1xuXG5pbXBvcnQgeyBFcnJvcnNUeXBlcyB9IGZyb20gJy4uLy4uL2Rlc2NyaXB0b3JzL2Vycm9ycyc7XG4vLyBpbXBvcnQgeyBkZXNjcmlwdG9ycyB9IGZyb20gJy4uLy4uL2Rlc2NyaXB0b3JzJztcblxuaW1wb3J0IG1uZW1vc3luZXMgZnJvbSAnLi9NbmVtb3N5bmUnO1xuY29uc3QgeyBnZXREZWZhdWx0UHJvdG90eXBlIH0gPSBtbmVtb3N5bmVzO1xuXG5jb25zdCB7XG5cdEFMUkVBRFlfREVDTEFSRUQsXG5cdFdST05HX1RZUEVfREVGSU5JVElPTixcblx0V1JPTkdfTU9ESUZJQ0FUSU9OX1BBVFRFUk4sXG5cdFRZUEVOQU1FX01VU1RfQkVfQV9TVFJJTkcsXG5cdEhBTkRMRVJfTVVTVF9CRV9BX0ZVTkNUSU9OLFxuXHRPUFRJT05TX0VSUk9SLFxufSA9IEVycm9yc1R5cGVzO1xuXG4vLyBpbnZva2VIb29rXG4vLyByZWdpc3Rlckhvb2tcbi8vIHJlZ2lzdGVyRmxvd0NoZWNrZXJcbmltcG9ydCAqIGFzIGhvb2tzQXBpIGZyb20gJy4uL2hvb2tzJztcbmltcG9ydCB7IFR5cGVQcm94eSB9IGZyb20gJy4vVHlwZVByb3h5JztcbmltcG9ydCB7XG5cdHJlZ2lzdGVyVHlwZUNvbnN0cnVjdG9yLFxuXHRnZXRUeXBlRm9yQ29uc3RydWN0b3Jcbn0gZnJvbSAnLi90eXBlSWRlbnRpdHknO1xuXG5pbXBvcnQgY29tcGlsZU5ld01vZGlmaWNhdG9yRnVuY3Rpb25Cb2R5LCB7XG5cdGNsYXNzaWZ5Q29uc3RydWN0SGFuZGxlcixcblx0aXNDYWxsYWJsZUNhbmRpZGF0ZSxcblx0Q29uc3RydWN0SGFuZGxlclxufSBmcm9tICcuL2NvbXBpbGVOZXdNb2RpZmljYXRvckZ1bmN0aW9uQm9keSc7XG5cbmltcG9ydCB7XG5cdHNldExhenlEZWZpbml0aW9uLFxuXHRMYXp5RGVmaW5pdGlvbkNlbGwsXG59IGZyb20gJy4vbGF6eURlZmluaXRpb24nO1xuXG5pbXBvcnQgVHlwZXNVdGlscywgeyBDcmVhdGlvbkhhbmRsZXIgfSBmcm9tICcuLi91dGlscyc7XG5jb25zdCB7XG5cdGdldENhY2hlZFR5cGVDaGVja2VyLFxuXHRnZXRUeXBlU3BsaXRQYXRoLFxuXHRjaGVja1R5cGVOYW1lLFxuXHRpc0NsYXNzLFxufSA9IFR5cGVzVXRpbHM7XG5cbmltcG9ydCB7XG5cdGdldFN0YWNrLFxuXHRTdGFja2FibGVJbnN0YW5jZSxcbn0gZnJvbSAnLi4vZXJyb3JzJztcblxuZXhwb3J0IHR5cGUgVHlwZXNNYXAgPSBNYXA8c3RyaW5nLCBvYmplY3Q+ICYge1xuXHRbU3ltYm9sUGFyZW50VHlwZV0/OiBUeXBlRGVmO1xuXHRbTU5FTU9TWU5FXT86IENvbGxlY3Rpb25EZWY7XG59O1xuXG4vLyBMYXp5IHR5cGUgZmFjYWRlcy5cbi8vIEEgbGF6eSB0eXBlIGlzIGEgcmVndWxhciBkZWZpbmUgd2hvc2UgaGFuZGxlciBpcyB0aGUgZW1wdHkgc2hpbTsgdGhlIHJlYWxcbi8vIGNvbnN0cnVjdG9yIGlzIGdhdGhlcmVkIGZyb20gdGhlIGNhbGxiYWNrIG9uY2UgcGVyIGNvbnN0cnVjdGlvbiAoc2VlXG4vLyBsYXp5RGVmaW5pdGlvbi50cykuIFRoZSB0eXBlJ3MgcHJvdG8gLyBjb25maWcgLyBjb25zdHJ1Y3RIYW5kbGVyIHJlYWQgdGhlXG4vLyBnYXRoZXIgY2VsbCwgc28gdGhlIHNhbWUgdHlwZSBvYmplY3Qgc2VydmVzIGV2ZXJ5IGNvbnN0cnVjdGlvbiB3aXRob3V0XG4vLyBldmVyIGNhbGxpbmcgdGhlIGNhbGxiYWNrIGF0IGRlZmluZSB0aW1lLlxuY29uc3QgaW5zdGFsbExhenlEZWZpbml0aW9uID0gZnVuY3Rpb24gKFxuXHR0eXBlOiBUeXBlRGVzY3JpcHRvckluc3RhbmNlLFxuXHRUeXBlTmFtZTogc3RyaW5nLFxuXHRzaGltQ29uc3RydWN0SGFuZGxlcjogTW5lbW9uaWNhQ29uc3RydWN0b3JGYWN0b3J5LFxuXHRzaGltUHJvdG86IHsgW2luZGV4OiBzdHJpbmddOiB1bmtub3duIH0sXG5cdG1lcmdlZENvbmZpZzogeyBbaW5kZXg6IHN0cmluZ106IHVua25vd24gfSxcblx0Z2V0dGVyOiBMYXp5RGVmPG9iamVjdD5cbikge1xuXG5cdC8vIG91dHNpZGUgYW55IGNvbnN0cnVjdGlvbiB0aGUgY2VsbCBob2xkcyB0aGUgZGVmaW5lLXRpbWUgZmFsbGJhY2s6XG5cdC8vIG5vIGhhbmRsZXIsIHRoZSBzaGltJ3MgZW1wdHkgcHJvdG90eXBlLCBhc0NsYXNzIG9mZiwgbm8gZmFpbHVyZVxuXHRjb25zdCBjZWxsOiBMYXp5RGVmaW5pdGlvbkNlbGwgPSB7XG5cdFx0aGFuZGxlciA6IHVuZGVmaW5lZCxcblx0XHRhc0NsYXNzIDogZmFsc2UsXG5cdFx0cHJvdG8gICA6IHNoaW1Qcm90byxcblx0XHRmYWlsZWQgIDogZmFsc2UsXG5cdFx0ZXJyb3IgICA6IHVuZGVmaW5lZFxuXHR9O1xuXG5cdC8vIGJhY2sgdG8gdGhlIGRlZmluZS10aW1lIHN0YXRlOiBubyBoYW5kbGVyIHJldGFpbmVkLCB0aGUgc2hpbSdzIGVtcHR5XG5cdC8vIHByb3RvdHlwZSwgYXNDbGFzcyBvZmYsIG5vIGVycm9yXG5cdGNvbnN0IHJlc2V0ID0gZnVuY3Rpb24gKCkge1xuXHRcdGNlbGwuaGFuZGxlciA9IHVuZGVmaW5lZDtcblx0XHRjZWxsLmFzQ2xhc3MgPSBmYWxzZTtcblx0XHRjZWxsLnByb3RvID0gc2hpbVByb3RvO1xuXHRcdGNlbGwuZmFpbGVkID0gZmFsc2U7XG5cdFx0Y2VsbC5lcnJvciA9IHVuZGVmaW5lZDtcblx0fTtcblxuXHQvLyB0aGUgc2luZ2xlIGNhbGxiYWNrIGNhbGwgcGVyIGNvbnN0cnVjdGlvbiDigJQgaW52b2tlZCBPTkxZIGJ5XG5cdC8vIGdhdGhlckxhenlEZWZpbml0aW9uIGF0IHRoZSBjb25zdHJ1Y3Rpb24gZW50cmllc1xuXHRjb25zdCBnYXRoZXIgPSBmdW5jdGlvbiAoKSB7XG5cdFx0cmVzZXQoKTtcblx0XHR0cnkge1xuXHRcdFx0Y29uc3QgZ2F0aGVyZWQgPSBnZXR0ZXIoKTtcblx0XHRcdGlmICghaXNDYWxsYWJsZUNhbmRpZGF0ZShnYXRoZXJlZCkpIHtcblx0XHRcdFx0dGhyb3cgbmV3IEhBTkRMRVJfTVVTVF9CRV9BX0ZVTkNUSU9OO1xuXHRcdFx0fVxuXHRcdFx0Ly8gdGhlIHNoYXBlIGNoZWNrcyBhcmUgd2hhdCBtYWtlIGl0IGEgQ29uc3RydWN0SGFuZGxlclxuXHRcdFx0Y2xhc3NpZnlDb25zdHJ1Y3RIYW5kbGVyKFxuXHRcdFx0XHRUeXBlTmFtZSxcblx0XHRcdFx0Z2F0aGVyZWRcblx0XHRcdCk7XG5cdFx0XHRjb25zdCBoYW5kbGVyID0gZ2F0aGVyZWQ7XG5cdFx0XHRjZWxsLmhhbmRsZXIgPSBoYW5kbGVyO1xuXHRcdFx0Y2VsbC5hc0NsYXNzID0gaXNDbGFzcyhoYW5kbGVyKTtcblx0XHRcdC8vIHNhbWUgZmFsbGJhY2sgYXMgdGhlIGRpcmVjdCBwYXRoOiBhbiBvd24gTk9OLU9CSkVDVCBwcm90b3R5cGVcblx0XHRcdC8vIChwcm90b3R5cGUgPSAxMjMpIGlzIHJlcGxhY2VkIGJ5IHRoZSBkZWZhdWx0XG5cdFx0XHRjZWxsLnByb3RvID0gKFxuXHRcdFx0XHRob3AoXG5cdFx0XHRcdFx0aGFuZGxlcixcblx0XHRcdFx0XHQncHJvdG90eXBlJ1xuXHRcdFx0XHQpICYmXG5cdFx0XHRcdCh0eXBlb2YgaGFuZGxlci5wcm90b3R5cGUgPT09ICdvYmplY3QnKVxuXHRcdFx0KSA/IGhhbmRsZXIucHJvdG90eXBlIDogZ2V0RGVmYXVsdFByb3RvdHlwZSgpO1xuXHRcdH0gY2F0Y2ggKGVycm9yKSB7XG5cdFx0XHQvLyBwYXNzdGhyb3VnaCwgZXhhY3RseSBsaWtlIHJ1bkJ1aWxkJ3MgY2F0Y2g6IHdoYXRldmVyIHRoZVxuXHRcdFx0Ly8gY2FsbGJhY2sgdGhyZXcgcmVhY2hlcyB0aHJvd01vZGlmaWNhdGlvbkVycm9yIGFzLWlzIChhIHRocm93blxuXHRcdFx0Ly8gbm9uLUVycm9yIGJyZWFrcyB0aGUgcHJvdG90eXBlIHNwbGljZSB0aGVyZSB0aGUgc2FtZSB3YXkgaXRcblx0XHRcdC8vIGRvZXMgZm9yIGEgY29uc3RydWN0b3IgYm9keSkuIFRoZSBmbGFnIGlzIHNlcGFyYXRlIGZyb20gdGhlXG5cdFx0XHQvLyB2YWx1ZTogYSBjYWxsYmFjayBtYXkgdGhyb3cgdW5kZWZpbmVkXG5cdFx0XHRjZWxsLmZhaWxlZCA9IHRydWU7XG5cdFx0XHRjZWxsLmVycm9yID0gZXJyb3I7XG5cdFx0fVxuXHR9O1xuXG5cdC8vIGtleWVkIGJ5IHRoZSB0eXBlIGRlc2NyaXB0b3IgaGVyZTsgVHlwZVByb3h5IHJlZ2lzdGVycyBpdHMgcHJveHlcblx0Ly8gYWdhaW5zdCB0aGUgc2FtZSBkZWZpbml0aW9uIHdoZW4gaXQgd3JhcHMgdGhpcyB0eXBlXG5cdHNldExhenlEZWZpbml0aW9uKFxuXHRcdHR5cGUsXG5cdFx0e1xuXHRcdFx0Y2VsbCxcblx0XHRcdC8vIHRoZSBtZXJnZWQgY29uZmlnIHZhbHVlIGF0IGRlZmluZSB0aW1lIOKAlCB0aGUgY2FsbGJhY2sgbXVzdFxuXHRcdFx0Ly8gbm90IHJ1biB3aGVuIHRoZSBjb25zdHJ1Y3Rpb24gd2lsbCBiZSBibG9ja2VkXG5cdFx0XHRibG9ja0Vycm9ycyA6IG1lcmdlZENvbmZpZy5ibG9ja0Vycm9ycyAhPT0gZmFsc2UsXG5cdFx0XHRnYXRoZXIsXG5cdFx0XHRyZXNldFxuXHRcdH1cblx0KTtcblxuXHQvLyB6ZXJvLWFyZyBmYWN0b3J5LCB0aGUgc2FtZSBjb250cmFjdCBhcyBhIGRpcmVjdCB0eXBlJ3Ncblx0Ly8gY29uc3RydWN0SGFuZGxlcjogYnVpbGRzIHRoZSB3cmFwcGVyIGZyb20gdGhlIGdhdGhlcmVkIGhhbmRsZXIsXG5cdC8vIHJlYnVpbHQgb24gZXZlcnkgY29uc3RydWN0aW9uICh0aGUgY2FsbGJhY2sgbWF5IHJldHVybiBhIG5ldyBmdW5jdGlvblxuXHQvLyBlYWNoIHRpbWUpOyBiZWZvcmUgdGhlIGdhdGhlciDigJQgYW5kIGFmdGVyIGEgZmFpbGVkIG9uZSDigJQgaXQgYnVpbGRzXG5cdC8vIHRoZSBzaGltJ3Mgd3JhcHBlciwgd2hpY2ggdGhlIGVycm9yIHBhdGggdGhlbiByZXBsYWNlc1xuXHRjb25zdCBsYXp5Q29uc3RydWN0SGFuZGxlciA9IGZ1bmN0aW9uICgpIHtcblx0XHRpZiAoY2VsbC5oYW5kbGVyID09PSB1bmRlZmluZWQpIHtcblx0XHRcdGNvbnN0IHNoaW1SZXN1bHQgPSBzaGltQ29uc3RydWN0SGFuZGxlcigpO1xuXHRcdFx0cmV0dXJuIHNoaW1SZXN1bHQ7XG5cdFx0fVxuXHRcdGNvbnN0IHsgaGFuZGxlciB9ID0gY2VsbDtcblx0XHRjb25zdCBtb2RpZmljYXRvckJvZHkgPSBjb21waWxlTmV3TW9kaWZpY2F0b3JGdW5jdGlvbkJvZHkoVHlwZU5hbWUpO1xuXHRcdGNvbnN0IHdyYXBwZWRCb2R5ID0gbW9kaWZpY2F0b3JCb2R5KFxuXHRcdFx0aGFuZGxlcixcblx0XHRcdENyZWF0aW9uSGFuZGxlcixcblx0XHRcdFN5bWJvbENvbnN0cnVjdG9yTmFtZVxuXHRcdCk7XG5cdFx0Y29uc3QgaGFuZGxlclJlc3VsdCA9IHdyYXBwZWRCb2R5KCk7XG5cdFx0cmV0dXJuIGhhbmRsZXJSZXN1bHQ7XG5cdH07XG5cblx0b2RwKFxuXHRcdHR5cGUsXG5cdFx0J2NvbnN0cnVjdEhhbmRsZXInLCB7XG5cdFx0XHRnZXQgKCkge1xuXHRcdFx0XHRyZXR1cm4gbGF6eUNvbnN0cnVjdEhhbmRsZXI7XG5cdFx0XHR9LFxuXHRcdFx0ZW51bWVyYWJsZSAgIDogdHJ1ZSxcblx0XHRcdGNvbmZpZ3VyYWJsZSA6IHRydWVcblx0XHR9XG5cdCk7XG5cblx0b2RwKFxuXHRcdHR5cGUsXG5cdFx0J3Byb3RvJywge1xuXHRcdFx0Z2V0ICgpIHtcblx0XHRcdFx0Y29uc3QgcmVzdWx0ID0gY2VsbC5wcm90bztcblx0XHRcdFx0cmV0dXJuIHJlc3VsdDtcblx0XHRcdH0sXG5cdFx0XHRlbnVtZXJhYmxlICAgOiB0cnVlLFxuXHRcdFx0Y29uZmlndXJhYmxlIDogdHJ1ZVxuXHRcdH1cblx0KTtcblxuXHQvLyBhIGZyZXNoIGNvcHkgcGVyIHJlYWQ6IGFzQ2xhc3MgaXMgcGVyLWNvbnN0cnVjdGlvbiBhbmQgbXVzdCBuZXZlclxuXHQvLyBsZWFrIGludG8gdGhlIHNoYXJlZCBtZXJnZWQgY29uZmlnXG5cdG9kcChcblx0XHR0eXBlLFxuXHRcdCdjb25maWcnLCB7XG5cdFx0XHRnZXQgKCkge1xuXHRcdFx0XHRjb25zdCByZXN1bHQgPSBPYmplY3QuYXNzaWduKFxuXHRcdFx0XHRcdHt9LFxuXHRcdFx0XHRcdG1lcmdlZENvbmZpZyxcblx0XHRcdFx0XHR7IGFzQ2xhc3MgOiBjZWxsLmFzQ2xhc3MgfVxuXHRcdFx0XHQpO1xuXHRcdFx0XHRyZXR1cm4gcmVzdWx0O1xuXHRcdFx0fSxcblx0XHRcdGVudW1lcmFibGUgICA6IHRydWUsXG5cdFx0XHRjb25maWd1cmFibGUgOiB0cnVlXG5cdFx0fVxuXHQpO1xuXG59O1xuXG5jb25zdCB0eXBlRGVzY3JpcHRvckNyZWF0b3IgPSBmdW5jdGlvbiAoXG5cdHRoaXM6IFR5cGVEZXNjcmlwdG9ySW5zdGFuY2UsXG5cdGRlZmluZU9yaWdpbjogVHlwZUFic29yYmVyLFxuXHR0eXBlczogVHlwZXNNYXAsXG5cdFR5cGVOYW1lOiBzdHJpbmcsXG5cdGNvbnN0cnVjdEhhbmRsZXI6IE1uZW1vbmljYUNvbnN0cnVjdG9yRmFjdG9yeSxcblx0cHJvdG86IHsgW2luZGV4OiBzdHJpbmddOiB1bmtub3duIH0sXG5cdGNvbmZpZzogeyBbaW5kZXg6IHN0cmluZ106IHVua25vd24gfSxcblx0bGF6eUdldHRlcj86IExhenlEZWY8b2JqZWN0Pixcbikge1xuXG5cdC8vIGhlcmUgXCJ0eXBlc1wiIHJlZmVycyB0byBzdWJ0eXBlcyBvZiB0eXBlIG9yIGNvbGxlY3Rpb24gb2JqZWN0IHt9XG5cblx0Y29uc3QgcGFyZW50VHlwZSA9IHR5cGVzWyBTeW1ib2xQYXJlbnRUeXBlIF0gfHwgbnVsbDtcblxuXHRjb25zdCBpc1N1YlR5cGUgPSBwYXJlbnRUeXBlID8gdHJ1ZSA6IGZhbHNlO1xuXG5cdGNvbnN0IGNvbGxlY3Rpb24gPSBpc1N1YlR5cGVcblx0XHQ/IChwYXJlbnRUeXBlIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KS5jb2xsZWN0aW9uIGFzIG9iamVjdFxuXHRcdDogdHlwZXNbIE1ORU1PU1lORSBdO1xuXG5cdGlmICh0eXBlcy5oYXMoVHlwZU5hbWUpKSB7XG5cdFx0dGhyb3cgbmV3IEFMUkVBRFlfREVDTEFSRUQoVHlwZU5hbWUpO1xuXHR9XG5cblx0Ly8gY29uc3Qgc3VidHlwZXMgPSBkZXNjcmlwdG9ycy5jcmVhdGVUeXBlc0NvbGxlY3Rpb24oKTtcblx0Y29uc3Qgc3VidHlwZXMgPSBuZXcgTWFwPHN0cmluZywgb2JqZWN0PigpO1xuXG5cdGNvbnN0IHRpdGxlID0gYCR7VFlQRV9USVRMRV9QUkVGSVh9JHtUeXBlTmFtZX1gO1xuXG5cdC8vICduYW1lJyBpcyBhIENPTExFQ1RJT04gb3B0aW9uIG9ubHk6IGEgdXNlciBwYXNzaW5nIGl0IGhlcmUgbWVhbnQgdG9cblx0Ly8gbmFtZSB0aGUgY29sbGVjdGlvbiwgbm90IHRoZSB0eXBlIOKAlCBzYXkgc28gcmVhZGFibHlcblx0aWYgKCBjb25maWcgIT09IHVuZGVmaW5lZCAmJiB0eXBlb2YgY29uZmlnID09PSAnb2JqZWN0JyAmJiAnbmFtZScgaW4gY29uZmlnICkge1xuXHRcdGNvbnN0IG5hbWVFcnJvciA9ICdcXFwibmFtZVxcXCIgaXMgYSBjb2xsZWN0aW9uIG9wdGlvbiAnICtcblx0XHRcdCcoY3JlYXRlVHlwZXNDb2xsZWN0aW9uKHsgbmFtZSB9KSkg4oCUIGl0IGNhbm5vdCBiZSBzZXQgb24gYSB0eXBlJztcblx0XHR0aHJvdyBuZXcgT1BUSU9OU19FUlJPUiggbmFtZUVycm9yICk7XG5cdH1cblx0Y29uZmlnID0gT2JqZWN0LmFzc2lnbihcblx0XHR7fSxcblx0XHQoY29sbGVjdGlvbiBhcyBSZWNvcmQ8c3ltYm9sLCB1bmtub3duPilbIFN5bWJvbENvbmZpZyBdLFxuXHRcdGNvbmZpZ1xuXHQpO1xuXHQvLyBuZXZlciBpbmhlcml0ZWQgaW50byB0aGUgdHlwZSdzIGNvbmZpZyBlaXRoZXJcblx0UmVmbGVjdC5kZWxldGVQcm9wZXJ0eSggY29uZmlnLCAnbmFtZScgKTtcblxuXHRjb25zdCB0eXBlID0gT2JqZWN0LmFzc2lnbihcblx0XHR0aGlzIGFzIFR5cGVEZXNjcmlwdG9ySW5zdGFuY2UgJiBUeXBlRGVmLFxuXHRcdHtcblxuXHRcdFx0Z2V0IGNvbnN0cnVjdEhhbmRsZXIgKCkge1xuXHRcdFx0XHRyZXR1cm4gY29uc3RydWN0SGFuZGxlcjtcblx0XHRcdH0sXG5cblxuXHRcdFx0VHlwZU5hbWUsXG5cdFx0XHRwcm90byxcblxuXHRcdFx0aXNTdWJUeXBlLFxuXHRcdFx0c3VidHlwZXMsXG5cdFx0XHRwYXJlbnRUeXBlLFxuXG5cdFx0XHRjb2xsZWN0aW9uLFxuXG5cdFx0XHR0aXRsZSxcblxuXHRcdFx0Y29uZmlnLFxuXG5cdFx0XHRob29rcyA6IE9iamVjdC5jcmVhdGUobnVsbClcblxuXHRcdH1cblx0KTtcblxuXHRnZXRTdGFjay5jYWxsKFxuXHRcdHRoaXMgYXMgU3RhY2thYmxlSW5zdGFuY2UsXG5cdFx0YERlZmluaXRpb24gb2YgWyAke1R5cGVOYW1lfSBdIG1hZGUgYXQ6YCxcblx0XHRbXSxcblx0XHRkZWZpbmVPcmlnaW5cblx0KTtcblxuXHQvLyBsYXp5IHR5cGVzOiBwcm90byAvIGNvbmZpZyAvIGNvbnN0cnVjdEhhbmRsZXIgYmVjb21lIGZhY2FkZXMgb3ZlciB0aGVcblx0Ly8gcGVyLWNvbnN0cnVjdGlvbiBnYXRoZXIgY2VsbCDigJQgc2VlIGluc3RhbGxMYXp5RGVmaW5pdGlvbiBhYm92ZSBhbmRcblx0Ly8gbGF6eURlZmluaXRpb24udHNcblx0aWYgKGxhenlHZXR0ZXIgIT09IHVuZGVmaW5lZCkge1xuXHRcdGluc3RhbGxMYXp5RGVmaW5pdGlvbihcblx0XHRcdHR5cGUsXG5cdFx0XHRUeXBlTmFtZSxcblx0XHRcdGNvbnN0cnVjdEhhbmRsZXIsXG5cdFx0XHRwcm90byxcblx0XHRcdGNvbmZpZyxcblx0XHRcdGxhenlHZXR0ZXJcblx0XHQpO1xuXHR9XG5cblx0b2RwKFxuXHRcdHN1YnR5cGVzLFxuXHRcdFN5bWJvbFBhcmVudFR5cGUsIHtcblx0XHRcdGdldCAoKSB7XG5cdFx0XHRcdHJldHVybiB0eXBlO1xuXHRcdFx0fVxuXHRcdH1cblx0KTtcblxuXHQvLyBjb25zdCBhbmNlc3RvciA9IGlzU3ViVHlwZSA/IE9iamVjdC5jcmVhdGUobnVsbCkgOiBwcm90bztcblx0Ly8gYSBsYXp5IHJvb3QncyBhbmNlc3RvciBpcyBub3Qga25vd24gYXQgZGVmaW5lIHRpbWUgZWl0aGVyOiBUeXBlUHJveHlcblx0Ly8gaW5zdGFsbHMgYSBmYWNhZGUgb3ZlciB0aGUgZ2F0aGVyIGNlbGwgd2hlbiBpdCByZWNlaXZlcyB1bmRlZmluZWQgZm9yXG5cdC8vIGEgbm9uLXN1YnR5cGUgaGVyZVxuXHRjb25zdCBhbmNlc3RvciA9IChpc1N1YlR5cGUgfHwgbGF6eUdldHRlciAhPT0gdW5kZWZpbmVkKSA/IHVuZGVmaW5lZCA6IHByb3RvO1xuXHRjb25zdCB0eXBlUHJveHkgPSBuZXcgVHlwZVByb3h5KFxuXHRcdHR5cGUsXG5cdFx0YW5jZXN0b3Jcblx0KTtcblx0cmVnaXN0ZXJUeXBlQ29uc3RydWN0b3IodHlwZVByb3h5LCB0eXBlKTtcblx0dHlwZXMuc2V0KFxuXHRcdFR5cGVOYW1lLFxuXHRcdHR5cGVQcm94eVxuXHQpO1xuXG5cdC8vIHR5cGVzLnNldCggVHlwZU5hbWUsIG5ldyBUeXBlUHJveHkoIHR5cGUgKSApO1xuXG5cdGNvbnN0IHJlc3VsdCA9IHR5cGVzLmdldChUeXBlTmFtZSk7XG5cdHJldHVybiByZXN1bHQ7XG5cbn07XG5cbi8vIHRoZSBjcmVhdG9yLCBhcyBpdCBpcyB1c2VkOiBpbnZva2VkIHdpdGggYG5ld2AgKHRoZSBjcmVhdGVGcm9tKiBjYWxsXG4vLyBzaXRlcyBiZWxvdyksIGl0IHJldHVybnMgdGhlIFR5cGVQcm94eSBpdCByZWdpc3RlcnMgaW4gdGhlIHN1YnR5cGVzIG1hcFxuLy8g4oCUIGEgUHJveHkgbWF0ZXJpYWxpemluZyB0aGUgVHlwZUNsYXNzIHN1cmZhY2UgZHluYW1pY2FsbHkg4oCUIHdoaWxlIGl0c1xuLy8gcHJvdG90eXBlIGlzIHRoZSBkZXNjcmlwdG9yJ3MgVHlwZURlc2NyaXB0b3JJbnN0YW5jZSBjb250cmFjdFxudHlwZSBUeXBlRGVzY3JpcHRvckFyZ3MgPSBQYXJhbWV0ZXJzPHR5cGVvZiB0eXBlRGVzY3JpcHRvckNyZWF0b3I+O1xuaW50ZXJmYWNlIFR5cGVEZXNjcmlwdG9yQ29uc3RydWN0b3IgZXh0ZW5kcyBOZXdhYmxlRnVuY3Rpb24ge1xuXHRuZXcgKC4uLmFyZ3M6IFR5cGVEZXNjcmlwdG9yQXJncyk6IFR5cGVDbGFzcztcblx0KHRoaXM6IFR5cGVEZXNjcmlwdG9ySW5zdGFuY2UsIC4uLmFyZ3M6IFR5cGVEZXNjcmlwdG9yQXJncyk6IFJldHVyblR5cGU8dHlwZW9mIHR5cGVEZXNjcmlwdG9yQ3JlYXRvcj47XG5cdHJlYWRvbmx5IHByb3RvdHlwZTogVHlwZURlc2NyaXB0b3JJbnN0YW5jZTtcbn1cblxuLy8gdGhlIGNyZWF0b3IgaXMgb25seSBldmVyIGludm9rZWQgd2l0aCBgbmV3YDsgYSBmdW5jdGlvbiBleHByZXNzaW9uXG4vLyBjYXJyaWVzIG5vIGNvbnN0cnVjdCBzaWduYXR1cmUsIHNvIGl0IGlzIG5hbWVkIG9uY2UgYXMgdGhlIGNvbnN0cnVjdG9yXG4vLyBpbnRlcmZhY2UgaXQgaXMgdXNlZCB0aHJvdWdoIOKAlCB0aGUgcHJvdG90eXBlIGNvbnRyYWN0IGlzIGF0dGFjaGVkXG4vLyBpbW1lZGlhdGVseSBiZWxvd1xuY29uc3QgVHlwZURlc2NyaXB0b3IgPSB0eXBlRGVzY3JpcHRvckNyZWF0b3IgYXMgVHlwZURlc2NyaXB0b3JDb25zdHJ1Y3RvcjtcblxuT2JqZWN0LmFzc2lnbihcblx0VHlwZURlc2NyaXB0b3IucHJvdG90eXBlLFxuXHRob29rc0FwaVxuKTtcblxuVHlwZURlc2NyaXB0b3IucHJvdG90eXBlLmRlZmluZSA9IGZ1bmN0aW9uIChcblx0dGhpczogVHlwZURlc2NyaXB0b3JJbnN0YW5jZSxcblx0VHlwZU9yVHlwZU5hbWU6IHN0cmluZyB8IERlZmluZU5ld2FibGVPckNhbGxhYmxlLFxuXHRjb25zdHJ1Y3RIYW5kbGVyT3JDb25maWc/OiBEZWZpbmVOZXdhYmxlT3JDYWxsYWJsZSB8IG9iamVjdCB8IGJvb2xlYW4sXG5cdGNvbmZpZz86IG9iamVjdCB8IGJvb2xlYW5cbikge1xuXHRjb25zdCByZXN1bHQgPSBkZWZpbmUuY2FsbChcblx0XHRkZWZpbmUsXG5cdFx0dGhpcy5zdWJ0eXBlcyBhcyBUeXBlc01hcCxcblx0XHRUeXBlT3JUeXBlTmFtZSxcblx0XHRjb25zdHJ1Y3RIYW5kbGVyT3JDb25maWcsXG5cdFx0Y29uZmlnXG5cdCk7XG5cdHJldHVybiByZXN1bHQ7XG59O1xuXG5UeXBlRGVzY3JpcHRvci5wcm90b3R5cGUubGF6eSA9IGZ1bmN0aW9uIChcblx0dGhpczogVHlwZURlc2NyaXB0b3JJbnN0YW5jZSxcblx0VHlwZU5hbWU6IHN0cmluZyxcblx0Z2V0dGVyPzogTGF6eURlZjxvYmplY3Q+LFxuXHRjb25maWc/OiBvYmplY3QgfCBib29sZWFuXG4pIHtcblx0Y29uc3QgcmVzdWx0ID0gbGF6eS5jYWxsKFxuXHRcdHRoaXMsXG5cdFx0dGhpcy5zdWJ0eXBlcyBhcyBUeXBlc01hcCxcblx0XHRUeXBlTmFtZSxcblx0XHRnZXR0ZXIsXG5cdFx0Y29uZmlnXG5cdCk7XG5cdHJldHVybiByZXN1bHQ7XG59O1xuXG5UeXBlRGVzY3JpcHRvci5wcm90b3R5cGUubG9va3VwID0gZnVuY3Rpb24gKFxuXHR0aGlzOiBUeXBlRGVzY3JpcHRvckluc3RhbmNlLFxuXHRUeXBlTmVzdGVkUGF0aDogc3RyaW5nXG4pIHtcblx0Ly8gcmVsYXRpdmUgZmlyc3Q6IHJlc29sdmUgYW1vbmcgdGhpcyB0eXBlJ3Mgb3duIHN1YnR5cGVzLFxuXHQvLyBlLmcuIEFkbWluVHlwZS5sb29rdXAoJ1N1YlR5cGUnKSBvciAnU3ViVHlwZS5EZWVwU3ViVHlwZSdcblx0Y29uc3QgcmVsYXRpdmVSZXN1bHQgPSBsb29rdXAuY2FsbChcblx0XHR0aGlzLnN1YnR5cGVzIGFzIFR5cGVzTWFwLFxuXHRcdFR5cGVOZXN0ZWRQYXRoXG5cdCk7XG5cdGlmIChyZWxhdGl2ZVJlc3VsdCkge1xuXHRcdHJldHVybiByZWxhdGl2ZVJlc3VsdDtcblx0fVxuXHQvLyByb290IGZhbGxiYWNrOiByZXNvbHZlIGFic29sdXRlIHJlZ2lzdHJ5IHBhdGhzIGZyb20gdGhlXG5cdC8vIGNvbGxlY3Rpb24sIGUuZy4gQWRtaW5UeXBlLmxvb2t1cCgnVXNlclR5cGUuQWRtaW5UeXBlJyksXG5cdC8vIHdoaWNoIGlzIHdoYXQgdGhlIFR5cGVMb29rdXA8UmVnaXN0cnk+IHR5cGUgY29udHJhY3QgcHJvbWlzZXNcblx0Y29uc3QgY29sbGVjdGlvbiA9IHRoaXMuY29sbGVjdGlvbiBhcyBDb2xsZWN0aW9uRGVmO1xuXHQvLyBDb2xsZWN0aW9uRGVmLmxvb2t1cCBpcyB0aGUgcnVudGltZSBjb250cmFjdCAoQ29sbGVjdGlvbkxvb2t1cCksIHNvIGFcblx0Ly8gcGxhaW4gc3RyaW5nIHBhdGggeWllbGRzIFR5cGVDbGFzcyB8IHVuZGVmaW5lZCB3aXRoIG5vIGNhc3Rcblx0Y29uc3Qgcm9vdFJlc3VsdCA9IGNvbGxlY3Rpb24ubG9va3VwKFR5cGVOZXN0ZWRQYXRoKTtcblx0cmV0dXJuIHJvb3RSZXN1bHQ7XG59O1xuXG4vLyBwcm90b3R5cGUtbGV2ZWwgZ2V0dGVyIChub3QgYSBwbGFpbiBtZXRob2QpIHNvIHRoYXQgYm90aCBjYWxsXG4vLyBmb3JtcyBrZWVwIHdvcmtpbmc6IHR5cGUuZGVjb3JhdGUob3B0aW9ucykgYW5kIHRoZSBkZXN0cnVjdHVyZWRcbi8vIGNvbnN0IHsgZGVjb3JhdGUgfSA9IHR5cGUg4oCUIHRoZSBnZXR0ZXIgYmluZHMgdGhlIGN1cnJlbnRcbi8vIGRlc2NyaXB0b3IgYXQgYWNjZXNzIHRpbWUsIHNhbWUgYXMgdGhlIGNvbGxlY3Rpb24tbGV2ZWwgZGVjb3JhdGVcbm9kcChcblx0VHlwZURlc2NyaXB0b3IucHJvdG90eXBlLFxuXHQnZGVjb3JhdGUnLCB7XG5cdFx0Z2V0ICh0aGlzOiBUeXBlRGVzY3JpcHRvckluc3RhbmNlKSB7XG5cdFx0XHRjb25zdCBzZWxmID0gdGhpcztcblx0XHRcdGNvbnN0IHJlc3VsdCA9IGZ1bmN0aW9uIChvcHRpb25zPzogb2JqZWN0IHwgYm9vbGVhbikge1xuXHRcdFx0XHRjb25zdCBkZWNvcmF0b3IgPSBmdW5jdGlvbiAoY3N0cjogRGVmaW5lTmV3YWJsZSkge1xuXHRcdFx0XHRcdGNvbnN0IHsgbmFtZSB9ID0gY3N0cjtcblx0XHRcdFx0XHQvLyBkZWZpbmUoKSByZXR1cm5zIHRoZSByZWdpc3RlcmVkIGNvbnN0cnVjdG9yIGl0c2VsZiDigJRcblx0XHRcdFx0XHQvLyB0aGUgZnVsbCBUeXBlQ2xhc3MgaXMgYSByaWNoZXIgaG9uZXN0IHR5cGUgdGhhbiBhbnkgY2FzdFxuXHRcdFx0XHRcdGNvbnN0IGRlZmluZVJlc3VsdCA9IHNlbGYuZGVmaW5lKFxuXHRcdFx0XHRcdFx0bmFtZSxcblx0XHRcdFx0XHRcdGNzdHIsXG5cdFx0XHRcdFx0XHRvcHRpb25zXG5cdFx0XHRcdFx0KTtcblx0XHRcdFx0XHRyZXR1cm4gZGVmaW5lUmVzdWx0O1xuXHRcdFx0XHR9O1xuXHRcdFx0XHRyZXR1cm4gZGVjb3JhdG9yO1xuXHRcdFx0fTtcblx0XHRcdHJldHVybiByZXN1bHQ7XG5cdFx0fSxcblx0XHRlbnVtZXJhYmxlIDogdHJ1ZVxuXHR9XG4pO1xuXG5vZHAoXG5cdFR5cGVEZXNjcmlwdG9yLnByb3RvdHlwZSxcblx0U3ltYm9sLmhhc0luc3RhbmNlLCB7XG5cdFx0Z2V0ICh0aGlzOiBUeXBlRGVzY3JpcHRvckluc3RhbmNlICYgVHlwZURlZikge1xuXHRcdFx0Y29uc3QgdHlwZSA9IGdldFR5cGVGb3JDb25zdHJ1Y3Rvcih0aGlzKSB8fCB0aGlzO1xuXHRcdFx0Y29uc3QgcmVzdWx0ID0gZ2V0Q2FjaGVkVHlwZUNoZWNrZXIodHlwZSk7XG5cdFx0XHRyZXR1cm4gcmVzdWx0O1xuXHRcdH1cblx0fVxuKTtcblxuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4vLyBQQVRIIFJFU09MVVRJT05cbi8vIFJlc29sdmVzIGEgZG90LXNlcGFyYXRlZCBwYXRoIHRvIHRoZSB0YXJnZXQgdHlwZXMgbWFwIGFuZFxuLy8gdGhlIGZpbmFsIHR5cGUgbmFtZS4gUmVjdXJzZXMgaW50byBwYXJlbnQgc3VidHlwZXMgZm9yXG4vLyBuZXN0ZWQgcGF0aHMgKGUuZy4gJ1BhcmVudC5DaGlsZCcg4oaSIFBhcmVudC5zdWJ0eXBlcyArICdDaGlsZCcpLlxuLy8gUmV0dXJucyB0aGUgcGFyZW50IFR5cGVDbGFzcyB3aGVuIHRoZSBoZWFkIHNlZ21lbnQgcmVzb2x2ZXNcbi8vIHRvIGFuIGV4aXN0aW5nIHR5cGUg4oCUIG5lZWRlZCBmb3IgbGF6eS1nZXR0ZXIgc3VidHlwZSBkZWZpbml0aW9uLlxuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG5cbmNvbnN0IHJlc29sdmVEZWZpbml0aW9uQ29udGV4dCA9IGZ1bmN0aW9uIChcblx0c3VidHlwZXM6IFR5cGVzTWFwLFxuXHRwYXRoOiBzdHJpbmdcbik6IHtcblx0XHR0YXJnZXQ6IFR5cGVzTWFwO1xuXHRcdG5hbWU6IHN0cmluZztcblx0XHRwYXJlbnQ/OiBUeXBlQ2xhc3M7XG5cdH0ge1xuXHRjb25zdCBzcGxpdCA9IGdldFR5cGVTcGxpdFBhdGgocGF0aCk7XG5cdGNvbnN0IFsgaGVhZCwgLi4ucmVzdCBdID0gc3BsaXQ7XG5cdGNvbnN0IHBhcmVudCA9IGxvb2t1cC5jYWxsKFxuXHRcdHN1YnR5cGVzLFxuXHRcdGhlYWRcblx0KTtcblxuXHRpZiAoIXBhcmVudCkge1xuXHRcdGlmIChyZXN0Lmxlbmd0aCA+IDApIHtcblx0XHRcdHRocm93IG5ldyBXUk9OR19UWVBFX0RFRklOSVRJT04oYHBhcmVudCAke2hlYWR9IGRlZmluaXRpb24gaXMgbm90IHlldCBleGlzdHMhYCk7XG5cdFx0fVxuXHRcdGNvbnN0IG5vUGFyZW50UmVzdWx0ID0geyB0YXJnZXQgOiBzdWJ0eXBlcywgbmFtZSA6IGhlYWQgfTtcblx0XHRyZXR1cm4gbm9QYXJlbnRSZXN1bHQ7XG5cdH1cblxuXHRpZiAocmVzdC5sZW5ndGggPiAwKSB7XG5cdFx0Y29uc3QgbmVzdGVkUmVzdWx0ID0gcmVzb2x2ZURlZmluaXRpb25Db250ZXh0KFxuXHRcdFx0cGFyZW50LnN1YnR5cGVzIGFzIFR5cGVzTWFwLFxuXHRcdFx0cmVzdC5qb2luKCcuJylcblx0XHQpO1xuXHRcdHJldHVybiBuZXN0ZWRSZXN1bHQ7XG5cdH1cblxuXHRjb25zdCByZXNvbHZlZFJlc3VsdCA9IHsgdGFyZ2V0IDogc3VidHlwZXMsIG5hbWUgOiBoZWFkLCBwYXJlbnQgfTtcblx0cmV0dXJuIHJlc29sdmVkUmVzdWx0O1xufTtcblxuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4vLyBEVVBMSUNBVEUgR1VBUkRcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuXG5jb25zdCBjaGVja0R1cGxpY2F0ZSA9IGZ1bmN0aW9uICh0YXJnZXQ6IFR5cGVzTWFwLCBuYW1lOiBzdHJpbmcpOiB2b2lkIHtcblx0Y29uc3QgZXhpc3RpbmcgPSBsb29rdXAuY2FsbChcblx0XHR0YXJnZXQsXG5cdFx0bmFtZVxuXHQpO1xuXHRpZiAoZXhpc3RpbmcpIHtcblx0XHR0aHJvdyBuZXcgQUxSRUFEWV9ERUNMQVJFRChuYW1lKTtcblx0fVxufTtcblxuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4vLyBDT05TVFJVQ1RJT04gU1RSQVRFR0lFU1xuLy8gVHdvIGJyYW5jaGVzLCBzYW1lIHJldHVybiB0eXBlLCBubyByZWN1cnNpb24uXG4vLyBCb3RoIHJlY2VpdmUgdGhlIHJlc29sdmVkIGNvbnRleHQgYW5kIHJldHVybiBUeXBlRGVzY3JpcHRvci5cbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuXG4vLyB3aGF0IGlzIGdpdmVuIGluIHRoZSBjb25maWcgcGxhY2Ugb3ZlcmxhcHMgZGVmYXVsdE9wdGlvbnMgKHNlZSBjb25zdGFudHMpOlxuLy8gYW4gb2JqZWN0IGl0cyBvd24ga2V5cywgYSBib29sZWFuIHN0cmljdENoYWluIGFsb25lLCBhbmQgYSBmdW5jdGlvblxuLy8gTW9kaWZpY2F0aW9uQ29uc3RydWN0b3IgYWxvbmUuIEFueXRoaW5nIGVsc2Ugb3ZlcmxhcHMgbm90aGluZ1xuY29uc3QgbWFrZU93bkNvbmZpZyA9IGZ1bmN0aW9uIChjb25maWc6IHVua25vd24pOiBjb25zdHJ1Y3Rvck9wdGlvbnMge1xuXHRpZiAodHlwZW9mIGNvbmZpZyA9PT0gJ2Jvb2xlYW4nKSB7XG5cdFx0Y29uc3Qgc3RyaWN0Q2hhaW5SZXN1bHQgPSB7IHN0cmljdENoYWluIDogY29uZmlnIH07XG5cdFx0cmV0dXJuIHN0cmljdENoYWluUmVzdWx0O1xuXHR9XG5cdGlmICh0eXBlb2YgY29uZmlnID09PSAnZnVuY3Rpb24nKSB7XG5cdFx0Y29uc3QgbW9kaWZpY2F0b3JSZXN1bHQgPSB7XG5cdFx0XHRNb2RpZmljYXRpb25Db25zdHJ1Y3RvciA6IGNvbmZpZyBhcyBNb2RpZmljYXRpb25Db25zdHJ1Y3RvckZhY3Rvcnlcblx0XHR9O1xuXHRcdHJldHVybiBtb2RpZmljYXRvclJlc3VsdDtcblx0fVxuXHRjb25zdCByZXN1bHQgPSB0eXBlb2YgY29uZmlnID09PSAnb2JqZWN0JyAmJiBjb25maWcgIT09IG51bGwgPyBjb25maWcgOiB7fTtcblx0cmV0dXJuIHJlc3VsdDtcbn07XG5cbmNvbnN0IGNyZWF0ZUZyb21EaXJlY3RIYW5kbGVyID0gZnVuY3Rpb24gKFxuXHRkZWZpbmVPcmlnaW46IFR5cGVBYnNvcmJlcixcblx0dGFyZ2V0OiBUeXBlc01hcCxcblx0bmFtZTogc3RyaW5nLFxuXHRoYW5kbGVyOiBDb25zdHJ1Y3RIYW5kbGVyIHwgdW5kZWZpbmVkLFxuXHRjb25maWc6IHVua25vd24sXG5cdGxhenlHZXR0ZXI/OiBMYXp5RGVmPG9iamVjdD5cbikge1xuXHQvLyBmb3IgYSBsYXp5IHR5cGUgdGhlIGhhbmRsZXIgc3RheXMgdGhlIGVtcHR5IHNoaW06IHRoZSByZWFsIGNvbnN0cnVjdG9yXG5cdC8vIGlzIGdhdGhlcmVkIGZyb20gdGhlIGNhbGxiYWNrIG9uY2UgcGVyIGNvbnN0cnVjdGlvbiAoc2VlXG5cdC8vIGluc3RhbGxMYXp5RGVmaW5pdGlvbiBhYm92ZSBhbmQgbGF6eURlZmluaXRpb24udHMpXG5cdGhhbmRsZXIgPSBoYW5kbGVyIHx8IGZ1bmN0aW9uICgpIHsgfTtcblx0Y29uc3QgYXNDbGFzcyA9IGlzQ2xhc3MoaGFuZGxlcik7XG5cdGNvbnN0IG1vZGlmaWNhdG9yQm9keSA9IGNvbXBpbGVOZXdNb2RpZmljYXRvckZ1bmN0aW9uQm9keShuYW1lKTtcblxuXHRjb25zdCBtYWtlQ29uc3RydWN0SGFuZGxlciA9IG1vZGlmaWNhdG9yQm9keShcblx0XHRoYW5kbGVyIGFzIENvbnN0cnVjdEhhbmRsZXIsXG5cdFx0Q3JlYXRpb25IYW5kbGVyLFxuXHRcdFN5bWJvbENvbnN0cnVjdG9yTmFtZVxuXHQpO1xuXG5cdC8vIHRoZSBkZXRlY3RlZCBtb2RlIGdvZXMgaW50byB0aGUgdHlwZSdzIG93biBjb3B5LCBuZXZlciBpbnRvIHRoZVxuXHQvLyBjYWxsZXIncyBvcHRpb25zIG9iamVjdFxuXHRjb25zdCB0eXBlQ29uZmlnOiBUeXBlQ29uZmlnID0gT2JqZWN0LmFzc2lnbihcblx0XHR7fSxcblx0XHRtYWtlT3duQ29uZmlnKGNvbmZpZyksXG5cdFx0eyBhc0NsYXNzIH1cblx0KTtcblxuXHRjb25zdCBwcm90byA9IChcblx0XHRob3AoXG5cdFx0XHRoYW5kbGVyLFxuXHRcdFx0J3Byb3RvdHlwZSdcblx0XHQpICYmXG5cdFx0KHR5cGVvZiBoYW5kbGVyLnByb3RvdHlwZSA9PT0gJ29iamVjdCcpXG5cdCkgPyBoYW5kbGVyLnByb3RvdHlwZSA6IGdldERlZmF1bHRQcm90b3R5cGUoKTtcblxuXHQvLyByZWplY3QgdGhlIHVuc3VwcG9ydGVkIGhhbmRsZXIgc2hhcGVzIChnZW5lcmF0b3JzLCBzeW5jIGFycm93cyxcblx0Ly8gc2hvcnRoYW5kIG1ldGhvZHMsIGJvdW5kIGZ1bmN0aW9ucykgQkVGT1JFIHRoZSB0eXBlIGlzIGNyZWF0ZWQsIHNvXG5cdC8vIGEgcmVqZWN0ZWQgZGVmaW5lIGxlYXZlcyBub3RoaW5nIHJlZ2lzdGVyZWQuIFNraXBwZWQgd2hlbiB0aGUgbmFtZVxuXHQvLyBpcyB0YWtlbjogdGhlIFR5cGVEZXNjcmlwdG9yIGJlbG93IHRocm93cyB0aGUgY2Fub25pY2FsXG5cdC8vIEFMUkVBRFlfREVDTEFSRUQsIHdoaWNoIHdpbnMgb3ZlciB0aGUgc2hhcGUgZXJyb3Jcblx0aWYgKCAhdGFyZ2V0LmhhcyggbmFtZSApICkge1xuXHRcdGNsYXNzaWZ5Q29uc3RydWN0SGFuZGxlcihcblx0XHRcdG5hbWUsXG5cdFx0XHRoYW5kbGVyXG5cdFx0KTtcblx0fVxuXG5cdGNvbnN0IHJlc3VsdCA9IG5ldyBUeXBlRGVzY3JpcHRvcihcblx0XHRkZWZpbmVPcmlnaW4sXG5cdFx0dGFyZ2V0LFxuXHRcdG5hbWUsXG5cdFx0bWFrZUNvbnN0cnVjdEhhbmRsZXIsXG5cdFx0cHJvdG8sXG5cdFx0dHlwZUNvbmZpZyxcblx0XHRsYXp5R2V0dGVyXG5cdCk7XG5cdHJldHVybiByZXN1bHQ7XG59O1xuXG4vLyAubGF6eSgpIGlzIGEgcmVndWxhciBkZWZpbmUgd2hvc2UgaGFuZGxlciBpcyB0aGUgZW1wdHkgc2hpbTsgdGhlIHJlYWxcbi8vIGNvbnN0cnVjdG9yIGlzIGdhdGhlcmVkIGZyb20gdGhlIGNhbGxiYWNrIG9uY2UgcGVyIGNvbnN0cnVjdGlvbiDigJQgc2VlXG4vLyBpbnN0YWxsTGF6eURlZmluaXRpb24gYWJvdmUgYW5kIGxhenlEZWZpbml0aW9uLnRzLiBOT1RISU5HIGlzIGRlcml2ZWRcbi8vIGZyb20gdGhlIGNhbGxiYWNrIGhlcmU6IGl0IGlzIG5ldmVyIGNhbGxlZCBhdCBkZWZpbmUgdGltZSwgc28gZm9yd2FyZFxuLy8gcmVmZXJlbmNlcyBhbmQgY2lyY3VsYXIgaW1wb3J0cyB3b3JrIOKAlCB0aGUgY2FsbGJhY2sncyB0YXJnZXQgb25seSBoYXMgdG9cbi8vIGV4aXN0IGJ5IHRoZSBmaXJzdCBgbmV3YFxuY29uc3QgY3JlYXRlRnJvbUxhenlEZWZpbml0aW9uID0gZnVuY3Rpb24gKFxuXHRkZWZpbmVPcmlnaW46IFR5cGVBYnNvcmJlcixcblx0dGFyZ2V0OiBUeXBlc01hcCxcblx0bmFtZTogc3RyaW5nLFxuXHRnZXR0ZXI6IExhenlEZWY8b2JqZWN0Pixcblx0Y29uZmlnOiB1bmtub3duXG4pIHtcblxuXHRjb25zdCByZXN1bHQgPSBjcmVhdGVGcm9tRGlyZWN0SGFuZGxlcihcblx0XHRkZWZpbmVPcmlnaW4sXG5cdFx0dGFyZ2V0LFxuXHRcdG5hbWUsXG5cdFx0dW5kZWZpbmVkLFxuXHRcdGNvbmZpZyxcblx0XHRnZXR0ZXJcblx0KTtcblx0cmV0dXJuIHJlc3VsdDtcbn07XG5cbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuLy8gTUFJTiBESVNQQVRDSEVSXG4vLyBBbGwgYnJhbmNoZXMgZnVubmVsIGhlcmUuIFJlY3Vyc2lvbiBpcyBpc29sYXRlZCB0byBwYXRoXG4vLyByZXNvbHV0aW9uIChyZXNvbHZlRGVmaW5pdGlvbkNvbnRleHQpIGFuZCB0aGUgc2luZ2xlIGNhc2Vcbi8vIG9mIGEgbmFtZWQgZnVuY3Rpb24gcGFzc2VkIGFzIHRoZSBmaXJzdCBhcmd1bWVudC5cbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuXG5leHBvcnQgY29uc3QgZGVmaW5lID0gZnVuY3Rpb24gKFxuXHR0aGlzOiB1bmtub3duLFxuXHRzdWJ0eXBlczogVHlwZXNNYXAsXG5cdFR5cGVPclR5cGVOYW1lOiBzdHJpbmcgfCBEZWZpbmVOZXdhYmxlT3JDYWxsYWJsZSxcblx0Y29uc3RydWN0SGFuZGxlck9yQ29uZmlnPzogRGVmaW5lTmV3YWJsZU9yQ2FsbGFibGUgfCBvYmplY3QgfCBib29sZWFuLFxuXHRjb25maWc/OiBvYmplY3QgfCBib29sZWFuXG4pOiBUeXBlQ2xhc3Mge1xuXG5cdC8vIC0tLSBCcmFuY2g6IGZ1bmN0aW9uIG9yIGNsYXNzIHBhc3NlZCBhcyBmaXJzdCBhcmcgLS0tXG5cdC8vIGl0cyBvd24gbmFtZSBpcyB0aGUgVHlwZU5hbWUsIHNvIHRoZSBhcmd1bWVudHMgc2hpZnQgbGVmdCBieSBvbmU6XG5cdC8vIHRoZSBzZWNvbmQgaXMgdGhlIGNvbmZpZywgYW5kIG5vdGhpbmcgYWZ0ZXIgdGhlIGNvbmZpZyBpcyByZWFkXG5cdGlmICh0eXBlb2YgVHlwZU9yVHlwZU5hbWUgPT09ICdmdW5jdGlvbicpIHtcblx0XHRjb25zdCBmbiA9IFR5cGVPclR5cGVOYW1lO1xuXHRcdGlmIChmbi5uYW1lKSB7XG5cdFx0XHRjaGVja0R1cGxpY2F0ZShcblx0XHRcdFx0c3VidHlwZXMsXG5cdFx0XHRcdGZuLm5hbWVcblx0XHRcdCk7XG5cdFx0XHRjb25zdCBkZWZpbmVSZXN1bHQgPSBkZWZpbmUuY2FsbChcblx0XHRcdFx0dGhpcyxcblx0XHRcdFx0c3VidHlwZXMsXG5cdFx0XHRcdGZuLm5hbWUsXG5cdFx0XHRcdGZuLFxuXHRcdFx0XHRjb25zdHJ1Y3RIYW5kbGVyT3JDb25maWdcblx0XHRcdCk7XG5cdFx0XHRyZXR1cm4gZGVmaW5lUmVzdWx0O1xuXHRcdH1cblx0XHQvLyBBbm9ueW1vdXMgZnVuY3Rpb24gYXMgZmlyc3QgYXJnIGlzIG5vdCBhIHZhbGlkIC5kZWZpbmUoKSBmb3JtLlxuXHRcdC8vIFVzZSAubGF6eSgoKSA9PiBDb25zdHJ1Y3RvciwgY29uZmlnPykgZm9yIGxhenkgZ2V0dGVycyBpbnN0ZWFkLlxuXHRcdHRocm93IG5ldyBUWVBFTkFNRV9NVVNUX0JFX0FfU1RSSU5HO1xuXHR9XG5cblx0Ly8gLS0tIEJyYW5jaDogc3RyaW5nIHBhdGggcGFzc2VkIGFzIGZpcnN0IGFyZyAtLS1cblx0aWYgKHR5cGVvZiBUeXBlT3JUeXBlTmFtZSAhPT0gJ3N0cmluZycpIHtcblx0XHR0aHJvdyBuZXcgV1JPTkdfVFlQRV9ERUZJTklUSU9OKCdkZWZpbml0aW9uIGlzIG5vdCBwcm92aWRlZCcpO1xuXHR9XG5cdGNoZWNrVHlwZU5hbWUoVHlwZU9yVHlwZU5hbWUpO1xuXG5cdGxldCBoYW5kbGVyOiBDb25zdHJ1Y3RIYW5kbGVyIHwgdW5kZWZpbmVkO1xuXHRpZiAodHlwZW9mIGNvbnN0cnVjdEhhbmRsZXJPckNvbmZpZyA9PT0gJ2Z1bmN0aW9uJykge1xuXHRcdGhhbmRsZXIgPSBjb25zdHJ1Y3RIYW5kbGVyT3JDb25maWcgYXMgQ29uc3RydWN0SGFuZGxlcjtcblx0fSBlbHNlIGlmICh0eXBlb2YgY29uc3RydWN0SGFuZGxlck9yQ29uZmlnID09PSAnb2JqZWN0JyB8fCB0eXBlb2YgY29uc3RydWN0SGFuZGxlck9yQ29uZmlnID09PSAnYm9vbGVhbicpIHtcblx0XHRjb25maWcgPSBjb25zdHJ1Y3RIYW5kbGVyT3JDb25maWc7XG5cdH1cblxuXHRjb25zdCB7XG5cdFx0dGFyZ2V0LCBuYW1lLCBwYXJlbnRcblx0fSA9IHJlc29sdmVEZWZpbml0aW9uQ29udGV4dChcblx0XHRzdWJ0eXBlcyxcblx0XHRUeXBlT3JUeXBlTmFtZVxuXHQpO1xuXG5cdC8vIEV4aXN0aW5nIHR5cGUgd2l0aCBubyBoYW5kbGVyOiBlcnJvciAobWF0Y2hlcyBvcmlnaW5hbCBmYWxsdGhyb3VnaClcblx0aWYgKHBhcmVudCAmJiAhaGFuZGxlcikge1xuXHRcdHRocm93IG5ldyBXUk9OR19UWVBFX0RFRklOSVRJT04oJ2RlZmluaXRpb24gaXMgbm90IHByb3ZpZGVkJyk7XG5cdH1cblxuXHRjb25zdCByZXN1bHQgPSBjcmVhdGVGcm9tRGlyZWN0SGFuZGxlcihcblx0XHR0aGlzIGFzIFR5cGVBYnNvcmJlcixcblx0XHR0YXJnZXQsXG5cdFx0bmFtZSxcblx0XHRoYW5kbGVyLFxuXHRcdGNvbmZpZ1xuXHQpO1xuXHRyZXR1cm4gcmVzdWx0O1xufTtcblxuZXhwb3J0IGNvbnN0IGxhenkgPSBmdW5jdGlvbiAoXG5cdHRoaXM6IHVua25vd24sXG5cdHN1YnR5cGVzOiBUeXBlc01hcCxcblx0VHlwZU5hbWU6IHN0cmluZyxcblx0Z2V0dGVyPzogTGF6eURlZjxvYmplY3Q+LFxuXHRjb25maWc/OiBvYmplY3QgfCBib29sZWFuXG4pOiBUeXBlQ2xhc3Mge1xuXG5cdC8vIHRoZSB1bm5hbWVkIGxhenkoKCkgPT4gQ29uc3RydWN0b3IpIGZvcm0gaXMgZHJvcHBlZDogdGhlIGNhbGxiYWNrIGlzXG5cdC8vIG5ldmVyIGNhbGxlZCBhdCBkZWZpbmUgdGltZSwgc28gdGhlcmUgaXMgbm90aGluZyB0byBkZXJpdmUgdGhlIG5hbWVcblx0Ly8gZnJvbSDigJQgdGhlIG5hbWUgbXVzdCBjb21lIGluIGV4cGxpY2l0bHlcblx0aWYgKHR5cGVvZiBUeXBlTmFtZSAhPT0gJ3N0cmluZycpIHtcblx0XHR0aHJvdyBuZXcgVFlQRU5BTUVfTVVTVF9CRV9BX1NUUklORztcblx0fVxuXG5cdGlmICh0eXBlb2YgZ2V0dGVyICE9PSAnZnVuY3Rpb24nKSB7XG5cdFx0dGhyb3cgbmV3IEhBTkRMRVJfTVVTVF9CRV9BX0ZVTkNUSU9OO1xuXHR9XG5cblx0Ly8gdGhlIGNhbGxiYWNrIHJ1bnMgcGVyIGNvbnN0cnVjdGlvbiBhbmQgbXVzdCBkZWxpdmVyIHRoZSBjb25zdHJ1Y3RvclxuXHQvLyBzeW5jaHJvbm91c2x5OiBhbiBhc3luYyBvciBnZW5lcmF0b3IgY2FsbGJhY2sgd291bGQgcHJvZHVjZSBhXG5cdC8vIFByb21pc2UgLyBpdGVyYXRvciBpbnN0ZWFkXG5cdGNvbnN0IGNhbGxiYWNrS2luZCA9IGdldHRlci5jb25zdHJ1Y3Rvci5uYW1lO1xuXHRpZiAoXG5cdFx0Y2FsbGJhY2tLaW5kID09PSAnQXN5bmNGdW5jdGlvbicgfHxcblx0XHRjYWxsYmFja0tpbmQgPT09ICdHZW5lcmF0b3JGdW5jdGlvbicgfHxcblx0XHRjYWxsYmFja0tpbmQgPT09ICdBc3luY0dlbmVyYXRvckZ1bmN0aW9uJ1xuXHQpIHtcblx0XHRjb25zdCBtc2cgPSBgJHtUeXBlTmFtZX06IGxhenkgY2FsbGJhY2sgbXVzdCBiZSBhIHN5bmMgZnVuY3Rpb24gYCArXG5cdFx0XHQnKGFzeW5jIGFuZCBnZW5lcmF0b3IgY2FsbGJhY2tzIGFyZSBub3Qgc3VwcG9ydGVkKSc7XG5cdFx0dGhyb3cgbmV3IFdST05HX01PRElGSUNBVElPTl9QQVRURVJOKCBtc2cgKTtcblx0fVxuXG5cdC8vIHRoZSBzYW1lIGRvdHRlZC1wYXRoIHJlc29sdXRpb24gYXMgZGVmaW5lJ3Mgc3RyaW5nIGJyYW5jaDpcblx0Ly8gbGF6eSgnUGFyZW50LkNoaWxkJywgLi4uKSBsYW5kcyB1bmRlciBQYXJlbnQsIGFuZCBhIHRha2VuIG5hbWUgZmFpbHNcblx0Ly8gd2l0aCB0aGUgZGVzY3JpcHRvcidzIEFMUkVBRFlfREVDTEFSRUQsIGV4YWN0bHkgbGlrZSBkZWZpbmVcblx0Y2hlY2tUeXBlTmFtZShUeXBlTmFtZSk7XG5cblx0Y29uc3QgeyB0YXJnZXQsIG5hbWUgfSA9IHJlc29sdmVEZWZpbml0aW9uQ29udGV4dChcblx0XHRzdWJ0eXBlcyxcblx0XHRUeXBlTmFtZVxuXHQpO1xuXG5cdGNvbnN0IGxhenlSZXN1bHQgPSBjcmVhdGVGcm9tTGF6eURlZmluaXRpb24oXG5cdFx0dGhpcyBhcyBUeXBlQWJzb3JiZXIsXG5cdFx0dGFyZ2V0LFxuXHRcdG5hbWUsXG5cdFx0Z2V0dGVyLFxuXHRcdGNvbmZpZ1xuXHQpO1xuXHRyZXR1cm4gbGF6eVJlc3VsdDtcbn07XG5cbmV4cG9ydCBjb25zdCBsb29rdXAgPSBmdW5jdGlvbiAoXG5cdHRoaXM6IFR5cGVzTWFwLFxuXHRUeXBlTmVzdGVkUGF0aDogc3RyaW5nXG4pOiBUeXBlQ2xhc3MgfCB1bmRlZmluZWQge1xuXG5cdGlmICh0eXBlb2YgVHlwZU5lc3RlZFBhdGggIT09ICdzdHJpbmcnKSB7XG5cdFx0dGhyb3cgbmV3IFdST05HX1RZUEVfREVGSU5JVElPTignYXJnIDogdHlwZSBuZXN0ZWQgcGF0aCBtdXN0IGJlIGEgc3RyaW5nJyk7XG5cdH1cblxuXHRpZiAoIVR5cGVOZXN0ZWRQYXRoLmxlbmd0aCkge1xuXHRcdHRocm93IG5ldyBXUk9OR19UWVBFX0RFRklOSVRJT04oJ2FyZyA6IHR5cGUgbmVzdGVkIHBhdGggaGFzIG5vIHBhdGgnKTtcblx0fVxuXG5cdGNvbnN0IHNwbGl0ID0gZ2V0VHlwZVNwbGl0UGF0aChUeXBlTmVzdGVkUGF0aCk7XG5cblx0Y29uc3QgWyBuYW1lIF0gPSBzcGxpdDtcblx0Y29uc3QgdHlwZSA9IHRoaXMuZ2V0KG5hbWUpIGFzIFR5cGVDbGFzcyB8IHVuZGVmaW5lZDtcblx0aWYgKHNwbGl0Lmxlbmd0aCA9PT0gMSkge1xuXHRcdHJldHVybiB0eXBlO1xuXHR9XG5cblx0Y29uc3QgTmV4dE5lc3RlZFBhdGggPSBzcGxpdC5zbGljZSgxKS5qb2luKCcuJyk7XG5cdGlmICghdHlwZSkge1xuXHRcdHJldHVybiB1bmRlZmluZWQ7XG5cdH1cblx0Ly8gYSB0eXBlJ3Mgc3VidHlwZXMgbWFwIElTIHRoZSBydW50aW1lIFR5cGVzTWFwIChTeW1ib2xQYXJlbnRUeXBlIGFuZFxuXHQvLyBNTkVNT1NZTkUgYXJlIGluc3RhbGxlZCBhdCBkZWZpbml0aW9uIHRpbWUpLCBzbyB0aGUgc2luZ2xlIGNhc3Qgb25seVxuXHQvLyBuYW1lcyB0aGF0IHZpZXdcblx0Y29uc3QgcmVzdWx0ID0gbG9va3VwLmNhbGwoXG5cdFx0dHlwZS5zdWJ0eXBlcyBhcyBUeXBlc01hcCxcblx0XHROZXh0TmVzdGVkUGF0aFxuXHQpO1xuXHRyZXR1cm4gcmVzdWx0O1xuXG59O1xuXG5cblxuIl19