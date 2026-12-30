// Replaces resources/testharnessreport.js of the web platform tests. That file "is intended for
// vendors to implement code needed to integrate testharness.js tests with their own test systems".
// The runner reports the results through Jest, so the harness does not render them as HTML.
setup({ output: false });
