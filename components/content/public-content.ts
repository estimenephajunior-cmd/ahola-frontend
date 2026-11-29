import { PARTNER_URL } from '../../env/env';

type SidebarPartnerCard = {
  id: string;
  name: string;
  image: string;
  link: string;
  body: string;
  captionSuffix: string;
  visible: boolean;
};

type SidebarHouseAd = {
  title: string;
  body: string;
  email: string;
  visible: boolean;
};

type FooterContent = {
  sectionTitle: string;
  aboutText: string;
  aboutLink: string;
  contactEmail: string;
  contactPrefix: string;
  contactSuffix: string;
  versionLabel: string;
  versionValue: string;
};

type WelcomeTrustContent = {
  eyebrow: string;
  headline: string;
  body: string;
  bullets: string[];
  signals: string[];
};

type ProfileQualityContent = {
  title: string;
  body: string;
  minPhotos: number;
  minAboutChars: number;
};

type VerificationCopyContent = {
  requiredTitle: string;
  optionalTitle: string;
  introBody: string;
  startHint: string;
  lockedCtaLabel: string;
  lockedHint: string;
  statusGetVerified: string;
  statusCheckingSelfie: string;
  statusUnderReview: string;
  statusVerified: string;
  retryMessage: string;
  selfieFailureMessage: string;
  submittedMessage: string;
  startMessage: string;
  submittedSelfieTitle: string;
  supportingDocumentsTitle: string;
};

type ReportCategory = {
  id: string;
  label: string;
  helper: string;
};

const DEFAULT_PARTNER_CARDS: SidebarPartnerCard[] = [
  {
    id: 'sfdating',
    name: 'SFDating',
    image: `${PARTNER_URL}/sfdating.jpg`,
    link: 'https://discord.gg/REbbHqzD9p',
    body: 'Meet Bay Area singles in a real local community.',
    captionSuffix: ' is a Duolicious partner',
    visible: true,
  },
  {
    id: 'duo3k',
    name: 'duo3k',
    image: `${PARTNER_URL}/duo3k.webp`,
    link: 'https://discord.gg/duo3k',
    body: 'Join the wider Duolicious-adjacent social space.',
    captionSuffix: ' is a Duolicious partner',
    visible: true,
  },
  {
    id: 'tiblur',
    name: 'Tiblur',
    image: `${PARTNER_URL}/tiblur.jpg`,
    link: 'https://tiblur.com/register',
    body: 'Discover another community built around connection.',
    captionSuffix: ' is a Duolicious partner',
    visible: true,
  },
  {
    id: 'redux',
    name: 'gg/redux',
    image: `${PARTNER_URL}/redux.png`,
    link: 'https://discord.gg/EA3QYF9apJ',
    body: 'Find conversation, events, and community off-platform.',
    captionSuffix: ' is a Duolicious partner',
    visible: true,
  },
  {
    id: 'neet-chat',
    name: 'NEET_Chat',
    image: `${PARTNER_URL}/neet-chat.png`,
    link: 'https://discord.gg/96JShH3N7Y',
    body: 'Want to promote your social group for free? Inquire at admin@duolicious.app.',
    captionSuffix: ' is a Duolicious partner',
    visible: true,
  },
  {
    id: 'affinity',
    name: 'Affinity',
    image: `${PARTNER_URL}/affinity.png`,
    link: 'https://discord.gg/pvQ9EMVVq5',
    body: 'A partner space for meeting people with shared interests.',
    captionSuffix: ' is a Duolicious partner',
    visible: true,
  },
];

const DEFAULT_SIDEBAR_HOUSE_AD: SidebarHouseAd = {
  title: 'Your Social Group Here',
  body: 'Do you have a Discord server, Reddit sub, forum, or other social group you want to promote? You can do it here, for free! What is the catch? You will have to promote Duolicious back, and your group should fit the community.',
  email: 'admin@duolicious.app',
  visible: true,
};

const DEFAULT_FOOTER_CONTENT: FooterContent = {
  sectionTitle: 'About',
  aboutText: 'JwBoo is a private, intentional introduction space built for respectful connections.',
  aboutLink: '',
  contactEmail: 'estimenephajunior@gmail.com',
  contactPrefix: 'You can contact us at',
  contactSuffix: 'to provide feedback, report abuse, or submit any other concerns or queries you have.',
  versionLabel: 'JwBoo Version',
  versionValue: '1.7',
};

const DEFAULT_WELCOME_TRUST_CONTENT: WelcomeTrustContent = {
  eyebrow: 'Private connection network',
  headline: 'Built for serious intent, not public exposure.',
  body: 'Profiles are shared carefully, referrals matter, and this space is designed to feel calm, private, and respectful from the start.',
  bullets: [
    'Private and reputation-conscious',
    'Referral-based onboarding',
    'Serious relationship intent only',
    'Profiles are not publicly searchable',
  ],
  signals: [
    'Private network',
    'Invite-only access',
    'Controlled visibility',
  ],
};

const DEFAULT_PROFILE_QUALITY_CONTENT: ProfileQualityContent = {
  title: 'Profile quality matters here',
  body: 'Stronger profiles build more trust. Add enough photos and a meaningful bio before you ask the system to verify you.',
  minPhotos: 3,
  minAboutChars: 80,
};

const DEFAULT_VERIFICATION_COPY_CONTENT: VerificationCopyContent = {
  requiredTitle: 'Verification is required before full access unlocks.',
  optionalTitle: 'Finish verification to strengthen your profile.',
  introBody: 'Complete your selfie check here, then add supporting documents if you want to strengthen your request.',
  startHint: 'Start with the selfie camera. After that, upload any extra proof you want an admin to inspect.',
  lockedCtaLabel: 'Get verified',
  lockedHint: 'Add your main photo plus enough profile detail to unlock verification.',
  statusGetVerified: 'Get verified',
  statusCheckingSelfie: 'Checking your selfie',
  statusUnderReview: 'Under review',
  statusVerified: 'Verified',
  retryMessage: 'Your verification needs one more pass. Please check your photos or documents and try again.',
  selfieFailureMessage: 'We could not verify that selfie yet. Please try again with a clear, front-facing photo.',
  submittedMessage: 'Your verification has been submitted and is being reviewed.',
  startMessage: 'Use the button below to take your verification selfie.',
  submittedSelfieTitle: 'Submitted selfie',
  supportingDocumentsTitle: 'Supporting documents',
};

const DEFAULT_REPORT_CATEGORIES: ReportCategory[] = [
  {
    id: 'safety',
    label: 'Safety concern',
    helper: 'Threats, coercion, doxxing, or anything that feels unsafe.',
  },
  {
    id: 'misrepresentation',
    label: 'Misrepresentation',
    helper: 'Lying about identity, singleness, photos, age, or major profile claims.',
  },
  {
    id: 'harassment',
    label: 'Harassment',
    helper: 'Repeated unwanted contact, insults, or abusive behavior.',
  },
  {
    id: 'money-or-spam',
    label: 'Money or spam',
    helper: 'Scams, solicitations, repeated promo, or requests for money/gifts.',
  },
  {
    id: 'other',
    label: 'Other',
    helper: 'Anything else that needs a moderator to review carefully.',
  },
];

const parseJsonSetting = <T,>(value: string | undefined, fallback: T): T => {
  if (!value) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch (_) {
    return fallback;
  }
};

export type {
  SidebarPartnerCard,
  SidebarHouseAd,
  FooterContent,
  WelcomeTrustContent,
  ProfileQualityContent,
  VerificationCopyContent,
  ReportCategory,
};

export {
  DEFAULT_PARTNER_CARDS,
  DEFAULT_SIDEBAR_HOUSE_AD,
  DEFAULT_FOOTER_CONTENT,
  DEFAULT_WELCOME_TRUST_CONTENT,
  DEFAULT_PROFILE_QUALITY_CONTENT,
  DEFAULT_VERIFICATION_COPY_CONTENT,
  DEFAULT_REPORT_CATEGORIES,
  parseJsonSetting,
};
