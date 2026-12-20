import type { Language } from '../types';

export interface TranslationStrings {
  nav: {
    home: string;
    send: string;
    receive: string;
    nearby: string;
    history: string;
    settings: string;
  };
  common: {
    online: string;
    reconnecting: string;
    offline: string;
    cancel: string;
    close: string;
    confirm: string;
    copy: string;
    copied: string;
    delete: string;
    download: string;
    preview: string;
    openLink: string;
    accept: string;
    decline: string;
    pause: string;
    resume: string;
    refresh: string;
    verifiedSha: string;
    encryptedTls: string;
    noServerStorage: string;
    thisDevice: string;
    devicesCount: string;
    deviceSingular: string;
    clear: string;
  };
  home: {
    headline: string;
    subtitle: string;
    sendActionTitle: string;
    sendActionDesc: string;
    receiveActionTitle: string;
    receiveActionDesc: string;
    nearbyTitle: string;
    seeAll: string;
    noPeersTitle: string;
    noPeersDesc: string;
    openSecondHint: string;
    statsTitle: string;
    statTransferred: string;
    statCompleted: string;
    statVerified: string;
    statDevices: string;
    securityStrip: string;
  };
  send: {
    title: string;
    subtitle: string;
    modeFiles: string;
    modeText: string;
    dropTitle: string;
    dropSubtitle: string;
    pickFiles: string;
    pickFolder: string;
    categories: {
      all: string;
      images: string;
      videos: string;
      documents: string;
      audio: string;
      archives: string;
      apps: string;
    };
    selectedFiles: string;
    clearList: string;
    compressZip: string;
    compressZipHint: string;
    duplicateWarning: string;
    textPlaceholder: string;
    textHint: string;
    selectTargets: string;
    selectAll: string;
    pairByPinOrQr: string;
    sendNow: string;
    sendToCount: string;
    preparingZip: string;
    hashingFiles: string;
    noTargetSelected: string;
    noFilesSelected: string;
    noTextEntered: string;
    emptyPeers: string;
  };
  receive: {
    title: string;
    subtitle: string;
    qrTitle: string;
    qrHint: string;
    pinLabel: string;
    rotatePin: string;
    copyLink: string;
    scanQrBtn: string;
    manualPinTitle: string;
    manualPinPlaceholder: string;
    connectBtn: string;
    autoAcceptLabel: string;
    autoAcceptOn: string;
    autoAcceptOff: string;
    waitingHint: string;
    pinError: string;
  };
  nearby: {
    title: string;
    subtitle: string;
    radarStatus: string;
    scanAgain: string;
    connectByPin: string;
    scanQr: string;
    sendToDevice: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  history: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterAll: string;
    filterSent: string;
    filterReceived: string;
    clearHistory: string;
    clearConfirmTitle: string;
    clearConfirmBody: string;
    colItem: string;
    colDirection: string;
    colDevice: string;
    colSize: string;
    colStatus: string;
    colDate: string;
    sent: string;
    received: string;
    emptyTitle: string;
    emptyDesc: string;
    statusLabels: {
      completed: string;
      declined: string;
      cancelled: string;
      failed: string;
    };
  };
  settings: {
    title: string;
    subtitle: string;
    deviceSection: string;
    deviceNameLabel: string;
    deviceNameHint: string;
    saveName: string;
    receiveFolderLabel: string;
    receiveFolderHint: string;
    receiveModeLabel: string;
    receiveModeManual: string;
    receiveModeAuto: string;
    autoDownloadLabel: string;
    autoDownloadHint: string;
    compressDefaultLabel: string;
    compressDefaultHint: string;
    languageLabel: string;
    themeLabel: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    notificationsLabel: string;
    notificationsHint: string;
    enableNotifications: string;
    permissionsGranted: string;
    permissionsDenied: string;
    storageSection: string;
    storageLocalUsed: string;
    storageRecords: string;
    storageQuota: string;
    securitySection: string;
    securityList: string[];
  };
  transfer: {
    incomingTitle: string;
    incomingTextTitle: string;
    fromDevice: string;
    filesCount: string;
    totalSize: string;
    compressedBadge: string;
    waitingApproval: string;
    transferring: string;
    paused: string;
    completed: string;
    declined: string;
    cancelled: string;
    failed: string;
    speed: string;
    eta: string;
    progress: string;
    saveAll: string;
    activeTitle: string;
    clearDone: string;
    integrityOk: string;
    integrityMismatch: string;
  };
  scanner: {
    title: string;
    subtitle: string;
    cameraError: string;
    manualFallback: string;
  };
}

export const translations: Record<Language, TranslationStrings> = {
  fr: {
    nav: {
      home: 'Accueil',
      send: 'Envoyer',
      receive: 'Recevoir',
      nearby: 'À proximité',
      history: 'Historique',
      settings: 'Paramètres',
    },
    common: {
      online: 'Connecté',
      reconnecting: 'Reconnexion…',
      offline: 'Hors ligne',
      cancel: 'Annuler',
      close: 'Fermer',
      confirm: 'Confirmer',
      copy: 'Copier',
      copied: 'Copié',
      delete: 'Supprimer',
      download: 'Enregistrer',
      preview: 'Aperçu',
      openLink: 'Ouvrir le lien',
      accept: 'Accepter',
      decline: 'Refuser',
      pause: 'Pause',
      resume: 'Reprendre',
      refresh: 'Actualiser',
      verifiedSha: 'Intégrité SHA-256 vérifiée',
      encryptedTls: 'Flux chiffré TLS',
      noServerStorage: 'Aucun fichier stocké en ligne',
      thisDevice: 'Cet appareil',
      devicesCount: 'appareils en ligne',
      deviceSingular: 'appareil en ligne',
      clear: 'Effacer',
    },
    home: {
      headline: 'Partagez vos fichiers instantanément entre tous vos appareils.',
      subtitle: 'Photos, vidéos, documents, dossiers complets et liens. Transfert direct chiffré entre Android, iPhone, Windows, macOS et Linux sans inscription.',
      sendActionTitle: 'Envoyer des fichiers',
      sendActionDesc: 'Sélectionnez des fichiers, un dossier complet ou un texte à partager vers un ou plusieurs appareils.',
      receiveActionTitle: 'Recevoir des fichiers',
      receiveActionDesc: 'Affichez votre QR Code sécurisé et votre code PIN temporaire pour autoriser une réception.',
      nearbyTitle: 'Appareils à proximité',
      seeAll: 'Tout voir',
      noPeersTitle: 'Aucun autre appareil détecté pour le moment',
      noPeersDesc: 'Ouvrez TRANSFERX sur un téléphone, une tablette ou un second onglet pour établir un transfert direct.',
      openSecondHint: 'Scannez le QR Code dans « Recevoir » ou ouvrez l’URL de l’application sur votre deuxième appareil.',
      statsTitle: 'Activité locale',
      statTransferred: 'Volume transféré',
      statCompleted: 'Transferts réussis',
      statVerified: 'Vérifiés SHA-256',
      statDevices: 'Pairs détectés',
      securityStrip: 'Chiffrement de bout en bout en transit · Vérification SHA-256 · Confirmation avant réception',
    },
    send: {
      title: 'Envoyer',
      subtitle: 'Choisissez vos fichiers ou dossiers, puis sélectionnez un ou plusieurs appareils destinataires.',
      modeFiles: 'Fichiers & Dossiers',
      modeText: 'Texte / Lien',
      dropTitle: 'Glissez vos fichiers ou dossiers ici',
      dropSubtitle: 'Images, vidéos, PDF, Office, audio, ZIP, RAR, APK et tout autre format autorisé',
      pickFiles: 'Choisir des fichiers',
      pickFolder: 'Choisir un dossier',
      categories: {
        all: 'Tous',
        images: 'Photos',
        videos: 'Vidéos',
        documents: 'Documents',
        audio: 'Audio',
        archives: 'Archives',
        apps: 'Applications',
      },
      selectedFiles: 'Fichiers sélectionnés',
      clearList: 'Tout retirer',
      compressZip: 'Compresser en ZIP avant l’envoi',
      compressZipHint: 'Regroupe la sélection dans une archive unique pour conserver les dossiers.',
      duplicateWarning: 'Doublon détecté dans la sélection ou l’historique récent',
      textPlaceholder: 'Collez un lien https:// ou rédigez un message à envoyer instantanément…',
      textHint: 'Le destinataire pourra copier le texte ou ouvrir le lien en un clic.',
      selectTargets: 'Appareils destinataires (envoi groupé possible)',
      selectAll: 'Tout sélectionner',
      pairByPinOrQr: 'Connexion par PIN / QR',
      sendNow: 'Envoyer maintenant',
      sendToCount: 'Envoyer vers',
      preparingZip: 'Compression ZIP en cours…',
      hashingFiles: 'Calcul SHA-256…',
      noTargetSelected: 'Sélectionnez au moins un appareil destinataire.',
      noFilesSelected: 'Ajoutez au moins un fichier ou un dossier.',
      noTextEntered: 'Saisissez un texte ou un lien à envoyer.',
      emptyPeers: 'Aucun appareil disponible. Ouvrez TRANSFERX sur l’autre appareil ou connectez-vous par code PIN.',
    },
    receive: {
      title: 'Recevoir',
      subtitle: 'L’expéditeur peut scanner ce QR Code ou saisir votre code PIN temporaire pour vous envoyer des fichiers.',
      qrTitle: 'QR Code de réception sécurisé',
      qrHint: 'Ce code associe automatiquement un jeton temporaire renouvelable à votre appareil.',
      pinLabel: 'Code PIN temporaire',
      rotatePin: 'Nouveau code',
      copyLink: 'Copier le lien',
      scanQrBtn: 'Scanner un QR Code',
      manualPinTitle: 'Se connecter avec un code PIN',
      manualPinPlaceholder: 'Ex. 482910',
      connectBtn: 'Trouver',
      autoAcceptLabel: 'Réception automatique',
      autoAcceptOn: 'Activée — les transferts entrants sont acceptés sans confirmation.',
      autoAcceptOff: 'Désactivée — vous validez chaque transfert avant la réception.',
      waitingHint: 'En attente de transferts entrants. Gardez cette fenêtre ouverte pendant le partage.',
      pinError: 'Aucun appareil actif trouvé avec ce code.',
    },
    nearby: {
      title: 'Appareils à proximité',
      subtitle: 'Détection automatique en temps réel des appareils connectés à TRANSFERX.',
      radarStatus: 'Recherche active des appareils',
      scanAgain: 'Actualiser',
      connectByPin: 'Code PIN',
      scanQr: 'Scanner QR',
      sendToDevice: 'Envoyer',
      emptyTitle: 'En attente d’autres appareils',
      emptyDesc: 'Ouvrez TRANSFERX sur un autre téléphone, tablette ou ordinateur (ou dans un second onglet) pour qu’il apparaisse ici instantanément.',
    },
    history: {
      title: 'Historique',
      subtitle: 'Consultez les transferts envoyés et reçus. Effacer l’historique ne supprime pas vos fichiers enregistrés.',
      searchPlaceholder: 'Rechercher un fichier ou un appareil…',
      filterAll: 'Tous',
      filterSent: 'Envoyés',
      filterReceived: 'Reçus',
      clearHistory: 'Effacer l’historique',
      clearConfirmTitle: 'Effacer tout l’historique ?',
      clearConfirmBody: 'Cette action supprime uniquement les entrées du journal local. Les fichiers déjà enregistrés sur votre appareil ne seront pas supprimés.',
      colItem: 'Fichier / Contenu',
      colDirection: 'Sens',
      colDevice: 'Appareil',
      colSize: 'Taille',
      colStatus: 'Statut',
      colDate: 'Date',
      sent: 'Envoyé',
      received: 'Reçu',
      emptyTitle: 'Aucun transfert enregistré',
      emptyDesc: 'Vos envois et réceptions apparaîtront ici avec leur taille, date et empreinte SHA-256.',
      statusLabels: {
        completed: 'Terminé',
        declined: 'Refusé',
        cancelled: 'Annulé',
        failed: 'Échec',
      },
    },
    settings: {
      title: 'Paramètres',
      subtitle: 'Personnalisez l’identité de votre appareil, la réception, la langue et la confidentialité.',
      deviceSection: 'Identité et réception',
      deviceNameLabel: 'Nom de l’appareil',
      deviceNameHint: 'Visible par les appareils à proximité lors de la détection.',
      saveName: 'Enregistrer',
      receiveFolderLabel: 'Dossier de réception',
      receiveFolderHint: 'Nom indicatif du dossier utilisé pour classer vos téléchargements.',
      receiveModeLabel: 'Validation des transferts entrants',
      receiveModeManual: 'Confirmation manuelle (recommandé)',
      receiveModeAuto: 'Réception automatique',
      autoDownloadLabel: 'Téléchargement automatique',
      autoDownloadHint: 'Enregistre automatiquement les fichiers dès vérification SHA-256.',
      compressDefaultLabel: 'Compression ZIP par défaut',
      compressDefaultHint: 'Active l’archivage ZIP automatiquement dans la vue Envoyer.',
      languageLabel: 'Langue de l’interface',
      themeLabel: 'Apparence',
      themeLight: 'Clair',
      themeDark: 'Sombre',
      themeSystem: 'Système',
      notificationsLabel: 'Notifications de réception',
      notificationsHint: 'Affiche une alerte système lors de l’arrivée d’un fichier.',
      enableNotifications: 'Autoriser les notifications',
      permissionsGranted: 'Autorisées',
      permissionsDenied: 'Bloquées dans le navigateur',
      storageSection: 'Stockage local',
      storageLocalUsed: 'Données locales (historique & préférences)',
      storageRecords: 'Entrées d’historique',
      storageQuota: 'Fichiers conservés sur le serveur : 0 octet (relais mémoire uniquement)',
      securitySection: 'Sécurité & confidentialité',
      securityList: [
        'Transport chiffré HTTPS / WSS entre les pairs.',
        'Vérification cryptographique d’intégrité SHA-256 sur chaque fichier.',
        'Aucune inscription obligatoire et aucun stockage persistant sur serveur externe.',
        'Code PIN temporaire à 6 chiffres et jeton QR renouvelables à tout moment.',
        'Confirmation explicite obligatoire avant réception (hors mode automatique).',
      ],
    },
    transfer: {
      incomingTitle: 'Transfert entrant',
      incomingTextTitle: 'Texte / Lien entrant',
      fromDevice: 'Depuis',
      filesCount: 'fichiers',
      totalSize: 'Taille totale',
      compressedBadge: 'Archive ZIP',
      waitingApproval: 'En attente de validation…',
      transferring: 'Transfert en cours',
      paused: 'En pause',
      completed: 'Terminé',
      declined: 'Refusé',
      cancelled: 'Annulé',
      failed: 'Interrompu',
      speed: 'Vitesse',
      eta: 'Temps restant',
      progress: 'Progression',
      saveAll: 'Tout enregistrer',
      activeTitle: 'Transferts actifs',
      clearDone: 'Masquer terminés',
      integrityOk: 'SHA-256 conforme',
      integrityMismatch: 'Empreinte différente',
    },
    scanner: {
      title: 'Scanner un QR Code',
      subtitle: 'Pointez la caméra vers le QR Code affiché sur l’appareil destinataire.',
      cameraError: 'Caméra indisponible ou autorisation refusée. Utilisez le code PIN à 6 chiffres ci-dessous.',
      manualFallback: 'Saisir le code PIN manuellement',
    },
  },
  en: {
    nav: {
      home: 'Home',
      send: 'Send',
      receive: 'Receive',
      nearby: 'Nearby',
      history: 'History',
      settings: 'Settings',
    },
    common: {
      online: 'Connected',
      reconnecting: 'Reconnecting…',
      offline: 'Offline',
      cancel: 'Cancel',
      close: 'Close',
      confirm: 'Confirm',
      copy: 'Copy',
      copied: 'Copied',
      delete: 'Delete',
      download: 'Save',
      preview: 'Preview',
      openLink: 'Open link',
      accept: 'Accept',
      decline: 'Decline',
      pause: 'Pause',
      resume: 'Resume',
      refresh: 'Refresh',
      verifiedSha: 'SHA-256 integrity verified',
      encryptedTls: 'TLS encrypted stream',
      noServerStorage: 'No files stored online',
      thisDevice: 'This device',
      devicesCount: 'devices online',
      deviceSingular: 'device online',
      clear: 'Clear',
    },
    home: {
      headline: 'Share files instantly across all your devices.',
      subtitle: 'Photos, videos, documents, full folders and links. Direct encrypted transfers across Android, iPhone, Windows, macOS and Linux with no sign-up.',
      sendActionTitle: 'Send files',
      sendActionDesc: 'Pick files, a full folder, or a text snippet to share with one or multiple devices.',
      receiveActionTitle: 'Receive files',
      receiveActionDesc: 'Display your secure QR Code and temporary PIN to authorize an incoming transfer.',
      nearbyTitle: 'Nearby devices',
      seeAll: 'View all',
      noPeersTitle: 'No other devices detected yet',
      noPeersDesc: 'Open TRANSFERX on a phone, tablet or a second browser tab to start a direct transfer.',
      openSecondHint: 'Scan the QR Code in Receive or open this app URL on your second device.',
      statsTitle: 'Local activity',
      statTransferred: 'Data transferred',
      statCompleted: 'Completed transfers',
      statVerified: 'SHA-256 verified',
      statDevices: 'Detected peers',
      securityStrip: 'Encrypted in transit · SHA-256 verification · Explicit consent before receiving',
    },
    send: {
      title: 'Send',
      subtitle: 'Select your files or folders, then pick one or more target devices.',
      modeFiles: 'Files & Folders',
      modeText: 'Text / Link',
      dropTitle: 'Drop files or folders here',
      dropSubtitle: 'Images, videos, PDF, Office, audio, ZIP, RAR, APK and any supported format',
      pickFiles: 'Select files',
      pickFolder: 'Select folder',
      categories: {
        all: 'All',
        images: 'Photos',
        videos: 'Videos',
        documents: 'Documents',
        audio: 'Audio',
        archives: 'Archives',
        apps: 'Apps',
      },
      selectedFiles: 'Selected files',
      clearList: 'Clear all',
      compressZip: 'Compress as ZIP before sending',
      compressZipHint: 'Bundles your selection into a single archive preserving folder layout.',
      duplicateWarning: 'Duplicate detected in selection or recent history',
      textPlaceholder: 'Paste an https:// link or type a message to send immediately…',
      textHint: 'The receiver can copy the text or open the link in one tap.',
      selectTargets: 'Target devices (group send supported)',
      selectAll: 'Select all',
      pairByPinOrQr: 'Connect via PIN / QR',
      sendNow: 'Send now',
      sendToCount: 'Send to',
      preparingZip: 'Creating ZIP archive…',
      hashingFiles: 'Computing SHA-256…',
      noTargetSelected: 'Select at least one target device.',
      noFilesSelected: 'Add at least one file or folder.',
      noTextEntered: 'Enter text or a link to send.',
      emptyPeers: 'No devices available. Open TRANSFERX on the other device or connect using a PIN code.',
    },
    receive: {
      title: 'Receive',
      subtitle: 'The sender can scan this QR Code or enter your temporary PIN code to send files.',
      qrTitle: 'Secure receive QR Code',
      qrHint: 'Pairs a temporary rotatable token directly with this device.',
      pinLabel: 'Temporary PIN code',
      rotatePin: 'New code',
      copyLink: 'Copy link',
      scanQrBtn: 'Scan QR Code',
      manualPinTitle: 'Connect with a PIN code',
      manualPinPlaceholder: 'e.g. 482910',
      connectBtn: 'Find',
      autoAcceptLabel: 'Auto-accept transfers',
      autoAcceptOn: 'Enabled — incoming transfers are accepted automatically.',
      autoAcceptOff: 'Disabled — you confirm every incoming transfer.',
      waitingHint: 'Waiting for incoming transfers. Keep this tab open during the exchange.',
      pinError: 'No active device found with that code.',
    },
    nearby: {
      title: 'Nearby devices',
      subtitle: 'Automatic real-time discovery of devices connected to TRANSFERX.',
      radarStatus: 'Scanning for nearby devices',
      scanAgain: 'Refresh',
      connectByPin: 'PIN Code',
      scanQr: 'Scan QR',
      sendToDevice: 'Send',
      emptyTitle: 'Waiting for other devices',
      emptyDesc: 'Open TRANSFERX on another phone, tablet, or computer (or another tab) and it will appear here instantly.',
    },
    history: {
      title: 'History',
      subtitle: 'Review sent and received transfers. Clearing history does not delete saved files.',
      searchPlaceholder: 'Search a file or device…',
      filterAll: 'All',
      filterSent: 'Sent',
      filterReceived: 'Received',
      clearHistory: 'Clear history',
      clearConfirmTitle: 'Clear transfer history?',
      clearConfirmBody: 'This only removes records from your local log. Files already saved to your device remain untouched.',
      colItem: 'File / Content',
      colDirection: 'Direction',
      colDevice: 'Device',
      colSize: 'Size',
      colStatus: 'Status',
      colDate: 'Date',
      sent: 'Sent',
      received: 'Received',
      emptyTitle: 'No transfer history yet',
      emptyDesc: 'Sent and received transfers will appear here with size, timestamp, and SHA-256 status.',
      statusLabels: {
        completed: 'Completed',
        declined: 'Declined',
        cancelled: 'Cancelled',
        failed: 'Failed',
      },
    },
    settings: {
      title: 'Settings',
      subtitle: 'Customize device identity, receiving rules, language, and privacy preferences.',
      deviceSection: 'Identity & receiving',
      deviceNameLabel: 'Device name',
      deviceNameHint: 'Shown to nearby devices during discovery.',
      saveName: 'Save',
      receiveFolderLabel: 'Receive folder',
      receiveFolderHint: 'Label for the folder where you organize received downloads.',
      receiveModeLabel: 'Incoming transfer confirmation',
      receiveModeManual: 'Manual approval (recommended)',
      receiveModeAuto: 'Auto-accept',
      autoDownloadLabel: 'Auto-download files',
      autoDownloadHint: 'Automatically triggers file save once SHA-256 check passes.',
      compressDefaultLabel: 'Default ZIP compression',
      compressDefaultHint: 'Enables ZIP bundling automatically on the Send screen.',
      languageLabel: 'Interface language',
      themeLabel: 'Appearance',
      themeLight: 'Light',
      themeDark: 'Dark',
      themeSystem: 'System',
      notificationsLabel: 'Receive notifications',
      notificationsHint: 'Displays a browser alert when an incoming transfer arrives.',
      enableNotifications: 'Allow notifications',
      permissionsGranted: 'Allowed',
      permissionsDenied: 'Blocked in browser',
      storageSection: 'Local storage',
      storageLocalUsed: 'Local data (history & preferences)',
      storageRecords: 'History entries',
      storageQuota: 'Files stored on server: 0 bytes (memory-only relay)',
      securitySection: 'Security & privacy',
      securityList: [
        'Encrypted HTTPS / WSS transport between peers.',
        'Cryptographic SHA-256 integrity verification on every file.',
        'No mandatory sign-up and zero persistent server-side file storage.',
        'Rotatable 6-digit temporary PIN and QR pairing token.',
        'Explicit user approval required before receiving (unless auto-accept is on).',
      ],
    },
    transfer: {
      incomingTitle: 'Incoming transfer',
      incomingTextTitle: 'Incoming text / link',
      fromDevice: 'From',
      filesCount: 'files',
      totalSize: 'Total size',
      compressedBadge: 'ZIP archive',
      waitingApproval: 'Waiting for approval…',
      transferring: 'Transferring',
      paused: 'Paused',
      completed: 'Completed',
      declined: 'Declined',
      cancelled: 'Cancelled',
      failed: 'Interrupted',
      speed: 'Speed',
      eta: 'Time left',
      progress: 'Progress',
      saveAll: 'Save all',
      activeTitle: 'Active transfers',
      clearDone: 'Clear finished',
      integrityOk: 'SHA-256 verified',
      integrityMismatch: 'Hash mismatch',
    },
    scanner: {
      title: 'Scan QR Code',
      subtitle: 'Point your camera at the QR Code displayed on the target device.',
      cameraError: 'Camera unavailable or permission denied. Use the 6-digit PIN code below.',
      manualFallback: 'Enter PIN manually',
    },
  },
  wo: {
    nav: {
      home: 'Kër',
      send: 'Yónne',
      receive: 'Jël',
      nearby: 'Yi jege',
      history: 'Taarix',
      settings: 'Tëralin',
    },
    common: {
      online: 'Jokkoo na',
      reconnecting: 'Màggat jokkoo…',
      offline: 'Jokkoowul',
      cancel: 'Bàyyi',
      close: 'Tëj',
      confirm: 'Dëggal',
      copy: 'Kopi',
      copied: 'Kopi na',
      delete: 'Far',
      download: 'Denc',
      preview: 'Xool',
      openLink: 'Ubbi lëkkalekaay',
      accept: 'Nangu',
      decline: 'Bañ',
      pause: 'Taxawal',
      resume: 'Kontine',
      refresh: 'Yeesal',
      verifiedSha: 'Wóor na ak SHA-256',
      encryptedTls: 'Kalaama TLS',
      noServerStorage: 'Amul denc ci sereer',
      thisDevice: 'Jumtukaay bii',
      devicesCount: 'jumtukaay ci réew mi',
      deviceSingular: 'jumtukaay ci réew mi',
      clear: 'Setal',
    },
    home: {
      headline: 'Séddoo sa dossiye yi ci saa si ci sa jumtukaay yépp.',
      subtitle: 'Nataal, wideo, tëre, dossiye yu mat ak lëkkalekaay. Yónne bu gaaw te wóor diggante Android, iPhone, Windows, macOS ak Linux te soxlawul bindu.',
      sendActionTitle: 'Yónne dossiye yi',
      sendActionDesc: 'Tànn dossiye, kàttan walla mbind ngir yónne ko benn walla ay jumtukaay yu bare.',
      receiveActionTitle: 'Jël dossiye yi',
      receiveActionDesc: 'Wone sa QR Code ak sa code PIN ngir nangu yónne bu ñëw.',
      nearbyTitle: 'Jumtukaay yi jege',
      seeAll: 'Gis lépp',
      noPeersTitle: 'Amul beneen jumtukaay bu feeñ',
      noPeersDesc: 'Ubbil TRANSFERX ci telefon, tablette walla beneen onglet ngir tàmbali séddoo.',
      openSecondHint: 'Scanal QR Code bi ci « Jël » walla ubbil URL bi ci sa ñaareelu jumtukaay.',
      statsTitle: 'Liggéeyu biir',
      statTransferred: 'Dayo bi ñu séddoo',
      statCompleted: 'Yónne yu sotti',
      statVerified: 'Wóoral ak SHA-256',
      statDevices: 'Jumtukaay yi feeñ',
      securityStrip: 'Kalaama ci yoon · Wóoral ak SHA-256 · Nangu bala nga jël',
    },
    send: {
      title: 'Yónne',
      subtitle: 'Tànn sa dossiye yi, te tànn jumtukaay yi ko war a jël.',
      modeFiles: 'Dossiye & Kàttan',
      modeText: 'Mbind / Lëkkalekaay',
      dropTitle: 'Tegal sa dossiye yi fii',
      dropSubtitle: 'Nataal, wideo, PDF, Office, audio, ZIP, RAR, APK ak yeneen',
      pickFiles: 'Tànn dossiye',
      pickFolder: 'Tànn kàttan',
      categories: {
        all: 'Lépp',
        images: 'Nataal',
        videos: 'Wideo',
        documents: 'Tëre',
        audio: 'Audio',
        archives: 'Arsiw',
        apps: 'Jëfandikukaay',
      },
      selectedFiles: 'Dossiye yi tànnu',
      clearList: 'Móom lépp',
      compressZip: 'Defar ZIP bala nga yónne',
      compressZipHint: 'Bóole dossiye yi ci benn arsiw ngir ñu gaaw a yónne.',
      duplicateWarning: 'Dossiye bii am na ci lim bi walla ci taarix bi',
      textPlaceholder: 'Bindal mbind walla lëkkalekaay https:// ngir yónne ko ci saa si…',
      textHint: 'Ki jël dina mën a kopi walla ubbi lëkkalekaay bi ci benn cuq.',
      selectTargets: 'Jumtukaay yi koy jël (mën nga yónne ñu bare)',
      selectAll: 'Tànn lépp',
      pairByPinOrQr: 'Jokkoo ak PIN / QR',
      sendNow: 'Yónne léegi',
      sendToCount: 'Yónne ci',
      preparingZip: 'Mungi defar ZIP…',
      hashingFiles: 'Mungi xayma SHA-256…',
      noTargetSelected: 'Tànnal benn jumtukaay ba noppi.',
      noFilesSelected: 'Defal benn dossiye ba noppi.',
      noTextEntered: 'Bindal mbind walla lëkkalekaay.',
      emptyPeers: 'Amul jumtukaay bu jege. Ubbil TRANSFERX ci beneen jumtukaay walla jëfandikool PIN.',
    },
    receive: {
      title: 'Jël',
      subtitle: 'Ki yónne mën na scane QR Code bii walla dugal sa code PIN ngir yónne la dossiye.',
      qrTitle: 'QR Code ngir jël',
      qrHint: 'Code bii dafay lëkkale benn ndimbal bu gaaw ak sa jumtukaay.',
      pinLabel: 'Code PIN bu gaaw',
      rotatePin: 'Code bu bees',
      copyLink: 'Kopi lëkkalekaay',
      scanQrBtn: 'Scane QR Code',
      manualPinTitle: 'Jokkoo ak code PIN',
      manualPinPlaceholder: 'Misaal: 482910',
      connectBtn: 'Wut',
      autoAcceptLabel: 'Nangu ci saa si',
      autoAcceptOn: 'Ubbiku na — yónne yi ñëw dañu leen di nangu ci saa si.',
      autoAcceptOff: 'Tëju na — dinga dëggal yónne bu nekk bala nga ko jël.',
      waitingHint: 'Mungi xaar yónne yu ñëw. Bàyyil palanteer bii ubbiku.',
      pinError: 'Gisul benn jumtukaay ak code boobu.',
    },
    nearby: {
      title: 'Jumtukaay yi jege',
      subtitle: 'Gis ci saa si jumtukaay yi jokkoo ci TRANSFERX.',
      radarStatus: 'Mungi wut jumtukaay yi jege',
      scanAgain: 'Yeesal',
      connectByPin: 'Code PIN',
      scanQr: 'Scane QR',
      sendToDevice: 'Yónne',
      emptyTitle: 'Mungi xaar yeneen jumtukaay',
      emptyDesc: 'Ubbil TRANSFERX ci beneen telefon walla ordinatëër ngir mu feeñ fii ci saa si.',
    },
    history: {
      title: 'Taarix',
      subtitle: 'Xoolal dossiye yi nga yónne ak yi nga jël. Far taarix du far sa dossiye yi nga denc.',
      searchPlaceholder: 'Wut dossiye walla jumtukaay…',
      filterAll: 'Lépp',
      filterSent: 'Yi ñu yónne',
      filterReceived: 'Yi ñu jël',
      clearHistory: 'Far taarix bi',
      clearConfirmTitle: 'Far taarix bi lépp?',
      clearConfirmBody: 'Bii jëf dafay far lim bi rekk. Dossiye yi nekk ci sa jumtukaay duñu far.',
      colItem: 'Dossiye / Mbind',
      colDirection: 'Yoon',
      colDevice: 'Jumtukaay',
      colSize: 'Dayo',
      colStatus: 'Naka la',
      colDate: 'Bés',
      sent: 'Yónne na',
      received: 'Jël na',
      emptyTitle: 'Amul taarix léegi',
      emptyDesc: 'Sa yónne ak sa jël dinañu feeñ fii ak seen dayo ak seen bés.',
      statusLabels: {
        completed: 'Sotti na',
        declined: 'Bañ nañu ko',
        cancelled: 'Bàyyi nañu ko',
        failed: 'Sottiwul',
      },
    },
    settings: {
      title: 'Tëralin',
      subtitle: 'Soppi turu sa jumtukaay, làkk wi ak tëralinu jël gi.',
      deviceSection: 'Tur ak jël',
      deviceNameLabel: 'Turu jumtukaay bi',
      deviceNameHint: 'Ñi jege dinañu gis tur bii.',
      saveName: 'Denc',
      receiveFolderLabel: 'Kàttan bu jël',
      receiveFolderHint: 'Tur bi ngay jëfandikoo ngir denc sa dossiye yi.',
      receiveModeLabel: 'Nangu yónne yi',
      receiveModeManual: 'Dëggal sa bopp (gën na)',
      receiveModeAuto: 'Nangu ci saa si',
      autoDownloadLabel: 'Denc ci saa si',
      autoDownloadHint: 'Denc dossiye bi su wóoral SHA-256 bi sotti.',
      compressDefaultLabel: 'Defar ZIP saa su ne',
      compressDefaultHint: 'Dafay boole dossiye yi ci ZIP ci xët wu Yónne.',
      languageLabel: 'Làkku app bi',
      themeLabel: 'Melo',
      themeLight: 'Leer',
      themeDark: 'Lëndëm',
      themeSystem: 'Sistem',
      notificationsLabel: 'Yëgle ci jël',
      notificationsHint: 'Dafay wone yëgle bu dossiye ñëw.',
      enableNotifications: 'Nangu yëgle yi',
      permissionsGranted: 'Nangu nañu ko',
      permissionsDenied: 'Tëj nañu ko ci nawigateer bi',
      storageSection: 'Denc ci biir',
      storageLocalUsed: 'Taarix ak tëralin',
      storageRecords: 'Limu taarix',
      storageQuota: 'Dossiye ci sereer: 0 octet',
      securitySection: 'Kaarange & Sutura',
      securityList: [
        'Yónne bu kalaama ci HTTPS / WSS.',
        'Wóoral SHA-256 ci dossiye bu nekk.',
        'Soxlawul bindu te amul denc ci sereer bu biti.',
        'Code PIN ak QR Code yu ñuy yeesal saa su ne.',
        'Nangu bu leer bala ngay jël dossiye.',
      ],
    },
    transfer: {
      incomingTitle: 'Yónne bu ñëw',
      incomingTextTitle: 'Mbind / Lëkkalekaay bu ñëw',
      fromDevice: 'Jóge ci',
      filesCount: 'dossiye',
      totalSize: 'Dayo lépp',
      compressedBadge: 'Arsiw ZIP',
      waitingApproval: 'Mungi xaar nangu…',
      transferring: 'Mungi yónne',
      paused: 'Taxaw na',
      completed: 'Sotti na',
      declined: 'Bañ nañu ko',
      cancelled: 'Bàyyi nañu ko',
      failed: 'Dàgg na',
      speed: 'Gaawaay',
      eta: 'Waxtu wi des',
      progress: 'Jëm kanam',
      saveAll: 'Denc lépp',
      activeTitle: 'Yónne yi jëm',
      clearDone: 'Nëbb yi sotti',
      integrityOk: 'SHA-256 wóor na',
      integrityMismatch: 'SHA-256 wuute na',
    },
    scanner: {
      title: 'Scane QR Code',
      subtitle: 'Jëmal sa kamera ci QR Code bi nekk ci beneen jumtukaay bi.',
      cameraError: 'Kamera bi amul. Jëfandikool code PIN bi ci suuf.',
      manualFallback: 'Dugal code PIN bi',
    },
  },
};
