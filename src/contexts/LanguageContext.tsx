import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type LanguageCode = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'zh' | 'ja' | 'ko' | 'ar' | 'hi';

interface Translations {
  [key: string]: string;
}

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Translation dictionaries
const translations: Record<LanguageCode, Translations> = {
  en: {
    // Navigation
    'nav.home': 'Home',
    'nav.search': 'Search',
    'nav.create': 'Create',
    'nav.vins': 'Vins',
    'nav.messages': 'Messages',
    'nav.notifications': 'Notifications',
    'nav.profile': 'Profile',
    // Settings
    'settings.title': 'Settings',
    'settings.preferences': 'PREFERENCES',
    'settings.support': 'SUPPORT',
    'settings.notifications': 'Notifications',
    'settings.notificationsDesc': 'Push and email alerts',
    'settings.darkMode': 'Dark Mode',
    'settings.darkModeDesc': 'Toggle dark/light theme',
    'settings.language': 'Language',
    'settings.helpCenter': 'Help Center',
    'settings.helpCenterDesc': 'Get help and support',
    'settings.about': 'About Tolanice',
    'settings.version': 'Version',
    'settings.logout': 'Log Out',
    // Profile
    'profile.posts': 'Posts',
    'profile.nicers': 'Nicers',
    'profile.nicing': 'Nicing',
    'profile.editProfile': 'Edit Profile',
    'profile.follow': 'Nice',
    'profile.following': 'Niced',
    'profile.message': 'Message',
  },
  es: {},
  fr: {},
  de: {},
  pt: {},
  zh: {},
  ja: {},
  ko: {},
  ar: {},
  hi: {},
};


// Spanish translations
translations.es = {
  'nav.home': 'Inicio',
  'nav.search': 'Buscar',
  'nav.create': 'Crear',
  'nav.vins': 'Vins',
  'nav.messages': 'Mensajes',
  'nav.notifications': 'Notificaciones',
  'nav.profile': 'Perfil',
  'settings.title': 'Configuración',
  'settings.preferences': 'PREFERENCIAS',
  'settings.support': 'SOPORTE',
  'settings.notifications': 'Notificaciones',
  'settings.notificationsDesc': 'Alertas push y por correo',
  'settings.darkMode': 'Modo Oscuro',
  'settings.darkModeDesc': 'Cambiar tema claro/oscuro',
  'settings.language': 'Idioma',
  'settings.helpCenter': 'Centro de Ayuda',
  'settings.helpCenterDesc': 'Obtener ayuda y soporte',
  'settings.about': 'Acerca de Tolanice',
  'settings.version': 'Versión',
  'settings.logout': 'Cerrar Sesión',
  'profile.posts': 'Publicaciones',
  'profile.nicers': 'Seguidores',
  'profile.nicing': 'Siguiendo',
  'profile.editProfile': 'Editar Perfil',
  'profile.follow': 'Seguir',
  'profile.following': 'Siguiendo',
  'profile.message': 'Mensaje',
};

// French translations
translations.fr = {
  'nav.home': 'Accueil',
  'nav.search': 'Rechercher',
  'nav.create': 'Créer',
  'nav.vins': 'Vins',
  'nav.messages': 'Messages',
  'nav.notifications': 'Notifications',
  'nav.profile': 'Profil',
  'settings.title': 'Paramètres',
  'settings.preferences': 'PRÉFÉRENCES',
  'settings.support': 'SUPPORT',
  'settings.notifications': 'Notifications',
  'settings.notificationsDesc': 'Alertes push et email',
  'settings.darkMode': 'Mode Sombre',
  'settings.darkModeDesc': 'Basculer thème clair/sombre',
  'settings.language': 'Langue',
  'settings.helpCenter': "Centre d'Aide",
  'settings.helpCenterDesc': 'Obtenir de l\'aide',
  'settings.about': 'À propos de Tolanice',
  'settings.version': 'Version',
  'settings.logout': 'Déconnexion',
  'profile.posts': 'Publications',
  'profile.nicers': 'Abonnés',
  'profile.nicing': 'Abonnements',
  'profile.editProfile': 'Modifier le Profil',
  'profile.follow': 'Suivre',
  'profile.following': 'Suivi',
  'profile.message': 'Message',
};


// German translations
translations.de = {
  'nav.home': 'Startseite',
  'nav.search': 'Suchen',
  'nav.create': 'Erstellen',
  'nav.vins': 'Vins',
  'nav.messages': 'Nachrichten',
  'nav.notifications': 'Benachrichtigungen',
  'nav.profile': 'Profil',
  'settings.title': 'Einstellungen',
  'settings.preferences': 'EINSTELLUNGEN',
  'settings.support': 'SUPPORT',
  'settings.notifications': 'Benachrichtigungen',
  'settings.notificationsDesc': 'Push- und E-Mail-Benachrichtigungen',
  'settings.darkMode': 'Dunkelmodus',
  'settings.darkModeDesc': 'Hell/Dunkel-Thema wechseln',
  'settings.language': 'Sprache',
  'settings.helpCenter': 'Hilfezentrum',
  'settings.helpCenterDesc': 'Hilfe und Support erhalten',
  'settings.about': 'Über Tolanice',
  'settings.version': 'Version',
  'settings.logout': 'Abmelden',
  'profile.posts': 'Beiträge',
  'profile.nicers': 'Follower',
  'profile.nicing': 'Folge ich',
  'profile.editProfile': 'Profil bearbeiten',
  'profile.follow': 'Folgen',
  'profile.following': 'Gefolgt',
  'profile.message': 'Nachricht',
};

// Portuguese translations
translations.pt = {
  'nav.home': 'Início',
  'nav.search': 'Pesquisar',
  'nav.create': 'Criar',
  'nav.vins': 'Vins',
  'nav.messages': 'Mensagens',
  'nav.notifications': 'Notificações',
  'nav.profile': 'Perfil',
  'settings.title': 'Configurações',
  'settings.preferences': 'PREFERÊNCIAS',
  'settings.support': 'SUPORTE',
  'settings.notifications': 'Notificações',
  'settings.notificationsDesc': 'Alertas push e por email',
  'settings.darkMode': 'Modo Escuro',
  'settings.darkModeDesc': 'Alternar tema claro/escuro',
  'settings.language': 'Idioma',
  'settings.helpCenter': 'Central de Ajuda',
  'settings.helpCenterDesc': 'Obter ajuda e suporte',
  'settings.about': 'Sobre Tolanice',
  'settings.version': 'Versão',
  'settings.logout': 'Sair',
  'profile.posts': 'Publicações',
  'profile.nicers': 'Seguidores',
  'profile.nicing': 'Seguindo',
  'profile.editProfile': 'Editar Perfil',
  'profile.follow': 'Seguir',
  'profile.following': 'Seguindo',
  'profile.message': 'Mensagem',
};


// Chinese translations
translations.zh = {
  'nav.home': '首页',
  'nav.search': '搜索',
  'nav.create': '创建',
  'nav.vins': '视频',
  'nav.messages': '消息',
  'nav.notifications': '通知',
  'nav.profile': '个人资料',
  'settings.title': '设置',
  'settings.preferences': '偏好设置',
  'settings.support': '支持',
  'settings.notifications': '通知',
  'settings.notificationsDesc': '推送和邮件提醒',
  'settings.darkMode': '深色模式',
  'settings.darkModeDesc': '切换深色/浅色主题',
  'settings.language': '语言',
  'settings.helpCenter': '帮助中心',
  'settings.helpCenterDesc': '获取帮助和支持',
  'settings.about': '关于 Tolanice',
  'settings.version': '版本',
  'settings.logout': '退出登录',
  'profile.posts': '帖子',
  'profile.nicers': '粉丝',
  'profile.nicing': '关注',
  'profile.editProfile': '编辑资料',
  'profile.follow': '关注',
  'profile.following': '已关注',
  'profile.message': '私信',
};

// Japanese translations
translations.ja = {
  'nav.home': 'ホーム',
  'nav.search': '検索',
  'nav.create': '作成',
  'nav.vins': 'ビンズ',
  'nav.messages': 'メッセージ',
  'nav.notifications': '通知',
  'nav.profile': 'プロフィール',
  'settings.title': '設定',
  'settings.preferences': '設定',
  'settings.support': 'サポート',
  'settings.notifications': '通知',
  'settings.notificationsDesc': 'プッシュ通知とメール',
  'settings.darkMode': 'ダークモード',
  'settings.darkModeDesc': 'ライト/ダークテーマ切替',
  'settings.language': '言語',
  'settings.helpCenter': 'ヘルプセンター',
  'settings.helpCenterDesc': 'ヘルプとサポート',
  'settings.about': 'Tolaniceについて',
  'settings.version': 'バージョン',
  'settings.logout': 'ログアウト',
  'profile.posts': '投稿',
  'profile.nicers': 'フォロワー',
  'profile.nicing': 'フォロー中',
  'profile.editProfile': 'プロフィール編集',
  'profile.follow': 'フォロー',
  'profile.following': 'フォロー中',
  'profile.message': 'メッセージ',
};


// Korean translations
translations.ko = {
  'nav.home': '홈',
  'nav.search': '검색',
  'nav.create': '만들기',
  'nav.vins': '빈스',
  'nav.messages': '메시지',
  'nav.notifications': '알림',
  'nav.profile': '프로필',
  'settings.title': '설정',
  'settings.preferences': '환경설정',
  'settings.support': '지원',
  'settings.notifications': '알림',
  'settings.notificationsDesc': '푸시 및 이메일 알림',
  'settings.darkMode': '다크 모드',
  'settings.darkModeDesc': '라이트/다크 테마 전환',
  'settings.language': '언어',
  'settings.helpCenter': '고객센터',
  'settings.helpCenterDesc': '도움말 및 지원',
  'settings.about': 'Tolanice 정보',
  'settings.version': '버전',
  'settings.logout': '로그아웃',
  'profile.posts': '게시물',
  'profile.nicers': '팔로워',
  'profile.nicing': '팔로잉',
  'profile.editProfile': '프로필 편집',
  'profile.follow': '팔로우',
  'profile.following': '팔로잉',
  'profile.message': '메시지',
};

// Arabic translations
translations.ar = {
  'nav.home': 'الرئيسية',
  'nav.search': 'بحث',
  'nav.create': 'إنشاء',
  'nav.vins': 'فينز',
  'nav.messages': 'الرسائل',
  'nav.notifications': 'الإشعارات',
  'nav.profile': 'الملف الشخصي',
  'settings.title': 'الإعدادات',
  'settings.preferences': 'التفضيلات',
  'settings.support': 'الدعم',
  'settings.notifications': 'الإشعارات',
  'settings.notificationsDesc': 'تنبيهات الدفع والبريد',
  'settings.darkMode': 'الوضع الداكن',
  'settings.darkModeDesc': 'تبديل السمة الفاتحة/الداكنة',
  'settings.language': 'اللغة',
  'settings.helpCenter': 'مركز المساعدة',
  'settings.helpCenterDesc': 'الحصول على المساعدة',
  'settings.about': 'حول Tolanice',
  'settings.version': 'الإصدار',
  'settings.logout': 'تسجيل الخروج',
  'profile.posts': 'المنشورات',
  'profile.nicers': 'المتابعون',
  'profile.nicing': 'يتابع',
  'profile.editProfile': 'تعديل الملف',
  'profile.follow': 'متابعة',
  'profile.following': 'متابَع',
  'profile.message': 'رسالة',
};


// Hindi translations
translations.hi = {
  'nav.home': 'होम',
  'nav.search': 'खोजें',
  'nav.create': 'बनाएं',
  'nav.vins': 'विन्स',
  'nav.messages': 'संदेश',
  'nav.notifications': 'सूचनाएं',
  'nav.profile': 'प्रोफ़ाइल',
  'settings.title': 'सेटिंग्स',
  'settings.preferences': 'प्राथमिकताएं',
  'settings.support': 'सहायता',
  'settings.notifications': 'सूचनाएं',
  'settings.notificationsDesc': 'पुश और ईमेल अलर्ट',
  'settings.darkMode': 'डार्क मोड',
  'settings.darkModeDesc': 'लाइट/डार्क थीम बदलें',
  'settings.language': 'भाषा',
  'settings.helpCenter': 'सहायता केंद्र',
  'settings.helpCenterDesc': 'मदद और सहायता प्राप्त करें',
  'settings.about': 'Tolanice के बारे में',
  'settings.version': 'संस्करण',
  'settings.logout': 'लॉग आउट',
  'profile.posts': 'पोस्ट',
  'profile.nicers': 'फॉलोअर्स',
  'profile.nicing': 'फॉलोइंग',
  'profile.editProfile': 'प्रोफ़ाइल संपादित करें',
  'profile.follow': 'फॉलो करें',
  'profile.following': 'फॉलो किया',
  'profile.message': 'संदेश',
};

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const stored = localStorage.getItem('language') as LanguageCode;
    return stored || 'en';
  });

  useEffect(() => {
    localStorage.setItem('language', language);
    // Set document direction for RTL languages
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || translations.en[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
