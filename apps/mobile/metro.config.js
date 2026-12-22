const { getDefaultConfig } = require("expo/metro-config");

// Let each workspace resolve its own pnpm dependencies.
module.exports = getDefaultConfig(__dirname);
