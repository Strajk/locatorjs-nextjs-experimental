const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const MagicString = require('magic-string');

module.exports = function locatorLoader(source) {
  const callback = this.async();
  const filePath = this.resourcePath;
  
  // Skip node_modules and middleware files by default
  if (filePath.includes('node_modules') || filePath.includes('middleware.')) {
    return callback(null, source);
  }
  
  try {
    // Parse the source code
    const ast = parser.parse(source, {
      sourceType: 'module',
      plugins: [
        'jsx',
        'typescript',
        'decorators-legacy',
        'classProperties',
        'objectRestSpread',
        'dynamicImport',
        'optionalChaining',
        'nullishCoalescingOperator',
      ],
    });
    
    const magicString = new MagicString(source);
    let hasChanges = false;
    
    // Traverse and add data-source attributes
    traverse(ast, {
      JSXOpeningElement(path) {
        const loc = path.node.loc;
        if (!loc) return;
        
        // Skip if already has data-source
        const hasDataSource = path.node.attributes.some(
          attr => attr.type === 'JSXAttribute' && 
                  attr.name?.name === 'data-source'
        );
        
        if (hasDataSource) return;
        
        // Generate data-source value
        const dataSourceValue = `${filePath}:${loc.start.line}:${loc.start.column + 1}`;
        
        // Find insertion point after element name
        let insertPos = path.node.name.end;
        
        // If it's a self-closing element with no attributes, insert before the closing
        if (path.node.selfClosing && path.node.attributes.length === 0) {
          // Find the position before />
          const sourceSlice = source.slice(insertPos);
          const closeMatch = sourceSlice.match(/\s*\/>/);
          if (closeMatch) {
            insertPos = insertPos + closeMatch.index;
          }
        }
        
        // Insert the attribute
        magicString.appendLeft(insertPos, ` data-source="${dataSourceValue}"`);
        hasChanges = true;
      }
    });
    
    if (hasChanges) {
      const result = magicString.toString();
      const map = magicString.generateMap({ hires: true });
      
      callback(null, result, map);
    } else {
      callback(null, source);
    }
  } catch (error) {
    // If parsing fails, return original source
    console.warn(`[locatorjs-loader] Failed to parse ${filePath}:`, error.message);
    callback(null, source);
  }
};