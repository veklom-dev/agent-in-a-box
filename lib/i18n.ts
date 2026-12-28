/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Bilingual Canadian Localization Catalog (en-CA / fr-CA)
 * following VEKLOM institutional clarity standards.
 */

export type VeklomLocale = 'en-CA' | 'fr-CA';

const STRINGS: Record<VeklomLocale, Record<string, string>> = {
  'en-CA': {
    'tab.chat': 'Chat',
    'tab.code': 'Code',
    'presets.placeholder': 'Presets...',
    'toolbar.reload': 'Reload',
    'toolbar.play': 'Play',
    'toolbar.pause': 'Pause',
    'toolbar.reset': 'Reset',
    'toolbar.exportHtml': 'Export HTML',
    'toolbar.png': 'PNG',
    'toolbar.record': 'Record',
    'toolbar.pocketKnife': 'Pocket Knife',
    'toolbar.webglu': 'WebGLU',
    'toolbar.guide': 'Guide',
    'drawer.cartridges': 'Cartridges',
    'drawer.proofSlab': 'Proof Slab',
    'drawer.routing': 'Routing',
    'drawer.backends': 'Backends',
    'drawer.glassBox': 'Glass-Box',
    'drawer.superpowers': 'Superpowers',
    'ctx.authorityMode': 'Authority Mode',
    'ctx.studioMode': 'Studio Mode (Zone 3 Open)',
    'ctx.watchMode': 'Watch Mode (Zone 1–2 Locked)',
    'ctx.draftingGrid': 'Drafting Grid (Pure CSS)',
    'ctx.inkOverlay': 'Freehand Ink Overlay',
    'ctx.enableInk': 'Enable Dashed Ink Mode',
    'ctx.disableInk': 'Disable Dashed Ink Mode',
    'ctx.openPocketKnife': 'Open Pocket Knife Drawer',
    'ctx.openManual': 'Open User Manual (Shift+?)',
    'ctx.tipsOn': 'Interactive Tips: ON (Click to Hide)',
    'ctx.tipsOff': 'Interactive Tips: OFF (Click to Show)',
    'ctx.language': 'Language (en-CA / fr-CA)',
    'ctx.installApp': 'Install VEKLOM Desktop App',
    'offline.banner': 'Offline Mode — Running cached VEKLOM runtime locally.',
    'cloud.title': 'Cloud Workspaces (Firebase)',
    'cloud.signIn': 'Sign In with Google',
    'cloud.signOut': 'Sign Out',
    'cloud.saveCurrent': 'Save Current Workspace',
    'siem.title': 'Microsoft Sentinel / SIEM Audit Export',
    'siem.download': 'Download Sentinel DCR JSON',
    'siem.push': 'Push to Sentinel Webhook',
    'liveFeed.title': 'Live External Telemetry Bridge',
    'liveFeed.connectSse': 'Connect Server SSE',
    'liveFeed.disconnect': 'Disconnect Feed',
    'sdk.title': 'Embeddable Widget SDK (16-Box Pool)',
    'sdk.copySnippet': 'Copy <veklom-agent-box> Tag',
    'sdk.openDemo': 'Open Multi-Box Demo',
  },
  'fr-CA': {
    'tab.chat': 'Clavardage',
    'tab.code': 'Code',
    'presets.placeholder': 'Modèles...',
    'toolbar.reload': 'Recharger',
    'toolbar.play': 'Lire',
    'toolbar.pause': 'Pause',
    'toolbar.reset': 'Réinitialiser',
    'toolbar.exportHtml': 'Exporter HTML',
    'toolbar.png': 'PNG',
    'toolbar.record': 'Enregistrer',
    'toolbar.pocketKnife': 'Couteau Suisse',
    'toolbar.webglu': 'WebGLU',
    'toolbar.guide': 'Manuel',
    'drawer.cartridges': 'Cartouches',
    'drawer.proofSlab': 'Dalle Preuve',
    'drawer.routing': 'Routage',
    'drawer.backends': 'Dorsaux',
    'drawer.glassBox': 'Boîte Verre',
    'drawer.superpowers': 'Superpouvoirs',
    'ctx.authorityMode': "Mode d'autorité",
    'ctx.studioMode': 'Mode Studio (Zone 3 Ouverte)',
    'ctx.watchMode': 'Mode Veille (Zones 1–2 Verrouillées)',
    'ctx.draftingGrid': 'Grille de dessin (CSS pur)',
    'ctx.inkOverlay': 'Calque d’encre vectorielle',
    'ctx.enableInk': 'Activer le mode encre pointillée',
    'ctx.disableInk': 'Désactiver le mode encre pointillée',
    'ctx.openPocketKnife': 'Ouvrir le tiroir Couteau Suisse',
    'ctx.openManual': 'Ouvrir le manuel interactif (Maj+?)',
    'ctx.tipsOn': 'Astuces interactives : ACTIVÉES',
    'ctx.tipsOff': 'Astuces interactives : DÉSACTIVÉES',
    'ctx.language': 'Langue (fr-CA / en-CA)',
    'ctx.installApp': 'Installer VEKLOM sur le bureau',
    'offline.banner': 'Mode hors ligne — Exécution locale VEKLOM en cache.',
    'cloud.title': 'Espaces infonuagiques (Firebase)',
    'cloud.signIn': 'Connexion avec Google',
    'cloud.signOut': 'Déconnexion',
    'cloud.saveCurrent': 'Enregistrer l’espace actif',
    'siem.title': 'Exportation audit Microsoft Sentinel / SIEM',
    'siem.download': 'Télécharger JSON Sentinel DCR',
    'siem.push': 'Envoyer au webhook Sentinel',
    'liveFeed.title': 'Pont de télémétrie externe en direct',
    'liveFeed.connectSse': 'Connecter flux SSE serveur',
    'liveFeed.disconnect': 'Déconnecter le flux',
    'sdk.title': 'SDK de composante intégrable (16 boîtes)',
    'sdk.copySnippet': 'Copier la balise <veklom-agent-box>',
    'sdk.openDemo': 'Ouvrir démo multi-boîtes',
  },
};

export function normalizeLocale(input?: string | null): VeklomLocale {
  if (input && input.toLowerCase().startsWith('fr')) {
    return 'fr-CA';
  }
  return 'en-CA';
}

export function t(locale: VeklomLocale, key: string): string {
  return STRINGS[locale]?.[key] ?? STRINGS['en-CA'][key] ?? key;
}

export function getAllTranslationKeys(): string[] {
  return Object.keys(STRINGS['en-CA']);
}

export function getMissingTranslations(locale: VeklomLocale): string[] {
  const keys = getAllTranslationKeys();
  return keys.filter((k) => !STRINGS[locale]?.[k]);
}
