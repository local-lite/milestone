import fs from 'node:fs';
import path from 'node:path';

const SRC_DIR = path.resolve('src');

// 1. Token replacements map
const REPLACEMENTS = [
  // Shadows
  [/\.\.\.THEME\.shadows\.card,/g, "shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,"],
  [/\.\.\.THEME\.shadows\.subtle,/g, "shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,"],
  [/THEME\.shadows\.card/g, "{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2 }"],
  [/THEME\.shadows\.subtle/g, "{ shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.04, shadowRadius: 3, elevation: 1 }"],

  // Colors
  [/THEME\.colors\.background/g, 'colors.background'],
  [/THEME\.colors\.cardBackground/g, 'colors.surface'],
  [/THEME\.colors\.surfaceSubtle/g, 'colors.surfaceVariant'],
  [/THEME\.colors\.border/g, 'colors.outlineVariant'],
  [/THEME\.colors\.textPrimary/g, 'colors.onSurface'],
  [/THEME\.colors\.textSecondary/g, 'colors.onSurfaceVariant'],
  [/THEME\.colors\.textMuted/g, 'colors.onSurfaceVariant'],
  [/THEME\.colors\.primaryDark/g, 'colors.primary'],
  [/THEME\.colors\.primaryLight/g, 'colors.primaryContainer'],
  [/THEME\.colors\.primary/g, 'colors.primary'],
  [/THEME\.colors\.dangerLight/g, 'colors.errorContainer'],
  [/THEME\.colors\.danger/g, 'colors.error'],
  [/THEME\.colors\.warningLight/g, 'colors.warningContainer'],
  [/THEME\.colors\.warning/g, 'colors.warning'],
  [/THEME\.colors\.successLight/g, 'colors.successContainer'],
  [/THEME\.colors\.success/g, 'colors.success'],
  [/THEME\.colors\.purpleLight/g, 'colors.secondaryContainer'],
  [/THEME\.colors\.purple/g, 'colors.secondary'],
  [/THEME\.colors\.tealLight/g, 'colors.tertiaryContainer'],
  [/THEME\.colors\.teal/g, 'colors.tertiary'],

  // Legacy colors.* tokens -> Paper MD3 tokens
  [/\bcolors\.cardBackground\b/g, 'colors.surface'],
  [/\bcolors\.surfaceSubtle\b/g, 'colors.surfaceVariant'],
  [/\bcolors\.border\b/g, 'colors.outlineVariant'],
  [/\bcolors\.textPrimary\b/g, 'colors.onSurface'],
  [/\bcolors\.textSecondary\b/g, 'colors.onSurfaceVariant'],
  [/\bcolors\.textMuted\b/g, 'colors.onSurfaceVariant'],
  [/\bcolors\.dangerLight\b/g, 'colors.errorContainer'],
  [/\bcolors\.danger\b/g, 'colors.error'],
  [/\bcolors\.primaryDark\b/g, 'colors.primary'],
  [/\bcolors\.primaryLight\b/g, 'colors.primaryContainer'],
  [/\bcolors\.tealLight\b/g, 'colors.tertiaryContainer'],
  [/\bcolors\.teal\b/g, 'colors.tertiary'],
  [/\bcolors\.purpleLight\b/g, 'colors.secondaryContainer'],
  [/\bcolors\.purple\b/g, 'colors.secondary'],
  [/\bcolors\.successLight\b/g, 'colors.successContainer'],
  [/\bcolors\.warningLight\b/g, 'colors.warningContainer'],


  // Radii
  [/THEME\.radii\.full/g, '9999'],
  [/THEME\.radii\.xl/g, '20'],
  [/THEME\.radii\.lg/g, '16'],
  [/THEME\.radii\.md/g, '12'],
  [/THEME\.radii\.sm/g, '8'],
  [/THEME\.radii\.xs/g, '4'],

  // Typography
  [/THEME\.typography\.sizes\.xs/g, '11'],
  [/THEME\.typography\.sizes\.sm/g, '12'],
  [/THEME\.typography\.sizes\.base/g, '14'],
  [/THEME\.typography\.sizes\.lg/g, '18'],
  [/THEME\.typography\.sizes\.xl/g, '22'],
  [/THEME\.typography\.sizes\['2xl'\]/g, '26'],
];

function applyTokenReplacements(content) {
  let res = content;
  for (const [pattern, replacement] of REPLACEMENTS) {
    res = res.replace(pattern, replacement);
  }
  return res;
}

// 2. Specific file migrations

// A. Tab screens and DatePickerField: just apply token replacements and remove any leftover THEME imports
const tabFiles = [
  'src/app/(tabs)/care.tsx',
  'src/app/(tabs)/health.tsx',
  'src/app/(tabs)/index.tsx',
  'src/app/(tabs)/milestones.tsx',
  'src/app/(tabs)/vaccines.tsx',
  'src/components/DatePickerField.tsx',
];

for (const relPath of tabFiles) {
  const filePath = path.resolve(relPath);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');
    content = applyTokenReplacements(content);
    content = content.replace(/import\s*\{[^}]*THEME[^}]*\}\s*from\s*['"][^'"]+['"];?\r?\n?/g, '');
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated tokens in ${relPath}`);
  }
}

// B. OAuth Callback Screen
const oauthPath = path.resolve('src/app/oauth.tsx');
if (fs.existsSync(oauthPath)) {
  const oauthContent = `import { useEffect, useMemo } from 'react';
import { View, ActivityIndicator, Text, StyleSheet } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import { useAppTheme, type AppThemeColors } from '../constants/theme';

export default function OAuthCallbackScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  useEffect(() => {
    WebBrowser.maybeCompleteAuthSession();

    const timer = setTimeout(() => {
      router.replace('/(tabs)');
    }, 800);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.text}>Completing secure sign in...</Text>
    </View>
  );
}

const createStyles = (colors: AppThemeColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.background,
      padding: 24,
    },
    text: {
      marginTop: 16,
      fontSize: 12,
      color: colors.onSurfaceVariant,
      fontWeight: '600',
    },
  });
`;
  fs.writeFileSync(oauthPath, oauthContent, 'utf8');
  console.log('Rewrote src/app/oauth.tsx');
}

// C. Settings Screen
const settingsPath = path.resolve('src/app/settings.tsx');
if (fs.existsSync(settingsPath)) {
  let content = fs.readFileSync(settingsPath, 'utf8');

  // Replace import
  content = content.replace(
    /import\s*\{\s*THEME\s*\}\s*from\s*'\.\.\/constants\/theme';/,
    "import type { AppThemeColors } from '../constants/theme';"
  );

  // Ensure useMemo is imported from 'react'
  if (!content.includes('useMemo')) {
    content = content.replace(
      /import\s*\{\s*useState\s*\}\s*from\s*'react';/,
      "import { useState, useMemo } from 'react';"
    );
  }

  // Insert styles instantiation inside SettingsScreen
  if (!content.includes('createStyles(colors)')) {
    content = content.replace(
      /export default function SettingsScreen\(\) \{/,
      `export default function SettingsScreen() {
  const { colors: appColors } = useApp();
  const styles = useMemo(() => createStyles(appColors), [appColors]);`
    );
  }

  // Change const styles = StyleSheet.create({ to createStyles function
  content = content.replace(
    /const styles = StyleSheet\.create\(\{/,
    'const createStyles = (colors: AppThemeColors) =>\n  StyleSheet.create({'
  );

  // Apply token replacements
  content = applyTokenReplacements(content);

  fs.writeFileSync(settingsPath, content, 'utf8');
  console.log('Migrated src/app/settings.tsx');
}

// D. Login Screen
const loginPath = path.resolve('src/app/login.tsx');
if (fs.existsSync(loginPath)) {
  let content = fs.readFileSync(loginPath, 'utf8');

  // Replace import
  content = content.replace(
    /import\s*\{\s*THEME\s*\}\s*from\s*'\.\.\/constants\/theme';/,
    "import type { AppThemeColors } from '../constants/theme';"
  );

  // Ensure useMemo is imported from 'react'
  if (!content.includes('useMemo')) {
    content = content.replace(
      /import\s*\{\s*useState\s*\}\s*from\s*'react';/,
      "import { useState, useMemo } from 'react';"
    );
  }

  // Insert styles instantiation inside LoginScreen
  if (!content.includes('createStyles(colors)')) {
    content = content.replace(
      /export default function LoginScreen\(\) \{/,
      `export default function LoginScreen() {
  const { colors: appColors } = useApp();
  const styles = useMemo(() => createStyles(appColors), [appColors]);`
    );
  }

  // Change const styles = StyleSheet.create({ to createStyles function
  content = content.replace(
    /const styles = StyleSheet\.create\(\{/,
    'const createStyles = (colors: AppThemeColors) =>\n  StyleSheet.create({'
  );

  // Apply token replacements
  content = applyTokenReplacements(content);

  fs.writeFileSync(loginPath, content, 'utf8');
  console.log('Migrated src/app/login.tsx');
}

// E. Modals in src/components/
const modalDefs = [
  {
    file: 'src/components/LogVisitModal.tsx',
    componentStart: /export const LogVisitModal: React\.FC<LogVisitModalProps> = \(\{ visible, onClose \}\) => \{/,
    appDestructure: /const\s*\{\s*addDoctorVisit,\s*activeChild\s*\}\s*=\s*useApp\(\);/,
    appDestructureNew: 'const { addDoctorVisit, activeChild, colors } = useApp();',
  },
  {
    file: 'src/components/LogSymptomModal.tsx',
    componentStart: /export const LogSymptomModal: React\.FC<LogSymptomModalProps> = \(\{ visible, onClose \}\) => \{/,
    appDestructure: /const\s*\{\s*addSymptomLog\s*\}\s*=\s*useApp\(\);/,
    appDestructureNew: 'const { addSymptomLog, colors } = useApp();',
  },
  {
    file: 'src/components/LogMedicationModal.tsx',
    componentStart: /export const LogMedicationModal: React\.FC<LogMedicationModalProps> = \(\{ visible, onClose \}\) => \{/,
    appDestructure: /const\s*\{\s*addMedication\s*\}\s*=\s*useApp\(\);/,
    appDestructureNew: 'const { addMedication, colors } = useApp();',
  },
  {
    file: 'src/components/LogGrowthModal.tsx',
    componentStart: /export const LogGrowthModal: React\.FC<LogGrowthModalProps> = \(\{ visible, onClose \}\) => \{/,
    appDestructure: /const\s*\{\s*addGrowthRecord\s*\}\s*=\s*useApp\(\);/,
    appDestructureNew: 'const { addGrowthRecord, colors } = useApp();',
  },
  {
    file: 'src/components/LogDoseModal.tsx',
    componentStart: /export const LogDoseModal: React\.FC<LogDoseModalProps> = \(\{ visible, medication, onClose \}\) => \{/,
    appDestructure: /const\s*\{\s*logMedicationDose\s*\}\s*=\s*useApp\(\);/,
    appDestructureNew: 'const { logMedicationDose, colors } = useApp();',
  },
  {
    file: 'src/components/AdministerVaccineModal.tsx',
    componentStart: /export const AdministerVaccineModal: React\.FC<AdministerVaccineModalProps> = \([\s\S]*?\)\s*=>\s*\{/,
    appDestructure: /const\s*\{\s*setVaccineStatus\s*\}\s*=\s*useApp\(\);/,
    appDestructureNew: 'const { setVaccineStatus, colors } = useApp();',
  },
];

for (const modal of modalDefs) {
  const filePath = path.resolve(modal.file);
  if (!fs.existsSync(filePath)) continue;

  let content = fs.readFileSync(filePath, 'utf8');

  // 1. Replace THEME import
  content = content.replace(
    /import\s*\{\s*THEME\s*\}\s*from\s*'\.\.\/constants\/theme';/,
    "import type { AppThemeColors } from '../constants/theme';"
  );

  // 2. Ensure useMemo is imported
  if (!content.includes('useMemo')) {
    content = content.replace(
      /import\s*React,\s*\{\s*useState\s*\}\s*from\s*'react';/,
      "import React, { useState, useMemo } from 'react';"
    );
  }

  // 3. Update useApp destructuring
  content = content.replace(modal.appDestructure, modal.appDestructureNew);

  // 4. Add const styles = useMemo(...)
  if (!content.includes('createStyles(colors)')) {
    content = content.replace(
      modal.appDestructureNew,
      `${modal.appDestructureNew}\n  const styles = useMemo(() => createStyles(colors), [colors]);`
    );
  }

  // 5. Change const styles = StyleSheet.create({ to createStyles function
  content = content.replace(
    /const styles = StyleSheet\.create\(\{/,
    'const createStyles = (colors: AppThemeColors) =>\n  StyleSheet.create({'
  );

  // 6. Apply token replacements
  content = applyTokenReplacements(content);

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Migrated modal ${modal.file}`);
}

// F. AddChildModal.tsx
const addChildPath = path.resolve('src/components/AddChildModal.tsx');
if (fs.existsSync(addChildPath)) {
  let content = fs.readFileSync(addChildPath, 'utf8');

  // Replace import
  content = content.replace(
    /import\s*\{\s*THEME\s*\}\s*from\s*'\.\.\/constants\/theme';/,
    "import type { AppThemeColors } from '../constants/theme';\nimport { useApp } from '../context/AppContext';"
  );

  // Ensure useMemo is imported
  if (!content.includes('useMemo')) {
    content = content.replace(
      /import\s*React,\s*\{\s*useState\s*\}\s*from\s*'react';/,
      "import React, { useState, useMemo } from 'react';"
    );
  }

  // Inside ChildFormContent:
  if (!content.includes('createStyles(colors)')) {
    content = content.replace(
      /const ChildFormContent: React\.FC<AddChildModalProps> = \(\{[\s\S]*?\}\) => \{/,
      (match) => `${match}\n  const { colors } = useApp();\n  const styles = useMemo(() => createStyles(colors), [colors]);`
    );
  }

  // Change const styles = StyleSheet.create({ to createStyles function
  content = content.replace(
    /const styles = StyleSheet\.create\(\{/,
    'const createStyles = (colors: AppThemeColors) =>\n  StyleSheet.create({'
  );

  // Apply token replacements
  content = applyTokenReplacements(content);

  fs.writeFileSync(addChildPath, content, 'utf8');
  console.log('Migrated src/components/AddChildModal.tsx');
}

// G. Scan ALL files in src/ to clean up any remaining legacy colors tokens
function walkDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(fullPath);
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      if (fullPath.includes('src\\constants\\theme.ts') || fullPath.includes('src/constants/theme.ts')) {
        continue;
      }
      let fileContent = fs.readFileSync(fullPath, 'utf8');
      const updated = applyTokenReplacements(fileContent);
      if (updated !== fileContent) {
        fs.writeFileSync(fullPath, updated, 'utf8');
        console.log(`Cleaned legacy tokens in ${path.relative(process.cwd(), fullPath)}`);
      }
    }
  }
}

walkDir(SRC_DIR);

console.log('Migration script complete!');

