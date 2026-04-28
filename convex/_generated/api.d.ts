/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as aiSupport from "../aiSupport.js";
import type * as apiKeys from "../apiKeys.js";
import type * as auth from "../auth.js";
import type * as http from "../http.js";
import type * as orders from "../orders.js";
import type * as paymentSettings from "../paymentSettings.js";
import type * as permissions from "../permissions.js";
import type * as products from "../products.js";
import type * as roles from "../roles.js";
import type * as router from "../router.js";
import type * as siteSettings from "../siteSettings.js";
import type * as stats from "../stats.js";
import type * as support from "../support.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  aiSupport: typeof aiSupport;
  apiKeys: typeof apiKeys;
  auth: typeof auth;
  http: typeof http;
  orders: typeof orders;
  paymentSettings: typeof paymentSettings;
  permissions: typeof permissions;
  products: typeof products;
  roles: typeof roles;
  router: typeof router;
  siteSettings: typeof siteSettings;
  stats: typeof stats;
  support: typeof support;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
