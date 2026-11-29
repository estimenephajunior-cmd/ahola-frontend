import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import DropDownPicker from 'react-native-dropdown-picker';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Circle,
  Defs,
  Line,
  Path,
  Rect,
  Stop,
  LinearGradient as SvgLinearGradient,
} from 'react-native-svg';
import { type ApiResponse, japi } from '../api/api';
import { useAppTheme } from '../app-theme/app-theme';
import { isImagePickerOpen } from '../app-state';
import { ButtonWithCenteredText } from './button/centered-text';
import { DefaultText } from './default-text';
import {
  DEFAULT_FOOTER_CONTENT,
  DEFAULT_PROFILE_QUALITY_CONTENT,
  DEFAULT_PARTNER_CARDS,
  DEFAULT_REPORT_CATEGORIES,
  DEFAULT_VERIFICATION_COPY_CONTENT,
  DEFAULT_WELCOME_TRUST_CONTENT,
  parseJsonSetting,
  type FooterContent,
  type ProfileQualityContent,
  type ReportCategory,
  type SidebarPartnerCard,
  type VerificationCopyContent,
  type WelcomeTrustContent,
} from './content/public-content';

type AdminNavigation = {
  goBack: () => void;
};

type AdminPanelProps = {
  navigation?: AdminNavigation;
};

type AdminTab =
  | 'overview'
  | 'users'
  | 'verification'
  | 'support'
  | 'questions'
  | 'onboarding'
  | 'content'
  | 'reports'
  | 'safety'
  | 'settings'
  | 'referrals';

type AdminStats = {
  total_users?: number;
  active_users?: number;
  gold_users?: number;
  verified_users?: number;
};

type AdminReferral = {
  id: number;
  code: string;
  owner_name: string;
  owner_email: string;
  disabled: boolean;
  usage_count: number;
  max_uses: number;
  trust_score?: number;
  chain: Array<{
    id: number;
    name: string;
    email?: string;
    status: string;
  }>;
};

type AdminExternalReport = {
  id: number;
  reporter_name: string;
  reporter_email: string;
  relationship_to_user: string;
  target_name: string;
  target_email: string;
  target_profile_url: string;
  claim: string;
  evidence_details: string;
  photo_uuid?: string | null;
  photo_url?: string | null;
  status: 'new' | 'reviewing' | 'resolved' | 'dismissed';
  admin_note?: string;
  created_at?: string | null;
  updated_at?: string | null;
};

type AdminAntiabuseFlag = {
  id: number;
  person_id?: number | null;
  person_uuid?: string | null;
  name?: string | null;
  email?: string | null;
  category: string;
  severity: 'low' | 'medium' | 'high';
  reason: string;
  evidence?: Record<string, unknown> | null;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  resolution?: 'none' | 'warning' | 'temporary_restriction' | 'permanent_ban' | 'cleared';
  admin_note?: string;
  created_at?: string | null;
  updated_at?: string | null;
};

type AdminQuestion = {
  id: number;
  question: string;
  topic: string;
  count_yes?: number;
  count_no?: number;
};

type AdminUser = {
  id: number;
  uuid?: string;
  name: string;
  email: string;
  about?: string;
  activated: boolean;
  gender?: string | null;
  profile_status?: 'active' | 'paused' | 'serious';
  waitlist_status?: 'active' | 'pending' | 'blocked';
  waitlist_note?: string | null;
  invite_unlocked_at?: string | null;
  congregation_id?: number | null;
  congregation_name?: string | null;
  location?: string | null;
  date_of_birth?: string | null;
  baptism_date?: string | null;
  country_of_birth?: string | null;
  verification_level_id?: number | null;
  verified_gender?: boolean;
  verified_age?: boolean;
  verified_ethnicity?: boolean;
  pioneer_status?: string | null;
  photo_count?: number;
  pending_photo_review_count?: number;
  has_pending_selfie_review?: boolean;
  pending_verification_asset_count?: number;
  title_color?: string | null;
  body_color?: string | null;
  background_color?: string | null;
  sign_up_time?: string;
  sign_in_time?: string | null;
  sign_in_count?: number;
  report_reasons?: string[];
  trust_score?: number;
  trust_level?: string;
};

type AdminUserPhoto = {
  position: number;
  uuid: string;
  blurhash?: string | null;
  verified: boolean;
  extra_exts?: string[];
  photo_url: string;
};

type AdminVerificationAsset = {
  id: number;
  kind: 'government_id' | 'witness' | 'supporting_photo';
  label?: string | null;
  photo_uuid?: string | null;
  verified?: boolean;
  photo_url: string;
  created_at?: string | null;
};

type AdminVerificationReview = {
  id: number;
  person_id: number;
  name?: string | null;
  email?: string | null;
  location?: string | null;
  verification_level_id?: number | null;
  verified_gender?: boolean;
  verified_age?: boolean;
  verified_ethnicity?: boolean;
  ai_status: string;
  ai_message?: string | null;
  admin_status: string;
  admin_message?: string | null;
  selfie_photo_uuid?: string | null;
  selfie_photo_url?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  asset_count?: number;
  assets?: AdminVerificationAsset[];
};

type AdminSupportMessage = {
  id: number;
  sender_role: 'user' | 'admin';
  body: string;
  attachment_name?: string | null;
  attachment_mime?: string | null;
  attachment_data_url?: string | null;
  has_attachment?: boolean;
  created_at?: string | null;
};

type AdminSupportThreadSummary = {
  person_id: number;
  person_uuid?: string | null;
  name?: string | null;
  email?: string | null;
  location?: string | null;
  status?: string | null;
  message_count?: number;
  unread_count?: number;
  latest_message_at?: string | null;
  latest_preview?: string | null;
};

type AdminSupportThreadDetail = AdminSupportThreadSummary & {
  last_message_at?: string | null;
  last_read_by_admin_at?: string | null;
  last_read_by_user_at?: string | null;
  messages: AdminSupportMessage[];
};

type AdminCongregation = {
  id: number;
  name: string;
  address?: string | null;
  phone_number?: string | null;
  language_guid?: string | null;
  language_name?: string | null;
};

type OnboardingStep = {
  id: number;
  step_name: string;
  is_required: boolean;
  ordinal: number;
};

type AdminSetting = {
  key: string;
  value: string;
};

type UserCreateForm = {
  email: string;
  name: string;
  about: string;
};

type StepForm = {
  stepName: string;
  isRequired: boolean;
  ordinal: string;
};

type QuestionForm = {
  id?: number;
  question: string;
  topic: string;
};

type SettingForm = {
  key: string;
  value: string;
};

type ContentForm = {
  systemName: string;
  typography: string;
  fontFamily: string;
  accentColor: string;
  welcomeTrust: WelcomeTrustContent;
  profileQuality: ProfileQualityContent;
  verificationCopy: VerificationCopyContent;
  verificationGateMessage: string;
  referralLimitedMessage: string;
  reportCategories: ReportCategory[];
  sidebarVisible: boolean;
  sidebarCards: SidebarPartnerCard[];
  footerSectionTitle: string;
  footerAbout: string;
  footerAboutLink: string;
  footerContactEmail: string;
  footerContactPrefix: string;
  footerContactSuffix: string;
  footerVersionLabel: string;
  footerVersionValue: string;
};

type SafetyPolicyForm = {
  introRequestsPerHour: string;
  introRequestsPerDay: string;
  lowTrustIntroRequestsPerDay: string;
  introRejectionReviewThreshold: string;
  conversationAutoCloseDays: string;
  trustRequestBlockThreshold: string;
  coalitionReporterThreshold: string;
  coalitionWindowDays: string;
  referralRingMemberThreshold: string;
  referralRingFlaggedMemberThreshold: string;
  maxReportsPerDay: string;
  sameTargetReportsLimit: string;
  sameTargetReportWindowDays: string;
  warningReportThreshold: string;
  temporaryBanReportThreshold: string;
  permabanReportThreshold: string;
  maxAccountsPerDevice: string;
  maxAccountsPerIp30d: string;
  inactiveHideDays: string;
  trustGoodThreshold: string;
  trustWarningThreshold: string;
  referralLowTrustThreshold: string;
  referralBlockThreshold: string;
  inviteUnlockDays: string;
  profileFieldCooldownDays: string;
  moderationLevel1: string;
  moderationLevel2: string;
  moderationLevel3: string;
  misrepresentationDefinition: string;
};

const ADMIN_TABS: Array<{ key: AdminTab; label: string; description: string }> = [
  { key: 'overview', label: 'Overview', description: 'Dashboard, rollout status, and live counts' },
  { key: 'users', label: 'Users', description: 'Moderation, verification, congregation, and photos' },
  { key: 'verification', label: 'Verification', description: 'Review selfie + document requests before access unlocks' },
  { key: 'support', label: 'Support', description: 'User contact inbox and admin replies with attachments' },
  { key: 'questions', label: 'Q&A', description: 'Create, fix, and retire matching questions' },
  { key: 'onboarding', label: 'Onboarding', description: 'Control step order and requirements' },
  { key: 'content', label: 'Content', description: 'Promo sidebar, footer, branding, and previews' },
  { key: 'reports', label: 'Reports', description: 'Review outsider evidence submissions and moderation intake' },
  { key: 'safety', label: 'Safety', description: 'Suspicious activity, trust controls, and abuse handling' },
  { key: 'settings', label: 'Settings', description: 'Key/value system controls and config inventory' },
  { key: 'referrals', label: 'Referrals', description: 'Review codes and disable abused chains' },
];

const EMPTY_CREATE_FORM: UserCreateForm = {
  email: '',
  name: '',
  about: '',
};

const EMPTY_STEP_FORM: StepForm = {
  stepName: '',
  isRequired: false,
  ordinal: '',
};

const EMPTY_QUESTION_FORM: QuestionForm = {
  question: '',
  topic: 'Interpersonal',
};

const EMPTY_SETTING_FORM: SettingForm = {
  key: '',
  value: '',
};

const EMPTY_CONTENT_FORM: ContentForm = {
  systemName: 'Hola Admin',
  typography: 'Montserrat',
  fontFamily: 'Montserrat, sans-serif',
  accentColor: '#f25f5c',
  welcomeTrust: DEFAULT_WELCOME_TRUST_CONTENT,
  profileQuality: DEFAULT_PROFILE_QUALITY_CONTENT,
  verificationCopy: DEFAULT_VERIFICATION_COPY_CONTENT,
  verificationGateMessage: 'Finish verification or wait for approval to unlock Feed, Search, Inbox, and Visitors.',
  referralLimitedMessage: 'Invites are temporarily limited while admins review recent referral quality.',
  reportCategories: DEFAULT_REPORT_CATEGORIES,
  sidebarVisible: true,
  sidebarCards: DEFAULT_PARTNER_CARDS,
  footerSectionTitle: DEFAULT_FOOTER_CONTENT.sectionTitle,
  footerAbout: DEFAULT_FOOTER_CONTENT.aboutText,
  footerAboutLink: DEFAULT_FOOTER_CONTENT.aboutLink,
  footerContactEmail: DEFAULT_FOOTER_CONTENT.contactEmail,
  footerContactPrefix: DEFAULT_FOOTER_CONTENT.contactPrefix,
  footerContactSuffix: DEFAULT_FOOTER_CONTENT.contactSuffix,
  footerVersionLabel: DEFAULT_FOOTER_CONTENT.versionLabel,
  footerVersionValue: DEFAULT_FOOTER_CONTENT.versionValue,
};

const EMPTY_SAFETY_POLICY_FORM: SafetyPolicyForm = {
  introRequestsPerHour: '3',
  introRequestsPerDay: '8',
  lowTrustIntroRequestsPerDay: '2',
  introRejectionReviewThreshold: '5',
  conversationAutoCloseDays: '10',
  trustRequestBlockThreshold: '40',
  coalitionReporterThreshold: '2',
  coalitionWindowDays: '30',
  referralRingMemberThreshold: '3',
  referralRingFlaggedMemberThreshold: '2',
  maxReportsPerDay: '8',
  sameTargetReportsLimit: '1',
  sameTargetReportWindowDays: '30',
  warningReportThreshold: '1',
  temporaryBanReportThreshold: '3',
  permabanReportThreshold: '5',
  maxAccountsPerDevice: '2',
  maxAccountsPerIp30d: '4',
  inactiveHideDays: '45',
  trustGoodThreshold: '70',
  trustWarningThreshold: '40',
  referralLowTrustThreshold: '45',
  referralBlockThreshold: '15',
  inviteUnlockDays: '7',
  profileFieldCooldownDays: '15',
  moderationLevel1: 'Level 1 - Minor: empty profile, spammy behavior, or low-effort requests. Use warning plus temporary limits.',
  moderationLevel2: 'Level 2 - Serious: harassment, repeated misconduct, or serious misrepresentation concerns. Suspend and review carefully.',
  moderationLevel3: 'Level 3 - Critical: fake identity/photos, abusive behavior, or confirmed dishonesty about major status claims like singleness. Preserve evidence and move to permanent ban review.',
  misrepresentationDefinition: 'Misrepresentation means claiming to be single while not, or using fake identity/photos. That should move to permanent-ban review, not a casual warning.',
};

const QUESTION_CATEGORIES = [
  'Interpersonal',
  'Values',
  'Lifestyle',
  'Long-term',
  'Fun',
  'Other',
] as const;

const PAGE_SIZE_OPTIONS = [10, 30, 50, 100] as const;

const buildVisiblePages = (current: number, total: number) => {
  const pages = new Set<number>([1, total, current, current - 1, current + 1]);
  return Array.from(pages)
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b);
};

const FONT_OPTIONS = [
  { label: 'Montserrat', family: 'Montserrat, sans-serif' },
  { label: 'Playfair Display', family: '"Playfair Display", serif' },
  { label: 'Space Grotesk', family: '"Space Grotesk", sans-serif' },
  { label: 'DM Sans', family: '"DM Sans", sans-serif' },
  { label: 'Merriweather', family: 'Merriweather, serif' },
] as const;

const COLOR_OPTIONS = [
  '#f25f5c',
  '#ff8c42',
  '#1f7a8c',
  '#2a9d8f',
  '#264653',
  '#9c6644',
] as const;

const SETTING_KEYS = {
  systemName: 'public_system_name',
  typography: 'public_system_typography',
  fontFamily: 'public_system_font_family',
  accentColor: 'public_system_ui_color',
  welcomeTrust: 'public_welcome_trust_content_json',
  profileQuality: 'public_profile_quality_json',
  verificationCopy: 'public_verification_copy_json',
  verificationGateMessage: 'public_verification_gate_message',
  referralLimitedMessage: 'public_referral_limited_message',
  reportCategories: 'public_report_categories_json',
  sidebarVisible: 'public_admin_sidebar_visible',
  sidebarCards: 'public_sidebar_cards_json',
  footerContent: 'public_footer_content_json',
  footerSectionTitle: 'public_footer_section_title',
  footerAbout: 'public_footer_about_text',
  footerAboutLink: 'public_footer_about_link',
  footerContactEmail: 'public_footer_contact_email',
  footerContactPrefix: 'public_footer_contact_prefix',
  footerContactSuffix: 'public_footer_contact_suffix',
  footerVersionLabel: 'public_footer_version_label',
  footerVersionValue: 'public_footer_version_value',
} as const;

const parseBoolean = (value: string | undefined, fallback: boolean) => {
  if (value === undefined) {
    return fallback;
  }

  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
};

const getErrorMessage = (response: ApiResponse, fallback: string) => {
  if (response.status === 401) {
    return 'Unauthorized admin access. Sign in with an admin account and try again.';
  }

  return `${fallback}: ${response.text || response.status || 'unknown error'}`;
};

const formatDate = (value?: string | null) => {
  if (!value) {
    return 'Never';
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
};

const AdminCard = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: any;
}) => (
  <View style={[styles.card, style]}>
    {children}
  </View>
);

const FieldLabel = ({ children }: { children: ReactNode }) => (
  <DefaultText style={styles.fieldLabel}>{children}</DefaultText>
);

const StatusPill = ({
  active,
  label,
}: {
  active: boolean;
  label: string;
}) => (
  <View style={[styles.pill, active ? styles.pillActive : styles.pillMuted]}>
    <DefaultText style={[styles.pillText, active ? styles.pillTextActive : styles.pillTextMuted]}>
      {label}
    </DefaultText>
  </View>
);

const BooleanToggle = ({
  label,
  value,
  onToggle,
}: {
  label: string;
  value: boolean;
  onToggle: () => void;
}) => (
  <Pressable onPress={onToggle} style={[styles.toggleRow, value ? styles.toggleOn : styles.toggleOff]}>
    <DefaultText style={styles.toggleLabel}>{label}</DefaultText>
    <View style={[styles.toggleThumb, value ? styles.toggleThumbOn : styles.toggleThumbOff]} />
  </Pressable>
);

const Input = ({
  multiline = false,
  style,
  ...rest
}: any) => (
  <TextInput
    multiline={multiline}
    placeholderTextColor="#8f8a97"
    style={[styles.input, multiline ? styles.multilineInput : null, style]}
    {...rest}
  />
);

const PanelSection = ({
  title,
  eyebrow,
  children,
  right,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
  right?: ReactNode;
}) => (
  <View style={styles.sectionBlock}>
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderText}>
        {eyebrow ? <DefaultText style={styles.sectionEyebrow}>{eyebrow}</DefaultText> : null}
        <DefaultText style={styles.sectionTitle}>{title}</DefaultText>
      </View>
      {right}
    </View>
    {children}
  </View>
);

const FoldSection = ({
  title,
  caption,
  open,
  onToggle,
  children,
}: {
  title: string;
  caption?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) => (
  <View style={styles.foldSection}>
    <Pressable onPress={onToggle} style={[styles.foldHeader, open ? styles.foldHeaderOpen : null]}>
      <View style={styles.foldHeaderText}>
        <DefaultText style={styles.foldTitle}>{title}</DefaultText>
        {caption ? <DefaultText style={styles.foldCaption}>{caption}</DefaultText> : null}
      </View>
      <View style={[styles.foldKnob, open ? styles.foldKnobOpen : null]}>
        <DefaultText style={[styles.foldKnobText, open ? styles.foldKnobTextOpen : null]}>
          {open ? 'Hide' : 'Open'}
        </DefaultText>
      </View>
    </Pressable>
    {open ? <View style={styles.foldBody}>{children}</View> : null}
  </View>
);

const SparklineChart = ({
  values,
  colors,
}: {
  values: number[];
  colors: [string, string];
}) => {
  const width = 240;
  const height = 92;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = Math.max(max - min, 1);

  const points = values.map((value, index) => {
    const x = (index / Math.max(values.length - 1, 1)) * width;
    const y = height - ((value - min) / range) * (height - 12) - 6;
    return { x, y };
  });

  const path = points.map((point, index) => (
    `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`
  )).join(' ');

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Defs>
        <SvgLinearGradient id="sparklineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={colors[0]} />
          <Stop offset="100%" stopColor={colors[1]} />
        </SvgLinearGradient>
      </Defs>
      {[0.25, 0.5, 0.75].map((ratio) => (
        <Line
          key={ratio}
          x1="0"
          y1={height * ratio}
          x2={width}
          y2={height * ratio}
          stroke="rgba(77, 61, 105, 0.12)"
          strokeWidth="1"
        />
      ))}
      <Path
        d={path}
        fill="none"
        stroke="url(#sparklineGradient)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {points.map((point, index) => (
        <Circle
          key={`dot-${index}`}
          cx={point.x}
          cy={point.y}
          r="3.4"
          fill={index === points.length - 1 ? colors[1] : '#ffffff'}
          stroke={index === points.length - 1 ? '#ffffff' : colors[0]}
          strokeWidth="2"
        />
      ))}
    </Svg>
  );
};

const SegmentedBar = ({
  items,
}: {
  items: Array<{ label: string; value: number; color: string }>;
}) => {
  const total = Math.max(items.reduce((sum, item) => sum + Math.max(item.value, 0), 0), 1);

  return (
    <View style={styles.segmentedBarWrap}>
      <View style={styles.segmentedBar}>
        {items.map((item) => (
          <View
            key={item.label}
            style={[
              styles.segmentedBarPiece,
              {
                backgroundColor: item.color,
                flex: Math.max(item.value, 0.4) / total,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.segmentLegend}>
        {items.map((item) => (
          <View key={`legend-${item.label}`} style={styles.segmentLegendItem}>
            <View style={[styles.segmentLegendDot, { backgroundColor: item.color }]} />
            <DefaultText style={styles.segmentLegendText}>
              {item.label} {item.value}
            </DefaultText>
          </View>
        ))}
      </View>
    </View>
  );
};

const SectionHeroBand = ({
  eyebrow,
  title,
  body,
  accentColor,
  stats,
}: {
  eyebrow: string;
  title: string;
  body: string;
  accentColor: string;
  stats: Array<{ label: string; value: string | number; tone?: string }>;
}) => (
  <LinearGradient
    colors={['#17102f', '#24164d', '#f25f5c']}
    start={{ x: 0, y: 0 }}
    end={{ x: 1, y: 1 }}
    style={styles.sectionHeroBand}
  >
    <View style={styles.sectionHeroHeader}>
      <View style={styles.sectionHeroCopy}>
        <DefaultText style={styles.sectionHeroEyebrow}>{eyebrow}</DefaultText>
        <DefaultText style={styles.sectionHeroTitle}>{title}</DefaultText>
        <DefaultText style={styles.sectionHeroBody}>{body}</DefaultText>
      </View>
      <View style={[styles.sectionHeroAccent, { borderColor: `${accentColor}66` }]}>
        <DefaultText style={styles.sectionHeroAccentText}>Live admin view</DefaultText>
      </View>
    </View>
    <View style={styles.sectionHeroStats}>
      {stats.map((item) => (
        <View
          key={item.label}
          style={[
            styles.sectionHeroStat,
            item.tone ? { borderColor: `${item.tone}55` } : null,
          ]}
        >
          <DefaultText style={styles.sectionHeroStatValue}>{item.value}</DefaultText>
          <DefaultText style={styles.sectionHeroStatLabel}>{item.label}</DefaultText>
        </View>
      ))}
    </View>
  </LinearGradient>
);

const pickAdminAttachment = async (): Promise<{
  base64: string;
  mime_type: string;
  file_name: string;
} | null> => {
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*,.pdf,.txt,.doc,.docx';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve(null);
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve({
          base64: String(reader.result || ''),
          mime_type: file.type || 'application/octet-stream',
          file_name: file.name,
        });
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(file);
      };
      input.click();
    });
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.9,
    base64: true,
  });

  if (result.canceled || !result.assets?.[0]?.base64) {
    return null;
  }

  const asset = result.assets[0];
  return {
    base64: `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`,
    mime_type: asset.mimeType || 'image/jpeg',
    file_name: asset.fileName || 'attachment.jpg',
  };
};

const AdminPanel = ({ navigation }: AdminPanelProps) => {
  const { appTheme } = useAppTheme();
  const { width } = useWindowDimensions();
  const isStandaloneAdmin = !navigation && Platform.OS === 'web';
  const useSplitLayout = isStandaloneAdmin ? width >= 1500 : width >= 2200;
  const isTablet = width >= 760;
  const useVerificationSplit = isStandaloneAdmin ? width >= 1360 : width >= 1200;

  const [tab, setTab] = useState<AdminTab>('overview');
  const [statusMessage, setStatusMessage] = useState('');
  const [adminViewState, setAdminViewState] = useState({
    verificationQueue: true,
    verificationDetail: true,
    questionsEditor: true,
    questionsBank: true,
    contentBrand: true,
    contentWelcome: false,
    contentReadiness: false,
    contentVerification: false,
    contentReports: false,
    contentRail: true,
    contentFooter: false,
    safetyTrust: true,
    safetyRules: false,
    safetySignals: true,
    userIdentity: true,
    userAccess: false,
    userCongregation: false,
    userPhotos: false,
  });

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState('');

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [usersPerPage, setUsersPerPage] = useState<number>(20);
  const [usersPageSizeOpen, setUsersPageSizeOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [userPhotos, setUserPhotos] = useState<AdminUserPhoto[]>([]);
  const [userDetailLoading, setUserDetailLoading] = useState(false);
  const [userActionLoading, setUserActionLoading] = useState(false);
  const [createForm, setCreateForm] = useState<UserCreateForm>(EMPTY_CREATE_FORM);
  const [congregationQuery, setCongregationQuery] = useState('');
  const [congregationResults, setCongregationResults] = useState<AdminCongregation[]>([]);
  const [congregationLoading, setCongregationLoading] = useState(false);
  const [congregationError, setCongregationError] = useState('');

  const [verificationReviews, setVerificationReviews] = useState<AdminVerificationReview[]>([]);
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [selectedVerificationReview, setSelectedVerificationReview] = useState<AdminVerificationReview | null>(null);
  const [verificationActionLoading, setVerificationActionLoading] = useState(false);
  const [verificationAdminNote, setVerificationAdminNote] = useState('');
  const [mediaPreview, setMediaPreview] = useState<{
    uri: string;
    title: string;
    caption?: string | null;
  } | null>(null);
  const [supportThreads, setSupportThreads] = useState<AdminSupportThreadSummary[]>([]);
  const [supportThreadsLoading, setSupportThreadsLoading] = useState(false);
  const [supportThreadsError, setSupportThreadsError] = useState('');
  const [selectedSupportThread, setSelectedSupportThread] = useState<AdminSupportThreadDetail | null>(null);
  const [supportReply, setSupportReply] = useState('');
  const [supportAttachment, setSupportAttachment] = useState<{
    base64: string;
    mime_type: string;
    file_name: string;
  } | null>(null);
  const [supportReplyLoading, setSupportReplyLoading] = useState(false);

  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionsError, setQuestionsError] = useState('');
  const [questionPage, setQuestionPage] = useState(1);
  const [questionsPerPage, setQuestionsPerPage] = useState<number>(20);
  const [questionsPageSizeOpen, setQuestionsPageSizeOpen] = useState(false);
  const [questionForm, setQuestionForm] = useState<QuestionForm>(EMPTY_QUESTION_FORM);
  const [questionImportJson, setQuestionImportJson] = useState('[\n  {\n    "question": "",\n    "topic": "Interpersonal"\n  }\n]');
  const [questionImportFeedback, setQuestionImportFeedback] = useState('');
  const [questionImportFeedbackTone, setQuestionImportFeedbackTone] = useState<'success' | 'error'>('success');
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<number[]>([]);

  const [steps, setSteps] = useState<OnboardingStep[]>([]);
  const [stepsLoading, setStepsLoading] = useState(false);
  const [stepsError, setStepsError] = useState('');
  const [stepForm, setStepForm] = useState<StepForm>(EMPTY_STEP_FORM);

  const [settings, setSettings] = useState<AdminSetting[]>([]);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [settingForm, setSettingForm] = useState<SettingForm>(EMPTY_SETTING_FORM);
  const [contentForm, setContentForm] = useState<ContentForm>(EMPTY_CONTENT_FORM);
  const [safetyPolicyForm, setSafetyPolicyForm] = useState<SafetyPolicyForm>(EMPTY_SAFETY_POLICY_FORM);
  const [fontPickerOpen, setFontPickerOpen] = useState(false);

  const [referrals, setReferrals] = useState<AdminReferral[]>([]);
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [referralsError, setReferralsError] = useState('');
  const [externalReports, setExternalReports] = useState<AdminExternalReport[]>([]);
  const [externalReportsLoading, setExternalReportsLoading] = useState(false);
  const [externalReportsError, setExternalReportsError] = useState('');
  const [selectedExternalReport, setSelectedExternalReport] = useState<AdminExternalReport | null>(null);
  const [externalReportsExpanded, setExternalReportsExpanded] = useState(false);
  const [antiabuseFlags, setAntiabuseFlags] = useState<AdminAntiabuseFlag[]>([]);
  const [antiabuseFlagsLoading, setAntiabuseFlagsLoading] = useState(false);
  const [antiabuseFlagsError, setAntiabuseFlagsError] = useState('');
  const [selectedAntiabuseFlag, setSelectedAntiabuseFlag] = useState<AdminAntiabuseFlag | null>(null);

  const settingsMap = useMemo(() => {
    const entries = settings.map((item) => [item.key, item.value]);
    return Object.fromEntries(entries) as Record<string, string>;
  }, [settings]);

  const supportUnreadCount = useMemo(
    () => supportThreads.reduce((total, thread) => total + Number(thread.unread_count || 0), 0),
    [supportThreads],
  );

  useEffect(() => {
    if (!selectedAntiabuseFlag) {
      return;
    }

    const nextSelected = antiabuseFlags.find((flag) => flag.id === selectedAntiabuseFlag.id) || null;
    setSelectedAntiabuseFlag(nextSelected);
  }, [antiabuseFlags, selectedAntiabuseFlag?.id]);

  useEffect(() => {
    if (!selectedExternalReport) {
      return;
    }

    const nextSelected = externalReports.find((report) => report.id === selectedExternalReport.id) || null;
    setSelectedExternalReport(nextSelected);
  }, [externalReports, selectedExternalReport?.id]);

  useEffect(() => {
    const footerContent = parseJsonSetting<FooterContent>(
      settingsMap[SETTING_KEYS.footerContent],
        {
          ...DEFAULT_FOOTER_CONTENT,
          aboutText: settingsMap[SETTING_KEYS.footerAbout] || DEFAULT_FOOTER_CONTENT.aboutText,
          aboutLink: settingsMap[SETTING_KEYS.footerAboutLink] || DEFAULT_FOOTER_CONTENT.aboutLink,
          contactEmail: settingsMap[SETTING_KEYS.footerContactEmail] || DEFAULT_FOOTER_CONTENT.contactEmail,
          contactPrefix: settingsMap[SETTING_KEYS.footerContactPrefix] || DEFAULT_FOOTER_CONTENT.contactPrefix,
          contactSuffix: settingsMap[SETTING_KEYS.footerContactSuffix] || DEFAULT_FOOTER_CONTENT.contactSuffix,
          versionLabel: settingsMap[SETTING_KEYS.footerVersionLabel] || DEFAULT_FOOTER_CONTENT.versionLabel,
          versionValue: settingsMap[SETTING_KEYS.footerVersionValue] || DEFAULT_FOOTER_CONTENT.versionValue,
          sectionTitle: settingsMap[SETTING_KEYS.footerSectionTitle] || DEFAULT_FOOTER_CONTENT.sectionTitle,
        },
    );

    const welcomeTrust = parseJsonSetting<WelcomeTrustContent>(
      settingsMap[SETTING_KEYS.welcomeTrust],
      DEFAULT_WELCOME_TRUST_CONTENT,
    );
    const verificationCopy = parseJsonSetting<VerificationCopyContent>(
      settingsMap[SETTING_KEYS.verificationCopy],
      DEFAULT_VERIFICATION_COPY_CONTENT,
    );

    const profileQuality = {
      ...DEFAULT_PROFILE_QUALITY_CONTENT,
      ...parseJsonSetting<ProfileQualityContent>(
        settingsMap[SETTING_KEYS.profileQuality],
        DEFAULT_PROFILE_QUALITY_CONTENT,
      ),
    };

    const reportCategories = parseJsonSetting<ReportCategory[]>(
      settingsMap[SETTING_KEYS.reportCategories],
      DEFAULT_REPORT_CATEGORIES,
    );

    setContentForm({
      systemName: settingsMap[SETTING_KEYS.systemName] || EMPTY_CONTENT_FORM.systemName,
      typography: settingsMap[SETTING_KEYS.typography] || EMPTY_CONTENT_FORM.typography,
      fontFamily: settingsMap[SETTING_KEYS.fontFamily] || EMPTY_CONTENT_FORM.fontFamily,
      accentColor: settingsMap[SETTING_KEYS.accentColor] || EMPTY_CONTENT_FORM.accentColor,
      welcomeTrust: {
        ...DEFAULT_WELCOME_TRUST_CONTENT,
        ...welcomeTrust,
        bullets: (welcomeTrust.bullets || DEFAULT_WELCOME_TRUST_CONTENT.bullets).slice(0, 4),
        signals: (welcomeTrust.signals || DEFAULT_WELCOME_TRUST_CONTENT.signals).slice(0, 3),
      },
      profileQuality,
      verificationCopy: {
        ...DEFAULT_VERIFICATION_COPY_CONTENT,
        ...verificationCopy,
      },
      verificationGateMessage:
        settingsMap[SETTING_KEYS.verificationGateMessage] || EMPTY_CONTENT_FORM.verificationGateMessage,
      referralLimitedMessage:
        settingsMap[SETTING_KEYS.referralLimitedMessage] || EMPTY_CONTENT_FORM.referralLimitedMessage,
      reportCategories,
      sidebarVisible: parseBoolean(settingsMap[SETTING_KEYS.sidebarVisible], EMPTY_CONTENT_FORM.sidebarVisible),
      sidebarCards: parseJsonSetting<SidebarPartnerCard[]>(
        settingsMap[SETTING_KEYS.sidebarCards],
        EMPTY_CONTENT_FORM.sidebarCards,
      ),
      footerSectionTitle: footerContent.sectionTitle,
      footerAbout: footerContent.aboutText,
      footerAboutLink: footerContent.aboutLink,
      footerContactEmail: footerContent.contactEmail,
      footerContactPrefix: footerContent.contactPrefix,
      footerContactSuffix: footerContent.contactSuffix,
      footerVersionLabel: footerContent.versionLabel,
      footerVersionValue: footerContent.versionValue,
    });

    setSafetyPolicyForm({
      introRequestsPerHour: settingsMap.system_intro_requests_per_hour || EMPTY_SAFETY_POLICY_FORM.introRequestsPerHour,
      introRequestsPerDay: settingsMap.system_intro_requests_per_day || EMPTY_SAFETY_POLICY_FORM.introRequestsPerDay,
      lowTrustIntroRequestsPerDay: settingsMap.system_low_trust_intro_requests_per_day || EMPTY_SAFETY_POLICY_FORM.lowTrustIntroRequestsPerDay,
      introRejectionReviewThreshold: settingsMap.system_intro_rejection_review_threshold || EMPTY_SAFETY_POLICY_FORM.introRejectionReviewThreshold,
      conversationAutoCloseDays:
        settingsMap.system_conversation_auto_close_days || EMPTY_SAFETY_POLICY_FORM.conversationAutoCloseDays,
      trustRequestBlockThreshold: settingsMap.system_trust_request_block_threshold || EMPTY_SAFETY_POLICY_FORM.trustRequestBlockThreshold,
      coalitionReporterThreshold: settingsMap.system_coalition_reporter_threshold || EMPTY_SAFETY_POLICY_FORM.coalitionReporterThreshold,
      coalitionWindowDays: settingsMap.system_coalition_window_days || EMPTY_SAFETY_POLICY_FORM.coalitionWindowDays,
      referralRingMemberThreshold: settingsMap.system_referral_ring_member_threshold || EMPTY_SAFETY_POLICY_FORM.referralRingMemberThreshold,
      referralRingFlaggedMemberThreshold:
        settingsMap.system_referral_ring_flagged_member_threshold || EMPTY_SAFETY_POLICY_FORM.referralRingFlaggedMemberThreshold,
      maxReportsPerDay: settingsMap.system_max_reports_per_day || EMPTY_SAFETY_POLICY_FORM.maxReportsPerDay,
      sameTargetReportsLimit: settingsMap.system_same_target_reports_limit || EMPTY_SAFETY_POLICY_FORM.sameTargetReportsLimit,
      sameTargetReportWindowDays: settingsMap.system_same_target_report_window_days || EMPTY_SAFETY_POLICY_FORM.sameTargetReportWindowDays,
      warningReportThreshold: settingsMap.system_warning_report_threshold || EMPTY_SAFETY_POLICY_FORM.warningReportThreshold,
      temporaryBanReportThreshold: settingsMap.system_temporary_ban_report_threshold || EMPTY_SAFETY_POLICY_FORM.temporaryBanReportThreshold,
      permabanReportThreshold: settingsMap.system_permaban_report_threshold || EMPTY_SAFETY_POLICY_FORM.permabanReportThreshold,
      maxAccountsPerDevice: settingsMap.system_max_accounts_per_device || EMPTY_SAFETY_POLICY_FORM.maxAccountsPerDevice,
      maxAccountsPerIp30d: settingsMap.system_max_accounts_per_ip_30d || EMPTY_SAFETY_POLICY_FORM.maxAccountsPerIp30d,
      inactiveHideDays: settingsMap.system_inactive_hide_days || EMPTY_SAFETY_POLICY_FORM.inactiveHideDays,
      trustGoodThreshold: settingsMap.system_trust_good_threshold || EMPTY_SAFETY_POLICY_FORM.trustGoodThreshold,
      trustWarningThreshold: settingsMap.system_trust_warning_threshold || EMPTY_SAFETY_POLICY_FORM.trustWarningThreshold,
      referralLowTrustThreshold:
        settingsMap.system_referral_low_trust_threshold || EMPTY_SAFETY_POLICY_FORM.referralLowTrustThreshold,
      referralBlockThreshold:
        settingsMap.system_referral_block_threshold || EMPTY_SAFETY_POLICY_FORM.referralBlockThreshold,
      inviteUnlockDays: settingsMap.system_invite_unlock_days || EMPTY_SAFETY_POLICY_FORM.inviteUnlockDays,
      profileFieldCooldownDays: settingsMap.system_profile_field_cooldown_days || EMPTY_SAFETY_POLICY_FORM.profileFieldCooldownDays,
      moderationLevel1: settingsMap.system_moderation_level_1 || EMPTY_SAFETY_POLICY_FORM.moderationLevel1,
      moderationLevel2: settingsMap.system_moderation_level_2 || EMPTY_SAFETY_POLICY_FORM.moderationLevel2,
      moderationLevel3: settingsMap.system_moderation_level_3 || EMPTY_SAFETY_POLICY_FORM.moderationLevel3,
      misrepresentationDefinition:
        settingsMap.system_misrepresentation_definition || EMPTY_SAFETY_POLICY_FORM.misrepresentationDefinition,
    });
  }, [settingsMap]);

  const accentColor = contentForm.accentColor || '#f25f5c';

  const filteredUsers = useMemo(() => {
    const query = userSearchQuery.trim().toLowerCase();
    if (!query) {
      return users;
    }

    return users.filter((user) =>
      [user.name, user.email, user.location, user.congregation_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query))
    );
  }, [userSearchQuery, users]);

  const pagedUsers = useMemo(() => {
    const start = (userPage - 1) * usersPerPage;
    return filteredUsers.slice(start, start + usersPerPage);
  }, [filteredUsers, userPage, usersPerPage]);

  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / usersPerPage));
  const visibleUserNumbers = useMemo(
    () => buildVisiblePages(userPage, totalUserPages),
    [userPage, totalUserPages],
  );

  const pagedQuestions = useMemo(() => {
    const start = (questionPage - 1) * questionsPerPage;
    return questions.slice(start, start + questionsPerPage);
  }, [questionPage, questions, questionsPerPage]);

  const totalQuestionPages = Math.max(1, Math.ceil(questions.length / questionsPerPage));
  const visibleQuestionNumbers = useMemo(() => {
    return buildVisiblePages(questionPage, totalQuestionPages);
  }, [questionPage, totalQuestionPages]);
  const allPagedQuestionsSelected = useMemo(
    () => pagedQuestions.length > 0 && pagedQuestions.every((item) => selectedQuestionIds.includes(item.id)),
    [pagedQuestions, selectedQuestionIds],
  );

  const activeUsersCount = users.filter((user) => user.activated).length;
  const pausedUsersCount = users.filter((user) => user.profile_status === 'paused').length;
  const blockedUsersCount = users.filter((user) => user.waitlist_status === 'blocked').length;
  const openRiskCount = antiabuseFlags.filter((flag) => flag.status === 'open').length;
  const reviewingRiskCount = antiabuseFlags.filter((flag) => flag.status === 'reviewing').length;
  const resolvedRiskCount = antiabuseFlags.filter((flag) => flag.status === 'resolved').length;
  const pendingVerificationCount = verificationReviews.filter((review) => review.admin_status !== 'approved').length;
  const approvedVerificationCount = verificationReviews.filter((review) => review.admin_status === 'approved').length;
  const totalVerificationDocs = verificationReviews.reduce((sum, review) => sum + (review.asset_count || 0), 0);
  const activeSidebarCards = contentForm.sidebarCards.filter((card) => !!card.name?.trim()).length;
  const questionTopics = useMemo(() => {
    const counts = new Map<string, number>();
    questions.forEach((question) => {
      counts.set(question.topic, (counts.get(question.topic) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [questions]);

  const verificationReviewLocked = !!selectedVerificationReview && (
    selectedVerificationReview.admin_status === 'approved' ||
    selectedVerificationReview.admin_status === 'rejected' ||
    (
      (selectedVerificationReview.verification_level_id || 0) > 1 &&
      selectedVerificationReview.admin_status !== 'rejected'
    )
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }

    const id = 'admin-google-fonts';
    if (document.getElementById(id)) {
      return;
    }

    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700&family=Merriweather:wght@400;700&family=Montserrat:wght@400;700;900&family=Playfair+Display:wght@400;700&family=Space+Grotesk:wght@400;700&display=swap';
    document.head.appendChild(link);
  }, []);

  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    setStatsError('');
    const response = await japi('get', '/admin/stats');

    if (response.ok) {
      setStats((response.json || {}) as AdminStats);
    } else {
      setStatsError('Could not load dashboard metrics');
      setStatusMessage(getErrorMessage(response, 'Stats error'));
    }

    setStatsLoading(false);
  }, []);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    setUsersError('');
    const response = await japi('get', '/admin/users');

    if (response.ok) {
      const nextUsers = (response.json || []) as AdminUser[];
      setUsers(nextUsers);
      setSelectedUser((current) => {
        if (!current) {
          return null;
        }

        return nextUsers.find((user) => user.id === current.id) || null;
      });
      setUsersLoading(false);
      return nextUsers;
    } else {
      setUsersError('Could not load users');
      setStatusMessage(getErrorMessage(response, 'Users error'));
    }

    setUsersLoading(false);
    return null;
  }, []);

  const fetchQuestions = useCallback(async () => {
    setQuestionsLoading(true);
    setQuestionsError('');
    const response = await japi('get', '/admin/questions');

    if (response.ok) {
      setQuestions((response.json || []) as AdminQuestion[]);
    } else {
      setQuestionsError('Could not load question bank');
      setStatusMessage(getErrorMessage(response, 'Questions error'));
    }

    setQuestionsLoading(false);
  }, []);

  const fetchVerificationReviews = useCallback(async () => {
    setVerificationLoading(true);
    setVerificationError('');
    const response = await japi('get', '/admin/verification-requests');

    if (response.ok) {
      const nextReviews = (response.json || []) as AdminVerificationReview[];
      setVerificationReviews(nextReviews);
      setSelectedVerificationReview((current) => {
        if (!current) {
          return null;
        }

        return nextReviews.find((review) => review.id === current.id) || null;
      });
    } else {
      setVerificationError('Could not load verification requests');
      setStatusMessage(getErrorMessage(response, 'Verification requests error'));
    }

    setVerificationLoading(false);
  }, []);

  const fetchSupportThreads = useCallback(async () => {
    setSupportThreadsLoading(true);
    setSupportThreadsError('');
    const response = await japi('get', '/admin/support-threads');

    if (response.ok) {
      const nextThreads = (response.json || []) as AdminSupportThreadSummary[];
      setSupportThreads(nextThreads);
      setSelectedSupportThread((current) => {
        if (!current) {
          return nextThreads[0]
            ? { ...nextThreads[0], messages: [] }
            : null;
        }
        const nextSummary = nextThreads.find((thread) => thread.person_id === current.person_id);
        return nextSummary ? { ...current, ...nextSummary, messages: current.messages || [] } : null;
      });
    } else {
      setSupportThreadsError('Could not load support inbox');
      setStatusMessage(getErrorMessage(response, 'Support inbox error'));
    }

    setSupportThreadsLoading(false);
  }, []);

  const fetchOnboardingSteps = useCallback(async () => {
    setStepsLoading(true);
    setStepsError('');
    const response = await japi('get', '/admin/onboarding-steps');

    if (response.ok) {
      setSteps((response.json || []) as OnboardingStep[]);
    } else {
      setStepsError('Could not load onboarding steps');
      setStatusMessage(getErrorMessage(response, 'Onboarding error'));
    }

    setStepsLoading(false);
  }, []);

  const fetchSettings = useCallback(async () => {
    setSettingsLoading(true);
    setSettingsError('');
    const response = await japi('get', '/admin/settings');

    if (response.ok) {
      setSettings((response.json || []) as AdminSetting[]);
    } else {
      setSettingsError('Could not load admin settings');
      setStatusMessage(getErrorMessage(response, 'Settings error'));
    }

    setSettingsLoading(false);
  }, []);

  const fetchReferrals = useCallback(async () => {
    setReferralsLoading(true);
    setReferralsError('');
    const response = await japi('get', '/admin/referrals');

    if (response.ok) {
      setReferrals((response.json || []) as AdminReferral[]);
    } else {
      setReferralsError('Could not load referral data');
      setStatusMessage(getErrorMessage(response, 'Referrals error'));
    }

    setReferralsLoading(false);
  }, []);

  const fetchExternalReports = useCallback(async () => {
    setExternalReportsLoading(true);
    setExternalReportsError('');
    const response = await japi('get', '/admin/external-reports');

    if (response.ok) {
      const nextReports = (response.json || []) as AdminExternalReport[];
      setExternalReports(nextReports);
      setSelectedExternalReport((current) => (
        current ? nextReports.find((item) => item.id === current.id) || null : nextReports[0] || null
      ));
    } else {
      setExternalReportsError('Could not load external reports');
      setStatusMessage(getErrorMessage(response, 'External reports error'));
    }

    setExternalReportsLoading(false);
  }, []);

  const fetchAntiabuseFlags = useCallback(async () => {
    setAntiabuseFlagsLoading(true);
    setAntiabuseFlagsError('');
    const response = await japi('get', '/admin/antiabuse-flags');

    if (response.ok) {
      const nextFlags = (response.json || []) as AdminAntiabuseFlag[];
      setAntiabuseFlags(nextFlags);
      setSelectedAntiabuseFlag((current) => (
        current ? nextFlags.find((item) => item.id === current.id) || null : nextFlags[0] || null
      ));
    } else {
      setAntiabuseFlagsError('Could not load anti-abuse flags');
      setStatusMessage(getErrorMessage(response, 'Anti-abuse flags error'));
    }

    setAntiabuseFlagsLoading(false);
  }, []);

  const loadSelectedUser = useCallback(async (personId: number) => {
    setUserDetailLoading(true);

    const [userResponse, photoResponse] = await Promise.all([
      japi('get', `/admin/user/${personId}`),
      japi('get', `/admin/user/${personId}/photos`),
    ]);

    if (userResponse.ok) {
      setSelectedUser((userResponse.json || null) as AdminUser | null);
    } else {
      setSelectedUser(null);
      setStatusMessage(getErrorMessage(userResponse, 'User detail error'));
    }

    if (photoResponse.ok) {
      setUserPhotos((photoResponse.json || []) as AdminUserPhoto[]);
    } else {
      setUserPhotos([]);
      setStatusMessage(getErrorMessage(photoResponse, 'Photo detail error'));
    }

    setUserDetailLoading(false);
  }, []);

  const loadVerificationReview = useCallback(async (reviewId: number) => {
    setVerificationActionLoading(true);

    const response = await japi('get', `/admin/verification-request/${reviewId}`);

    if (response.ok) {
      const review = (response.json || null) as AdminVerificationReview | null;
      setSelectedVerificationReview(review);
      setVerificationAdminNote(review?.admin_message || '');

      if (review?.person_id) {
        await loadSelectedUser(review.person_id);
      }
    } else {
      setSelectedVerificationReview(null);
      setStatusMessage(getErrorMessage(response, 'Verification detail error'));
    }

    setVerificationActionLoading(false);
  }, [loadSelectedUser]);

  const loadSupportThread = useCallback(async (personId: number) => {
    setSupportReplyLoading(true);
    const response = await japi('get', `/admin/support-thread/${personId}`);

    if (response.ok) {
      setSelectedSupportThread((response.json || null) as AdminSupportThreadDetail | null);
    } else {
      setSelectedSupportThread(null);
      setStatusMessage(getErrorMessage(response, 'Support detail error'));
    }

    setSupportReplyLoading(false);
  }, []);

  const reloadAll = useCallback(async () => {
    await fetchStats();
    await fetchUsers();
    await fetchVerificationReviews();
    await fetchSupportThreads();
    await fetchQuestions();
    await fetchOnboardingSteps();
    await fetchSettings();
    await fetchReferrals();
    await fetchExternalReports();
    await fetchAntiabuseFlags();
  }, [fetchAntiabuseFlags, fetchExternalReports, fetchOnboardingSteps, fetchQuestions, fetchReferrals, fetchSettings, fetchStats, fetchSupportThreads, fetchUsers, fetchVerificationReviews]);

  useEffect(() => {
    void reloadAll();
  }, [reloadAll]);

  useEffect(() => {
    if (userPage > totalUserPages) {
      setUserPage(totalUserPages);
    }
  }, [totalUserPages, userPage]);

  useEffect(() => {
    setUserPage(1);
  }, [userSearchQuery]);

  useEffect(() => {
    if (questionPage > totalQuestionPages) {
      setQuestionPage(totalQuestionPages);
    }
  }, [questionPage, totalQuestionPages]);

  const searchCongregations = useCallback(async () => {
    const query = congregationQuery.trim();
    if (!query) {
      setCongregationResults([]);
      setCongregationError('Enter a congregation name, language, or address to search.');
      return;
    }

    setCongregationLoading(true);
    setCongregationError('');
    const response = await japi('get', `/admin/congregations?q=${encodeURIComponent(query)}`);

    if (response.ok) {
      const results = (response.json || []) as AdminCongregation[];
      setCongregationResults(results);
      if (!results.length) {
        setCongregationError('No congregations matched that search.');
      }
    } else {
      setCongregationResults([]);
      setCongregationError(response.text || 'Could not search congregations right now.');
    }

    setCongregationLoading(false);
  }, [congregationQuery]);

  const handleCreateUser = useCallback(async () => {
    if (!createForm.name.trim() || !createForm.email.trim()) {
      setStatusMessage('Create user requires at least a name and email.');
      return;
    }

    setUserActionLoading(true);
    const response = await japi('post', '/admin/user', {
      email: createForm.email,
      name: createForm.name,
      about: createForm.about || 'Created from admin workspace',
    });

    if (response.ok) {
      setCreateForm(EMPTY_CREATE_FORM);
      setStatusMessage('User created');
      await fetchUsers();
    } else {
      setStatusMessage(getErrorMessage(response, 'Create user failed'));
    }

    setUserActionLoading(false);
  }, [createForm, fetchUsers]);

  const handleSaveUser = useCallback(async () => {
    if (!selectedUser) {
      return;
    }

    setUserActionLoading(true);
    const response = await japi('patch', `/admin/user/${selectedUser.id}`, {
      name: selectedUser.name,
      email: selectedUser.email,
      about: selectedUser.about,
      activated: selectedUser.activated,
      gender: selectedUser.gender || null,
      date_of_birth: selectedUser.date_of_birth || null,
      baptism_date: selectedUser.baptism_date || null,
      country_of_birth: selectedUser.country_of_birth ?? '',
      profile_status: selectedUser.profile_status,
      waitlist_status: selectedUser.waitlist_status,
      waitlist_note: selectedUser.waitlist_note,
      invite_unlocked_at: selectedUser.invite_unlocked_at,
      congregation_id: selectedUser.congregation_id ?? null,
      pioneer_status: selectedUser.pioneer_status ?? '',
      verified_gender: !!selectedUser.verified_gender,
      verified_age: !!selectedUser.verified_age,
      verified_ethnicity: !!selectedUser.verified_ethnicity,
      title_color: selectedUser.title_color || '#1f1a24',
      body_color: selectedUser.body_color || '#564f63',
      background_color: selectedUser.background_color || '#fffaf7',
    });

    if (response.ok) {
      setStatusMessage('User record saved');
      await fetchUsers();
      await loadSelectedUser(selectedUser.id);
    } else {
      setStatusMessage(getErrorMessage(response, 'Save user failed'));
    }

    setUserActionLoading(false);
  }, [fetchUsers, loadSelectedUser, selectedUser]);

  const handleDeactivateUser = useCallback(async () => {
    if (!selectedUser) {
      return;
    }

    setUserActionLoading(true);
    const response = await japi('delete', `/admin/user/${selectedUser.id}`);

    if (response.ok) {
      setStatusMessage('User deactivated');
      await fetchUsers();
      await loadSelectedUser(selectedUser.id);
    } else {
      setStatusMessage(getErrorMessage(response, 'Deactivate failed'));
    }

    setUserActionLoading(false);
  }, [fetchUsers, loadSelectedUser, selectedUser]);

  const handleActivateUser = useCallback(async () => {
    if (!selectedUser) {
      return;
    }

    setUserActionLoading(true);
    const response = await japi('patch', `/admin/user/${selectedUser.id}`, {
      activated: true,
    });

    if (response.ok) {
      setStatusMessage('User reactivated');
      await fetchUsers();
      await loadSelectedUser(selectedUser.id);
    } else {
      setStatusMessage(getErrorMessage(response, 'Activate failed'));
    }

    setUserActionLoading(false);
  }, [fetchUsers, loadSelectedUser, selectedUser]);

  const handleHardBanUser = useCallback(async () => {
    if (!selectedUser) {
      return;
    }

    setUserActionLoading(true);
    const response = await japi('post', `/admin/user/${selectedUser.id}/ban`);

    if (response.ok) {
      setStatusMessage('User hard-banned and signed out');
      await fetchUsers();
      await loadSelectedUser(selectedUser.id);
    } else {
      setStatusMessage(getErrorMessage(response, 'Hard ban failed'));
    }

    setUserActionLoading(false);
  }, [fetchUsers, loadSelectedUser, selectedUser]);

  const handleHardDeleteUser = useCallback(async () => {
    if (!selectedUser) {
      return;
    }

    const deletedUserId = selectedUser.id;

    setUserActionLoading(true);
    const response = await japi('delete', `/admin/user/${deletedUserId}/hard-delete`);

    if (response.ok) {
      const remainingUsers = await fetchUsers();
      setStatusMessage('User permanently deleted');
      setUserPhotos([]);

      if (!remainingUsers?.length) {
        setSelectedUser(null);
      } else {
        const deletedUserIndex = users.findIndex((user) => user.id === deletedUserId);
        const fallbackIndex = deletedUserIndex >= 0 ? Math.min(deletedUserIndex, remainingUsers.length - 1) : 0;
        const fallbackUser = remainingUsers[fallbackIndex];
        if (fallbackUser) {
          await loadSelectedUser(fallbackUser.id);
        } else {
          setSelectedUser(null);
        }
      }
    } else {
      setStatusMessage(getErrorMessage(response, 'Hard delete failed'));
      await loadSelectedUser(deletedUserId);
    }

    setUserActionLoading(false);
  }, [fetchUsers, loadSelectedUser, selectedUser, users]);

  const handleDeletePhoto = useCallback(async (photoUuid: string) => {
    if (!selectedUser) {
      return;
    }

    setUserActionLoading(true);
    const response = await japi('delete', `/admin/user/${selectedUser.id}/photo/${photoUuid}`);

    if (response.ok) {
      setStatusMessage('Photo removed');
      await loadSelectedUser(selectedUser.id);
      await fetchUsers();
    } else {
      setStatusMessage(getErrorMessage(response, 'Delete photo failed'));
    }

    setUserActionLoading(false);
  }, [fetchUsers, loadSelectedUser, selectedUser]);

  const handleVerifyPhoto = useCallback(async (photoUuid: string) => {
    if (!selectedUser) {
      return;
    }

    setUserActionLoading(true);
    const response = await japi('post', `/admin/user/${selectedUser.id}/photo/${photoUuid}/verify`);

    if (response.ok) {
      setStatusMessage('Photo verified');
      await loadSelectedUser(selectedUser.id);
      await fetchUsers();
    } else {
      setStatusMessage(getErrorMessage(response, 'Verify photo failed'));
    }

    setUserActionLoading(false);
  }, [fetchUsers, loadSelectedUser, selectedUser]);

  const handleDeleteVerificationSelfie = useCallback(async () => {
    if (!selectedVerificationReview) {
      return;
    }

    setVerificationActionLoading(true);
    const response = await japi('delete', `/admin/verification-request/${selectedVerificationReview.id}/selfie`);

    if (response.ok) {
      setStatusMessage('Selfie evidence removed. The user can upload a fresh selfie again.');
      await fetchVerificationReviews();
      await loadVerificationReview(selectedVerificationReview.id);
      await fetchUsers();
    } else {
      setStatusMessage(getErrorMessage(response, 'Delete selfie failed'));
    }

    setVerificationActionLoading(false);
  }, [fetchUsers, fetchVerificationReviews, loadVerificationReview, selectedVerificationReview]);

  const handleDeleteVerificationAsset = useCallback(async (assetId: number) => {
    if (!selectedVerificationReview) {
      return;
    }

    setVerificationActionLoading(true);
    const response = await japi('delete', `/admin/verification-request/${selectedVerificationReview.id}/asset/${assetId}`);

    if (response.ok) {
      setStatusMessage('Supporting document removed. The user can upload a new one.');
      await fetchVerificationReviews();
      await loadVerificationReview(selectedVerificationReview.id);
      await fetchUsers();
    } else {
      setStatusMessage(getErrorMessage(response, 'Delete document failed'));
    }

    setVerificationActionLoading(false);
  }, [fetchUsers, fetchVerificationReviews, loadVerificationReview, selectedVerificationReview]);

  const handleVerifyVerificationAsset = useCallback(async (assetId: number) => {
    if (!selectedVerificationReview) {
      return;
    }

    setVerificationActionLoading(true);
    const response = await japi('post', `/admin/verification-request/${selectedVerificationReview.id}/asset/${assetId}/verify`);

    if (response.ok) {
      setStatusMessage('Supporting document marked as checked');
      await fetchVerificationReviews();
      await loadVerificationReview(selectedVerificationReview.id);
      await fetchUsers();
    } else {
      setStatusMessage(getErrorMessage(response, 'Verify document failed'));
    }

    setVerificationActionLoading(false);
  }, [fetchUsers, fetchVerificationReviews, loadVerificationReview, selectedVerificationReview]);

  const handleApproveVerification = useCallback(async () => {
    if (!selectedVerificationReview) {
      return;
    }

    setVerificationActionLoading(true);
    const response = await japi(
      'post',
      `/admin/verification-request/${selectedVerificationReview.id}/approve`,
      { admin_message: verificationAdminNote },
    );

    if (response.ok) {
      setStatusMessage('Verification request approved');
      await fetchVerificationReviews();
      await fetchUsers();
      await loadVerificationReview(selectedVerificationReview.id);
    } else {
      setStatusMessage(getErrorMessage(response, 'Approve verification failed'));
    }

    setVerificationActionLoading(false);
  }, [fetchUsers, fetchVerificationReviews, loadVerificationReview, selectedVerificationReview, verificationAdminNote]);

  const handleRejectVerification = useCallback(async () => {
    if (!selectedVerificationReview) {
      return;
    }

    setVerificationActionLoading(true);
    const response = await japi(
      'post',
      `/admin/verification-request/${selectedVerificationReview.id}/reject`,
      { admin_message: verificationAdminNote },
    );

    if (response.ok) {
      setStatusMessage('Verification request rejected');
      await fetchVerificationReviews();
      await loadVerificationReview(selectedVerificationReview.id);
    } else {
      setStatusMessage(getErrorMessage(response, 'Reject verification failed'));
    }

    setVerificationActionLoading(false);
  }, [fetchVerificationReviews, loadVerificationReview, selectedVerificationReview, verificationAdminNote]);

  const handleSaveQuestion = useCallback(async () => {
    if (!questionForm.question.trim() || !questionForm.topic.trim()) {
      setStatusMessage('Question and topic are required.');
      return;
    }

    setQuestionsLoading(true);
    const endpoint = questionForm.id
      ? `/admin/question/${questionForm.id}`
      : '/admin/question';
    const method = questionForm.id ? 'patch' : 'post';
    const response = await japi(method, endpoint, {
      question: questionForm.question,
      topic: questionForm.topic,
    });

    if (response.ok) {
      setQuestionForm(EMPTY_QUESTION_FORM);
      setStatusMessage(questionForm.id ? 'Question updated successfully' : 'Question created successfully');
      await fetchQuestions();
    } else {
      setStatusMessage(getErrorMessage(response, 'Save question failed'));
    }

    setQuestionsLoading(false);
  }, [fetchQuestions, questionForm]);

  const handleDeleteQuestion = useCallback(async (questionId: number) => {
    setQuestionsLoading(true);
    const response = await japi('delete', `/admin/question/${questionId}`);

    if (response.ok) {
      setStatusMessage('Question deleted successfully');
      if (questionForm.id === questionId) {
        setQuestionForm(EMPTY_QUESTION_FORM);
      }
      setSelectedQuestionIds((current) => current.filter((id) => id !== questionId));
      await fetchQuestions();
    } else {
      setStatusMessage(getErrorMessage(response, 'Delete question failed'));
    }

    setQuestionsLoading(false);
  }, [fetchQuestions, questionForm.id]);

  const handleDeleteSelectedQuestions = useCallback(async () => {
    if (!selectedQuestionIds.length) {
      setStatusMessage('Select at least one question to delete.');
      return;
    }

    setQuestionsLoading(true);
    let deletedCount = 0;

    for (const questionId of selectedQuestionIds) {
      const response = await japi('delete', `/admin/question/${questionId}`);
      if (response.ok) {
        deletedCount += 1;
      }
    }

    setSelectedQuestionIds([]);
    if (questionForm.id && selectedQuestionIds.includes(questionForm.id)) {
      setQuestionForm(EMPTY_QUESTION_FORM);
    }
    await fetchQuestions();
    setQuestionsLoading(false);
    setStatusMessage(`Successfully deleted ${deletedCount} question${deletedCount === 1 ? '' : 's'}.`);
  }, [fetchQuestions, questionForm.id, selectedQuestionIds]);

  const handleDeleteAllQuestions = useCallback(async () => {
    if (!questions.length) {
      setStatusMessage('There are no questions to delete.');
      return;
    }

    setQuestionsLoading(true);
    let deletedCount = 0;

    for (const item of questions) {
      const response = await japi('delete', `/admin/question/${item.id}`);
      if (response.ok) {
        deletedCount += 1;
      }
    }

    setSelectedQuestionIds([]);
    setQuestionForm(EMPTY_QUESTION_FORM);
    await fetchQuestions();
    setQuestionsLoading(false);
    setStatusMessage(`Successfully deleted all ${deletedCount} question${deletedCount === 1 ? '' : 's'}.`);
  }, [fetchQuestions, questions]);

  const toggleQuestionSelection = useCallback((questionId: number) => {
    setSelectedQuestionIds((current) => (
      current.includes(questionId)
        ? current.filter((id) => id !== questionId)
        : [...current, questionId]
    ));
  }, []);

  const togglePagedQuestionSelection = useCallback(() => {
    setSelectedQuestionIds((current) => {
      if (allPagedQuestionsSelected) {
        return current.filter((id) => !pagedQuestions.some((question) => question.id === id));
      }

      const next = new Set(current);
      pagedQuestions.forEach((question) => next.add(question.id));
      return Array.from(next);
    });
  }, [allPagedQuestionsSelected, pagedQuestions]);

  const selectAllQuestions = useCallback(() => {
    setSelectedQuestionIds(questions.map((question) => question.id));
  }, [questions]);

  const handleImportQuestions = useCallback(async () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(questionImportJson);
    } catch {
      setQuestionImportFeedbackTone('error');
      setQuestionImportFeedback('Question import JSON is invalid.');
      return;
    }

    const response = await japi('post', '/admin/questions/import', parsed);
    if (response.ok) {
      const message = `Successfully added ${response.json?.created ?? 0} question(s). Skipped ${response.json?.skipped_existing ?? 0} existing question(s).`;
      setQuestionImportFeedbackTone('success');
      setQuestionImportFeedback(message);
      setStatusMessage(
        message
      );
      await fetchQuestions();
    } else {
      const message = getErrorMessage(response, 'Import question JSON failed');
      setQuestionImportFeedbackTone('error');
      setQuestionImportFeedback(message);
      setStatusMessage(message);
    }
  }, [fetchQuestions, questionImportJson]);

  const handleCreateStep = useCallback(async () => {
    if (!stepForm.stepName.trim() || !stepForm.ordinal.trim()) {
      setStatusMessage('Step name and ordinal are required.');
      return;
    }

    setStepsLoading(true);
    const response = await japi('post', '/admin/onboarding-step', {
      step_name: stepForm.stepName,
      is_required: stepForm.isRequired,
      ordinal: Number(stepForm.ordinal),
    });

    if (response.ok) {
      setStepForm(EMPTY_STEP_FORM);
      setStatusMessage('Onboarding step added');
      await fetchOnboardingSteps();
    } else {
      setStatusMessage(getErrorMessage(response, 'Create step failed'));
    }

    setStepsLoading(false);
  }, [fetchOnboardingSteps, stepForm]);

  const handleToggleStep = useCallback(async (step: OnboardingStep) => {
    setStepsLoading(true);
    const response = await japi('patch', `/admin/onboarding-step/${step.id}`, {
      step_name: step.step_name,
      is_required: !step.is_required,
      ordinal: step.ordinal,
    });

    if (response.ok) {
      setStatusMessage('Onboarding step updated');
      await fetchOnboardingSteps();
    } else {
      setStatusMessage(getErrorMessage(response, 'Update step failed'));
    }

    setStepsLoading(false);
  }, [fetchOnboardingSteps]);

  const handleDeleteStep = useCallback(async (stepId: number) => {
    setStepsLoading(true);
    const response = await japi('delete', `/admin/onboarding-step/${stepId}`);

    if (response.ok) {
      setStatusMessage('Onboarding step deleted');
      await fetchOnboardingSteps();
    } else {
      setStatusMessage(getErrorMessage(response, 'Delete step failed'));
    }

    setStepsLoading(false);
  }, [fetchOnboardingSteps]);

  const handleUpdateExternalReport = useCallback(async (
    reportId: number,
    status: AdminExternalReport['status'],
  ) => {
    if (
      selectedExternalReport?.status &&
      ['resolved', 'dismissed'].includes(selectedExternalReport.status) &&
      ['new', 'reviewing'].includes(status)
    ) {
      setStatusMessage('Finalized reports cannot move back into review.');
      return;
    }

    const response = await japi('patch', `/admin/external-report/${reportId}`, {
      status,
      admin_note: selectedExternalReport?.admin_note || '',
    });

    if (response.ok) {
      setStatusMessage('External report updated');
      await fetchExternalReports();
    } else {
      setStatusMessage(getErrorMessage(response, 'External report update failed'));
    }
  }, [fetchExternalReports, selectedExternalReport?.admin_note]);

  const handleUpdateAntiabuseFlag = useCallback(async (
    flagId: number,
    status: AdminAntiabuseFlag['status'],
  ) => {
    if (
      selectedAntiabuseFlag?.status &&
      ['resolved', 'dismissed'].includes(selectedAntiabuseFlag.status) &&
      ['open', 'reviewing'].includes(status)
    ) {
      setStatusMessage('Finalized risk decisions cannot move back into review.');
      return;
    }

    if (status === 'resolved' && (!selectedAntiabuseFlag?.resolution || selectedAntiabuseFlag.resolution === 'none')) {
      setStatusMessage('Choose a moderation outcome before applying a final decision.');
      return;
    }

    const response = await japi('patch', `/admin/antiabuse-flag/${flagId}`, {
      status,
      resolution: selectedAntiabuseFlag?.resolution || 'none',
      admin_note: selectedAntiabuseFlag?.admin_note || '',
    });

    if (response.ok) {
      const resolutionLabel = selectedAntiabuseFlag?.resolution && selectedAntiabuseFlag.resolution !== 'none'
        ? selectedAntiabuseFlag.resolution.replace(/_/g, ' ')
        : status;
      setStatusMessage(`Risk decision applied: ${resolutionLabel}`);
      await fetchAntiabuseFlags();
      await fetchUsers();
    } else {
      setStatusMessage(getErrorMessage(response, 'Anti-abuse flag update failed'));
    }
  }, [
    fetchAntiabuseFlags,
    fetchUsers,
    selectedAntiabuseFlag?.admin_note,
    selectedAntiabuseFlag?.resolution,
    selectedAntiabuseFlag?.status,
  ]);

  const handlePickSupportAttachment = useCallback(async () => {
    const nextAttachment = await pickAdminAttachment();
    if (nextAttachment) {
      setSupportAttachment(nextAttachment);
    }
  }, []);

  const handleSendSupportReply = useCallback(async () => {
    if (!selectedSupportThread?.person_id || (!supportReply.trim() && !supportAttachment)) {
      return;
    }

    setSupportReplyLoading(true);
    const response = await japi('post', `/admin/support-thread/${selectedSupportThread.person_id}/message`, {
      body: supportReply,
      attachment: supportAttachment || undefined,
    });

    if (response.ok) {
      setSupportReply('');
      setSupportAttachment(null);
      setStatusMessage('Support reply sent');
      await fetchSupportThreads();
      await loadSupportThread(selectedSupportThread.person_id);
    } else {
      setStatusMessage(getErrorMessage(response, 'Support reply failed'));
    }

    setSupportReplyLoading(false);
  }, [fetchSupportThreads, loadSupportThread, selectedSupportThread?.person_id, supportAttachment, supportReply]);

  const saveSetting = useCallback(async (key: string, value: string) => {
    const response = await japi('post', '/admin/settings', { key, value });
    if (!response.ok) {
      throw new Error(getErrorMessage(response, `Could not save setting ${key}`));
    }
  }, []);

  const saveSettingsBatch = useCallback(async (entries: Array<{ key: string; value: string }>) => {
    const response = await japi('post', '/admin/settings/bulk', {
      settings: entries,
    });
    if (!response.ok) {
      throw new Error(getErrorMessage(response, 'Could not save admin settings'));
    }
  }, []);

  const handleSaveGenericSetting = useCallback(async () => {
    if (!settingForm.key.trim()) {
      setStatusMessage('Setting key is required.');
      return;
    }

    setSettingsLoading(true);
    try {
      await saveSetting(settingForm.key, settingForm.value);
      setSettingForm(EMPTY_SETTING_FORM);
      setStatusMessage('Setting saved');
      await fetchSettings();
    } catch (error: any) {
      setStatusMessage(error?.message || 'Could not save setting');
    }
    setSettingsLoading(false);
  }, [fetchSettings, saveSetting, settingForm]);

  const handleDeleteSetting = useCallback(async (key: string) => {
    setSettingsLoading(true);
    const response = await japi('delete', `/admin/settings/${encodeURIComponent(key)}`);

    if (response.ok) {
      setStatusMessage('Setting deleted');
      await fetchSettings();
    } else {
      setStatusMessage(getErrorMessage(response, 'Delete setting failed'));
    }

    setSettingsLoading(false);
  }, [fetchSettings]);

  const handleSaveSafetyPolicy = useCallback(async () => {
    setSettingsLoading(true);

    try {
      await saveSettingsBatch([
        { key: 'system_intro_requests_per_hour', value: safetyPolicyForm.introRequestsPerHour },
        { key: 'system_intro_requests_per_day', value: safetyPolicyForm.introRequestsPerDay },
        { key: 'system_low_trust_intro_requests_per_day', value: safetyPolicyForm.lowTrustIntroRequestsPerDay },
        { key: 'system_intro_rejection_review_threshold', value: safetyPolicyForm.introRejectionReviewThreshold },
        { key: 'system_conversation_auto_close_days', value: safetyPolicyForm.conversationAutoCloseDays },
        { key: 'system_trust_request_block_threshold', value: safetyPolicyForm.trustRequestBlockThreshold },
        { key: 'system_coalition_reporter_threshold', value: safetyPolicyForm.coalitionReporterThreshold },
        { key: 'system_coalition_window_days', value: safetyPolicyForm.coalitionWindowDays },
        { key: 'system_referral_ring_member_threshold', value: safetyPolicyForm.referralRingMemberThreshold },
        { key: 'system_referral_ring_flagged_member_threshold', value: safetyPolicyForm.referralRingFlaggedMemberThreshold },
        { key: 'system_max_reports_per_day', value: safetyPolicyForm.maxReportsPerDay },
        { key: 'system_same_target_reports_limit', value: safetyPolicyForm.sameTargetReportsLimit },
        { key: 'system_same_target_report_window_days', value: safetyPolicyForm.sameTargetReportWindowDays },
        { key: 'system_warning_report_threshold', value: safetyPolicyForm.warningReportThreshold },
        { key: 'system_temporary_ban_report_threshold', value: safetyPolicyForm.temporaryBanReportThreshold },
        { key: 'system_permaban_report_threshold', value: safetyPolicyForm.permabanReportThreshold },
        { key: 'system_max_accounts_per_device', value: safetyPolicyForm.maxAccountsPerDevice },
        { key: 'system_max_accounts_per_ip_30d', value: safetyPolicyForm.maxAccountsPerIp30d },
        { key: 'system_inactive_hide_days', value: safetyPolicyForm.inactiveHideDays },
        { key: 'system_trust_good_threshold', value: safetyPolicyForm.trustGoodThreshold },
        { key: 'system_trust_warning_threshold', value: safetyPolicyForm.trustWarningThreshold },
        { key: 'system_referral_low_trust_threshold', value: safetyPolicyForm.referralLowTrustThreshold },
        { key: 'system_referral_block_threshold', value: safetyPolicyForm.referralBlockThreshold },
        { key: 'system_invite_unlock_days', value: safetyPolicyForm.inviteUnlockDays },
        { key: 'system_profile_field_cooldown_days', value: safetyPolicyForm.profileFieldCooldownDays },
        { key: 'system_moderation_level_1', value: safetyPolicyForm.moderationLevel1 },
        { key: 'system_moderation_level_2', value: safetyPolicyForm.moderationLevel2 },
        { key: 'system_moderation_level_3', value: safetyPolicyForm.moderationLevel3 },
        { key: 'system_misrepresentation_definition', value: safetyPolicyForm.misrepresentationDefinition },
      ]);

      setStatusMessage('Safety rules saved');
      await fetchSettings();
      await fetchAntiabuseFlags();
    } catch (error: any) {
      setStatusMessage(error?.message || 'Could not save safety rules');
    }

    setSettingsLoading(false);
  }, [fetchAntiabuseFlags, fetchSettings, safetyPolicyForm, saveSettingsBatch]);

  const handleSaveContent = useCallback(async () => {
    setSettingsLoading(true);

    try {
      const footerContent: FooterContent = {
        sectionTitle: contentForm.footerSectionTitle,
        aboutText: contentForm.footerAbout,
        aboutLink: contentForm.footerAboutLink,
        contactEmail: contentForm.footerContactEmail,
        contactPrefix: contentForm.footerContactPrefix,
        contactSuffix: contentForm.footerContactSuffix,
        versionLabel: contentForm.footerVersionLabel,
        versionValue: contentForm.footerVersionValue,
      };

      await saveSettingsBatch([
        { key: SETTING_KEYS.systemName, value: contentForm.systemName },
        { key: SETTING_KEYS.typography, value: contentForm.typography },
        { key: SETTING_KEYS.fontFamily, value: contentForm.fontFamily },
        { key: SETTING_KEYS.accentColor, value: contentForm.accentColor },
        { key: SETTING_KEYS.welcomeTrust, value: JSON.stringify(contentForm.welcomeTrust) },
        { key: SETTING_KEYS.profileQuality, value: JSON.stringify(contentForm.profileQuality) },
        { key: SETTING_KEYS.verificationCopy, value: JSON.stringify(contentForm.verificationCopy) },
        { key: SETTING_KEYS.verificationGateMessage, value: contentForm.verificationGateMessage },
        { key: SETTING_KEYS.referralLimitedMessage, value: contentForm.referralLimitedMessage },
        { key: SETTING_KEYS.reportCategories, value: JSON.stringify(contentForm.reportCategories) },
        { key: SETTING_KEYS.sidebarVisible, value: String(contentForm.sidebarVisible) },
        { key: SETTING_KEYS.sidebarCards, value: JSON.stringify(contentForm.sidebarCards) },
        { key: SETTING_KEYS.footerContent, value: JSON.stringify(footerContent) },
        { key: SETTING_KEYS.footerSectionTitle, value: contentForm.footerSectionTitle },
        { key: SETTING_KEYS.footerAbout, value: contentForm.footerAbout },
        { key: SETTING_KEYS.footerAboutLink, value: contentForm.footerAboutLink },
        { key: SETTING_KEYS.footerContactEmail, value: contentForm.footerContactEmail },
        { key: SETTING_KEYS.footerContactPrefix, value: contentForm.footerContactPrefix },
        { key: SETTING_KEYS.footerContactSuffix, value: contentForm.footerContactSuffix },
        { key: SETTING_KEYS.footerVersionLabel, value: contentForm.footerVersionLabel },
        { key: SETTING_KEYS.footerVersionValue, value: contentForm.footerVersionValue },
      ]);
      setStatusMessage('Branding and content settings saved');
      await fetchSettings();
    } catch (error: any) {
      setStatusMessage(error?.message || 'Could not save content settings');
    }

    setSettingsLoading(false);
  }, [contentForm, fetchSettings, saveSettingsBatch]);

  const handleDisableReferral = useCallback(async (codeId: number) => {
    setReferralsLoading(true);
    const response = await japi('post', `/admin/referral-code/${codeId}/disable`);

    if (response.ok) {
      setStatusMessage('Referral code disabled');
      await fetchReferrals();
    } else {
      setStatusMessage(getErrorMessage(response, 'Disable referral failed'));
    }

    setReferralsLoading(false);
  }, [fetchReferrals]);

  const handlePickPromoImage = useCallback(async (cardId: string) => {
    if (isImagePickerOpen.value) {
      return;
    }

    isImagePickerOpen.value = true;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        quality: 1,
        selectionLimit: 1,
        base64: true,
      });

      if (result.canceled) {
        return;
      }

      const asset = result.assets?.[0];
      if (!asset?.base64 || !asset.mimeType) {
        setStatusMessage('Could not read selected image.');
        return;
      }

      setContentForm((current) => ({
        ...current,
        sidebarCards: current.sidebarCards.map((card) => (
          card.id === cardId
            ? { ...card, image: `data:${asset.mimeType};base64,${asset.base64}` }
            : card
        )),
      }));
    } finally {
      isImagePickerOpen.value = false;
    }
  }, []);

  const contentRailVisible = contentForm.sidebarVisible;

  const handlePartnerCardChange = useCallback((
    cardId: string,
    field: keyof SidebarPartnerCard,
    value: string | boolean,
  ) => {
    setContentForm((current) => ({
      ...current,
      sidebarCards: current.sidebarCards.map((card) => (
        card.id === cardId ? { ...card, [field]: value } : card
      )),
    }));
  }, []);

  const handleAddPartnerCard = useCallback(() => {
    setContentForm((current) => ({
      ...current,
      sidebarCards: [
        ...current.sidebarCards,
        {
          id: `partner-${Date.now()}`,
          name: 'New partner',
          image: '',
          link: '',
          body: '',
          captionSuffix: ' is a Duolicious partner',
          visible: true,
        },
      ],
    }));
  }, []);

  const handleDeletePartnerCard = useCallback((cardId: string) => {
    setContentForm((current) => ({
      ...current,
      sidebarCards: current.sidebarCards.filter((card) => card.id !== cardId),
    }));
  }, []);

  const handleWelcomeBulletChange = useCallback((index: number, value: string) => {
    setContentForm((current) => ({
      ...current,
      welcomeTrust: {
        ...current.welcomeTrust,
        bullets: current.welcomeTrust.bullets.map((bullet, bulletIndex) => (
          bulletIndex === index ? value : bullet
        )),
      },
    }));
  }, []);

  const handleWelcomeSignalChange = useCallback((index: number, value: string) => {
    setContentForm((current) => ({
      ...current,
      welcomeTrust: {
        ...current.welcomeTrust,
        signals: current.welcomeTrust.signals.map((signal, signalIndex) => (
          signalIndex === index ? value : signal
        )),
      },
    }));
  }, []);

  const handleReportCategoryChange = useCallback((
    categoryId: string,
    field: keyof ReportCategory,
    value: string,
  ) => {
    setContentForm((current) => ({
      ...current,
      reportCategories: current.reportCategories.map((category) => (
        category.id === categoryId ? { ...category, [field]: value } : category
      )),
    }));
  }, []);

  const handleAddReportCategory = useCallback(() => {
    setContentForm((current) => ({
      ...current,
      reportCategories: [
        ...current.reportCategories,
        {
          id: `report-${Date.now()}`,
          label: 'New category',
          helper: '',
        },
      ],
    }));
  }, []);

  const handleDeleteReportCategory = useCallback((categoryId: string) => {
    setContentForm((current) => ({
      ...current,
      reportCategories: current.reportCategories.filter((category) => category.id !== categoryId),
    }));
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <View
          style={[
            styles.pageShell,
            isStandaloneAdmin ? styles.pageShellStandalone : null,
            useSplitLayout ? styles.pageShellDesktop : null,
          ]}
        >
          <View
            style={[
              styles.sidebar,
              useSplitLayout ? styles.sidebarDesktop : null,
            ]}
          >
            <ScrollView
              style={styles.sidebarScroll}
              contentContainerStyle={styles.sidebarScrollContent}
              showsVerticalScrollIndicator={Platform.OS === 'web'}
            >
            <AdminCard style={styles.sidebarCard}>
              <DefaultText style={styles.brandEyebrow}>Admin Workspace</DefaultText>
              <DefaultText style={styles.brandTitle}>
                {contentForm.systemName || 'Hola'} Control Center
              </DefaultText>
              <DefaultText style={styles.brandBody}>
                Responsive moderation, onboarding, content, and configuration tools in one place.
              </DefaultText>

              <View style={styles.sidebarStatusStack}>
                <StatusPill active label="Live admin mode" />
                <StatusPill active={!!stats?.active_users} label={`${stats?.active_users || 0} active users`} />
              </View>

              <View style={styles.sidebarNav}>
                {ADMIN_TABS.map((item) => (
                  <Pressable
                    key={item.key}
                    onPress={() => setTab(item.key)}
                    style={[
                      styles.navButton,
                      tab === item.key ? [styles.navButtonActive, { borderColor: accentColor }] : null,
                    ]}
                  >
                    <View style={styles.navLabelRow}>
                      <DefaultText style={[styles.navLabel, tab === item.key ? styles.navLabelActive : null]}>
                        {item.label}
                      </DefaultText>
                      {item.key === 'support' && supportUnreadCount > 0 ? (
                        <View style={[styles.navBadge, { backgroundColor: accentColor }]}>
                          <DefaultText style={styles.navBadgeText}>{supportUnreadCount}</DefaultText>
                        </View>
                      ) : null}
                    </View>
                    <DefaultText style={[styles.navDescription, tab === item.key ? styles.navDescriptionActive : null]}>
                      {item.description}
                    </DefaultText>
                  </Pressable>
                ))}
              </View>

              <ButtonWithCenteredText
                onPress={reloadAll}
                backgroundColor={accentColor}
                textColor="#ffffff"
              >
                Refresh workspace
              </ButtonWithCenteredText>
              <ButtonWithCenteredText
                onPress={() => {
                  if (navigation) {
                    navigation.goBack();
                    return;
                  }

                  if (Platform.OS === 'web' && typeof window !== 'undefined') {
                    window.location.assign('/#');
                  }
                }}
                secondary
                textColor={appTheme.secondaryColor}
              >
                {navigation ? 'Back to profile' : 'Back to app'}
              </ButtonWithCenteredText>
            </AdminCard>

            {contentRailVisible ? (
              <AdminCard style={[styles.sidebarCard, styles.promoCard]}>
                <DefaultText style={styles.sidebarPromoEyebrow}>Right rail preview</DefaultText>
                {contentForm.sidebarCards[0]?.image ? (
                  <Image
                    source={{ uri: contentForm.sidebarCards[0].image }}
                    style={styles.promoImage}
                    resizeMode="cover"
                  />
                ) : null}
                <DefaultText style={styles.promoTitle}>
                  {contentForm.sidebarCards[0]?.name || 'Partner preview'}
                </DefaultText>
                <DefaultText style={styles.promoBody}>
                  {contentForm.sidebarCards[0]?.body || 'No partner body configured yet.'}
                </DefaultText>
                <DefaultText style={[styles.promoLink, { color: accentColor }]}>
                  {contentForm.sidebarCards[0]?.link}
                </DefaultText>
              </AdminCard>
            ) : null}
            </ScrollView>
          </View>

          <View style={styles.mainColumn}>
            {statusMessage ? (
              <View style={styles.statusBanner}>
                <DefaultText style={styles.statusBannerText}>{statusMessage}</DefaultText>
                <Pressable onPress={() => setStatusMessage('')}>
                  <DefaultText style={styles.statusBannerAction}>Dismiss</DefaultText>
                </Pressable>
              </View>
            ) : null}
            {tab === 'overview' ? (
              <View style={styles.sectionBlock}>
                <SectionHeroBand
                  eyebrow="Overview"
                  title="System health at a glance"
                  body="A denser command summary for growth, moderation, verification, and content readiness without jumping through every tab."
                  accentColor={accentColor}
                  stats={[
                    { label: 'Members', value: stats?.total_users || 0, tone: '#8f7bff' },
                    { label: 'Verified', value: stats?.verified_users || 0, tone: accentColor },
                    { label: 'Open risks', value: openRiskCount, tone: '#ff7b72' },
                    { label: 'Queue', value: pendingVerificationCount, tone: '#ffd166' },
                  ]}
                />
                <PanelSection
                  title="System snapshot"
                  eyebrow="Operations"
                  right={statsLoading ? <ActivityIndicator color={accentColor} /> : null}
                >
                  {statsError ? <DefaultText style={styles.errorText}>{statsError}</DefaultText> : null}
                  <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null]}>
                    <AdminCard style={[styles.chartCard, !isTablet ? styles.fullWidthCard : null]}>
                      <DefaultText style={styles.cardTitle}>Network momentum</DefaultText>
                      <DefaultText style={styles.mutedText}>
                        A compact read across member count, active usage, verified access, and operational coverage.
                      </DefaultText>
                      <SparklineChart
                        values={[
                          stats?.total_users || 0,
                          stats?.active_users || 0,
                          stats?.verified_users || 0,
                          questions.length,
                          steps.length,
                          referrals.length,
                          antiabuseFlags.filter((flag) => flag.status === 'open').length,
                        ]}
                        colors={[accentColor, '#1f7a8c']}
                      />
                      <SegmentedBar
                        items={[
                          { label: 'Verified', value: stats?.verified_users || 0, color: accentColor },
                          { label: 'Active', value: stats?.active_users || 0, color: '#1f7a8c' },
                          { label: 'Pending reviews', value: verificationReviews.length, color: '#ff9f1c' },
                          { label: 'Open risks', value: antiabuseFlags.filter((flag) => flag.status === 'open').length, color: '#d64545' },
                        ]}
                      />
                    </AdminCard>

                    <AdminCard style={[styles.chartCard, !isTablet ? styles.fullWidthCard : null]}>
                      <DefaultText style={styles.cardTitle}>Moderation pulse</DefaultText>
                      <DefaultText style={styles.mutedText}>
                        Keep the operation readable at a glance instead of buried across tabs.
                      </DefaultText>
                      <View style={styles.metricGrid}>
                        {[
                          { label: 'Total users', value: stats?.total_users || 0, tone: '#4b2aad' },
                          { label: 'Active users', value: stats?.active_users || 0, tone: '#1f7a8c' },
                          { label: 'Verified users', value: stats?.verified_users || 0, tone: accentColor },
                          { label: 'Question bank', value: questions.length, tone: '#ff9f1c' },
                          { label: 'Open risk signals', value: antiabuseFlags.filter((flag) => flag.status === 'open').length, tone: '#d64545' },
                          { label: 'External reports', value: externalReports.length, tone: '#2a9d8f' },
                        ].map((item) => (
                          <View key={item.label} style={[styles.metricTile, { borderColor: `${item.tone}30` }]}>
                            <View style={[styles.metricDot, { backgroundColor: item.tone }]} />
                            <DefaultText style={styles.metricLabel}>{item.label}</DefaultText>
                            <DefaultText style={styles.metricValue}>{item.value}</DefaultText>
                          </View>
                        ))}
                      </View>
                    </AdminCard>
                  </View>
                </PanelSection>

                <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null]}>
                  <AdminCard style={[styles.infoCard, !isTablet ? styles.fullWidthCard : null]}>
                    <DefaultText style={styles.cardTitle}>Command center</DefaultText>
                    <DefaultText style={styles.mutedText}>
                      This workspace now keeps navigation, oversight, moderation, content, and trust controls in a tighter system so mobile and desktop both feel intentional instead of sprawling.
                    </DefaultText>
                  </AdminCard>
                  <AdminCard style={[styles.infoCard, !isTablet ? styles.fullWidthCard : null]}>
                    <DefaultText style={styles.cardTitle}>Fast access areas</DefaultText>
                    <DefaultText style={styles.mutedText}>
                      Users, verification, questions, onboarding, rail content, reports, safety signals, settings, and referrals all stay in one responsive shell without changing the underlying data model.
                    </DefaultText>
                  </AdminCard>
                </View>
              </View>
            ) : null}

            {tab === 'users' ? (
              <View style={styles.sectionBlock}>
                <PanelSection
                  title="Users and moderation"
                  eyebrow="People ops"
                  right={usersLoading || userActionLoading ? <ActivityIndicator color={accentColor} /> : null}
                >
                  {usersError ? <DefaultText style={styles.errorText}>{usersError}</DefaultText> : null}
                  <SectionHeroBand
                    eyebrow="Users"
                    title="Identity, access, and trust in one workspace"
                    body="Keep the people directory compact until you need detail, then open a focused moderation and profile-editing surface."
                    accentColor={accentColor}
                    stats={[
                      { label: 'Visible users', value: users.length, tone: '#8f7bff' },
                      { label: 'Active', value: activeUsersCount, tone: '#43aa8b' },
                      { label: 'Paused', value: pausedUsersCount, tone: '#ffd166' },
                      { label: 'Blocked', value: blockedUsersCount, tone: '#ff7b72' },
                    ]}
                  />

                    <View style={[styles.userWorkspace, useSplitLayout ? styles.userWorkspaceDesktop : null]}>
                    <AdminCard style={[styles.userListCard, useSplitLayout ? styles.userListCardDesktop : null]}>
                      <View style={styles.cardHeaderRow}>
                        <View>
                          <DefaultText style={styles.cardTitle}>People</DefaultText>
                          <DefaultText style={styles.mutedText}>
                            Showing {pagedUsers.length} of {filteredUsers.length}
                          </DefaultText>
                        </View>
                      </View>
                      <Input
                        value={userSearchQuery}
                        onChangeText={setUserSearchQuery}
                        placeholder="Search users by name, email, location, or congregation"
                      />
                      <View style={styles.controlToolbar}>
                        <View style={styles.compactDropdownWrap}>
                          <DropDownPicker
                            open={usersPageSizeOpen}
                            value={usersPerPage}
                            items={PAGE_SIZE_OPTIONS.map((size) => ({ label: `${size} per page`, value: size }))}
                            setOpen={setUsersPageSizeOpen}
                            setValue={(callback) => {
                              const nextSize = callback(usersPerPage);
                              setUsersPerPage(nextSize);
                              setUserPage(1);
                            }}
                            style={styles.compactDropdown}
                            dropDownContainerStyle={styles.compactDropdownMenu}
                            listMode="SCROLLVIEW"
                            zIndex={2600}
                            zIndexInverse={900}
                          />
                        </View>
                      </View>
                      <ScrollView style={styles.listScrollArea} contentContainerStyle={styles.userList}>
                        {!pagedUsers.length ? (
                          <DefaultText style={styles.emptyState}>
                            No users match that search yet.
                          </DefaultText>
                        ) : null}
                        {pagedUsers.map((user) => (
                          <Pressable
                            key={user.id}
                            onPress={() => loadSelectedUser(user.id)}
                            style={[
                              styles.userListItem,
                              selectedUser?.id === user.id ? [styles.userListItemActive, { borderColor: accentColor }] : null,
                            ]}
                          >
                            <View style={styles.userListTop}>
                              <DefaultText style={styles.userName}>{user.name}</DefaultText>
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                {((user.pending_photo_review_count || 0) > 0 || user.has_pending_selfie_review || (user.pending_verification_asset_count || 0) > 0) ? (
                                  <View style={[styles.navBadge, { backgroundColor: '#d97706' }]}>
                                    <DefaultText style={styles.navBadgeText}>
                                      {(user.pending_photo_review_count || 0) + (user.pending_verification_asset_count || 0) + (user.has_pending_selfie_review ? 1 : 0)}
                                    </DefaultText>
                                  </View>
                                ) : null}
                                <StatusPill active={user.activated} label={user.activated ? 'Active' : 'Suspended'} />
                              </View>
                            </View>
                            <DefaultText style={styles.userMetaText}>{user.email}</DefaultText>
                            <DefaultText style={styles.userMetaText}>
                              {user.location || 'No location'} • {user.photo_count || 0} photos
                            </DefaultText>
                            {((user.pending_photo_review_count || 0) > 0 || user.has_pending_selfie_review || (user.pending_verification_asset_count || 0) > 0) ? (
                              <DefaultText style={[styles.resultMeta, { color: '#b45309' }]}>
                                Needs review: {user.pending_photo_review_count || 0} profile photo{(user.pending_photo_review_count || 0) === 1 ? '' : 's'}
                                {user.has_pending_selfie_review ? ' • selfie' : ''}
                                {(user.pending_verification_asset_count || 0) > 0 ? ` • ${user.pending_verification_asset_count} document${(user.pending_verification_asset_count || 0) === 1 ? '' : 's'}` : ''}
                              </DefaultText>
                            ) : null}
                          </Pressable>
                        ))}
                      </ScrollView>
                      <View style={styles.paginationRow}>
                        <ButtonWithCenteredText onPress={() => setUserPage(Math.max(1, userPage - 1))} secondary textColor={appTheme.secondaryColor}>
                          Prev
                        </ButtonWithCenteredText>
                        <View style={styles.pageNumberRow}>
                          {visibleUserNumbers.map((page, index) => {
                            const previousPage = visibleUserNumbers[index - 1];
                            const showEllipsis = previousPage && page - previousPage > 1;

                            return (
                              <View key={`user-page-${page}`} style={styles.pageNumberItem}>
                                {showEllipsis ? (
                                  <DefaultText style={styles.pageEllipsis}>...</DefaultText>
                                ) : null}
                                <Pressable
                                  onPress={() => setUserPage(page)}
                                  style={[
                                    styles.pageNumberPill,
                                    userPage === page ? [styles.pageNumberPillActive, { borderColor: accentColor, backgroundColor: accentColor }] : null,
                                  ]}
                                >
                                  <DefaultText
                                    style={[
                                      styles.pageNumberText,
                                      userPage === page ? styles.pageNumberTextActive : null,
                                    ]}
                                  >
                                    {page}
                                  </DefaultText>
                                </Pressable>
                              </View>
                            );
                          })}
                        </View>
                        <ButtonWithCenteredText onPress={() => setUserPage(Math.min(totalUserPages, userPage + 1))} secondary textColor={appTheme.secondaryColor}>
                          Next
                        </ButtonWithCenteredText>
                      </View>

                      <View style={styles.cardDivider} />
                      <DefaultText style={styles.cardTitle}>Create user</DefaultText>
                      <FieldLabel>Name</FieldLabel>
                      <Input value={createForm.name} onChangeText={(text: string) => setCreateForm({ ...createForm, name: text })} />
                      <FieldLabel>Email</FieldLabel>
                      <Input value={createForm.email} onChangeText={(text: string) => setCreateForm({ ...createForm, email: text })} />
                      <FieldLabel>About</FieldLabel>
                      <Input
                        value={createForm.about}
                        onChangeText={(text: string) => setCreateForm({ ...createForm, about: text })}
                        multiline
                      />
                      <ButtonWithCenteredText onPress={handleCreateUser} backgroundColor={accentColor} textColor="#fff">
                        Create user
                      </ButtonWithCenteredText>
                    </AdminCard>

                    <View style={[styles.userDetailColumn, useSplitLayout ? styles.userDetailColumnDesktop : null]}>
                      <AdminCard style={styles.userEditorCard}>
                        <View style={styles.cardHeaderRow}>
                          <View>
                            <DefaultText style={styles.cardTitle}>Selected user</DefaultText>
                            <DefaultText style={styles.mutedText}>
                              Verify profile data, assign congregation, and moderate photos.
                            </DefaultText>
                          </View>
                          {userDetailLoading ? <ActivityIndicator color={accentColor} /> : null}
                        </View>

                        {!selectedUser ? (
                          <DefaultText style={styles.emptyState}>
                            Pick a user from the list to inspect their profile in detail.
                          </DefaultText>
                        ) : (
                          <>
                            <FoldSection
                              title="Identity and profile"
                              caption="Core identity fields, dates, and biography."
                              open={adminViewState.userIdentity}
                              onToggle={() => setAdminViewState((current) => ({ ...current, userIdentity: !current.userIdentity }))}
                            >
                            <View style={styles.formGrid}>
                              <View style={styles.formField}>
                                <FieldLabel>Name</FieldLabel>
                                <Input
                                  value={selectedUser.name}
                                  onChangeText={(text: string) => setSelectedUser({ ...selectedUser, name: text })}
                                />
                              </View>
                              <View style={styles.formField}>
                                <FieldLabel>Email</FieldLabel>
                                <Input
                                  value={selectedUser.email}
                                  onChangeText={(text: string) => setSelectedUser({ ...selectedUser, email: text })}
                                />
                              </View>
                            </View>

                            <View style={styles.formGrid}>
                              <View style={styles.formField}>
                                <FieldLabel>Gender</FieldLabel>
                                <View style={styles.selectorRow}>
                                  {['Man', 'Woman'].map((value) => (
                                    <Pressable
                                      key={value}
                                      onPress={() => setSelectedUser({ ...selectedUser, gender: value })}
                                      style={[
                                        styles.selectorPill,
                                        (selectedUser.gender || '') === value ? { backgroundColor: accentColor, borderColor: accentColor } : null,
                                      ]}
                                    >
                                      <DefaultText
                                        style={[
                                          styles.selectorPillText,
                                          (selectedUser.gender || '') === value ? { color: '#fff' } : null,
                                        ]}
                                      >
                                        {value}
                                      </DefaultText>
                                    </Pressable>
                                  ))}
                                </View>
                              </View>
                            </View>

                            <View style={styles.formGrid}>
                              <View style={styles.formField}>
                                <FieldLabel>Birth date</FieldLabel>
                                <Input
                                  value={selectedUser.date_of_birth || ''}
                                  onChangeText={(text: string) => setSelectedUser({ ...selectedUser, date_of_birth: text })}
                                  placeholder="YYYY-MM-DD"
                                />
                              </View>
                              <View style={styles.formField}>
                                <FieldLabel>Baptism date</FieldLabel>
                                <Input
                                  value={selectedUser.baptism_date || ''}
                                  onChangeText={(text: string) => setSelectedUser({ ...selectedUser, baptism_date: text })}
                                  placeholder="YYYY-MM-DD"
                                />
                              </View>
                            </View>

                            <View style={styles.formGrid}>
                              <View style={styles.formField}>
                                <FieldLabel>Country of birth</FieldLabel>
                                <Input
                                  value={selectedUser.country_of_birth || ''}
                                  onChangeText={(text: string) => setSelectedUser({ ...selectedUser, country_of_birth: text })}
                                  placeholder="Country of birth"
                                />
                              </View>
                              <View style={styles.formField}>
                                <FieldLabel>Pioneer</FieldLabel>
                                <View style={styles.selectorRow}>
                                  {[
                                    ['Auxiliary until further notice', 'Auxiliary until further notice'],
                                    ['Auxiliary during', 'Auxiliary during'],
                                    ['Permanent', 'Permanent'],
                                    ['No', 'No'],
                                  ].map(([value, label]) => (
                                    <Pressable
                                      key={value}
                                      onPress={() => setSelectedUser({ ...selectedUser, pioneer_status: value })}
                                      style={[
                                        styles.selectorPill,
                                        (selectedUser.pioneer_status || 'No') === value ? { backgroundColor: accentColor, borderColor: accentColor } : null,
                                      ]}
                                    >
                                      <DefaultText
                                        style={[
                                          styles.selectorPillText,
                                          (selectedUser.pioneer_status || 'No') === value ? { color: '#fff' } : null,
                                        ]}
                                      >
                                        {label}
                                      </DefaultText>
                                    </Pressable>
                                  ))}
                                </View>
                              </View>
                            </View>

                            <FieldLabel>About</FieldLabel>
                            <Input
                              value={selectedUser.about || ''}
                              onChangeText={(text: string) => setSelectedUser({ ...selectedUser, about: text })}
                              multiline
                            />

                            <View style={styles.infoGrid}>
                              <AdminCard style={styles.infoMiniCard}>
                                <DefaultText style={styles.infoMiniLabel}>Location</DefaultText>
                                <DefaultText style={styles.infoMiniValue}>{selectedUser.location || 'Unknown'}</DefaultText>
                              </AdminCard>
                              <AdminCard style={styles.infoMiniCard}>
                                <DefaultText style={styles.infoMiniLabel}>Last sign in</DefaultText>
                                <DefaultText style={styles.infoMiniValue}>{formatDate(selectedUser.sign_in_time)}</DefaultText>
                              </AdminCard>
                              <AdminCard style={styles.infoMiniCard}>
                                <DefaultText style={styles.infoMiniLabel}>Verification level</DefaultText>
                                <DefaultText style={styles.infoMiniValue}>{selectedUser.verification_level_id || 0}</DefaultText>
                              </AdminCard>
                              <AdminCard style={styles.infoMiniCard}>
                                <DefaultText style={styles.infoMiniLabel}>Trust score</DefaultText>
                                <DefaultText style={styles.infoMiniValue}>{selectedUser.trust_score ?? 0}</DefaultText>
                                <DefaultText style={styles.resultMeta}>{selectedUser.trust_level || 'unknown'}</DefaultText>
                              </AdminCard>
                            </View>
                            {((selectedUser.pending_photo_review_count || 0) > 0 || selectedUser.has_pending_selfie_review || (selectedUser.pending_verification_asset_count || 0) > 0) ? (
                              <AdminCard style={[styles.readonlyNoteCard, { marginTop: 12, borderColor: '#fbbf24', backgroundColor: '#fff7ed' }]}>
                                <DefaultText style={[styles.readonlyNoteTitle, { color: '#92400e' }]}>Photo review attention</DefaultText>
                                <DefaultText style={[styles.readonlyNoteBody, { color: '#9a3412' }]}>
                                  {(selectedUser.pending_photo_review_count || 0) > 0
                                    ? `${selectedUser.pending_photo_review_count} profile photo${(selectedUser.pending_photo_review_count || 0) === 1 ? '' : 's'} still need admin verification. `
                                    : ''}
                                  {selectedUser.has_pending_selfie_review
                                    ? 'A fresh verification selfie is waiting in the review queue. '
                                    : ''}
                                  {(selectedUser.pending_verification_asset_count || 0) > 0
                                    ? `${selectedUser.pending_verification_asset_count} supporting document${(selectedUser.pending_verification_asset_count || 0) === 1 ? '' : 's'} are also waiting.`
                                    : ''}
                                </DefaultText>
                              </AdminCard>
                            ) : null}
                            </FoldSection>

                            <FoldSection
                              title="Access and moderation"
                              caption="Lifecycle state, moderation signals, and verification toggles."
                              open={adminViewState.userAccess}
                              onToggle={() => setAdminViewState((current) => ({ ...current, userAccess: !current.userAccess }))}
                            >
                            <View style={styles.formGrid}>
                              <View style={styles.formField}>
                                <FieldLabel>Profile status</FieldLabel>
                                <View style={styles.selectorRow}>
                                  {[
                                    ['active', 'Active'],
                                    ['paused', 'Paused'],
                                    ['serious', 'Serious connection'],
                                  ].map(([value, label]) => (
                                    <Pressable
                                      key={value}
                                      onPress={() => setSelectedUser({ ...selectedUser, profile_status: value as AdminUser['profile_status'] })}
                                      style={[
                                        styles.selectorPill,
                                        (selectedUser.profile_status || 'active') === value ? { backgroundColor: accentColor, borderColor: accentColor } : null,
                                      ]}
                                    >
                                      <DefaultText
                                        style={[
                                          styles.selectorPillText,
                                          (selectedUser.profile_status || 'active') === value ? { color: '#fff' } : null,
                                        ]}
                                      >
                                        {label}
                                      </DefaultText>
                                    </Pressable>
                                  ))}
                                </View>
                                <DefaultText style={styles.mutedText}>
                                  Active keeps the profile visible. Paused hides it temporarily. Serious connection hides discovery while the user focuses on one relationship.
                                </DefaultText>
                              </View>
                              <View style={styles.formField}>
                                <FieldLabel>Waitlist status</FieldLabel>
                                <View style={styles.selectorRow}>
                                  {[
                                    ['active', 'Active'],
                                    ['pending', 'Pending review'],
                                    ['blocked', 'Blocked'],
                                  ].map(([value, label]) => (
                                    <Pressable
                                      key={value}
                                      onPress={() => setSelectedUser({ ...selectedUser, waitlist_status: value as AdminUser['waitlist_status'] })}
                                      style={[
                                        styles.selectorPill,
                                        (selectedUser.waitlist_status || 'active') === value ? { backgroundColor: accentColor, borderColor: accentColor } : null,
                                      ]}
                                    >
                                      <DefaultText
                                        style={[
                                          styles.selectorPillText,
                                          (selectedUser.waitlist_status || 'active') === value ? { color: '#fff' } : null,
                                        ]}
                                      >
                                        {label}
                                      </DefaultText>
                                    </Pressable>
                                  ))}
                                </View>
                                <DefaultText style={styles.mutedText}>
                                  Active grants normal access. Pending review keeps the account waiting for admin approval. Blocked keeps the account out of the network until resolved.
                                </DefaultText>
                              </View>
                            </View>
                            <FieldLabel>Waitlist note</FieldLabel>
                            <Input
                              value={selectedUser.waitlist_note || ''}
                              onChangeText={(text: string) => setSelectedUser({ ...selectedUser, waitlist_note: text })}
                              multiline
                            />

                            <View style={styles.cardDivider} />
                            <DefaultText style={styles.cardTitle}>Moderation signals</DefaultText>
                            {!selectedUser.report_reasons?.length ? (
                              <DefaultText style={styles.mutedText}>
                                No stored report reasons on this account yet.
                              </DefaultText>
                            ) : (
                              <View style={styles.selectorRow}>
                                {selectedUser.report_reasons.map((reason, index) => (
                                  <View key={`${reason}-${index}`} style={styles.selectorPill}>
                                    <DefaultText style={styles.selectorPillText}>{reason}</DefaultText>
                                  </View>
                                ))}
                              </View>
                            )}

                            <View style={styles.toggleGrid}>
                              <BooleanToggle
                                label="Gender verified"
                                value={!!selectedUser.verified_gender}
                                onToggle={() => setSelectedUser({ ...selectedUser, verified_gender: !selectedUser.verified_gender })}
                              />
                              <BooleanToggle
                                label="Age verified"
                                value={!!selectedUser.verified_age}
                                onToggle={() => setSelectedUser({ ...selectedUser, verified_age: !selectedUser.verified_age })}
                              />
                              <BooleanToggle
                                label="Ethnicity verified"
                                value={!!selectedUser.verified_ethnicity}
                                onToggle={() => setSelectedUser({ ...selectedUser, verified_ethnicity: !selectedUser.verified_ethnicity })}
                              />
                              <BooleanToggle
                                label="Account active"
                                value={!!selectedUser.activated}
                                onToggle={() => setSelectedUser({ ...selectedUser, activated: !selectedUser.activated })}
                              />
                            </View>
                            </FoldSection>

                            <View style={styles.cardDivider} />
                            <FoldSection
                              title="Congregation assignment"
                              caption="Search and assign a congregation only when needed."
                              open={adminViewState.userCongregation}
                              onToggle={() => setAdminViewState((current) => ({ ...current, userCongregation: !current.userCongregation }))}
                            >
                            <DefaultText style={styles.cardTitle}>Congregation</DefaultText>
                            <AdminCard style={styles.congregationCard}>
                              <DefaultText style={styles.congregationTitle}>
                                {selectedUser.congregation_name || 'No congregation selected'}
                              </DefaultText>
                              <DefaultText style={styles.mutedText}>
                                Search by congregation name, language, or address and save the match.
                              </DefaultText>
                            </AdminCard>

                            <View style={styles.searchRow}>
                              <Input
                                value={congregationQuery}
                                onChangeText={setCongregationQuery}
                                style={styles.flexInput}
                                placeholder="Search congregations"
                              />
                              <View style={styles.searchButton}>
                                <ButtonWithCenteredText onPress={searchCongregations} backgroundColor={accentColor} textColor="#fff">
                                  Search
                                </ButtonWithCenteredText>
                              </View>
                            </View>
                            {congregationLoading ? <ActivityIndicator color={accentColor} /> : null}
                            {congregationError ? <DefaultText style={styles.errorText}>{congregationError}</DefaultText> : null}
                            {!!congregationResults.length && (
                              <View style={styles.resultGrid}>
                                {congregationResults.map((item) => (
                                  <Pressable
                                    key={item.id}
                                    onPress={() => setSelectedUser({
                                      ...selectedUser,
                                      congregation_id: item.id,
                                      congregation_name: item.name,
                                    })}
                                    style={styles.resultCard}
                                  >
                                    <DefaultText style={styles.resultTitle}>{item.name}</DefaultText>
                                    {item.language_name ? <DefaultText style={styles.resultMeta}>Language: {item.language_name}</DefaultText> : null}
                                    {item.address ? <DefaultText style={styles.resultMeta}>Address: {item.address}</DefaultText> : null}
                                  </Pressable>
                                ))}
                              </View>
                            )}
                            </FoldSection>

                            <View style={styles.cardDivider} />
                            <FoldSection
                              title="Photo moderation"
                              caption="Review and remove uploaded photos without keeping them open all the time."
                              open={adminViewState.userPhotos}
                              onToggle={() => setAdminViewState((current) => ({ ...current, userPhotos: !current.userPhotos }))}
                            >
                            <DefaultText style={styles.cardTitle}>Photos</DefaultText>
                            {!userPhotos.length ? (
                              <DefaultText style={styles.emptyState}>No uploaded photos for this user.</DefaultText>
                            ) : (
                              <View style={styles.photoGrid}>
                                {userPhotos.map((photo) => (
                                  <AdminCard key={photo.uuid} style={styles.photoCard}>
                                    <Image source={{ uri: photo.photo_url }} style={styles.photoImage} resizeMode="cover" />
                                    <DefaultText style={styles.photoMeta}>Position {photo.position + 1}</DefaultText>
                                    <DefaultText style={styles.photoMeta}>
                                      {photo.verified ? 'Verified photo' : 'Pending verification'}
                                    </DefaultText>
                                    {!photo.verified ? (
                                      <ButtonWithCenteredText
                                        onPress={() => handleVerifyPhoto(photo.uuid)}
                                        backgroundColor={accentColor}
                                        textColor="#fff"
                                      >
                                        Verify photo
                                      </ButtonWithCenteredText>
                                    ) : null}
                                    <ButtonWithCenteredText
                                      onPress={() => handleDeletePhoto(photo.uuid)}
                                      backgroundColor="#d64545"
                                      textColor="#fff"
                                    >
                                      Delete photo
                                    </ButtonWithCenteredText>
                                  </AdminCard>
                                ))}
                              </View>
                            )}
                            </FoldSection>

                            <View style={styles.actionRow}>
                              <ButtonWithCenteredText onPress={handleSaveUser} backgroundColor={accentColor} textColor="#fff">
                                Save user
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={handleDeactivateUser} backgroundColor="#d64545" textColor="#fff">
                                Suspend user
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={handleActivateUser} secondary textColor={appTheme.secondaryColor}>
                                Restore user
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={handleHardBanUser} backgroundColor="#7a1f3d" textColor="#fff">
                                Hard ban
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={handleHardDeleteUser} backgroundColor="#151217" textColor="#fff">
                                Hard delete
                              </ButtonWithCenteredText>
                            </View>
                            <DefaultText style={styles.moderationHint}>
                              Suspend keeps the account in place but inactive. Hard ban keeps the record and blocks the same user from re-entering. Hard delete removes the account data completely.
                            </DefaultText>
                          </>
                        )}
                      </AdminCard>
                    </View>
                  </View>
                </PanelSection>
              </View>
            ) : null}

            {tab === 'verification' ? (
              <PanelSection
                title="Verification review queue"
                eyebrow="Manual approval"
                right={verificationLoading || verificationActionLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                {verificationError ? <DefaultText style={styles.errorText}>{verificationError}</DefaultText> : null}
                <SectionHeroBand
                  eyebrow="Verification"
                  title="Manual review with visual context first"
                  body="Queue review, supporting documents, profile photos, and final decisions are condensed into a cleaner verification desk."
                  accentColor={accentColor}
                  stats={[
                    { label: 'Requests', value: verificationReviews.length, tone: '#8f7bff' },
                    { label: 'Pending', value: pendingVerificationCount, tone: '#ffd166' },
                    { label: 'Approved', value: approvedVerificationCount, tone: '#43aa8b' },
                    { label: 'Documents', value: totalVerificationDocs, tone: accentColor },
                  ]}
                />

                <View style={[
                  styles.verificationWorkspace,
                  useVerificationSplit ? styles.verificationWorkspaceDesktop : null,
                  !useVerificationSplit ? styles.verificationWorkspaceStack : null,
                ]}>
                  <AdminCard style={[styles.verificationQueueCard, useVerificationSplit ? styles.verificationQueueCardDesktop : styles.fullWidthCard]}>
                    <FoldSection
                      title="Queue"
                      caption="Pending and processed requests."
                      open={adminViewState.verificationQueue}
                      onToggle={() => setAdminViewState((current) => ({ ...current, verificationQueue: !current.verificationQueue }))}
                    >
                    {!verificationReviews.length ? (
                      <DefaultText style={styles.emptyState}>No verification requests yet.</DefaultText>
                    ) : null}
                    <View style={styles.verificationQueueList}>
                      {verificationReviews.map((review) => (
                        <Pressable
                          key={review.id}
                          onPress={() => loadVerificationReview(review.id)}
                          style={[
                            styles.questionRow,
                            selectedVerificationReview?.id === review.id ? [styles.questionRowActive, { borderColor: accentColor }] : null,
                          ]}
                        >
                          <View style={styles.cardHeaderRow}>
                            <DefaultText style={styles.resultTitle}>{review.name || `User #${review.person_id}`}</DefaultText>
                            <DefaultText style={styles.resultMeta}>{review.asset_count || 0} docs</DefaultText>
                          </View>
                          <DefaultText style={styles.resultMeta}>{review.email || 'No email recorded'}</DefaultText>
                          <View style={styles.selectorRow}>
                            <View style={styles.selectorPill}>
                              <DefaultText style={styles.selectorPillText}>Review {review.admin_status}</DefaultText>
                            </View>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                    </FoldSection>
                  </AdminCard>

                  <AdminCard style={[styles.verificationDetailCard, useVerificationSplit ? styles.verificationDetailCardDesktop : styles.fullWidthCard]}>
                    <FoldSection
                      title="Review detail"
                      caption="Selfie, documents, profile photos, and final decision."
                      open={adminViewState.verificationDetail}
                      onToggle={() => setAdminViewState((current) => ({ ...current, verificationDetail: !current.verificationDetail }))}
                    >
                    {!selectedVerificationReview ? (
                      <View style={styles.verificationEmptyState}>
                        <DefaultText style={styles.verificationEmptyTitle}>
                          Select a request to open the review desk
                        </DefaultText>
                        <DefaultText style={styles.emptyState}>
                          The selected request will show the selfie, uploaded documents, profile photos, and the final approval controls here.
                        </DefaultText>
                      </View>
                    ) : (
                      <>
                        <View style={styles.infoGrid}>
                          <AdminCard style={styles.infoMiniCard}>
                            <DefaultText style={styles.infoMiniLabel}>User</DefaultText>
                            <DefaultText style={styles.infoMiniValue}>{selectedVerificationReview.name || `#${selectedVerificationReview.person_id}`}</DefaultText>
                          </AdminCard>
                          <AdminCard style={styles.infoMiniCard}>
                            <DefaultText style={styles.infoMiniLabel}>Review status</DefaultText>
                            <DefaultText style={styles.infoMiniValue}>{selectedVerificationReview.admin_status}</DefaultText>
                          </AdminCard>
                        </View>

                        {selectedVerificationReview.selfie_photo_url ? (
                          <>
                            <DefaultText style={styles.cardTitle}>Selfie evidence</DefaultText>
                            <AdminCard style={styles.photoCard}>
                              <Pressable
                                onPress={() => setMediaPreview({
                                  uri: selectedVerificationReview.selfie_photo_url || '',
                                  title: 'Selfie evidence',
                                  caption: selectedVerificationReview.name || selectedVerificationReview.email || '',
                                })}
                              >
                                <Image
                                  source={{ uri: selectedVerificationReview.selfie_photo_url }}
                                  style={styles.verificationHeroImage}
                                  resizeMode="cover"
                                />
                              </Pressable>
                              {!verificationReviewLocked ? (
                                <ButtonWithCenteredText onPress={handleDeleteVerificationSelfie} backgroundColor="#d64545" textColor="#fff">
                                  Remove selfie
                                </ButtonWithCenteredText>
                              ) : null}
                            </AdminCard>
                          </>
                        ) : null}

                        <View style={styles.cardDivider} />
                        <DefaultText style={styles.cardTitle}>Supporting documents</DefaultText>
                        {!selectedVerificationReview.assets?.length ? (
                          <DefaultText style={styles.emptyState}>No extra documents uploaded for this request.</DefaultText>
                        ) : (
                          <View style={styles.photoGrid}>
                            {selectedVerificationReview.assets.map((asset) => (
                              <AdminCard key={asset.id} style={styles.photoCard}>
                                <Pressable
                                  onPress={() => setMediaPreview({
                                    uri: asset.photo_url,
                                    title: asset.kind,
                                    caption: asset.label,
                                  })}
                                >
                                  <Image source={{ uri: asset.photo_url }} style={styles.photoImage} resizeMode="cover" />
                                </Pressable>
                                <DefaultText style={styles.photoMeta}>{asset.kind}</DefaultText>
                                <DefaultText style={styles.photoMeta}>
                                  {asset.verified ? 'Checked document' : 'Pending document check'}
                                </DefaultText>
                                {asset.label ? <DefaultText style={styles.photoMeta}>{asset.label}</DefaultText> : null}
                                {!verificationReviewLocked && !asset.verified ? (
                                  <ButtonWithCenteredText
                                    onPress={() => handleVerifyVerificationAsset(asset.id)}
                                    backgroundColor={accentColor}
                                    textColor="#fff"
                                  >
                                    Verify document
                                  </ButtonWithCenteredText>
                                ) : null}
                                {!verificationReviewLocked ? (
                                  <ButtonWithCenteredText
                                    onPress={() => handleDeleteVerificationAsset(asset.id)}
                                    backgroundColor="#d64545"
                                    textColor="#fff"
                                  >
                                    Remove document
                                  </ButtonWithCenteredText>
                                ) : null}
                              </AdminCard>
                            ))}
                          </View>
                        )}

                        <View style={styles.cardDivider} />
                        <DefaultText style={styles.cardTitle}>Profile photos</DefaultText>
                        {!userPhotos.length ? (
                          <DefaultText style={styles.emptyState}>This user has no profile photos yet.</DefaultText>
                        ) : (
                          <View style={styles.photoGrid}>
                            {userPhotos.map((photo) => (
                              <AdminCard key={photo.uuid} style={styles.photoCard}>
                                <Pressable
                                  onPress={() => setMediaPreview({
                                    uri: photo.photo_url,
                                    title: `Profile photo ${photo.position + 1}`,
                                    caption: photo.verified ? 'Verified photo' : 'Pending verification',
                                  })}
                                >
                                  <Image source={{ uri: photo.photo_url }} style={styles.photoImage} resizeMode="cover" />
                                </Pressable>
                                <DefaultText style={styles.photoMeta}>Position {photo.position + 1}</DefaultText>
                                <DefaultText style={styles.photoMeta}>
                                  {photo.verified ? 'Verified photo' : 'Pending verification'}
                                </DefaultText>
                                {!photo.verified ? (
                                  <ButtonWithCenteredText
                                    onPress={() => handleVerifyPhoto(photo.uuid)}
                                    backgroundColor={accentColor}
                                    textColor="#fff"
                                  >
                                    Verify photo
                                  </ButtonWithCenteredText>
                                ) : null}
                                <ButtonWithCenteredText
                                  onPress={() => handleDeletePhoto(photo.uuid)}
                                  backgroundColor="#d64545"
                                  textColor="#fff"
                                >
                                  Delete photo
                                </ButtonWithCenteredText>
                              </AdminCard>
                            ))}
                          </View>
                        )}

                        <View style={styles.cardDivider} />
                        <FieldLabel>Admin decision note</FieldLabel>
                        {verificationReviewLocked ? (
                          <AdminCard style={styles.readonlyNoteCard}>
                            <DefaultText style={styles.readonlyNoteTitle}>Final decision</DefaultText>
                            <DefaultText style={styles.readonlyNoteBody}>
                              {(selectedVerificationReview.admin_message || '').trim() || 'No admin note was stored for this review.'}
                            </DefaultText>
                          </AdminCard>
                        ) : (
                          <>
                            <Input
                              value={verificationAdminNote}
                              onChangeText={setVerificationAdminNote}
                              multiline
                              placeholder="Explain what you checked, what passed, or what is still missing."
                            />

                            <View style={styles.actionRow}>
                              <ButtonWithCenteredText onPress={handleApproveVerification} backgroundColor={accentColor} textColor="#fff">
                                Approve and unlock access
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={handleRejectVerification} backgroundColor="#d64545" textColor="#fff">
                                Reject request
                              </ButtonWithCenteredText>
                            </View>
                          </>
                        )}
                      </>
                    )}
                    </FoldSection>
                  </AdminCard>
                </View>
              </PanelSection>
            ) : null}

            {tab === 'support' ? (
              <PanelSection
                title="Admin contact inbox"
                eyebrow="Support"
                right={supportThreadsLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                {supportThreadsError ? <DefaultText style={styles.errorText}>{supportThreadsError}</DefaultText> : null}
                <SectionHeroBand
                  eyebrow="Support"
                  title="User contact threads with file review built in"
                  body="Users can send admin messages with images or documents, and admins can reply from one focused queue instead of losing support work inside moderation notes."
                  accentColor={accentColor}
                  stats={[
                    { label: 'Threads', value: supportThreads.length, tone: '#8f7bff' },
                    { label: 'Unread', value: supportUnreadCount, tone: '#ffd166' },
                    { label: 'Open', value: supportThreads.filter((thread) => (thread.status || 'open') === 'open').length, tone: '#43aa8b' },
                    { label: 'Latest', value: selectedSupportThread?.name || 'Inbox', tone: accentColor },
                  ]}
                />
                <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null]}>
                  <AdminCard style={[styles.questionListCard, !isTablet ? styles.fullWidthCard : null]}>
                    <DefaultText style={styles.cardTitle}>Inbox threads</DefaultText>
                    <View style={styles.settingsList}>
                      {supportThreads.map((thread) => (
                        <Pressable
                          key={`support-${thread.person_id}`}
                          onPress={() => loadSupportThread(thread.person_id)}
                          style={[
                            styles.questionRow,
                            selectedSupportThread?.person_id === thread.person_id ? [styles.questionRowActive, { borderColor: accentColor }] : null,
                          ]}
                        >
                          <View style={styles.cardHeaderRow}>
                            <View style={{ flex: 1 }}>
                              <DefaultText style={styles.resultTitle}>{thread.name || thread.email || `User #${thread.person_id}`}</DefaultText>
                              <DefaultText style={styles.resultMeta}>{thread.email || 'No email'} • {thread.location || 'Unknown location'}</DefaultText>
                            </View>
                            {(thread.unread_count || 0) > 0 ? (
                              <View style={[styles.navBadge, { backgroundColor: accentColor }]}>
                                <DefaultText style={styles.navBadgeText}>{thread.unread_count}</DefaultText>
                              </View>
                            ) : null}
                          </View>
                          <DefaultText style={styles.mutedText}>{thread.latest_preview || 'No messages yet'}</DefaultText>
                        </Pressable>
                      ))}
                    </View>
                  </AdminCard>

                  <AdminCard style={[styles.questionEditorCard, !isTablet ? styles.fullWidthCard : null]}>
                    {!selectedSupportThread ? (
                      <DefaultText style={styles.emptyState}>Pick a user thread to read and reply.</DefaultText>
                    ) : (
                      <View style={styles.supportAdminThread}>
                        <View style={styles.infoGrid}>
                          <View style={styles.infoCell}>
                            <DefaultText style={styles.infoMiniLabel}>User</DefaultText>
                            <DefaultText style={styles.infoMiniValue}>{selectedSupportThread.name || 'Unknown user'}</DefaultText>
                            <DefaultText style={styles.resultMeta}>{selectedSupportThread.email || 'No email'}</DefaultText>
                          </View>
                          <View style={styles.infoCell}>
                            <DefaultText style={styles.infoMiniLabel}>Unread</DefaultText>
                            <DefaultText style={styles.infoMiniValue}>{selectedSupportThread.unread_count || 0}</DefaultText>
                            <DefaultText style={styles.resultMeta}>{selectedSupportThread.status || 'open'}</DefaultText>
                          </View>
                        </View>

                        <View style={styles.supportAdminMessageList}>
                          {selectedSupportThread.messages?.map((message) => (
                            <View
                              key={`admin-support-message-${message.id}`}
                              style={[
                                styles.supportAdminBubble,
                                message.sender_role === 'admin' ? styles.supportAdminBubbleAdmin : styles.supportAdminBubbleUser,
                              ]}
                            >
                              <DefaultText style={styles.supportAdminAuthor}>
                                {message.sender_role === 'admin' ? 'Admin reply' : 'User message'}
                              </DefaultText>
                              {!!message.body && (
                                <DefaultText style={styles.supportAdminText}>{message.body}</DefaultText>
                              )}
                              {message.attachment_data_url ? (
                                message.attachment_mime?.startsWith('image/') ? (
                                  <Pressable onPress={() => setMediaPreview({
                                    uri: message.attachment_data_url || '',
                                    title: message.attachment_name || 'Attachment',
                                    caption: message.attachment_mime || '',
                                  })}>
                                    <Image source={{ uri: message.attachment_data_url }} style={styles.inlinePreviewImage} resizeMode="cover" />
                                  </Pressable>
                                ) : (
                                  <DefaultText style={[styles.promoLink, { color: accentColor }]} onPress={() => Linking.openURL(message.attachment_data_url || '')}>
                                    Open {message.attachment_name || 'attachment'}
                                  </DefaultText>
                                )
                              ) : null}
                              <DefaultText style={styles.resultMeta}>{message.created_at || ''}</DefaultText>
                            </View>
                          ))}
                        </View>

                        <FieldLabel>Reply to user</FieldLabel>
                        <Input
                          value={supportReply}
                          onChangeText={setSupportReply}
                          multiline
                          placeholder="Reply with verification guidance, correction requests, or final clarification."
                        />
                        {supportAttachment ? (
                          <View style={styles.supportAttachmentSummary}>
                            <DefaultText style={styles.resultMeta}>{supportAttachment.file_name}</DefaultText>
                            <DefaultText style={[styles.promoLink, { color: accentColor }]} onPress={() => setSupportAttachment(null)}>
                              Remove
                            </DefaultText>
                          </View>
                        ) : null}
                        <View style={styles.actionRow}>
                          <ButtonWithCenteredText onPress={handlePickSupportAttachment} secondary textColor={appTheme.secondaryColor}>
                            Attach file
                          </ButtonWithCenteredText>
                          <ButtonWithCenteredText onPress={handleSendSupportReply} backgroundColor={accentColor} textColor="#fff">
                            {supportReplyLoading ? 'Sending...' : 'Send reply'}
                          </ButtonWithCenteredText>
                        </View>
                      </View>
                    )}
                  </AdminCard>
                </View>
              </PanelSection>
            ) : null}

            {tab === 'questions' ? (
              <PanelSection
                title="Q&A management"
                eyebrow="Question bank"
                right={questionsLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                {questionsError ? <DefaultText style={styles.errorText}>{questionsError}</DefaultText> : null}
                <SectionHeroBand
                  eyebrow="Q&A"
                  title="Shape the question bank without drowning in forms"
                  body="Category-aware editing, smaller paging, and better visual grouping keep the question system from feeling like raw data entry."
                  accentColor={accentColor}
                  stats={[
                    { label: 'Questions', value: questions.length, tone: '#8f7bff' },
                    { label: 'Categories', value: questionTopics.length, tone: accentColor },
                    { label: 'Visible now', value: pagedQuestions.length, tone: '#43aa8b' },
                    { label: 'Page size', value: questionsPerPage, tone: '#ffd166' },
                  ]}
                />
                {questionTopics.length ? (
                  <View style={styles.selectorRow}>
                    {questionTopics.map(([topic, count]) => (
                      <View key={`topic-${topic}`} style={[styles.selectorPill, styles.selectorPillRich]}>
                        <DefaultText style={styles.selectorPillText}>{topic} {count}</DefaultText>
                      </View>
                    ))}
                  </View>
                ) : null}
                <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null]}>
                  <AdminCard style={[styles.questionEditorCard, !isTablet ? styles.fullWidthCard : null]}>
                    <FoldSection
                      title={questionForm.id ? `Editing question #${questionForm.id}` : 'Question editor'}
                      caption="Create or refine question wording without filling the whole screen."
                      open={adminViewState.questionsEditor}
                      onToggle={() => setAdminViewState((current) => ({ ...current, questionsEditor: !current.questionsEditor }))}
                    >
                    <FieldLabel>Category</FieldLabel>
                    <View style={styles.selectorRow}>
                      {QUESTION_CATEGORIES.map((category) => (
                        <Pressable
                          key={category}
                          onPress={() => setQuestionForm({ ...questionForm, topic: category })}
                          style={[
                            styles.selectorPill,
                            questionForm.topic === category ? [styles.selectorPillActive, { borderColor: accentColor }] : null,
                          ]}
                        >
                          <DefaultText style={styles.selectorPillText}>{category}</DefaultText>
                        </Pressable>
                      ))}
                    </View>
                    <FieldLabel>Question</FieldLabel>
                    <Input
                      value={questionForm.question}
                      onChangeText={(text: string) => setQuestionForm({ ...questionForm, question: text })}
                      multiline
                    />
                    <View style={styles.actionRow}>
                      <ButtonWithCenteredText onPress={handleSaveQuestion} backgroundColor={accentColor} textColor="#fff">
                        {questionForm.id ? 'Save question' : 'Create question'}
                      </ButtonWithCenteredText>
                      {questionForm.id ? (
                        <ButtonWithCenteredText onPress={() => setQuestionForm(EMPTY_QUESTION_FORM)} secondary textColor={appTheme.secondaryColor}>
                          Clear selection
                        </ButtonWithCenteredText>
                      ) : null}
                    </View>
                    </FoldSection>
                  </AdminCard>

                  <AdminCard style={[styles.questionEditorCard, !isTablet ? styles.fullWidthCard : null]}>
                    <FoldSection
                      title="Import JSON"
                      caption="Paste a question array and load a batch in one run."
                      open={true}
                    >
                    <FieldLabel>Question JSON</FieldLabel>
                    <Input
                      value={questionImportJson}
                      onChangeText={(text: string) => setQuestionImportJson(text)}
                      multiline
                    />
                    <DefaultText style={styles.mutedText}>
                      Format: [{'{'}"question": "Your question", "topic": "Interpersonal"{'}'}]
                    </DefaultText>
                    <View style={styles.actionRow}>
                      <ButtonWithCenteredText onPress={handleImportQuestions} backgroundColor={accentColor} textColor="#fff">
                        Import questions
                      </ButtonWithCenteredText>
                    </View>
                    {questionImportFeedback ? (
                      <View
                        style={[
                          styles.inlineFeedback,
                          questionImportFeedbackTone === 'error' ? styles.inlineFeedbackError : styles.inlineFeedbackSuccess,
                        ]}
                      >
                        <DefaultText
                          style={[
                            styles.inlineFeedbackText,
                            questionImportFeedbackTone === 'error'
                              ? styles.inlineFeedbackTextError
                              : styles.inlineFeedbackTextSuccess,
                          ]}
                        >
                          {questionImportFeedback}
                        </DefaultText>
                      </View>
                    ) : null}
                    </FoldSection>
                  </AdminCard>

                  <AdminCard style={[styles.questionListCard, !isTablet ? styles.fullWidthCard : null]}>
                    <FoldSection
                      title="Question bank"
                      caption="Page through the bank, then jump into edits."
                      open={adminViewState.questionsBank}
                      onToggle={() => setAdminViewState((current) => ({ ...current, questionsBank: !current.questionsBank }))}
                    >
                    <View style={styles.controlToolbar}>
                      <View style={styles.compactDropdownWrap}>
                        <DropDownPicker
                          open={questionsPageSizeOpen}
                          value={questionsPerPage}
                          items={PAGE_SIZE_OPTIONS.map((size) => ({ label: `${size} per page`, value: size }))}
                          setOpen={setQuestionsPageSizeOpen}
                          setValue={(callback) => {
                            const nextSize = callback(questionsPerPage);
                            setQuestionsPerPage(nextSize);
                            setQuestionPage(1);
                          }}
                          style={styles.compactDropdown}
                          dropDownContainerStyle={styles.compactDropdownMenu}
                          listMode="SCROLLVIEW"
                          zIndex={2500}
                          zIndexInverse={800}
                        />
                      </View>
                      <View style={styles.bulkActionRow}>
                        <ButtonWithCenteredText onPress={togglePagedQuestionSelection} secondary textColor={appTheme.secondaryColor}>
                          {allPagedQuestionsSelected ? 'Clear page' : 'Select page'}
                        </ButtonWithCenteredText>
                        <ButtonWithCenteredText onPress={selectAllQuestions} secondary textColor={appTheme.secondaryColor}>
                          Select all
                        </ButtonWithCenteredText>
                        <ButtonWithCenteredText onPress={handleDeleteSelectedQuestions} backgroundColor="#a63b3b" textColor="#fff">
                          Delete selected
                        </ButtonWithCenteredText>
                        <ButtonWithCenteredText onPress={handleDeleteAllQuestions} backgroundColor="#7d2230" textColor="#fff">
                          Delete all
                        </ButtonWithCenteredText>
                      </View>
                    </View>
                    <ScrollView style={styles.listScrollArea} contentContainerStyle={styles.questionList}>
                      {pagedQuestions.map((item) => (
                        <Pressable
                          key={item.id}
                          onPress={() => setQuestionForm(item)}
                          style={[
                            styles.questionRow,
                            questionForm.id === item.id ? [styles.questionRowActive, { borderColor: accentColor }] : null,
                          ]}
                        >
                          <View style={styles.questionRowHeader}>
                            <Pressable
                              onPress={() => toggleQuestionSelection(item.id)}
                              style={[
                                styles.questionCheckbox,
                                selectedQuestionIds.includes(item.id)
                                  ? [styles.questionCheckboxActive, { backgroundColor: accentColor, borderColor: accentColor }]
                                  : null,
                              ]}
                            >
                              <DefaultText style={styles.questionCheckboxText}>
                                {selectedQuestionIds.includes(item.id) ? '✓' : ''}
                              </DefaultText>
                            </Pressable>
                            <View style={styles.questionRowCopy}>
                              <DefaultText style={styles.resultTitle}>{item.question}</DefaultText>
                              <DefaultText style={styles.resultMeta}>
                                {item.topic} • Yes {item.count_yes || 0} • No {item.count_no || 0}
                              </DefaultText>
                            </View>
                          </View>
                          <View style={styles.inlineActions}>
                            <ButtonWithCenteredText onPress={() => setQuestionForm(item)} secondary textColor={appTheme.secondaryColor}>
                              Edit
                            </ButtonWithCenteredText>
                            <ButtonWithCenteredText onPress={() => handleDeleteQuestion(item.id)} backgroundColor="#d64545" textColor="#fff">
                              Delete
                            </ButtonWithCenteredText>
                          </View>
                        </Pressable>
                      ))}
                    </ScrollView>
                    <View style={styles.paginationRow}>
                      <ButtonWithCenteredText onPress={() => setQuestionPage(Math.max(1, questionPage - 1))} secondary textColor={appTheme.secondaryColor}>
                        Prev
                      </ButtonWithCenteredText>
                      <View style={styles.pageNumberRow}>
                        {visibleQuestionNumbers.map((page, index) => {
                          const previousPage = visibleQuestionNumbers[index - 1];
                          const showEllipsis = previousPage && page - previousPage > 1;

                          return (
                            <View key={`question-page-${page}`} style={styles.pageNumberItem}>
                              {showEllipsis ? <DefaultText style={styles.pageEllipsis}>...</DefaultText> : null}
                              <Pressable
                                onPress={() => setQuestionPage(page)}
                                style={[
                                  styles.pageNumberPill,
                                  questionPage === page
                                    ? [styles.pageNumberPillActive, { borderColor: accentColor, backgroundColor: accentColor }]
                                    : null,
                                ]}
                              >
                                <DefaultText
                                  style={[
                                    styles.pageNumberText,
                                    questionPage === page ? styles.pageNumberTextActive : null,
                                  ]}
                                >
                                  {page}
                                </DefaultText>
                              </Pressable>
                            </View>
                          );
                        })}
                      </View>
                      <ButtonWithCenteredText onPress={() => setQuestionPage(Math.min(totalQuestionPages, questionPage + 1))} secondary textColor={appTheme.secondaryColor}>
                        Next
                      </ButtonWithCenteredText>
                    </View>
                    </FoldSection>
                  </AdminCard>
                </View>
              </PanelSection>
            ) : null}

            {tab === 'onboarding' ? (
              <PanelSection
                title="Onboarding flow"
                eyebrow="Progression"
                right={stepsLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                {stepsError ? <DefaultText style={styles.errorText}>{stepsError}</DefaultText> : null}
                <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null]}>
                  <AdminCard style={[styles.questionEditorCard, !isTablet ? styles.fullWidthCard : null]}>
                    <DefaultText style={styles.cardTitle}>Add onboarding step</DefaultText>
                    <FieldLabel>Step name</FieldLabel>
                    <Input value={stepForm.stepName} onChangeText={(text: string) => setStepForm({ ...stepForm, stepName: text })} />
                    <FieldLabel>Ordinal</FieldLabel>
                    <Input value={stepForm.ordinal} onChangeText={(text: string) => setStepForm({ ...stepForm, ordinal: text })} />
                    <BooleanToggle
                      label={stepForm.isRequired ? 'Required step' : 'Optional step'}
                      value={stepForm.isRequired}
                      onToggle={() => setStepForm({ ...stepForm, isRequired: !stepForm.isRequired })}
                    />
                    <ButtonWithCenteredText onPress={handleCreateStep} backgroundColor={accentColor} textColor="#fff">
                      Add step
                    </ButtonWithCenteredText>
                  </AdminCard>

                  <AdminCard style={[styles.questionListCard, !isTablet ? styles.fullWidthCard : null]}>
                    <DefaultText style={styles.cardTitle}>Current sequence</DefaultText>
                    {!steps.length ? (
                      <DefaultText style={styles.emptyState}>No onboarding steps found yet.</DefaultText>
                    ) : null}
                    {steps.map((step) => (
                      <View key={step.id} style={styles.stepRow}>
                        <View style={styles.stepRowText}>
                          <DefaultText style={styles.resultTitle}>{step.ordinal}. {step.step_name}</DefaultText>
                          <DefaultText style={styles.resultMeta}>
                            {step.is_required ? 'Required' : 'Optional'}
                          </DefaultText>
                        </View>
                        <View style={styles.inlineActions}>
                          <ButtonWithCenteredText onPress={() => handleToggleStep(step)} secondary textColor={appTheme.secondaryColor}>
                            Toggle
                          </ButtonWithCenteredText>
                          <ButtonWithCenteredText onPress={() => handleDeleteStep(step.id)} backgroundColor="#d64545" textColor="#fff">
                            Delete
                          </ButtonWithCenteredText>
                        </View>
                      </View>
                    ))}
                  </AdminCard>
                </View>
              </PanelSection>
            ) : null}

            {tab === 'content' ? (
              <PanelSection
                title="Branding, promo rail, and footer"
                eyebrow="Content design"
                right={settingsLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                <SectionHeroBand
                  eyebrow="Content"
                  title="Brand voice, trust copy, and promo surfaces"
                  body="This page is now meant to feel like a control studio: brand tokens, trust messaging, right-rail cards, and footer content live together with live previews."
                  accentColor={accentColor}
                  stats={[
                    { label: 'Accent', value: contentForm.accentColor || 'unset', tone: accentColor },
                    { label: 'Rail cards', value: activeSidebarCards, tone: '#8f7bff' },
                    { label: 'Reports', value: contentForm.reportCategories.length, tone: '#ffd166' },
                    { label: 'Visibility', value: contentForm.sidebarVisible ? 'On' : 'Off', tone: '#43aa8b' },
                  ]}
                />
                <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null]}>
                  <AdminCard style={[styles.contentFormCard, !isTablet ? styles.fullWidthCard : null]}>
                    <FoldSection
                      title="Branding controls"
                      caption="System identity, typography, and accent direction."
                      open={adminViewState.contentBrand}
                      onToggle={() => setAdminViewState((current) => ({ ...current, contentBrand: !current.contentBrand }))}
                    >
                    <FieldLabel>System name</FieldLabel>
                    <Input value={contentForm.systemName} onChangeText={(text: string) => setContentForm({ ...contentForm, systemName: text })} />
                    <FieldLabel>Typography</FieldLabel>
                    <View style={styles.dropdownWrapper}>
                      <DropDownPicker
                        open={fontPickerOpen}
                        value={contentForm.typography}
                        items={FONT_OPTIONS.map((font) => ({ label: font.label, value: font.label }))}
                        setOpen={setFontPickerOpen}
                        setValue={(callback) => {
                          const nextLabel = callback(contentForm.typography);
                          const nextFont = FONT_OPTIONS.find((font) => font.label === nextLabel) || FONT_OPTIONS[0];
                          setContentForm((current) => ({
                            ...current,
                            typography: nextFont.label,
                            fontFamily: nextFont.family,
                          }));
                        }}
                        placeholder="Select a font"
                        style={styles.dropdown}
                        dropDownContainerStyle={styles.dropdownMenu}
                        listMode="SCROLLVIEW"
                        zIndex={3000}
                        zIndexInverse={1000}
                      />
                    </View>
                    <DefaultText style={[styles.fontPreviewTitle, Platform.OS === 'web' ? { fontFamily: contentForm.fontFamily } : null]}>
                      {contentForm.typography}
                    </DefaultText>
                    <FieldLabel>Accent color</FieldLabel>
                    <View style={styles.colorRow}>
                      {COLOR_OPTIONS.map((color) => (
                        <Pressable
                          key={color}
                          onPress={() => setContentForm({ ...contentForm, accentColor: color })}
                          style={[
                            styles.colorSwatch,
                            { backgroundColor: color },
                            contentForm.accentColor === color ? styles.colorSwatchActive : null,
                          ]}
                        />
                      ))}
                    </View>
                    </FoldSection>

                    <View style={styles.cardDivider} />
                    <FoldSection
                      title="Welcome trust panel"
                      caption="Signup reassurance copy, bullets, and privacy signals."
                      open={adminViewState.contentWelcome}
                      onToggle={() => setAdminViewState((current) => ({ ...current, contentWelcome: !current.contentWelcome }))}
                    >
                    <DefaultText style={styles.cardTitle}>Welcome trust panel</DefaultText>
                    <DefaultText style={styles.mutedText}>
                      This is the first reassurance block people see before signup. Keep it calm, private, and serious.
                    </DefaultText>
                    <FieldLabel>Eyebrow</FieldLabel>
                    <Input
                      value={contentForm.welcomeTrust.eyebrow}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        welcomeTrust: { ...contentForm.welcomeTrust, eyebrow: text },
                      })}
                    />
                    <FieldLabel>Headline</FieldLabel>
                    <Input
                      value={contentForm.welcomeTrust.headline}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        welcomeTrust: { ...contentForm.welcomeTrust, headline: text },
                      })}
                    />
                    <FieldLabel>Body</FieldLabel>
                    <Input
                      value={contentForm.welcomeTrust.body}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        welcomeTrust: { ...contentForm.welcomeTrust, body: text },
                      })}
                      multiline
                    />
                    <FieldLabel>Trust bullets</FieldLabel>
                    <View style={styles.partnerCardList}>
                      {contentForm.welcomeTrust.bullets.map((bullet, index) => (
                        <Input
                          key={`welcome-bullet-${index}`}
                          value={bullet}
                          onChangeText={(text: string) => handleWelcomeBulletChange(index, text)}
                          placeholder={`Bullet ${index + 1}`}
                        />
                      ))}
                    </View>
                    <FieldLabel>Privacy signals</FieldLabel>
                    <View style={styles.partnerCardList}>
                      {contentForm.welcomeTrust.signals.map((signal, index) => (
                        <Input
                          key={`welcome-signal-${index}`}
                          value={signal}
                          onChangeText={(text: string) => handleWelcomeSignalChange(index, text)}
                          placeholder={`Signal ${index + 1}`}
                        />
                      ))}
                    </View>
                    </FoldSection>

                    <View style={styles.cardDivider} />
                    <FoldSection
                      title="Profile quality guidance"
                      caption="Readiness thresholds before verification and full access."
                      open={adminViewState.contentReadiness}
                      onToggle={() => setAdminViewState((current) => ({ ...current, contentReadiness: !current.contentReadiness }))}
                    >
                    <DefaultText style={styles.cardTitle}>Profile quality guidance</DefaultText>
                    <DefaultText style={styles.mutedText}>
                      These settings shape the readiness card users see before verification and full participation.
                    </DefaultText>
                    <FieldLabel>Title</FieldLabel>
                    <Input
                      value={contentForm.profileQuality.title}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        profileQuality: { ...contentForm.profileQuality, title: text },
                      })}
                    />
                    <FieldLabel>Body</FieldLabel>
                    <Input
                      value={contentForm.profileQuality.body}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        profileQuality: { ...contentForm.profileQuality, body: text },
                      })}
                      multiline
                    />
                    <View style={styles.formGrid}>
                      <View style={styles.formField}>
                        <FieldLabel>Minimum photos</FieldLabel>
                        <Input
                          value={String(contentForm.profileQuality.minPhotos)}
                          onChangeText={(text: string) => setContentForm({
                            ...contentForm,
                            profileQuality: {
                              ...contentForm.profileQuality,
                              minPhotos: Math.max(1, Number(text) || DEFAULT_PROFILE_QUALITY_CONTENT.minPhotos),
                            },
                          })}
                          keyboardType="numeric"
                        />
                      </View>
                      <View style={styles.formField}>
                        <FieldLabel>Minimum bio chars</FieldLabel>
                        <Input
                          value={String(contentForm.profileQuality.minAboutChars)}
                          onChangeText={(text: string) => setContentForm({
                            ...contentForm,
                            profileQuality: {
                              ...contentForm.profileQuality,
                              minAboutChars: Math.max(0, Number(text) || DEFAULT_PROFILE_QUALITY_CONTENT.minAboutChars),
                            },
                          })}
                          keyboardType="numeric"
                        />
                      </View>
                    </View>
                    </FoldSection>

                    <View style={styles.cardDivider} />
                    <FoldSection
                      title="Verification copy"
                      caption="All verification states, hints, and gate copy."
                      open={adminViewState.contentVerification}
                      onToggle={() => setAdminViewState((current) => ({ ...current, contentVerification: !current.contentVerification }))}
                    >
                    <DefaultText style={styles.cardTitle}>Verification copy</DefaultText>
                    <DefaultText style={styles.mutedText}>
                      Control the exact wording users see around verification, gatekeeping, and referral-limited states.
                    </DefaultText>
                    <FieldLabel>Required-state title</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.requiredTitle}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, requiredTitle: text },
                      })}
                    />
                    <FieldLabel>Optional-state title</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.optionalTitle}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, optionalTitle: text },
                      })}
                    />
                    <FieldLabel>Intro body</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.introBody}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, introBody: text },
                      })}
                      multiline
                    />
                    <FieldLabel>Start hint</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.startHint}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, startHint: text },
                      })}
                      multiline
                    />
                    <FieldLabel>Locked CTA label</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.lockedCtaLabel}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, lockedCtaLabel: text },
                      })}
                    />
                    <FieldLabel>Locked hint</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.lockedHint}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, lockedHint: text },
                      })}
                      multiline
                    />
                    <View style={styles.formGrid}>
                      <View style={styles.formField}>
                        <FieldLabel>Status: ready</FieldLabel>
                        <Input
                          value={contentForm.verificationCopy.statusGetVerified}
                          onChangeText={(text: string) => setContentForm({
                            ...contentForm,
                            verificationCopy: { ...contentForm.verificationCopy, statusGetVerified: text },
                          })}
                        />
                      </View>
                      <View style={styles.formField}>
                        <FieldLabel>Status: checking</FieldLabel>
                        <Input
                          value={contentForm.verificationCopy.statusCheckingSelfie}
                          onChangeText={(text: string) => setContentForm({
                            ...contentForm,
                            verificationCopy: { ...contentForm.verificationCopy, statusCheckingSelfie: text },
                          })}
                        />
                      </View>
                      <View style={styles.formField}>
                        <FieldLabel>Status: review</FieldLabel>
                        <Input
                          value={contentForm.verificationCopy.statusUnderReview}
                          onChangeText={(text: string) => setContentForm({
                            ...contentForm,
                            verificationCopy: { ...contentForm.verificationCopy, statusUnderReview: text },
                          })}
                        />
                      </View>
                      <View style={styles.formField}>
                        <FieldLabel>Status: verified</FieldLabel>
                        <Input
                          value={contentForm.verificationCopy.statusVerified}
                          onChangeText={(text: string) => setContentForm({
                            ...contentForm,
                            verificationCopy: { ...contentForm.verificationCopy, statusVerified: text },
                          })}
                        />
                      </View>
                    </View>
                    <FieldLabel>Retry message</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.retryMessage}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, retryMessage: text },
                      })}
                      multiline
                    />
                    <FieldLabel>Selfie failure message</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.selfieFailureMessage}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, selfieFailureMessage: text },
                      })}
                      multiline
                    />
                    <FieldLabel>Submitted message</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.submittedMessage}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, submittedMessage: text },
                      })}
                      multiline
                    />
                    <FieldLabel>Start message</FieldLabel>
                    <Input
                      value={contentForm.verificationCopy.startMessage}
                      onChangeText={(text: string) => setContentForm({
                        ...contentForm,
                        verificationCopy: { ...contentForm.verificationCopy, startMessage: text },
                      })}
                      multiline
                    />
                    <FieldLabel>Verification gate message</FieldLabel>
                    <Input
                      value={contentForm.verificationGateMessage}
                      onChangeText={(text: string) => setContentForm({ ...contentForm, verificationGateMessage: text })}
                      multiline
                    />
                    <FieldLabel>Referral limited message</FieldLabel>
                    <Input
                      value={contentForm.referralLimitedMessage}
                      onChangeText={(text: string) => setContentForm({ ...contentForm, referralLimitedMessage: text })}
                      multiline
                    />
                    </FoldSection>

                    <View style={styles.cardDivider} />
                    <FoldSection
                      title="Report categories"
                      caption="Structured reporting reasons and helper copy."
                      open={adminViewState.contentReports}
                      onToggle={() => setAdminViewState((current) => ({ ...current, contentReports: !current.contentReports }))}
                    >
                    <DefaultText style={styles.cardTitle}>Report categories</DefaultText>
                    <DefaultText style={styles.mutedText}>
                      These are the structured moderation reasons users can pick before writing details.
                    </DefaultText>
                    <View style={styles.partnerCardList}>
                      {contentForm.reportCategories.map((category) => (
                        <AdminCard key={category.id} style={styles.embeddedCard}>
                          <FieldLabel>Label</FieldLabel>
                          <Input
                            value={category.label}
                            onChangeText={(text: string) => handleReportCategoryChange(category.id, 'label', text)}
                          />
                          <FieldLabel>Helper</FieldLabel>
                          <Input
                            value={category.helper}
                            onChangeText={(text: string) => handleReportCategoryChange(category.id, 'helper', text)}
                            multiline
                          />
                          <ButtonWithCenteredText onPress={() => handleDeleteReportCategory(category.id)} backgroundColor="#d64545" textColor="#fff">
                            Remove category
                          </ButtonWithCenteredText>
                        </AdminCard>
                      ))}
                    </View>
                    <ButtonWithCenteredText onPress={handleAddReportCategory} secondary textColor={appTheme.secondaryColor}>
                      Add report category
                    </ButtonWithCenteredText>
                    </FoldSection>

                    <View style={styles.cardDivider} />
                    <FoldSection
                      title="Right rail cards"
                      caption="Promo cards, thumbnails, copy, and visibility."
                      open={adminViewState.contentRail}
                      onToggle={() => setAdminViewState((current) => ({ ...current, contentRail: !current.contentRail }))}
                    >
                    <DefaultText style={styles.cardTitle}>Right rail cards</DefaultText>
                    <BooleanToggle
                      label={contentForm.sidebarVisible ? 'Right rail is visible' : 'Right rail is hidden'}
                      value={contentForm.sidebarVisible}
                      onToggle={() => setContentForm({ ...contentForm, sidebarVisible: !contentForm.sidebarVisible })}
                    />
                    <DefaultText style={styles.mutedText}>
                      Edit the exact partner cards shown on the public right rail. Card names stay bold in the live UI.
                    </DefaultText>
                    <View style={styles.partnerCardList}>
                      {contentForm.sidebarCards.map((card, index) => (
                        <AdminCard key={card.id} style={styles.embeddedCard}>
                          <DefaultText style={styles.resultTitle}>Card {index + 1}</DefaultText>
                          <BooleanToggle
                            label={card.visible ? 'Card is visible' : 'Card is hidden'}
                            value={card.visible}
                            onToggle={() => handlePartnerCardChange(card.id, 'visible', !card.visible)}
                          />
                          <FieldLabel>Name</FieldLabel>
                          <Input value={card.name} onChangeText={(text: string) => handlePartnerCardChange(card.id, 'name', text)} />
                          <FieldLabel>Caption suffix</FieldLabel>
                          <Input value={card.captionSuffix} onChangeText={(text: string) => handlePartnerCardChange(card.id, 'captionSuffix', text)} />
                          <FieldLabel>Body</FieldLabel>
                          <Input value={card.body} onChangeText={(text: string) => handlePartnerCardChange(card.id, 'body', text)} multiline />
                          <FieldLabel>Link</FieldLabel>
                          <Input value={card.link} onChangeText={(text: string) => handlePartnerCardChange(card.id, 'link', text)} />
                          <FieldLabel>Image</FieldLabel>
                          {card.image ? (
                            <Image source={{ uri: card.image }} style={styles.inlinePreviewImage} resizeMode="cover" />
                          ) : null}
                          <View style={styles.actionRow}>
                            <ButtonWithCenteredText onPress={() => handlePickPromoImage(card.id)} backgroundColor={accentColor} textColor="#fff">
                              Pick image
                            </ButtonWithCenteredText>
                            {card.image ? (
                              <ButtonWithCenteredText onPress={() => handlePartnerCardChange(card.id, 'image', '')} secondary textColor={appTheme.secondaryColor}>
                                Clear image
                              </ButtonWithCenteredText>
                            ) : null}
                            <ButtonWithCenteredText onPress={() => handleDeletePartnerCard(card.id)} backgroundColor="#d64545" textColor="#fff">
                              Remove card
                            </ButtonWithCenteredText>
                          </View>
                        </AdminCard>
                      ))}
                    </View>
                    <ButtonWithCenteredText onPress={handleAddPartnerCard} secondary textColor={appTheme.secondaryColor}>
                      Add partner card
                    </ButtonWithCenteredText>
                    </FoldSection>

                    <View style={styles.cardDivider} />
                    <FoldSection
                      title="Footer / about area"
                      caption="About copy, links, contact text, and visible version details."
                      open={adminViewState.contentFooter}
                      onToggle={() => setAdminViewState((current) => ({ ...current, contentFooter: !current.contentFooter }))}
                    >
                    <DefaultText style={styles.cardTitle}>Footer / about area</DefaultText>
                    <FieldLabel>Section title</FieldLabel>
                    <Input value={contentForm.footerSectionTitle} onChangeText={(text: string) => setContentForm({ ...contentForm, footerSectionTitle: text })} />
                    <FieldLabel>About copy</FieldLabel>
                    <Input value={contentForm.footerAbout} onChangeText={(text: string) => setContentForm({ ...contentForm, footerAbout: text })} multiline />
                    <FieldLabel>About link</FieldLabel>
                    <Input value={contentForm.footerAboutLink} onChangeText={(text: string) => setContentForm({ ...contentForm, footerAboutLink: text })} />
                    <FieldLabel>Contact email</FieldLabel>
                    <Input value={contentForm.footerContactEmail} onChangeText={(text: string) => setContentForm({ ...contentForm, footerContactEmail: text })} />
                    <FieldLabel>Contact prefix</FieldLabel>
                    <Input value={contentForm.footerContactPrefix} onChangeText={(text: string) => setContentForm({ ...contentForm, footerContactPrefix: text })} />
                    <FieldLabel>Contact suffix</FieldLabel>
                    <Input value={contentForm.footerContactSuffix} onChangeText={(text: string) => setContentForm({ ...contentForm, footerContactSuffix: text })} multiline />
                    <FieldLabel>Version label</FieldLabel>
                    <Input value={contentForm.footerVersionLabel} onChangeText={(text: string) => setContentForm({ ...contentForm, footerVersionLabel: text })} />
                    <FieldLabel>Version value</FieldLabel>
                    <Input value={contentForm.footerVersionValue} onChangeText={(text: string) => setContentForm({ ...contentForm, footerVersionValue: text })} />
                    </FoldSection>

                    <ButtonWithCenteredText onPress={handleSaveContent} backgroundColor={accentColor} textColor="#fff">
                      Save content settings
                    </ButtonWithCenteredText>
                  </AdminCard>

                  <View style={[styles.previewColumn, !isTablet ? styles.fullWidthCard : null]}>
                    <AdminCard style={styles.previewCard}>
                      <DefaultText style={styles.cardTitle}>Admin surface preview</DefaultText>
                      <View style={styles.previewHero}>
                        <View style={[styles.previewDot, { backgroundColor: accentColor }]} />
                        <View>
                          <DefaultText style={styles.resultTitle}>{contentForm.systemName}</DefaultText>
                          <DefaultText style={styles.resultMeta}>
                            {contentForm.typography} • {contentForm.fontFamily}
                          </DefaultText>
                        </View>
                      </View>
                    </AdminCard>

                    <AdminCard style={styles.previewCard}>
                      <DefaultText style={styles.cardTitle}>Welcome trust preview</DefaultText>
                      <DefaultText style={styles.resultMeta}>{contentForm.welcomeTrust.eyebrow}</DefaultText>
                      <DefaultText style={styles.resultTitle}>{contentForm.welcomeTrust.headline}</DefaultText>
                      <DefaultText style={styles.mutedText}>{contentForm.welcomeTrust.body}</DefaultText>
                      <View style={styles.settingsList}>
                        {contentForm.welcomeTrust.bullets.filter(Boolean).map((bullet, index) => (
                          <DefaultText key={`preview-bullet-${index}`} style={styles.mutedText}>
                            • {bullet}
                          </DefaultText>
                        ))}
                      </View>
                    </AdminCard>

                    <AdminCard style={styles.previewCard}>
                      <DefaultText style={styles.cardTitle}>Profile quality preview</DefaultText>
                      <DefaultText style={styles.resultTitle}>{contentForm.profileQuality.title}</DefaultText>
                      <DefaultText style={styles.mutedText}>{contentForm.profileQuality.body}</DefaultText>
                      <DefaultText style={styles.resultMeta}>
                        {contentForm.profileQuality.minPhotos} photos • {contentForm.profileQuality.minAboutChars} bio chars
                      </DefaultText>
                    </AdminCard>

                    {contentForm.sidebarVisible ? (
                      <AdminCard style={styles.previewCard}>
                        <DefaultText style={styles.cardTitle}>Sidebar / ad rail preview</DefaultText>
                        {contentForm.sidebarCards[0]?.image ? (
                          <Image source={{ uri: contentForm.sidebarCards[0].image }} style={styles.promoImage} resizeMode="cover" />
                        ) : null}
                        <DefaultText style={styles.promoTitle}>{contentForm.sidebarCards[0]?.name}</DefaultText>
                        <DefaultText style={styles.mutedText}>{contentForm.sidebarCards[0]?.body}</DefaultText>
                        <DefaultText style={[styles.promoLink, { color: accentColor }]}>
                          {contentForm.sidebarCards[0]?.link}
                        </DefaultText>
                      </AdminCard>
                    ) : null}

                    <AdminCard style={styles.previewCard}>
                      <DefaultText style={styles.cardTitle}>Footer preview</DefaultText>
                      <DefaultText style={styles.resultTitle}>{contentForm.footerSectionTitle}</DefaultText>
                      <DefaultText style={styles.mutedText}>{contentForm.footerAbout}</DefaultText>
                      <DefaultText
                        style={[styles.promoLink, { color: accentColor }]}
                        onPress={() => contentForm.footerAboutLink ? Linking.openURL(contentForm.footerAboutLink) : undefined}
                      >
                        {contentForm.footerAboutLink}
                      </DefaultText>
                      <DefaultText style={styles.mutedText}>
                        {contentForm.footerContactPrefix}{' '}
                        <DefaultText style={[styles.promoLink, { color: accentColor }]}>
                          {contentForm.footerContactEmail}
                        </DefaultText>{' '}
                        {contentForm.footerContactSuffix}
                      </DefaultText>
                      <DefaultText style={styles.resultMeta}>
                        {contentForm.footerVersionLabel} {contentForm.footerVersionValue}
                      </DefaultText>
                    </AdminCard>
                  </View>
                </View>
              </PanelSection>
            ) : null}

            {tab === 'reports' ? (
              <PanelSection
                title="External moderation reports"
                eyebrow="Safety"
                right={externalReportsLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                {externalReportsError ? <DefaultText style={styles.errorText}>{externalReportsError}</DefaultText> : null}
                <AdminCard style={styles.settingsCard}>
                  <Pressable style={styles.nestedSectionToggle} onPress={() => setExternalReportsExpanded((current) => !current)}>
                    <View style={styles.settingTextWrap}>
                      <DefaultText style={styles.cardTitle}>Outside-intake reports</DefaultText>
                      <DefaultText style={styles.resultMeta}>
                        {externalReports.length} report{externalReports.length === 1 ? '' : 's'} waiting in the outside moderation queue
                      </DefaultText>
                    </View>
                    <DefaultText style={[styles.resultMeta, { color: accentColor, fontWeight: '800' }]}>
                      {externalReportsExpanded ? 'Hide' : 'Open'}
                    </DefaultText>
                  </Pressable>
                </AdminCard>
                <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null, !externalReportsExpanded ? { display: 'none' } : null]}>
                  <AdminCard style={[styles.questionListCard, !isTablet ? styles.fullWidthCard : null]}>
                    <DefaultText style={styles.cardTitle}>Incoming reports</DefaultText>
                    <View style={styles.settingsList}>
                      {externalReports.map((report) => (
                        <Pressable
                          key={report.id}
                          onPress={() => setSelectedExternalReport(report)}
                          style={[
                            styles.questionRow,
                            selectedExternalReport?.id === report.id ? [styles.questionRowActive, { borderColor: accentColor }] : null,
                          ]}
                        >
                          <View style={styles.settingTextWrap}>
                            <DefaultText style={styles.resultTitle}>
                              {report.target_name || report.target_email || 'Unknown target'}
                            </DefaultText>
                            <DefaultText style={styles.resultMeta}>
                              {report.reporter_name} • {report.status}
                            </DefaultText>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                  </AdminCard>

                  <AdminCard style={[styles.questionEditorCard, !isTablet ? styles.fullWidthCard : null]}>
                    {!selectedExternalReport ? (
                      <DefaultText style={styles.emptyState}>Pick a report to review.</DefaultText>
                    ) : (
                      <View style={styles.infoGrid}>
                        <View style={styles.infoCell}>
                          <DefaultText style={styles.infoMiniLabel}>Reporter</DefaultText>
                          <DefaultText style={styles.infoMiniValue}>{selectedExternalReport.reporter_name}</DefaultText>
                          <DefaultText style={styles.resultMeta}>{selectedExternalReport.reporter_email}</DefaultText>
                        </View>
                        <View style={styles.infoCell}>
                          <DefaultText style={styles.infoMiniLabel}>Target</DefaultText>
                          <DefaultText style={styles.infoMiniValue}>{selectedExternalReport.target_name || 'Unnamed target'}</DefaultText>
                          <DefaultText style={styles.resultMeta}>{selectedExternalReport.target_email || selectedExternalReport.target_profile_url || 'No direct locator'}</DefaultText>
                        </View>
                        <View style={styles.infoCellWide}>
                          <DefaultText style={styles.infoMiniLabel}>Claim</DefaultText>
                          <DefaultText style={styles.mutedText}>{selectedExternalReport.claim}</DefaultText>
                        </View>
                        {!!selectedExternalReport.evidence_details && (
                          <View style={styles.infoCellWide}>
                            <DefaultText style={styles.infoMiniLabel}>Evidence details</DefaultText>
                            <DefaultText style={styles.mutedText}>{selectedExternalReport.evidence_details}</DefaultText>
                          </View>
                        )}
                        {selectedExternalReport.photo_url ? (
                          <Image source={{ uri: selectedExternalReport.photo_url }} style={styles.promoImage} resizeMode="cover" />
                        ) : null}
                        <FieldLabel>Admin note</FieldLabel>
                        <Input
                          multiline
                          value={selectedExternalReport.admin_note || ''}
                          onChangeText={(text: string) => setSelectedExternalReport({ ...selectedExternalReport, admin_note: text })}
                        />
                        <View style={styles.buttonRowWrap}>
                          {!['resolved', 'dismissed'].includes(selectedExternalReport.status) ? (
                            <>
                              <ButtonWithCenteredText onPress={() => handleUpdateExternalReport(selectedExternalReport.id, 'reviewing')} backgroundColor="#f0a34b" textColor="#fff">
                                Start review
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={() => handleUpdateExternalReport(selectedExternalReport.id, 'resolved')} backgroundColor={accentColor} textColor="#fff">
                                Close intake
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={() => handleUpdateExternalReport(selectedExternalReport.id, 'dismissed')} backgroundColor="#d64545" textColor="#fff">
                                Dismiss
                              </ButtonWithCenteredText>
                            </>
                          ) : (
                            <DefaultText style={styles.moderationHint}>
                              This report is finalized. Use the linked risk signal for the actual warning, restriction, or ban decision.
                            </DefaultText>
                          )}
                        </View>
                      </View>
                    )}
                  </AdminCard>
                </View>
              </PanelSection>
            ) : null}

            {tab === 'safety' ? (
              <PanelSection
                title="Anti-abuse and trust operations"
                eyebrow="Stability"
                right={antiabuseFlagsLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                {antiabuseFlagsError ? <DefaultText style={styles.errorText}>{antiabuseFlagsError}</DefaultText> : null}
                <SectionHeroBand
                  eyebrow="Safety"
                  title="Risk controls with clearer operational outcomes"
                  body="Thresholds, trust controls, and live signals are grouped into a tighter moderation console so admins can act without guessing what each outcome does."
                  accentColor={accentColor}
                  stats={[
                    { label: 'Open', value: openRiskCount, tone: '#ff7b72' },
                    { label: 'Reviewing', value: reviewingRiskCount, tone: '#ffd166' },
                    { label: 'Resolved', value: resolvedRiskCount, tone: '#43aa8b' },
                    { label: 'External', value: externalReports.length, tone: '#8f7bff' },
                  ]}
                />

                <View style={styles.infoGrid}>
                  <AdminCard style={styles.infoMiniCard}>
                    <DefaultText style={styles.infoMiniLabel}>Warning threshold</DefaultText>
                    <DefaultText style={styles.infoMiniValue}>{safetyPolicyForm.warningReportThreshold} report</DefaultText>
                  </AdminCard>
                  <AdminCard style={styles.infoMiniCard}>
                    <DefaultText style={styles.infoMiniLabel}>Temporary restriction threshold</DefaultText>
                    <DefaultText style={styles.infoMiniValue}>{safetyPolicyForm.temporaryBanReportThreshold} reports</DefaultText>
                  </AdminCard>
                  <AdminCard style={styles.infoMiniCard}>
                    <DefaultText style={styles.infoMiniLabel}>Permanent ban review threshold</DefaultText>
                    <DefaultText style={styles.infoMiniValue}>{safetyPolicyForm.permabanReportThreshold} reports</DefaultText>
                  </AdminCard>
                  <AdminCard style={styles.infoMiniCard}>
                    <DefaultText style={styles.infoMiniLabel}>Report rate limit</DefaultText>
                    <DefaultText style={styles.infoMiniValue}>{safetyPolicyForm.maxReportsPerDay} / day</DefaultText>
                  </AdminCard>
                </View>

                <AdminCard style={styles.contentFormCard}>
                  <FoldSection
                    title="Trust controls"
                    caption="Thresholds that shape invites, intros, and trust-based throttles."
                    open={adminViewState.safetyTrust}
                    onToggle={() => setAdminViewState((current) => ({ ...current, safetyTrust: !current.safetyTrust }))}
                  >
                  <DefaultText style={styles.mutedText}>
                    Tune how strongly the system rewards trusted members, slows risky accounts, and decides when invites or introductions should pause automatically.
                  </DefaultText>
                  <View style={styles.contentSubGrid}>
                    <View style={styles.infoCell}>
                      <FieldLabel>Trusted account threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.trustGoodThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, trustGoodThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>High-risk account threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.trustWarningThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, trustWarningThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Trust score block for new intros</FieldLabel>
                      <Input
                        value={safetyPolicyForm.trustRequestBlockThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, trustRequestBlockThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Invite unlock delay (days)</FieldLabel>
                      <Input
                        value={safetyPolicyForm.inviteUnlockDays}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, inviteUnlockDays: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Referral low-trust threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.referralLowTrustThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, referralLowTrustThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Referral block threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.referralBlockThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, referralBlockThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Profile edit cooldown (days)</FieldLabel>
                      <Input
                        value={safetyPolicyForm.profileFieldCooldownDays}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, profileFieldCooldownDays: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Referral ring member threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.referralRingMemberThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, referralRingMemberThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Referral ring suspicious-member threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.referralRingFlaggedMemberThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, referralRingFlaggedMemberThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCellWide}>
                      <DefaultText style={styles.infoMiniLabel}>Trust impact</DefaultText>
                      <DefaultText style={styles.mutedText}>
                        Trusted accounts start at {safetyPolicyForm.trustGoodThreshold} or higher. Accounts below {safetyPolicyForm.trustWarningThreshold} are treated as risky, and accounts below {safetyPolicyForm.trustRequestBlockThreshold} cannot start new introductions until their trust improves or an admin intervenes.
                      </DefaultText>
                      <DefaultText style={styles.mutedText}>
                        Invite access also stays locked for {safetyPolicyForm.inviteUnlockDays} days by default so new accounts build trust first.
                      </DefaultText>
                      <DefaultText style={styles.mutedText}>
                        Referral access drops to a reduced limit below {safetyPolicyForm.referralLowTrustThreshold}, and fully pauses below {safetyPolicyForm.referralBlockThreshold} unless an admin bypass applies.
                      </DefaultText>
                      <DefaultText style={styles.mutedText}>
                        Sensitive profile updates can also be paced with a {safetyPolicyForm.profileFieldCooldownDays}-day cooldown when you want to tighten those edits.
                      </DefaultText>
                      <DefaultText style={styles.mutedText}>
                        Referral owners are flagged for ring review when at least {safetyPolicyForm.referralRingMemberThreshold} recent referred accounts cluster together and {safetyPolicyForm.referralRingFlaggedMemberThreshold} or more of them look suspicious.
                      </DefaultText>
                    </View>
                  </View>
                  </FoldSection>

                  <View style={styles.cardDivider} />
                  <FoldSection
                    title="Moderation rules"
                    caption="Pacing, abuse thresholds, and automatic system reactions."
                    open={adminViewState.safetyRules}
                    onToggle={() => setAdminViewState((current) => ({ ...current, safetyRules: !current.safetyRules }))}
                  >
                  <DefaultText style={styles.cardTitle}>Moderation rules</DefaultText>
                  <DefaultText style={styles.mutedText}>
                    These pacing and abuse thresholds define when the system warns, restricts, or escalates accounts automatically.
                  </DefaultText>

                  <View style={styles.contentSubGrid}>
                    <View style={styles.infoCell}>
                      <FieldLabel>Intro requests per hour</FieldLabel>
                      <Input
                        value={safetyPolicyForm.introRequestsPerHour}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, introRequestsPerHour: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Intro requests per day</FieldLabel>
                      <Input
                        value={safetyPolicyForm.introRequestsPerDay}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, introRequestsPerDay: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Low-trust intro requests per day</FieldLabel>
                      <Input
                        value={safetyPolicyForm.lowTrustIntroRequestsPerDay}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, lowTrustIntroRequestsPerDay: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Rejected intro review threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.introRejectionReviewThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, introRejectionReviewThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Auto-close quiet conversations (days)</FieldLabel>
                      <Input
                        value={safetyPolicyForm.conversationAutoCloseDays}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, conversationAutoCloseDays: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Coordinated reporter threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.coalitionReporterThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, coalitionReporterThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Coalition detection window (days)</FieldLabel>
                      <Input
                        value={safetyPolicyForm.coalitionWindowDays}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, coalitionWindowDays: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Reports per day before reporter review</FieldLabel>
                      <Input
                        value={safetyPolicyForm.maxReportsPerDay}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, maxReportsPerDay: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Same target reports allowed</FieldLabel>
                      <Input
                        value={safetyPolicyForm.sameTargetReportsLimit}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, sameTargetReportsLimit: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Same target report window in days</FieldLabel>
                      <Input
                        value={safetyPolicyForm.sameTargetReportWindowDays}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, sameTargetReportWindowDays: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Warning threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.warningReportThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, warningReportThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Temporary restriction threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.temporaryBanReportThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, temporaryBanReportThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Permanent ban review threshold</FieldLabel>
                      <Input
                        value={safetyPolicyForm.permabanReportThreshold}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, permabanReportThreshold: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Accounts allowed per device</FieldLabel>
                      <Input
                        value={safetyPolicyForm.maxAccountsPerDevice}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, maxAccountsPerDevice: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Accounts allowed per IP / 30 days</FieldLabel>
                      <Input
                        value={safetyPolicyForm.maxAccountsPerIp30d}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, maxAccountsPerIp30d: text })}
                        keyboardType="numeric"
                      />
                    </View>
                    <View style={styles.infoCell}>
                      <FieldLabel>Inactive hide window (days)</FieldLabel>
                      <Input
                        value={safetyPolicyForm.inactiveHideDays}
                        onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, inactiveHideDays: text })}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  <ButtonWithCenteredText onPress={handleSaveSafetyPolicy} backgroundColor={accentColor} textColor="#fff">
                    Save safety rules
                  </ButtonWithCenteredText>

                  <View style={styles.cardDivider} />
                  <DefaultText style={styles.cardTitle}>Moderation levels</DefaultText>
                  <FieldLabel>Level 1 guidance</FieldLabel>
                  <Input
                    value={safetyPolicyForm.moderationLevel1}
                    onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, moderationLevel1: text })}
                    multiline
                  />
                  <FieldLabel>Level 2 guidance</FieldLabel>
                  <Input
                    value={safetyPolicyForm.moderationLevel2}
                    onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, moderationLevel2: text })}
                    multiline
                  />
                  <FieldLabel>Level 3 guidance</FieldLabel>
                  <Input
                    value={safetyPolicyForm.moderationLevel3}
                    onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, moderationLevel3: text })}
                    multiline
                  />
                  <FieldLabel>Misrepresentation rule</FieldLabel>
                  <Input
                    value={safetyPolicyForm.misrepresentationDefinition}
                    onChangeText={(text: string) => setSafetyPolicyForm({ ...safetyPolicyForm, misrepresentationDefinition: text })}
                    multiline
                  />

                  <View style={styles.cardDivider} />
                  <DefaultText style={styles.cardTitle}>Automatic outcomes</DefaultText>
                  <DefaultText style={styles.mutedText}>
                    {safetyPolicyForm.introRequestsPerHour} intros per hour or {safetyPolicyForm.introRequestsPerDay} per day: throttle rapid request bursts.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    Low-trust accounts are limited to {safetyPolicyForm.lowTrustIntroRequestsPerDay} intros per day until trust improves.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    Trust score below {safetyPolicyForm.trustRequestBlockThreshold}: pause new introductions until review.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    {safetyPolicyForm.introRejectionReviewThreshold} rejected intros in 30 days: pause new intros pending review.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    {safetyPolicyForm.conversationAutoCloseDays} days with no new message: archive the conversation automatically so inactive chats stop clogging active limits.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    {safetyPolicyForm.warningReportThreshold} report: create a warning review flag for admins.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    {safetyPolicyForm.temporaryBanReportThreshold} reports: hide from discovery and queue for temporary restriction review.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    {safetyPolicyForm.permabanReportThreshold} reports: escalate to permanent-ban review priority.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    {safetyPolicyForm.sameTargetReportsLimit} report per target within {safetyPolicyForm.sameTargetReportWindowDays} days: block duplicate revenge reporting.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    {safetyPolicyForm.coalitionReporterThreshold} linked reporters against the same target within {safetyPolicyForm.coalitionWindowDays} days: open coalition-pattern review flags automatically.
                  </DefaultText>
                  <DefaultText style={styles.mutedText}>
                    More than {safetyPolicyForm.maxAccountsPerDevice} accounts on one device or {safetyPolicyForm.maxAccountsPerIp30d} on one IP window: open anti-abuse review flags automatically.
                  </DefaultText>
                  </FoldSection>
                </AdminCard>

                <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null]}>
                  <AdminCard style={[styles.questionListCard, !isTablet ? styles.fullWidthCard : null]}>
                    <FoldSection
                      title="Open risk signals"
                      caption="Priority queue for trust, abuse, and coordinated-risk review."
                      open={adminViewState.safetySignals}
                      onToggle={() => setAdminViewState((current) => ({ ...current, safetySignals: !current.safetySignals }))}
                    >
                    <View style={styles.settingsList}>
                      {antiabuseFlags.map((flag) => (
                        <Pressable
                          key={flag.id}
                          onPress={() => setSelectedAntiabuseFlag(flag)}
                          style={[
                            styles.questionRow,
                            selectedAntiabuseFlag?.id === flag.id ? [styles.questionRowActive, { borderColor: accentColor }] : null,
                          ]}
                        >
                          <View style={styles.settingTextWrap}>
                            <DefaultText style={styles.resultTitle}>
                              {flag.name || flag.email || `Person #${flag.person_id ?? 'unknown'}`}
                            </DefaultText>
                            <DefaultText style={styles.resultMeta}>
                              {flag.category} • {flag.severity} • {flag.status}
                            </DefaultText>
                          </View>
                        </Pressable>
                      ))}
                    </View>
                    </FoldSection>
                  </AdminCard>

                  <AdminCard style={[styles.questionEditorCard, !isTablet ? styles.fullWidthCard : null]}>
                    {!selectedAntiabuseFlag ? (
                      <DefaultText style={styles.emptyState}>Pick a safety flag to review.</DefaultText>
                    ) : (
                      <View style={styles.infoGrid}>
                        <View style={styles.infoCell}>
                          <DefaultText style={styles.infoMiniLabel}>Account</DefaultText>
                          <DefaultText style={styles.infoMiniValue}>
                            {selectedAntiabuseFlag.name || 'Unknown account'}
                          </DefaultText>
                          <DefaultText style={styles.resultMeta}>
                            {selectedAntiabuseFlag.email || selectedAntiabuseFlag.person_uuid || 'No linked identity'}
                          </DefaultText>
                        </View>
                        <View style={styles.infoCell}>
                          <DefaultText style={styles.infoMiniLabel}>Severity</DefaultText>
                          <DefaultText style={styles.infoMiniValue}>{selectedAntiabuseFlag.severity}</DefaultText>
                          <DefaultText style={styles.resultMeta}>
                            {selectedAntiabuseFlag.status}
                            {selectedAntiabuseFlag.resolution && selectedAntiabuseFlag.resolution !== 'none'
                              ? ` • ${selectedAntiabuseFlag.resolution}`
                              : ''}
                          </DefaultText>
                        </View>
                        <View style={styles.infoCellWide}>
                          <DefaultText style={styles.infoMiniLabel}>Suggested admin response</DefaultText>
                          <DefaultText style={styles.mutedText}>
                            {selectedAntiabuseFlag.category.includes('permaban')
                              ? 'Review for a permanent ban and preserve evidence.'
                              : selectedAntiabuseFlag.category.includes('temporary')
                                ? 'Keep hidden from discovery until a moderator clears or escalates the account.'
                                : selectedAntiabuseFlag.category.includes('warning')
                                  ? 'Review context, issue a warning if needed, and keep monitoring.'
                                  : selectedAntiabuseFlag.category.includes('coalition')
                                    ? 'Review the linked accounts together. This may be a coordinated report ring rather than independent complaints.'
                                    : selectedAntiabuseFlag.category.includes('referral-ring')
                                      ? 'Review the referral owner and all linked members together before allowing more invites or approvals.'
                                    : selectedAntiabuseFlag.category.includes('multi-account')
                                      ? 'Review linked accounts before allowing more invites or verification.'
                                      : selectedAntiabuseFlag.category.includes('repeat-target')
                                        ? 'Treat this as likely revenge reporting and review the reporter too.'
                                        : 'Review the evidence, decide on warning, restriction, or ban, then record the note.'}
                          </DefaultText>
                        </View>
                        <View style={styles.infoCellWide}>
                          <DefaultText style={styles.infoMiniLabel}>Reason</DefaultText>
                          <DefaultText style={styles.mutedText}>{selectedAntiabuseFlag.reason}</DefaultText>
                        </View>
                        {!!selectedAntiabuseFlag.evidence && (
                          <View style={styles.infoCellWide}>
                            <DefaultText style={styles.infoMiniLabel}>Evidence</DefaultText>
                            {typeof selectedAntiabuseFlag.evidence.photo_url === 'string' ? (
                              <Image
                                source={{ uri: selectedAntiabuseFlag.evidence.photo_url }}
                                style={styles.promoImage}
                                resizeMode="cover"
                              />
                            ) : null}
                            <DefaultText style={styles.mutedText}>
                              {JSON.stringify(selectedAntiabuseFlag.evidence, null, 2)}
                            </DefaultText>
                          </View>
                        )}
                        <FieldLabel>Moderation outcome</FieldLabel>
                        <View style={styles.selectorRow}>
                          {[
                            ['warning', 'Warning'],
                            ['temporary_restriction', 'Temporary restriction'],
                            ['permanent_ban', 'Permanent ban'],
                            ['cleared', 'Cleared'],
                          ].map(([value, label]) => (
                            <Pressable
                              key={value}
                              onPress={() => setSelectedAntiabuseFlag({ ...selectedAntiabuseFlag, resolution: value as AdminAntiabuseFlag['resolution'] })}
                              style={[
                                styles.selectorPill,
                                selectedAntiabuseFlag.resolution === value ? { backgroundColor: accentColor, borderColor: accentColor } : null,
                              ]}
                            >
                              <DefaultText
                                style={[
                                  styles.selectorPillText,
                                  selectedAntiabuseFlag.resolution === value ? { color: '#fff' } : null,
                                ]}
                              >
                                {label}
                              </DefaultText>
                            </Pressable>
                          ))}
                        </View>
                        <FieldLabel>Admin note</FieldLabel>
                        <Input
                          multiline
                          value={selectedAntiabuseFlag.admin_note || ''}
                          onChangeText={(text: string) => setSelectedAntiabuseFlag({ ...selectedAntiabuseFlag, admin_note: text })}
                        />
                        <View style={styles.buttonRowWrap}>
                          {!['resolved', 'dismissed'].includes(selectedAntiabuseFlag.status) ? (
                            <>
                              <ButtonWithCenteredText onPress={() => handleUpdateAntiabuseFlag(selectedAntiabuseFlag.id, 'reviewing')} backgroundColor="#f0a34b" textColor="#fff">
                                Start review
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={() => handleUpdateAntiabuseFlag(selectedAntiabuseFlag.id, 'resolved')} backgroundColor={accentColor} textColor="#fff">
                                Apply decision
                              </ButtonWithCenteredText>
                              <ButtonWithCenteredText onPress={() => handleUpdateAntiabuseFlag(selectedAntiabuseFlag.id, 'dismissed')} backgroundColor="#6b7280" textColor="#fff">
                                Dismiss signal
                              </ButtonWithCenteredText>
                            </>
                          ) : (
                            <DefaultText style={styles.moderationHint}>
                              This risk signal is finalized. Final decisions cannot move back into reviewing.
                            </DefaultText>
                          )}
                        </View>
                      </View>
                    )}
                  </AdminCard>
                </View>
              </PanelSection>
            ) : null}

            {tab === 'settings' ? (
              <PanelSection
                title="Generic settings and code scan"
                eyebrow="Configuration"
                right={settingsLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                {settingsError ? <DefaultText style={styles.errorText}>{settingsError}</DefaultText> : null}

                <View style={[styles.dualColumn, !isTablet ? styles.dualColumnStack : null]}>
                  <AdminCard style={[styles.questionEditorCard, !isTablet ? styles.fullWidthCard : null]}>
                    <DefaultText style={styles.cardTitle}>Save any key/value</DefaultText>
                    <FieldLabel>Key</FieldLabel>
                    <Input value={settingForm.key} onChangeText={(text: string) => setSettingForm({ ...settingForm, key: text })} />
                    <FieldLabel>Value</FieldLabel>
                    <Input value={settingForm.value} onChangeText={(text: string) => setSettingForm({ ...settingForm, value: text })} multiline />
                    <ButtonWithCenteredText onPress={handleSaveGenericSetting} backgroundColor={accentColor} textColor="#fff">
                      Save setting
                    </ButtonWithCenteredText>

                    <View style={styles.cardDivider} />
                    <DefaultText style={styles.cardTitle}>Other editable data already wired in code</DefaultText>
                    <DefaultText style={styles.mutedText}>Users: about, email, activation, verification flags, congregation, theme colors.</DefaultText>
                    <DefaultText style={styles.mutedText}>Photos: admin can now review and remove user photos from the user editor.</DefaultText>
                    <DefaultText style={styles.mutedText}>Onboarding: step order and required flags.</DefaultText>
                    <DefaultText style={styles.mutedText}>Q&A: question text and topics.</DefaultText>
                    <DefaultText style={styles.mutedText}>Referrals: code review and disable.</DefaultText>
                  </AdminCard>

                  <AdminCard style={[styles.questionListCard, !isTablet ? styles.fullWidthCard : null]}>
                    <DefaultText style={styles.cardTitle}>Current settings</DefaultText>
                    <View style={styles.settingsList}>
                      {settings.map((item) => (
                        <View key={item.key} style={styles.settingRow}>
                          <View style={styles.settingTextWrap}>
                            <DefaultText style={styles.resultTitle}>{item.key}</DefaultText>
                            <DefaultText style={styles.resultMeta}>{item.value}</DefaultText>
                          </View>
                          <ButtonWithCenteredText onPress={() => handleDeleteSetting(item.key)} backgroundColor="#d64545" textColor="#fff">
                            Delete
                          </ButtonWithCenteredText>
                        </View>
                      ))}
                    </View>
                  </AdminCard>
                </View>
              </PanelSection>
            ) : null}

            {tab === 'referrals' ? (
              <PanelSection
                title="Referral monitoring"
                eyebrow="Growth"
                right={referralsLoading ? <ActivityIndicator color={accentColor} /> : null}
              >
                {referralsError ? <DefaultText style={styles.errorText}>{referralsError}</DefaultText> : null}
                <View style={styles.referralList}>
                  {referrals.map((referral) => (
                    <AdminCard key={referral.id} style={styles.referralCard}>
                      <View style={styles.cardHeaderRow}>
                        <View>
                          <DefaultText style={styles.cardTitle}>{referral.code}</DefaultText>
                          <DefaultText style={styles.resultMeta}>
                            {referral.owner_name} • {referral.owner_email}
                          </DefaultText>
                        </View>
                        <StatusPill active={!referral.disabled} label={referral.disabled ? 'Disabled' : 'Active'} />
                      </View>
                      <DefaultText style={styles.mutedText}>
                        Usage {referral.usage_count}/{referral.max_uses}
                      </DefaultText>
                      <DefaultText style={styles.resultMeta}>
                        Trust score {referral.trust_score ?? 0}
                      </DefaultText>
                      {referral.chain.length ? referral.chain.map((item) => (
                        <DefaultText key={`${referral.id}-${item.id}-${item.name}`} style={styles.resultMeta}>
                          {item.name} • {item.status}
                        </DefaultText>
                      )) : (
                        <DefaultText style={styles.resultMeta}>No joined referrals yet.</DefaultText>
                      )}
                      {!referral.disabled ? (
                        <ButtonWithCenteredText onPress={() => handleDisableReferral(referral.id)} backgroundColor="#d64545" textColor="#fff">
                          Disable code
                        </ButtonWithCenteredText>
                      ) : null}
                    </AdminCard>
                  ))}
                </View>
              </PanelSection>
            ) : null}
          </View>
        </View>
      </ScrollView>
      <Modal
        visible={!!mediaPreview}
        animationType="fade"
        transparent
        onRequestClose={() => setMediaPreview(null)}
      >
        <View style={styles.mediaModalBackdrop}>
          <View style={styles.mediaModalCard}>
            <View style={styles.mediaModalHeader}>
              <View style={styles.mediaModalCopy}>
                <DefaultText style={styles.mediaModalTitle}>{mediaPreview?.title}</DefaultText>
                {mediaPreview?.caption ? (
                  <DefaultText style={styles.mediaModalCaption}>{mediaPreview.caption}</DefaultText>
                ) : null}
              </View>
              <Pressable onPress={() => setMediaPreview(null)} style={styles.mediaModalClose}>
                <DefaultText style={styles.mediaModalCloseText}>X</DefaultText>
              </Pressable>
            </View>
            {mediaPreview?.uri ? (
              <Image source={{ uri: mediaPreview.uri }} style={styles.mediaModalImage} resizeMode="contain" />
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f3f0ff',
  },
  scrollView: {
    width: '100%',
  },
  scrollContent: {
    padding: 18,
  },
  pageShell: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    gap: 18,
  },
  pageShellStandalone: {
    maxWidth: 1680,
  },
  pageShellDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  sidebar: {
    width: '100%',
    gap: 18,
  },
  sidebarDesktop: {
    width: 320,
    position: 'sticky' as any,
    top: 12,
    alignSelf: 'flex-start',
    maxHeight: 'calc(100vh - 24px)' as any,
  },
  sidebarScroll: {
    maxHeight: Platform.OS === 'web' ? ('calc(100vh - 24px)' as any) : undefined,
  },
  sidebarScrollContent: {
    gap: 18,
    paddingBottom: 6,
  },
  mainColumn: {
    flex: 1,
    gap: 18,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 30,
    padding: 20,
    borderWidth: 1,
    borderColor: '#ece5ff',
    shadowColor: '#1f123e',
    shadowOpacity: 0.1,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 6,
  },
  sidebarCard: {
    overflow: 'hidden',
    backgroundColor: '#170f2f',
  },
  brandEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color: '#cbb7ff',
    marginBottom: 6,
  },
  brandTitle: {
    fontSize: 30,
    fontWeight: '900',
    lineHeight: 36,
    marginBottom: 10,
    color: '#ffffff',
  },
  brandBody: {
    color: '#ddd6f9',
    lineHeight: 21,
  },
  sidebarStatusStack: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  sidebarNav: {
    marginTop: 18,
    gap: 10,
  },
  navButton: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  navButtonActive: {
    backgroundColor: '#ffffff',
  },
  navLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  navLabel: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
    color: '#ffffff',
  },
  navBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  navBadgeText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 12,
  },
  navLabelActive: {
    color: '#1b1434',
  },
  navDescription: {
    color: '#cec8e8',
    lineHeight: 18,
  },
  navDescriptionActive: {
    color: '#6d6781',
  },
  promoCard: {
    backgroundColor: '#20133e',
  },
  sidebarPromoEyebrow: {
    color: '#f6c8b6',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  promoImage: {
    width: '100%',
    height: 180,
    borderRadius: 20,
    marginBottom: 12,
    backgroundColor: '#d8d8d8',
  },
  promoTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 8,
  },
  promoBody: {
    color: '#f1e8f8',
    lineHeight: 20,
  },
  promoLink: {
    fontWeight: '800',
    marginTop: 14,
  },
  supportAdminThread: {
    gap: 14,
  },
  supportAdminMessageList: {
    gap: 10,
    maxHeight: 520,
  },
  supportAdminBubble: {
    borderRadius: 18,
    padding: 12,
    gap: 6,
  },
  supportAdminBubbleUser: {
    borderWidth: 1,
    borderColor: '#ddd4ff',
    backgroundColor: '#f7f4ff',
  },
  supportAdminBubbleAdmin: {
    borderWidth: 1,
    borderColor: '#d9ecdf',
    backgroundColor: '#f1faf4',
  },
  supportAdminAuthor: {
    fontWeight: '900',
  },
  supportAdminText: {
    color: '#4d4559',
    lineHeight: 19,
  },
  supportAttachmentSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#ece6ff',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#fbf9ff',
  },
  heroCard: {
    overflow: 'hidden',
    backgroundColor: '#130d2c',
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 16,
  },
  heroHeaderStack: {
    flexDirection: 'column',
  },
  heroText: {
    flex: 1,
  },
  heroEyebrow: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    color: '#f0b27a',
    marginBottom: 8,
  },
  heroTitle: {
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 40,
    marginBottom: 10,
    color: '#ffffff',
  },
  heroBody: {
    color: '#dad2f4',
    lineHeight: 21,
    maxWidth: 760,
  },
  heroAccent: {
    width: 112,
    borderRadius: 24,
    minHeight: 120,
  },
  heroAccentStack: {
    width: '100%',
    minHeight: 12,
  },
  statusBanner: {
    position: Platform.OS === 'web' ? 'fixed' : 'absolute',
    right: 20,
    bottom: 20,
    left: Platform.OS === 'web' ? undefined : 16,
    marginTop: 16,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#1f1636',
    borderWidth: 1,
    borderColor: '#3b2b6e',
    shadowColor: '#12091f',
    shadowOpacity: 0.24,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
    maxWidth: 420,
    zIndex: 9999,
  },
  statusBannerText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  statusBannerAction: {
    color: '#d5c7ff',
    fontWeight: '800',
    marginTop: 8,
  },
  sectionBlock: {
    gap: 16,
  },
  sectionHeroBand: {
    borderRadius: 30,
    padding: 22,
    overflow: 'hidden',
    gap: 18,
  },
  sectionHeroHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 14,
  },
  sectionHeroCopy: {
    flex: 1,
    minWidth: 240,
  },
  sectionHeroEyebrow: {
    color: '#f6c8b6',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
  },
  sectionHeroTitle: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
    marginBottom: 8,
  },
  sectionHeroBody: {
    color: '#e6dcff',
    lineHeight: 20,
    maxWidth: 760,
  },
  sectionHeroAccent: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  sectionHeroAccentText: {
    color: '#ffffff',
    fontWeight: '800',
  },
  sectionHeroStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  sectionHeroStat: {
    minWidth: 140,
    flexGrow: 1,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  sectionHeroStatValue: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '900',
    marginBottom: 4,
  },
  sectionHeroStatLabel: {
    color: '#ddd6f9',
    fontWeight: '700',
  },
  foldSection: {
    gap: 12,
  },
  foldHeader: {
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#f5f1ff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  foldHeaderOpen: {
    backgroundColor: '#efe8ff',
  },
  foldHeaderText: {
    flex: 1,
  },
  foldTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#21183d',
  },
  foldCaption: {
    color: '#6f6784',
    marginTop: 4,
    lineHeight: 18,
  },
  foldKnob: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#ffffff',
  },
  foldKnobOpen: {
    backgroundColor: '#251447',
  },
  foldKnobText: {
    fontWeight: '800',
    color: '#4c3d7f',
  },
  foldKnobTextOpen: {
    color: '#ffffff',
  },
  foldBody: {
    gap: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  sectionHeaderText: {
    flex: 1,
  },
  sectionEyebrow: {
    color: '#8f7bd8',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#1c1633',
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    minWidth: 170,
    flexGrow: 1,
  },
  metricLabel: {
    color: '#756d8e',
    marginBottom: 8,
  },
  metricValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1d1638',
  },
  metricTile: {
    minWidth: 160,
    flexGrow: 1,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    backgroundColor: '#f8f6ff',
  },
  metricDot: {
    width: 12,
    height: 12,
    borderRadius: 999,
    marginBottom: 10,
  },
  chartCard: {
    flex: 1,
    minHeight: 260,
  },
  segmentedBarWrap: {
    marginTop: 16,
    gap: 12,
  },
  segmentedBar: {
    height: 14,
    borderRadius: 999,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: '#ece7ff',
  },
  segmentedBarPiece: {
    height: '100%',
  },
  segmentLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  segmentLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  segmentLegendDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
  },
  segmentLegendText: {
    color: '#6e657e',
    fontWeight: '700',
  },
  dualColumn: {
    flexDirection: 'row',
    gap: 16,
  },
  dualColumnStack: {
    flexDirection: 'column',
  },
  infoCard: {
    flex: 1,
  },
  fullWidthCard: {
    width: '100%',
  },
  contentSubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    marginTop: 12,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '900',
    marginBottom: 8,
  },
  mutedText: {
    color: '#6d6781',
    lineHeight: 20,
  },
  pill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  pillActive: {
    backgroundColor: '#efe7ff',
  },
  pillMuted: {
    backgroundColor: '#ede8f4',
  },
  pillText: {
    fontWeight: '800',
  },
  pillTextActive: {
    color: '#5b3bb0',
  },
  pillTextMuted: {
    color: '#6e6375',
  },
  userWorkspace: {
    gap: 16,
  },
  userWorkspaceDesktop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  userListCard: {
    width: '100%',
  },
  userListCardDesktop: {
    width: 360,
  },
  userList: {
    gap: 10,
    paddingBottom: 6,
  },
  listScrollArea: {
    maxHeight: 520,
  },
  userListItem: {
    borderWidth: 1,
    borderColor: '#ece6ff',
    borderRadius: 20,
    padding: 14,
    backgroundColor: '#faf9ff',
  },
  userListItemActive: {
    backgroundColor: '#f1ecff',
  },
  userListTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
  },
  userMetaText: {
    color: '#756b79',
    lineHeight: 18,
  },
  userDetailColumn: {
    width: '100%',
  },
  userDetailColumnDesktop: {
    flex: 1,
  },
  userEditorCard: {
    width: '100%',
  },
  verificationWorkspace: {
    alignItems: 'stretch',
    gap: 16,
  },
  verificationWorkspaceDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  verificationWorkspaceStack: {
    flexDirection: 'column',
  },
  verificationQueueCard: {
    width: '100%',
  },
  verificationQueueCardDesktop: {
    width: 372,
    minWidth: 340,
    maxWidth: 392,
    flexShrink: 0,
    alignSelf: 'flex-start',
  },
  verificationQueueList: {
    gap: 10,
    minWidth: 0,
    maxHeight: 720,
  },
  verificationDetailCard: {
    width: '100%',
  },
  verificationDetailCardDesktop: {
    flex: 1,
    minWidth: 620,
  },
  verificationEmptyState: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#eadcff',
    backgroundColor: '#fcf8ff',
    padding: 22,
    gap: 8,
  },
  verificationEmptyTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#251447',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  emptyState: {
    color: '#7c7382',
    lineHeight: 20,
  },
  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  formField: {
    flexGrow: 1,
    minWidth: 220,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
    color: '#8f8392',
    marginTop: 10,
    marginBottom: 8,
  },
  input: {
    width: '100%',
    minHeight: 52,
    borderWidth: 1,
    borderColor: '#dfd5fb',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#f8f5ff',
    color: '#211b25',
  },
  multilineInput: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 14,
  },
  infoCell: {
    flexGrow: 1,
    minWidth: 180,
  },
  infoCellWide: {
    width: '100%',
  },
  infoMiniCard: {
    flexGrow: 1,
    minWidth: 180,
  },
  infoMiniLabel: {
    color: '#8c8391',
    marginBottom: 6,
  },
  infoMiniValue: {
    fontWeight: '800',
  },
  toggleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 14,
  },
  toggleRow: {
    minWidth: 200,
    flexGrow: 1,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  toggleOn: {
    backgroundColor: '#fff1ef',
    borderColor: '#f3d1c9',
  },
  toggleOff: {
    backgroundColor: '#f5f2f7',
    borderColor: '#e7deea',
  },
  toggleLabel: {
    fontWeight: '800',
    flex: 1,
    marginRight: 12,
  },
  toggleThumb: {
    width: 16,
    height: 16,
    borderRadius: 999,
  },
  buttonRowWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  toggleThumbOn: {
    backgroundColor: '#ee6f57',
  },
  toggleThumbOff: {
    backgroundColor: '#95889d',
  },
  cardDivider: {
    marginVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#eee4db',
  },
  congregationCard: {
    backgroundColor: '#f7faf4',
    borderColor: '#d9e6d0',
  },
  congregationTitle: {
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 4,
  },
  searchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignItems: 'flex-end',
    marginTop: 10,
  },
  flexInput: {
    flexGrow: 1,
    minWidth: 220,
  },
  searchButton: {
    minWidth: 160,
  },
  resultGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  resultCard: {
    flexGrow: 1,
    minWidth: 240,
    borderWidth: 1,
    borderColor: '#ece4ff',
    borderRadius: 22,
    padding: 14,
    backgroundColor: '#fcfbff',
  },
  resultTitle: {
    fontWeight: '900',
    marginBottom: 6,
  },
  resultMeta: {
    color: '#756b79',
    lineHeight: 18,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 12,
  },
  photoCard: {
    width: 220,
    maxWidth: '100%',
  },
  photoImage: {
    width: '100%',
    height: 220,
    borderRadius: 18,
    backgroundColor: '#d9d9d9',
    marginBottom: 10,
  },
  photoMeta: {
    color: '#6e6574',
    marginBottom: 4,
  },
  verificationHeroImage: {
    width: '100%',
    height: 280,
    borderRadius: 18,
    backgroundColor: '#d9d9d9',
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  controlToolbar: {
    gap: 12,
    marginBottom: 12,
  },
  compactDropdownWrap: {
    width: 170,
    zIndex: 2200,
  },
  compactDropdown: {
    minHeight: 46,
    borderRadius: 16,
    borderColor: '#ddd1ff',
    backgroundColor: '#fcfaff',
  },
  compactDropdownMenu: {
    borderRadius: 16,
    borderColor: '#ddd1ff',
    backgroundColor: '#ffffff',
  },
  bulkActionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  selectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  selectorPill: {
    borderWidth: 1,
    borderColor: '#dcd2ff',
    borderRadius: 999,
    paddingHorizontal: 13,
    paddingVertical: 9,
    backgroundColor: '#f6f1ff',
  },
  selectorPillActive: {
    backgroundColor: '#ede3ff',
  },
  selectorPillRich: {
    backgroundColor: '#fff6ec',
    borderColor: '#f6d8bd',
  },
  selectorPillText: {
    fontWeight: '800',
  },
  paginationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 12,
  },
  pageLabel: {
    fontWeight: '800',
    color: '#74697b',
    minWidth: 120,
    textAlign: 'center',
  },
  pageNumberRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flex: 1,
  },
  pageNumberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageNumberPill: {
    minWidth: 40,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ded3ff',
    backgroundColor: '#f8f4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageNumberPillActive: {},
  pageNumberText: {
    color: '#5b4c7c',
    fontWeight: '800',
  },
  pageNumberTextActive: {
    color: '#ffffff',
  },
  pageEllipsis: {
    color: '#8a8098',
    fontWeight: '800',
  },
  moderationHint: {
    color: '#756b79',
    lineHeight: 19,
    marginTop: 10,
  },
  questionEditorCard: {
    flex: 1,
  },
  questionListCard: {
    flex: 1.25,
    minHeight: 0,
  },
  questionList: {
    gap: 10,
    paddingBottom: 6,
  },
  questionRow: {
    borderWidth: 1,
    borderColor: '#e8dcff',
    borderRadius: 24,
    padding: 16,
    backgroundColor: '#fcfbff',
  },
  questionRowActive: {
    backgroundColor: '#f4eeff',
  },
  questionRowHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  questionRowCopy: {
    flex: 1,
    minWidth: 0,
  },
  questionCheckbox: {
    width: 28,
    height: 28,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#d8cdfb',
    backgroundColor: '#f7f3ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  questionCheckboxActive: {},
  questionCheckboxText: {
    color: '#ffffff',
    fontWeight: '900',
  },
  inlineActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  inlineFeedback: {
    marginTop: 12,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
  },
  inlineFeedbackError: {
    backgroundColor: '#fff4f4',
    borderColor: '#f1c2c2',
  },
  inlineFeedbackSuccess: {
    backgroundColor: '#f3fbf5',
    borderColor: '#c8e7cf',
  },
  inlineFeedbackText: {
    fontWeight: '700',
    lineHeight: 19,
  },
  inlineFeedbackTextError: {
    color: '#9f2f2f',
  },
  inlineFeedbackTextSuccess: {
    color: '#256b37',
  },
  stepRow: {
    borderWidth: 1,
    borderColor: '#ece6ff',
    borderRadius: 20,
    padding: 14,
    backgroundColor: '#faf9ff',
    marginBottom: 10,
  },
  stepRowText: {
    marginBottom: 8,
  },
  contentFormCard: {
    flex: 1.1,
    backgroundColor: '#fffdfa',
  },
  previewColumn: {
    flex: 0.9,
    gap: 16,
  },
  previewCard: {
    width: '100%',
    backgroundColor: '#fff7f1',
    borderColor: '#f2ddcf',
  },
  previewHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dropdownWrapper: {
    zIndex: 3000,
    marginBottom: 12,
  },
  dropdown: {
    borderColor: '#ddd1c8',
    borderRadius: 18,
    backgroundColor: '#fff',
    minHeight: 52,
  },
  dropdownMenu: {
    borderColor: '#ddd1c8',
    borderRadius: 18,
    backgroundColor: '#fff',
  },
  previewDot: {
    width: 18,
    height: 18,
    borderRadius: 999,
  },
  fontOptionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  fontOptionCard: {
    minWidth: 180,
    flexGrow: 1,
    borderWidth: 1,
    borderColor: '#eadfcb',
    borderRadius: 20,
    padding: 14,
    backgroundColor: '#fffdfa',
  },
  fontPreviewTitle: {
    fontSize: 22,
    fontWeight: '900',
    marginBottom: 6,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 4,
  },
  colorSwatch: {
    width: 38,
    height: 38,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  colorSwatchActive: {
    borderColor: '#111',
  },
  inlinePreviewImage: {
    width: 180,
    height: 140,
    borderRadius: 18,
    marginBottom: 8,
    backgroundColor: '#ddd',
  },
  partnerCardList: {
    gap: 12,
    marginTop: 12,
    marginBottom: 12,
  },
  embeddedCard: {
    padding: 14,
  },
  readonlyNoteCard: {
    backgroundColor: '#faf8ff',
    borderColor: '#ddd4ff',
  },
  readonlyNoteTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#24164d',
    marginBottom: 6,
  },
  readonlyNoteBody: {
    color: '#5d5670',
    lineHeight: 20,
  },
  settingsList: {
    gap: 10,
  },
  settingRow: {
    borderWidth: 1,
    borderColor: '#ece6ff',
    borderRadius: 20,
    padding: 14,
    backgroundColor: '#faf9ff',
  },
  settingTextWrap: {
    marginBottom: 10,
  },
  settingsCard: {
    marginBottom: 14,
  },
  nestedSectionToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  referralList: {
    gap: 12,
  },
  referralCard: {
    width: '100%',
  },
  errorText: {
    color: '#c43d3d',
    fontWeight: '700',
  },
  mediaModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(14, 8, 27, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  mediaModalCard: {
    width: '100%',
    maxWidth: 980,
    maxHeight: '92%',
    borderRadius: 28,
    padding: 18,
    backgroundColor: '#150f26',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  mediaModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 14,
  },
  mediaModalCopy: {
    flex: 1,
    gap: 4,
  },
  mediaModalTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '900',
  },
  mediaModalCaption: {
    color: 'rgba(255,255,255,0.72)',
    lineHeight: 18,
  },
  mediaModalClose: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaModalCloseText: {
    color: '#fff',
    fontWeight: '900',
    fontSize: 18,
  },
  mediaModalImage: {
    width: '100%',
    height: 620,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
});

export {
  AdminPanel,
};
