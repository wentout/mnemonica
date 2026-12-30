'use strict';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fork = void 0;
const Props_1 = require("../api/types/Props");
const InstanceCreator_1 = require("../api/types/InstanceCreator");
const lazyDefinition_1 = require("../api/types/lazyDefinition");
const index_1 = __importDefault(require("../api/utils/index"));
const { reflectPrimitiveWrappers } = index_1.default;
const fork = (instance) => {
    const props = (0, Props_1.getProps)(instance);
    const { __type__: type, __collection__: collection, __parent__: existentInstance, __args__, __self__, } = props;
    const { isSubType, TypeName } = type;
    const result = function (...forkArgs) {
        let forked;
        const Constructor = isSubType ?
            existentInstance :
            collection;
        const args = forkArgs.length ? forkArgs : __args__;
        if (this === __self__ || this === undefined) {
            if (isSubType) {
                (0, lazyDefinition_1.gatherLazyDefinition)(type, existentInstance);
                forked = new InstanceCreator_1.InstanceCreator(type, existentInstance, args);
            }
            else {
                forked = new (Constructor[TypeName])(...args);
            }
        }
        else {
            const wrappedInstance = reflectPrimitiveWrappers(this);
            (0, lazyDefinition_1.gatherLazyDefinition)(type, wrappedInstance);
            forked = new InstanceCreator_1.InstanceCreator(type, wrappedInstance, args);
        }
        const forkResult = forked;
        return forkResult;
    };
    return result;
};
exports.fork = fork;
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiZm9yay5qcyIsInNvdXJjZVJvb3QiOiIiLCJzb3VyY2VzIjpbIi4uLy4uL3NyYy91dGlscy9mb3JrLnRzIl0sIm5hbWVzIjpbXSwibWFwcGluZ3MiOiJBQUFBLFlBQVksQ0FBQzs7Ozs7O0FBRWIsOENBRTRCO0FBQzVCLGtFQUErRDtBQUMvRCxnRUFBbUU7QUFDbkUsK0RBQTRDO0FBRzVDLE1BQU0sRUFBRSx3QkFBd0IsRUFBRSxHQUFHLGVBQVUsQ0FBQztBQUV6QyxNQUFNLElBQUksR0FBRyxDQUFtQixRQUFXLEVBQWtCLEVBQUU7SUFFckUsTUFBTSxLQUFLLEdBQUcsSUFBQSxnQkFBUSxFQUFDLFFBQVEsQ0FBVSxDQUFDO0lBRTFDLE1BQU0sRUFDTCxRQUFRLEVBQUUsSUFBSSxFQUNkLGNBQWMsRUFBRSxVQUFVLEVBQzFCLFVBQVUsRUFBRSxnQkFBZ0IsRUFDNUIsUUFBUSxFQUNSLFFBQVEsR0FDUixHQUFHLEtBQUssQ0FBQztJQUVWLE1BQU0sRUFDTCxTQUFTLEVBQ1QsUUFBUSxFQUNSLEdBQUcsSUFBSSxDQUFDO0lBRVQsTUFBTSxNQUFNLEdBQUcsVUFBK0IsR0FBRyxRQUFtQjtRQUVuRSxJQUFJLE1BQU0sQ0FBQztRQUNYLE1BQU0sV0FBVyxHQUFHLFNBQVMsQ0FBQyxDQUFDO1lBQzlCLGdCQUFnQixDQUFDLENBQUM7WUFDbEIsVUFBVSxDQUFDO1FBRVosTUFBTSxJQUFJLEdBQUcsUUFBUSxDQUFDLE1BQU0sQ0FBQyxDQUFDLENBQUMsUUFBUSxDQUFDLENBQUMsQ0FBQyxRQUFRLENBQUM7UUFHbkQsSUFBSSxJQUFJLEtBQUssUUFBUSxJQUFJLElBQUksS0FBSyxTQUFTLEVBQUUsQ0FBQztZQUM3QyxJQUFJLFNBQVMsRUFBRSxDQUFDO2dCQUNmLElBQUEscUNBQW9CLEVBQUMsSUFBSSxFQUFFLGdCQUFnQixDQUFDLENBQUM7Z0JBQzdDLE1BQU0sR0FBRyxJQUFJLGlDQUFlLENBQzNCLElBQUksRUFDSixnQkFBZ0IsRUFDaEIsSUFBSSxDQUNKLENBQUM7WUFDSCxDQUFDO2lCQUFNLENBQUM7Z0JBSVAsTUFBTSxHQUFHLElBQUksQ0FBQyxXQUFXLENBQUUsUUFBUSxDQUFFLENBQUMsQ0FBQyxHQUFHLElBQUksQ0FBQyxDQUFDO1lBQ2pELENBQUM7UUFDRixDQUFDO2FBQU0sQ0FBQztZQUVQLE1BQU0sZUFBZSxHQUFHLHdCQUF3QixDQUFDLElBQUksQ0FBQyxDQUFDO1lBQ3ZELElBQUEscUNBQW9CLEVBQUMsSUFBSSxFQUFFLGVBQWUsQ0FBQyxDQUFDO1lBQzVDLE1BQU0sR0FBRyxJQUFJLGlDQUFlLENBQzNCLElBQUksRUFDSixlQUFlLEVBQ2YsSUFBSSxDQUNKLENBQUM7UUFDSCxDQUFDO1FBRUQsTUFBTSxVQUFVLEdBQUcsTUFBVyxDQUFDO1FBQy9CLE9BQU8sVUFBVSxDQUFDO0lBRW5CLENBQUMsQ0FBQztJQUNGLE9BQU8sTUFBTSxDQUFDO0FBRWYsQ0FBQyxDQUFDO0FBMURXLFFBQUEsSUFBSSxRQTBEZiIsInNvdXJjZXNDb250ZW50IjpbIid1c2Ugc3RyaWN0JztcblxuaW1wb3J0IHtcblx0Z2V0UHJvcHMsIFByb3BzIFxufSBmcm9tICcuLi9hcGkvdHlwZXMvUHJvcHMnO1xuaW1wb3J0IHsgSW5zdGFuY2VDcmVhdG9yIH0gZnJvbSAnLi4vYXBpL3R5cGVzL0luc3RhbmNlQ3JlYXRvcic7XG5pbXBvcnQgeyBnYXRoZXJMYXp5RGVmaW5pdGlvbiB9IGZyb20gJy4uL2FwaS90eXBlcy9sYXp5RGVmaW5pdGlvbic7XG5pbXBvcnQgVHlwZXNVdGlscyBmcm9tICcuLi9hcGkvdXRpbHMvaW5kZXgnO1xuaW1wb3J0IHR5cGUgeyBGb3JrSW52b2tlciB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgeyByZWZsZWN0UHJpbWl0aXZlV3JhcHBlcnMgfSA9IFR5cGVzVXRpbHM7XG5cbmV4cG9ydCBjb25zdCBmb3JrID0gPFQgZXh0ZW5kcyBvYmplY3Q+KGluc3RhbmNlOiBUKTogRm9ya0ludm9rZXI8VD4gPT4ge1xuXG5cdGNvbnN0IHByb3BzID0gZ2V0UHJvcHMoaW5zdGFuY2UpIGFzIFByb3BzO1xuXG5cdGNvbnN0IHtcblx0XHRfX3R5cGVfXzogdHlwZSxcblx0XHRfX2NvbGxlY3Rpb25fXzogY29sbGVjdGlvbixcblx0XHRfX3BhcmVudF9fOiBleGlzdGVudEluc3RhbmNlLFxuXHRcdF9fYXJnc19fLFxuXHRcdF9fc2VsZl9fLFxuXHR9ID0gcHJvcHM7XG5cblx0Y29uc3Qge1xuXHRcdGlzU3ViVHlwZSxcblx0XHRUeXBlTmFtZVxuXHR9ID0gdHlwZTtcblxuXHRjb25zdCByZXN1bHQgPSBmdW5jdGlvbiAodGhpczogb2JqZWN0IHwgdm9pZCwgLi4uZm9ya0FyZ3M6IHVua25vd25bXSkge1xuXG5cdFx0bGV0IGZvcmtlZDtcblx0XHRjb25zdCBDb25zdHJ1Y3RvciA9IGlzU3ViVHlwZSA/XG5cdFx0XHRleGlzdGVudEluc3RhbmNlIDpcblx0XHRcdGNvbGxlY3Rpb247XG5cblx0XHRjb25zdCBhcmdzID0gZm9ya0FyZ3MubGVuZ3RoID8gZm9ya0FyZ3MgOiBfX2FyZ3NfXztcblxuXG5cdFx0aWYgKHRoaXMgPT09IF9fc2VsZl9fIHx8IHRoaXMgPT09IHVuZGVmaW5lZCkge1xuXHRcdFx0aWYgKGlzU3ViVHlwZSkge1xuXHRcdFx0XHRnYXRoZXJMYXp5RGVmaW5pdGlvbih0eXBlLCBleGlzdGVudEluc3RhbmNlKTtcblx0XHRcdFx0Zm9ya2VkID0gbmV3IEluc3RhbmNlQ3JlYXRvcihcblx0XHRcdFx0XHR0eXBlLFxuXHRcdFx0XHRcdGV4aXN0ZW50SW5zdGFuY2UsXG5cdFx0XHRcdFx0YXJnc1xuXHRcdFx0XHQpO1xuXHRcdFx0fSBlbHNlIHtcblx0XHRcdFx0Ly8gUm9vdCBuYW1lcyBhcmUgdW5pcXVlIGluIHRoZWlyIGNvbGxlY3Rpb247IHN1YnR5cGVzIGFib3ZlIHVzZVxuXHRcdFx0XHQvLyB0aGVpciBleGFjdCBkZXNjcmlwdG9yIHNvIGNvdXNpbnMgY2FuIG5ldmVyIGJlIHN1YnN0aXR1dGVkLlxuXHRcdFx0XHQvLyBAdHMtZXhwZWN0LWVycm9yIC0tIGNvbGxlY3Rpb24gbG9va3VwIGlzIGR5bmFtaWNhbGx5IGluZGV4ZWRcblx0XHRcdFx0Zm9ya2VkID0gbmV3IChDb25zdHJ1Y3RvclsgVHlwZU5hbWUgXSkoLi4uYXJncyk7XG5cdFx0XHR9XG5cdFx0fSBlbHNlIHtcblx0XHRcdC8vIGZvcmsuY2FsbCA/IGxldCdzIGRvIGl0ICFcblx0XHRcdGNvbnN0IHdyYXBwZWRJbnN0YW5jZSA9IHJlZmxlY3RQcmltaXRpdmVXcmFwcGVycyh0aGlzKTtcblx0XHRcdGdhdGhlckxhenlEZWZpbml0aW9uKHR5cGUsIHdyYXBwZWRJbnN0YW5jZSk7XG5cdFx0XHRmb3JrZWQgPSBuZXcgSW5zdGFuY2VDcmVhdG9yKFxuXHRcdFx0XHR0eXBlLFxuXHRcdFx0XHR3cmFwcGVkSW5zdGFuY2UsXG5cdFx0XHRcdGFyZ3Ncblx0XHRcdCk7XG5cdFx0fVxuXG5cdFx0Y29uc3QgZm9ya1Jlc3VsdCA9IGZvcmtlZCBhcyBUO1xuXHRcdHJldHVybiBmb3JrUmVzdWx0O1xuXG5cdH07XG5cdHJldHVybiByZXN1bHQ7XG5cbn07XG4iXX0=