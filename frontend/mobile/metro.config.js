const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const workspaceNodeModules = path.resolve(__dirname, "..", "..", "node_modules");
const frontendNodeModules = path.resolve(__dirname, "..", "node_modules");

config.watchFolders = [
  ...config.watchFolders.filter(
    (folder) => path.resolve(folder) !== workspaceNodeModules,
  ),
  frontendNodeModules,
];
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, "node_modules"),
  frontendNodeModules,
];

module.exports = config;
