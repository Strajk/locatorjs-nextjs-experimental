const path = require('path');

/**
 * LocatorJS Plugin for Next.js
 * Adds data-source attributes to all JSX elements for development debugging
 * 
 * @param {Object} options - Configuration options
 * @param {string} [options.bundler] - 'webpack' | 'turbopack' | 'auto' (default: 'auto')
 * @param {boolean} [options.enabled] - Enable/disable the plugin (default: true in dev)
 * @param {RegExp} [options.test] - File pattern to match (default: /\.(tsx|jsx|ts|js)$/)
 * @param {RegExp|string} [options.exclude] - Files to exclude (default: /node_modules/)
 * @returns {Object} Configuration object for Next.js
 */
function locatorJSPlugin(options = {}) {
  const {
    bundler = 'auto',
    enabled = process.env.NODE_ENV === 'development',
    test = /\.(tsx|jsx|ts|js)$/,
    exclude = /node_modules/,
  } = options;

  if (!enabled) {
    return {};
  }

  const loaderPath = path.resolve(__dirname, 'loader.js');

  // For turbopack-specific configuration
  if (bundler === 'turbopack') {
    return {
      '**/*.{tsx,jsx,ts,js}': {
        loaders: [{
          loader: loaderPath,
          options: {},
        }],
      },
    };
  }

  // For webpack-specific configuration
  if (bundler === 'webpack') {
    return {
      webpack: (config, { dev }) => {
        if (dev) {
          config.module.rules.unshift({
            test,
            exclude,
            enforce: 'pre',
            use: [{
              loader: loaderPath,
            }]
          });
        }
        return config;
      }
    };
  }

  // Auto mode - returns full Next.js config with both webpack and turbopack support
  return {
    webpack: (config, { dev }) => {
      if (dev) {
        config.module.rules.unshift({
          test,
          exclude,
          enforce: 'pre',
          use: [{
            loader: loaderPath,
          }]
        });
      }
      return config;
    },
    turbopack: {
      rules: {
        '**/*.{tsx,jsx,ts,js}': {
          loaders: [{
            loader: loaderPath,
            options: {},
          }],
        },
      },
    },
  };
}

/**
 * Convenience method for webpack configuration
 */
locatorJSPlugin.webpack = function(config, context) {
  const plugin = locatorJSPlugin({ bundler: 'webpack' });
  return plugin.webpack ? plugin.webpack(config, context) : config;
};

/**
 * Convenience method for turbopack rules
 */
locatorJSPlugin.turbopack = function(options = {}) {
  return locatorJSPlugin({ ...options, bundler: 'turbopack' });
};

module.exports = locatorJSPlugin;