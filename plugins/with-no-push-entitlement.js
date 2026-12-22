// Free Apple IDs (used by AltStore sideloading) can't sign the Push Notifications
// capability. Downtime only uses *local* notifications, so drop the entitlement
// that expo-notifications and expo-widgets add. List this plugin before them in app.json:
// Expo applies entitlement changes from the last plugin to the first.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withNoPushEntitlement(config) {
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    return cfg;
  });
};
