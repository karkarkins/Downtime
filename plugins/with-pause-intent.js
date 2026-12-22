// Adds the "Pause Before Scrolling" Shortcuts action to the main app target.
const fs = require('fs');
const path = require('path');
const { IOSConfig } = require('expo/config-plugins');

const SOURCE = path.join(__dirname, 'pause-intent', 'PauseAppIntent.swift');

module.exports = function withPauseIntent(config) {
  return IOSConfig.XcodeProjectFile.withBuildSourceFile(config, {
    filePath: 'PauseAppIntent.swift',
    contents: fs.readFileSync(SOURCE, 'utf8'),
    overwrite: true,
  });
};
