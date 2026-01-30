/**
 * Syncfusion e-icons and Custom SVG Icon System
 * 
 * This file provides documentation and helpers for using icons with the design system.
 * Primary method: Syncfusion e-icons CSS classes
 * Fallback: Custom SVG embedded inline
 * 
 * DO NOT use @hitachivantara/uikit-react-icons
 */

import { logger } from './logger';

/**
 * Syncfusion e-icons CSS classes
 * These are available via Syncfusion's CSS and don't require additional imports
 */
export const syncfusionIcons = {
  // Common actions
  'e-add': 'Add/Plus icon',
  'e-close': 'Close/X icon',
  'e-edit': 'Edit/Pencil icon',
  'e-delete': 'Delete/Trash icon',
  'e-save': 'Save/Floppy icon',
  'e-check': 'Check/Tick icon',
  'e-cancel': 'Cancel icon',
  
  // Navigation
  'e-chevron-left': 'Left arrow',
  'e-chevron-right': 'Right arrow',
  'e-chevron-up': 'Up arrow',
  'e-chevron-down': 'Down arrow',
  'e-back': 'Back arrow',
  
  // UI elements
  'e-search': 'Search/Magnifying glass',
  'e-filter': 'Filter icon',
  'e-settings': 'Settings/Gear icon',
  'e-home': 'Home icon',
  'e-menu': 'Menu/Hamburger icon',
  'e-more-vertical': 'More options (vertical dots)',
  'e-more-horizontal': 'More options (horizontal dots)',
  
  // Status/Notifications
  'e-error': 'Error icon',
  'e-warning': 'Warning triangle',
  'e-info': 'Info icon',
  'e-success': 'Success icon',
  
  // Data & Files
  'e-download': 'Download icon',
  'e-upload': 'Upload icon',
  'e-export': 'Export icon',
  'e-import': 'Import icon',
  'e-file': 'File icon',
  'e-folder': 'Folder icon',
  
  // Users & Contacts
  'e-user': 'User/Person icon',
  'e-group': 'Group/Multiple users',
  
  // Date & Time
  'e-calendar': 'Calendar icon',
  'e-clock': 'Clock/Time icon',
  
  // Charts & Data
  'e-chart': 'Chart icon',
  'e-grid': 'Grid/Table icon',
  
  // Other
  'e-refresh': 'Refresh/Reload icon',
  'e-lock': 'Lock icon',
  'e-unlock': 'Unlock icon',
  'e-help': 'Help/Question mark',
};

/**
 * Custom SVG icon definitions for cases where Syncfusion e-icons are insufficient
 * These can be embedded inline as JSX
 */
export interface CustomSvgIcon {
  name: string;
  viewBox: string;
  path: string;
  description: string;
}

export const customSvgIcons: Record<string, CustomSvgIcon> = {
  alert: {
    name: 'alert',
    viewBox: '0 0 256 256',
    path: 'M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM120,104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm8,88a12,12,0,1,1,12-12A12,12,0,0,1,128,192Z',
    description: 'Alert warning triangle with exclamation mark',
  },
  barChart: {
    name: 'barChart',
    viewBox: '0 0 24 24',
    path: 'M5 9.2h3V21H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z',
    description: 'Bar chart with three bars',
  },
  table: {
    name: 'table',
    viewBox: '0 0 24 24',
    path: 'M10 10.02h5V21h-5V10.02zM17 21h3c1.1 0 2-.9 2-2v-9h-5v11zm3-18H5c-1.1 0-2 .9-2 2v3h19V5c0-1.1-.9-2-2-2zM3 19c0 1.1.9 2 2 2h3V10.02H3V19z',
    description: 'Table/Grid layout icon',
  },
  dashboard: {
    name: 'dashboard',
    viewBox: '0 0 24 24',
    path: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
    description: 'Dashboard layout with four quadrants',
  },
  trendingUp: {
    name: 'trendingUp',
    viewBox: '0 0 24 24',
    path: 'M16 6l2.29 2.29-4.88 4.88-4-4L2 16.59 3.41 18l6-6 4 4 6.3-6.29L22 12V6h-6z',
    description: 'Trending up arrow for growth/increase',
  },
  trendingDown: {
    name: 'trendingDown',
    viewBox: '0 0 24 24',
    path: 'M16 18l2.29-2.29-4.88-4.88-4 4L2 7.41 3.41 6l6 6 4-4 6.3 6.29L22 12v6h-6z',
    description: 'Trending down arrow for decline/decrease',
  },
  check: {
    name: 'check',
    viewBox: '0 0 256 256',
    path: 'M173.66,98.34a8,8,0,0,1,0,11.32l-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35A8,8,0,0,1,173.66,98.34ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88,88,0,1,0-88,88A88.1,88.1,0,0,0,216,128Z',
    description: 'Success/Checkmark icon'
  },
  add: {
    name: 'add',
    viewBox: '0 0 16 16',
    path: 'M16 8.5H8.5V16h-1V8.5H0v-1h7.5V0h1v7.5H16z',
    description: 'Add/Plus icon'
  },
  close: {
    name: 'close',
    viewBox: '0 0 16 16',
    path: 'm8.7 8 5.3 5.3-.7.7L8 8.7 2.7 14l-.7-.7L7.3 8 2 2.7l.7-.7L8 7.3 13.3 2l.7.7z',
    description: 'Close/X icon'
  },
  search: {
    name: 'search',
    viewBox: '0 0 16 16',
    path: 'M11.4 10.7h-.7l-.2-.2a6 6 0 10-.6.6l.2.2v.7l4.5 4.5 1.4-1.4zM6 11a5 5 0 110-10 5 5 0 010 10z',
    description: 'Search/Magnifying glass icon'
  },
  user: {
    name: 'user',
    viewBox: '0 0 16 16',
    path: 'M8 8a3 3 0 100-6 3 3 0 000 6zm0 1c-3.9 0-7 2.1-7 4v3h14v-3c0-1.9-3.1-4-7-4z',
    description: 'User/Profile icon'
  },
  settings: {
    name: 'settings',
    viewBox: '0 0 16 16',
    path: 'M15 7h-2.1a4.9 4.9 0 00-.4-1l1.5-1.5-1-1-1.5 1.5a4.9 4.9 0 00-1-.4V1h-1v2.1a4.9 4.9 0 00-1 .4L6 2 5 3l1.5 1.5a4.9 4.9 0 00-.4 1H4v1h2.1a4.9 4.9 0 00.4 1L5 9l1 1 1.5-1.5a4.9 4.9 0 001 .4V11h1V8.9a4.9 4.9 0 001-.4L12 10l1-1-1.5-1.5a4.9 4.9 0 00.4-1H15V7zm-5.5 2.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z',
    description: 'Settings/Gear icon'
  },
  calendar: {
    name: 'calendar',
    viewBox: '0 0 16 16',
    path: 'M14 2h-2V0h-1v2H5V0H4v2H2C.9 2 0 2.9 0 4v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm1 12c0 .6-.4 1-1 1H2c-.6 0-1-.4-1-1V7h14v7zm0-8H1V4c0-.6.4-1 1-1h12c.6 0 1 .4 1 1v2z',
    description: 'Calendar/Date icon'
  },
  Table: {
    name: 'Table',
    viewBox: '0 0 16 16',
    path: 'M15 1v14H1V1h14zm-1 1H2v4h12V2zm0 5H9v3h5V7zm0 4H9v3h5v-3zM8 7H2v3h6V7zm0 4H2v3h6v-3z',
    description: 'Table/Grid icon'
  },
  Edit: {
    name: 'Edit',
    viewBox: '0 0 16 16',
    path: 'M12.9.9l2.2 2.2-9.3 9.3H3.6V10l9.3-9.1zM1 16h14v-1H1v1z',
    description: 'Edit/Pencil icon'
  },
  Delete: {
    name: 'Delete',
    viewBox: '0 0 16 16',
    path: 'M12 1H4V0h8zm4 1v1h-2.1L13 16H3L2.1 3H0V2zm-3 1H3.1L4 15h8.1z',
    description: 'Delete/Trash icon'
  },
  Download: {
    name: 'Download',
    viewBox: '0 0 16 16',
    path: 'M8.5 11.3l3.6-3.6.7.7-4.8 4.8-4.8-4.8.7-.7L7.5 11V0h1v11.3zM1 14h14v2H1z',
    description: 'Download icon'
  },
  Upload: {
    name: 'Upload',
    viewBox: '0 0 16 16',
    path: 'M7.5 4.7L3.9 8.3l-.7-.7L8 3l4.8 4.8-.7.7-3.6-3.6V16h-1V4.7zM1 14h14v2H1z',
    description: 'Upload icon'
  },
  Filter: {
    name: 'Filter',
    viewBox: '0 0 16 16',
    path: 'M15 1v2.5L10 9v6l-4-2V9L1 3.5V1h14zm-1 1H2v1.1L7 9v4l2 1V9l5-5.9V2z',
    description: 'Filter/Funnel icon'
  }
};

/**
 * Generate icon JSX with Syncfusion e-icons
 */
export function generateSyncfusionIconJSX(iconClass: string, additionalClasses: string = ''): string {
  return `<span className="e-icons ${iconClass} ${additionalClasses}"></span>`;
}

/**
 * Generate custom SVG icon JSX
 */
export function generateCustomSvgJSX(
  iconName: string,
  size: string = '24px',
  className: string = ''
): string {
  const icon = customSvgIcons[iconName];
  if (!icon) {
    logger.warn(`Custom SVG icon "${iconName}" not found`);
    return '';
  }
  
  return `<svg viewBox="${icon.viewBox}" width="${size}" height="${size}"${className ? ` className="${className}"` : ''} fill="currentColor">
  <path d="${icon.path}" />
</svg>`;
}

/**
 * Get list of available Syncfusion e-icon names
 */
export function getSyncfusionIconNames(): string[] {
  return Object.keys(syncfusionIcons);
}

/**
 * Get list of available custom SVG icon names
 */
export function getCustomSvgIconNames(): string[] {
  return Object.keys(customSvgIcons);
}

/**
 * Generate comprehensive icon documentation for LLM prompts
 */
export function generateIconsDocumentation(): string {
  return `
# Icon System - Syncfusion e-icons + Custom SVG

## Primary Method: Syncfusion e-icons

Syncfusion provides a comprehensive set of CSS-based icons. Use these as your primary icon solution.

### Usage

\`\`\`tsx
// In ButtonComponent (automatically themed)
<ButtonComponent cssClass="e-primary">
  <span className="e-icons e-add"></span> Add Item
</ButtonComponent>

// Standalone icon
<span className="e-icons e-search ds-icon-md"></span>

// Icon with custom classes
<span className="e-icons e-warning ds-text-warning ds-icon-lg"></span>
\`\`\`

### Available Syncfusion e-icons (${getSyncfusionIconNames().length} icons)

${Object.entries(syncfusionIcons).map(([className, desc]) => `- \`${className}\`: ${desc}`).join('\n')}

## Fallback Method: Custom SVG Icons

When Syncfusion e-icons don't have what you need, embed custom SVG inline.

### Usage

\`\`\`tsx
// Alert icon
<svg viewBox="0 0 24 24" className="ds-icon-md ds-text-warning" fill="currentColor">
  <path d="M12 2L1 21h22L12 2zm0 3.83L19.53 19H4.47L12 5.83zM11 16v2h2v-2h-2zm0-6v4h2v-4h-2z"/>
</svg>

// Bar chart icon
<svg viewBox="0 0 24 24" className="ds-icon-lg" fill="currentColor">
  <path d="M5 9.2h3V21H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z"/>
</svg>
\`\`\`

### Available Custom SVG Icons (${getCustomSvgIconNames().length} icons)

${getCustomSvgIconNames().map(name => {
  const icon = customSvgIcons[name];
  return `
#### ${icon.name}
${icon.description}
\`\`\`tsx
${generateCustomSvgJSX(icon.name, '24px', 'ds-icon-md')}
\`\`\`
`;
}).join('\n')}

## Icon Sizing

Use design system icon size classes:
- \`ds-icon-xs\`: 12px
- \`ds-icon-sm\`: 16px  
- \`ds-icon-md\`: 24px (default)
- \`ds-icon-lg\`: 32px
- \`ds-icon-xl\`: 48px

## Coloring Icons

Icons inherit color from parent text color. Use text color classes:
\`\`\`tsx
<span className="e-icons e-warning ds-text-warning"></span> // Warning color
<span className="e-icons e-check ds-text-positive"></span> // Success color
\`\`\`

## Prohibitions

- ❌ DO NOT use \`@hitachivantara/uikit-react-icons\`
- ❌ DO NOT import icon components from Hitachi Vantara UI Kit
- ❌ DO NOT use \`HvIconContainer\` or \`HvIconSprite\`
- ❌ DO NOT reference \`/assets/icons.svg\` sprite file
- ✅ DO use Syncfusion e-icons CSS classes
- ✅ DO embed custom SVG inline when needed

## Complete Example

\`\`\`tsx
import React from 'react';
import { ButtonComponent } from '@syncfusion/ej2-react-buttons';

function ExampleComponent() {
  return (
    <div className="ds-flex ds-gap-sm">
      {/* Syncfusion e-icon with native theming */}
      <ButtonComponent cssClass="e-primary">
        <span className="e-icons e-add"></span> Add
      </ButtonComponent>
      
      {/* Custom SVG icon */}
      <ButtonComponent cssClass="e-success">
        <svg viewBox="0 0 24 24" className="ds-icon-sm" fill="currentColor">
          <path d="M12 2L1 21h22L12 2zm0 3.83L19.53 19H4.47L12 5.83zM11 16v2h2v-2h-2zm0-6v4h2v-4h-2z"/>
        </svg>
        Alert
      </button>
    </div>
  );
}
\`\`\`
`.trim();
}
