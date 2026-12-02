// react-native-streamdown's "Required setup — Bundle Mode" (its README, Expo variant), which the Prebuilt
// Components and Markdown pages link to ("a required react-native-worklets setup"). babel-preset-expo was
// written by install-expo-modules (Multimodal Attachments page: Expo modules need the expo package).
module.exports = function (api) {
  api.cache(true);

  return {
    presets: ['babel-preset-expo'],
    plugins: [
      [
        'react-native-worklets/plugin',
        {
          bundleMode: true,
          importForwarding: {
            moduleNames: ['remend'],
          },
        },
      ],
    ],
  };
};
