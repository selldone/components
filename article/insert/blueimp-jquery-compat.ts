import $ from "jquery";
import "jquery-migrate";

// Blueimp's bundled widget needs these helpers as soon as it registers.
Object.assign($, {
  isArray: Array.isArray,
  isFunction: (value: unknown) => typeof value === "function",
});
