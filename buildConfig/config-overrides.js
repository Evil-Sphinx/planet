const { override, addWebpackAlias, addLessLoader, adjustStyleLoaders } = require('customize-cra');
const path = require('path');

module.exports = override(
  addLessLoader({
    lessOptions: {
      // 如果需要，可以在这里添加 LESS 的选项
      javascriptEnabled: true,
      localIdentName: '[local]--[hash:base64:5]',
      modifyVars: { '@primary-color': '#1DA57A' } // 例如，修改主题颜色
    }
  }),
  // ↓加了这么个配置
  adjustStyleLoaders(({ use: [, , postcss] }) => {
    const postcssOptions = postcss.options;
    postcss.options = { postcssOptions };
  }),
  addWebpackAlias({
    // '@components': path.resolve(__dirname, 'src/components/'),
    '@': path.resolve(__dirname, '../src')
  })
);

module.exports.devServer = (createConfig) => (proxy, allowedHost) => {
  const config = createConfig(proxy, allowedHost);

  // Webpack runs this filter in the browser, so it cannot use values from this module.
  config.client.overlay.runtimeErrors = (error) =>
    !(
      error.message === 'Failed to connect to MetaMask' &&
      error.stack?.includes(
        'chrome-extension://nkbihfbeogaeaoehlefnkodbefgpgknn/scripts/inpage.js:'
      )
    );

  return config;
};
