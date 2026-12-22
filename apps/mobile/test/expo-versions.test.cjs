const assert = require("node:assert/strict");
const { test } = require("node:test");
const bundled = require("expo/bundledNativeModules.json");

test("React and React Native match the installed Expo SDK", () => {
	assert.equal(require("react/package.json").version, bundled.react);
	assert.equal(
		require("react-native/package.json").version,
		bundled["react-native"],
	);
});
