import {handle} from '../../../server/owner.js';
export const onRequest=({request,env})=>handle(request,env);
