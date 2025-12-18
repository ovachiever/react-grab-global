import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

/**
 * Find the project root by walking up from a file path until we find package.json
 * This is the key insight: React's __source prop gives us absolute file paths,
 * so we can determine the project root without any port mapping.
 * 
 * @param {string} filePath - Absolute path to a source file
 * @returns {{ projectRoot: string, packageJson: object } | null}
 */
export function findProjectRoot(filePath) {
  // Normalize and resolve the path
  let dir = dirname(resolve(filePath));
  const root = '/';
  
  // Walk up the directory tree
  while (dir !== root) {
    const packageJsonPath = join(dir, 'package.json');
    
    if (existsSync(packageJsonPath)) {
      try {
        const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));
        return {
          projectRoot: dir,
          packageJson,
          packageJsonPath
        };
      } catch (e) {
        // Invalid JSON, keep walking up
        console.warn(`Invalid package.json at ${packageJsonPath}:`, e.message);
      }
    }
    
    // Move up one directory
    const parent = dirname(dir);
    if (parent === dir) break; // Reached filesystem root
    dir = parent;
  }
  
  return null;
}

/**
 * Extract useful project info from package.json
 * @param {object} packageJson 
 * @returns {object}
 */
export function getProjectInfo(packageJson) {
  return {
    name: packageJson.name || 'unknown',
    version: packageJson.version || '0.0.0',
    hasTypeScript: !!(packageJson.devDependencies?.typescript || packageJson.dependencies?.typescript),
    hasReact: !!(packageJson.dependencies?.react || packageJson.devDependencies?.react),
    hasNext: !!(packageJson.dependencies?.next || packageJson.devDependencies?.next),
    framework: detectFramework(packageJson)
  };
}

/**
 * Detect the framework being used
 * @param {object} packageJson 
 * @returns {string}
 */
function detectFramework(packageJson) {
  const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };
  
  if (deps.next) return 'next';
  if (deps.remix) return 'remix';
  if (deps['@remix-run/react']) return 'remix';
  if (deps.gatsby) return 'gatsby';
  if (deps.vite && deps.react) return 'vite-react';
  if (deps['create-react-app']) return 'cra';
  if (deps.react) return 'react';
  
  return 'unknown';
}

// CLI test
if (process.argv[1] && process.argv[1].endsWith('find-project.js') && process.argv[2]) {
  const result = findProjectRoot(process.argv[2]);
  if (result) {
    console.log('Project root:', result.projectRoot);
    console.log('Project info:', getProjectInfo(result.packageJson));
  } else {
    console.log('No project root found');
  }
}
